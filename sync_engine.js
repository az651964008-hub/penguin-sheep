(() => {
  'use strict';

  // ==================== 🌐 企鹅与小羊 · 双引擎跨网同步 V8 ====================
  // 1. EMQX WSS 实时推送（秒级同步）
  // 2. KVDB 分角色云槽位持久化（不覆盖 + 离线补齐）
  // 3. 大文件独立 KVDB 存储（支持 25MB 歌曲 700KB 二进制分片同步 + 无限照片独立同步）
  // 4. 一键踢出销毁机制（向旧房间广播 room_kicked + 封锁旧槽位，仅驱逐其他设备）

  const KVDB_BUCKET = '5suUU7Br19ruZoxMcAWjJp';
  const MQTT_BROKERS = [
    { url: 'wss://broker.emqx.io:8084/mqtt', label: 'EMQX' },
    { url: 'wss://test.mosquitto.org:8081/mqtt', label: 'Mosquitto' },
  ];
  const MAX_OUTBOX = 45;
  const MAX_KV_BYTES = 180000;
  const AUDIO_CHUNK_SIZE = 500 * 1024; // 500KB/片（4G/5G 手机网络更稳定，10MB 仅 20 片）
  const LS_DEVICE_ID = 'ps_device_id_v1';

  function getDeviceId() {
    try {
      let id = localStorage.getItem(LS_DEVICE_ID);
      if (!id) {
        id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(LS_DEVICE_ID, id);
      }
      return id;
    } catch {
      return 'dev_' + Math.random().toString(36).slice(2, 10);
    }
  }
  const MY_DEVICE_ID = getDeviceId();

  function hashRoom(code) {
    const s = 'ps_v5_room_' + String(code || '').trim().toLowerCase();
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57, h3 = 0x13579bdf;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
      h3 = Math.imul(h3 ^ (ch + i), 2246822519);
    }
    const hex = n => (n >>> 0).toString(16).padStart(8, '0');
    return 'ps5_' + hex(h1) + hex(h2) + hex(h3);
  }

  // ==================== 极简纯 JS MQTT 3.1.1 over WebSocket ====================
  function encodeVarLen(n) {
    const out = [];
    do {
      let b = n % 128; n = Math.floor(n / 128);
      if (n > 0) b |= 0x80;
      out.push(b);
    } while (n > 0);
    return out;
  }
  function decodeVarLen(u8, offset) {
    let mul = 1, val = 0, pos = offset, b = 0;
    do {
      if (pos >= u8.length) return null;
      b = u8[pos++];
      val += (b & 0x7f) * mul;
      mul *= 128;
    } while ((b & 0x80) !== 0);
    return { val, next: pos };
  }
  function concatU8(parts) {
    const total = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const p of parts) { out.set(p, off); off += p.length; }
    return out;
  }
  function encodeStr(str) {
    const bytes = new TextEncoder().encode(str);
    return concatU8([new Uint8Array([(bytes.length >> 8) & 0xff, bytes.length & 0xff]), bytes]);
  }

  class MiniMqttClient {
    constructor(brokers, topic, onMessage, onState) {
      this.brokers = Array.isArray(brokers) ? brokers : [{ url: brokers, label: 'MQTT' }];
      this.brokerIdx = 0;
      this.failCount = 0;
      this.topic = topic; this.onMessage = onMessage; this.onState = onState;
      this.ws = null; this.closed = false; this.connected = false;
      this.pingTimer = null; this.reconnTimer = null; this.buf = new Uint8Array(0); this.mid = 1;
      this.connect();
    }
    get currentBroker() { return this.brokers[this.brokerIdx % this.brokers.length]; }
    connect() {
      if (this.closed) return;
      try {
        const cur = this.currentBroker;
        const ws = new WebSocket(cur.url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
        this.ws = ws;
        ws.onopen = () => {
          const cid = 'ps_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          const vh = concatU8([new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x2d]), encodeStr(cid)]);
          ws.send(concatU8([new Uint8Array([0x10, ...encodeVarLen(vh.length)]), vh]));
        };
        ws.onmessage = e => {
          if (!(e.data instanceof ArrayBuffer)) return;
          this.buf = concatU8([this.buf, new Uint8Array(e.data)]);
          this.drain();
        };
        ws.onclose = () => {
          this.connected = false;
          clearInterval(this.pingTimer);
          this.failCount++;
          if (this.failCount >= 2 && this.brokers.length > 1) {
            this.brokerIdx = (this.brokerIdx + 1) % this.brokers.length;
            this.failCount = 0;
          }
          this.onState?.(false, this.currentBroker.label);
          if (!this.closed) {
            clearTimeout(this.reconnTimer);
            const delay = Math.min(18000, 2500 * Math.pow(1.4, Math.min(5, this.failCount)));
            this.reconnTimer = setTimeout(() => this.connect(), delay);
          }
        };
        ws.onerror = () => { try { ws.close(); } catch {} };
      } catch { this.onState?.(false, this.currentBroker.label); }
    }
    drain() {
      while (this.buf.length >= 2) {
        const header = this.buf[0];
        const r = decodeVarLen(this.buf, 1);
        if (!r) return;
        const pktEnd = r.next + r.val;
        if (this.buf.length < pktEnd) return;
        const body = this.buf.slice(r.next, pktEnd);
        this.buf = this.buf.slice(pktEnd);
        const type = header >> 4;
        if (type === 2 && body.length >= 2 && body[1] === 0) {
          this.connected = true;
          this.failCount = 0;
          this.subscribe(this.topic);
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === 1) { try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {} }
          }, 25000);
          this.onState?.(true, this.currentBroker.label);
        } else if (type === 3) {
          const qos = (header >> 1) & 0x03;
          if (body.length < 2) continue;
          const tlen = (body[0] << 8) | body[1];
          let pos = 2 + tlen + (qos > 0 ? 2 : 0);
          if (pos <= body.length) this.onMessage?.(new TextDecoder().decode(body.slice(pos)));
        }
      }
    }
    subscribe(topic) {
      if (!this.ws || this.ws.readyState !== 1) return;
      const mid = this.mid++ & 0xffff;
      const body = concatU8([new Uint8Array([(mid >> 8) & 0xff, mid & 0xff]), encodeStr(topic), new Uint8Array([0x00])]);
      try { this.ws.send(concatU8([new Uint8Array([0x82, ...encodeVarLen(body.length)]), body])); } catch {}
    }
    publish(topic, text) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
      const payload = new TextEncoder().encode(text);
      const body = concatU8([encodeStr(topic), payload]);
      try { this.ws.send(concatU8([new Uint8Array([0x30, ...encodeVarLen(body.length)]), body])); return true; } catch { return false; }
    }
    close() {
      this.closed = true; this.connected = false;
      clearInterval(this.pingTimer); clearTimeout(this.reconnTimer);
      if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    }
  }

  // ==================== 独立大文件 KVDB 存取（照片 & 25MB 分片音频） ====================
  function blobUrl(subKey) {
    return `https://kvdb.io/${KVDB_BUCKET}/${engine.roomHash}_${subKey}`;
  }

  async function putJsonBlob(subKey, obj) {
    if (!engine.roomHash) return false;
    try {
      const res = await fetch(blobUrl(subKey), {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(obj),
      });
      return res.ok;
    } catch { return false; }
  }

  async function getJsonBlob(subKey) {
    if (!engine.roomHash) return null;
    try {
      const res = await fetch(blobUrl(subKey) + '?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  }

  async function uploadBinaryChunked(prefix, arrayBuffer, onProgress) {
    if (!engine.roomHash) return null;
    const totalBytes = arrayBuffer.byteLength;
    const totalChunks = Math.max(1, Math.ceil(totalBytes / AUDIO_CHUNK_SIZE));
    let done = 0;

    // 3 并发 + 每片 3 次自动重试，兼容手机弱网
    let nextIdx = 0;
    const workers = Array.from({ length: Math.min(3, totalChunks) }, async () => {
      while (nextIdx < totalChunks) {
        const idx = nextIdx++;
        const slice = arrayBuffer.slice(idx * AUDIO_CHUNK_SIZE, Math.min(totalBytes, (idx + 1) * AUDIO_CHUNK_SIZE));
        let ok = false;
        for (let retry = 0; retry < 3 && !ok; retry++) {
          try {
            const res = await fetch(blobUrl(`${prefix}_c${idx}`), {
              method: 'PUT',
              headers: { 'Content-Type': 'application/octet-stream' },
              body: slice,
            });
            ok = res.ok;
          } catch {}
          if (!ok && retry < 2) await new Promise(r => setTimeout(r, 400 * (retry + 1)));
        }
        if (!ok) throw new Error(`分片 ${idx + 1}/${totalChunks} 上传失败`);
        done++;
        onProgress?.(Math.round((done / totalChunks) * 100));
      }
    });
    await Promise.all(workers);
    return { totalChunks, totalBytes };
  }

  async function downloadBinaryChunked(prefix, totalChunks, onProgress) {
    if (!engine.roomHash || !totalChunks) return null;
    const chunks = new Array(totalChunks);
    let done = 0, nextIdx = 0;

    const workers = Array.from({ length: Math.min(3, totalChunks) }, async () => {
      while (nextIdx < totalChunks) {
        const idx = nextIdx++;
        let buf = null;
        for (let retry = 0; retry < 3 && !buf; retry++) {
          try {
            const res = await fetch(blobUrl(`${prefix}_c${idx}`), { cache: 'no-store' });
            if (res.ok) buf = new Uint8Array(await res.arrayBuffer());
          } catch {}
          if (!buf && retry < 2) await new Promise(r => setTimeout(r, 400 * (retry + 1)));
        }
        if (!buf) throw new Error(`分片 ${idx + 1} 读取失败`);
        chunks[idx] = buf;
        done++;
        onProgress?.(Math.round((done / totalChunks) * 100));
      }
    });
    await Promise.all(workers);
    return concatU8(chunks).buffer;
  }

  // ==================== 统一同步调度器 ====================
  const engine = {
    roomCode: '',
    roomHash: '',
    role: 'A',
    mqtt: null,
    mqttOnline: false,
    kvOnline: false,
    brokerLabel: 'EMQX',
    lastSyncTs: 0,
    pendingFlush: false,
    lastError: '',
    partnerSeenTs: 0,
    pollTimer: null,
    flushTimer: null,
    retryTimer: null,
    outbox: [],
    onEvent: null,
    onStatus: null,
    onKicked: null,
    getSnapshot: null,
  };

  const lsOutboxKey = () => `ps_outbox_v5_${engine.roomHash}_${engine.role}`;
  function loadOutbox() { try { const r = localStorage.getItem(lsOutboxKey()); if (r) return JSON.parse(r); } catch {} return []; }
  function saveOutbox() { try { localStorage.setItem(lsOutboxKey(), JSON.stringify(engine.outbox)); } catch {} }

  function notifyStatus() {
    engine.onStatus?.({
      online: engine.mqttOnline || engine.kvOnline,
      realtime: engine.mqttOnline,
      cloud: engine.kvOnline,
      partnerSeenTs: engine.partnerSeenTs,
    });
  }

  function kvUrl(role) {
    return `https://kvdb.io/${KVDB_BUCKET}/${engine.roomHash}_${role}`;
  }

  async function flushMySlot() {
    if (!engine.roomHash) return;
    const snap = engine.getSnapshot ? engine.getSnapshot() : {};
    let events = engine.outbox.slice(-MAX_OUTBOX);
    let body = JSON.stringify({ role: engine.role, deviceId: MY_DEVICE_ID, updatedAt: Date.now(), snap, events });
    while (body.length > MAX_KV_BYTES && events.length > 5) {
      events = events.slice(Math.ceil(events.length / 2));
      body = JSON.stringify({ role: engine.role, deviceId: MY_DEVICE_ID, updatedAt: Date.now(), snap, events });
    }
    if (body.length > MAX_KV_BYTES && snap.plus?.avatars) {
      const lightSnap = JSON.parse(JSON.stringify(snap));
      delete lightSnap.plus.avatars;
      body = JSON.stringify({ role: engine.role, deviceId: MY_DEVICE_ID, updatedAt: Date.now(), snap: lightSnap, events: events.slice(-15) });
    }
    let flushed = false;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(kvUrl(engine.role), {
          method: 'PUT',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body,
        });
        if (res.ok) {
          flushed = true;
          engine.kvOnline = true;
          engine.pendingFlush = false;
          engine.lastSyncTs = Date.now();
          engine.lastError = '';
          notifyStatus();
          break;
        }
        engine.lastError = `HTTP ${res.status}`;
      } catch (e) {
        engine.lastError = e?.message || 'network';
      }
      if (attempt === 0) await new Promise(r => setTimeout(r, 900));
    }
    if (!flushed) {
      engine.pendingFlush = true;
      notifyStatus();
      clearTimeout(engine.retryTimer);
      engine.retryTimer = setTimeout(() => { if (engine.roomHash && engine.pendingFlush) flushMySlot(); }, 8000);
    }
    return flushed;
  }

  function scheduleFlush(immediate = false) {
    clearTimeout(engine.flushTimer);
    if (immediate) flushMySlot();
    else engine.flushTimer = setTimeout(flushMySlot, 350);
  }

  async function pullPartnerSlot(isInitial = false) {
    if (!engine.roomHash) return;
    const ptRole = engine.role === 'A' ? 'B' : 'A';
    try {
      // 同时检查我的槽位是否被房主标记 kicked（防止我离线时被踢）
      const [resPt, resSelf] = await Promise.all([
        fetch(kvUrl(ptRole) + '?t=' + Date.now(), { cache: 'no-store' }).catch(() => null),
        fetch(kvUrl(engine.role) + '?t=' + Date.now(), { cache: 'no-store' }).catch(() => null),
      ]);

      if (resSelf && resSelf.ok) {
        const selfData = await resSelf.json().catch(() => null);
        if (selfData && selfData.kicked && selfData.kickerDeviceId !== MY_DEVICE_ID) {
          stop();
          engine.onKicked?.(selfData.reason || '对方已重置房间并更换新暗号');
          return;
        }
      }

      if (!resPt) return;
      if (resPt.status === 404) {
        engine.kvOnline = true;
        notifyStatus();
        return;
      }
      if (!resPt.ok) return;
      engine.kvOnline = true;
      const data = await resPt.json();
      if (!data) return;
      if (data.kicked && data.kickerDeviceId !== MY_DEVICE_ID) {
        stop();
        engine.onKicked?.(data.reason || '对方已重置房间并更换新暗号');
        return;
      }
      if (data.updatedAt && data.updatedAt > engine.partnerSeenTs) {
        engine.partnerSeenTs = data.updatedAt;
      }
      engine.lastSyncTs = Date.now();
      engine.lastError = '';
      if (data.snap) applyPartnerSnapshot(data.snap, ptRole, data.updatedAt || Date.now());
      if (Array.isArray(data.events)) {
        data.events.forEach(ev => engine.onEvent?.(ev, !isInitial));
      }
      notifyStatus();
    } catch {}
  }

  function applyPartnerSnapshot(snap, ptRole, ts) {
    const emitSynthetic = (idPrefix, type, payload) => {
      if (!payload) return;
      engine.onEvent?.({ id: `${idPrefix}_${ts}`, type, role: ptRole, fromName: snap.profile?.name || 'TA', ts, payload }, false);
    };
    if (snap.profile) emitSynthetic('sn_prof', 'profile', snap.profile);
    if (snap.plus) emitSynthetic('sn_plus', 'plus_snapshot', snap.plus);
    if (snap.home) emitSynthetic('sn_home', 'home_3d_sync', { snapshot: snap.home });
    if (typeof snap.aiMemory === 'string' && snap.aiMemory) emitSynthetic('sn_aimem', 'ai_shared_memory_sync', { memory: snap.aiMemory });
    if (Array.isArray(snap.photoManifest) && snap.photoManifest.length) emitSynthetic('sn_pman', 'photo_manifest_sync', { list: snap.photoManifest });
    if (Array.isArray(snap.musicManifest) && snap.musicManifest.length) emitSynthetic('sn_mman', 'bgm_manifest_sync', { list: snap.musicManifest });
  }

  // 一键踢出旧房间内所有其他设备并废弃旧房间
  async function kickOldRoom() {
    if (!engine.roomHash) return;
    const kickEvt = {
      id: 'kick_' + Date.now().toString(36),
      type: 'room_kicked',
      role: engine.role,
      deviceId: MY_DEVICE_ID,
      ts: Date.now(),
      payload: { kickerDeviceId: MY_DEVICE_ID, reason: '房主已踢出并重置小屋暗号' },
    };
    const mqttTopic = `penguin_sheep_v5/${engine.roomHash}/evt`;
    if (engine.mqtt && engine.mqttOnline) {
      engine.mqtt.publish(mqttTopic, JSON.stringify(kickEvt));
    }
    const tomb = JSON.stringify({ kicked: true, kickerDeviceId: MY_DEVICE_ID, reason: '房主已重置小屋并更换暗号', updatedAt: Date.now() });
    await Promise.allSettled([
      fetch(kvUrl('A'), { method: 'PUT', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: tomb }),
      fetch(kvUrl('B'), { method: 'PUT', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: tomb }),
    ]);
    stop();
  }

  function start(opts) {
    stop();
    const code = String(opts.roomCode || '').trim();
    if (!code) return;
    engine.roomCode = code;
    engine.roomHash = hashRoom(code);
    engine.role = opts.role === 'B' ? 'B' : 'A';
    engine.onEvent = opts.onEvent;
    engine.onStatus = opts.onStatus;
    engine.onKicked = opts.onKicked;
    engine.getSnapshot = opts.getSnapshot;
    engine.outbox = loadOutbox();
    engine.partnerSeenTs = 0;

    const mqttTopic = `penguin_sheep_v5/${engine.roomHash}/evt`;
    engine.mqtt = new MiniMqttClient(
      MQTT_BROKERS,
      mqttTopic,
      rawText => {
        try {
          const ev = JSON.parse(rawText);
          if (!ev) return;
          if (ev.type === 'room_kicked' && ev.payload?.kickerDeviceId !== MY_DEVICE_ID) {
            stop();
            engine.onKicked?.(ev.payload?.reason || '房主已重置房间');
            return;
          }
          if (ev.role && ev.role !== engine.role) {
            engine.partnerSeenTs = Math.max(engine.partnerSeenTs, ev.ts || Date.now());
            engine.lastSyncTs = Date.now();
            engine.onEvent?.(ev, true);
            notifyStatus();
          }
        } catch {}
      },
      (connected, brokerLabel) => {
        engine.mqttOnline = connected;
        if (brokerLabel) engine.brokerLabel = brokerLabel;
        notifyStatus();
        if (connected) {
          const snap = engine.getSnapshot ? engine.getSnapshot() : {};
          if (snap.profile) publishRaw({ id: 'hello_' + Date.now().toString(36), type: 'profile', role: engine.role, fromName: snap.profile.name, ts: Date.now(), payload: snap.profile }, false);
          if (snap.plus) publishRaw({ id: 'psnap_' + Date.now().toString(36), type: 'plus_snapshot', role: engine.role, fromName: snap.profile?.name, ts: Date.now(), payload: snap.plus }, false);
          if (engine.pendingFlush) scheduleFlush(true);
        }
      }
    );

    scheduleFlush(true);
    pullPartnerSlot(true);
    engine.pollTimer = setInterval(() => pullPartnerSlot(false), 6000);
  }

  // 网络恢复自动补发离线队列 + 立即拉取对方最新状态
  window.addEventListener('online', () => {
    if (!engine.roomHash) return;
    if (engine.mqtt && !engine.mqttOnline) engine.mqtt.connect();
    scheduleFlush(true);
    pullPartnerSlot(false);
  });

  function stop() {
    if (engine.mqtt) { engine.mqtt.close(); engine.mqtt = null; }
    clearInterval(engine.pollTimer); engine.pollTimer = null;
    clearTimeout(engine.flushTimer); engine.flushTimer = null;
    clearTimeout(engine.retryTimer); engine.retryTimer = null;
    engine.mqttOnline = false; engine.kvOnline = false; engine.pendingFlush = false; engine.roomHash = '';
  }

  function publishRaw(evt, persist = true) {
    if (!engine.roomHash || !evt) return;
    evt.deviceId = MY_DEVICE_ID;
    const mqttTopic = `penguin_sheep_v5/${engine.roomHash}/evt`;
    if (engine.mqtt && engine.mqttOnline) engine.mqtt.publish(mqttTopic, JSON.stringify(evt));
    if (persist && evt.type !== 'presence') {
      if (evt.type === 'home_3d_sync' || evt.type === 'home_free_sync' || evt.type === 'plus_snapshot' || evt.type === 'photo_manifest_sync' || evt.type === 'bgm_manifest_sync') {
        engine.outbox = engine.outbox.filter(x => x.type !== evt.type);
      }
      engine.outbox.push(evt);
      if (engine.outbox.length > MAX_OUTBOX) engine.outbox = engine.outbox.slice(-MAX_OUTBOX);
      saveOutbox();
      scheduleFlush(false);
    }
  }

  window.BunnySync = {
    start,
    stop,
    publish: evt => publishRaw(evt, true),
    flushNow: () => flushMySlot(),
    pullNow: () => pullPartnerSlot(false),
    kickOldRoom,
    putJsonBlob,
    getJsonBlob,
    uploadBinaryChunked,
    downloadBinaryChunked,
    hashRoom,
    getRoomHash: () => engine.roomHash,
    getDeviceId: () => MY_DEVICE_ID,
    isConnected: () => !!engine.roomHash,
    isPartnerConnected: () => engine.partnerSeenTs > 0,
    getDiagnostics: () => ({
      mqttOnline: engine.mqttOnline,
      kvOnline: engine.kvOnline,
      brokerLabel: engine.brokerLabel,
      lastSyncTs: engine.lastSyncTs,
      pendingCount: engine.pendingFlush ? engine.outbox.length : 0,
      lastError: engine.lastError,
    }),
  };
})();

(() => {
  'use strict';

  // ==================== 🌐 企鹅与小羊 · 双引擎跨网实时同步 (EMQX WSS 实时推送 + KVDB 分角色持久化) ====================
  // 设计原则：
  // 1. 彻底替代被 github.io Origin 拦截的 ntfy.sh，支持任意 4G/5G/Wi-Fi + iOS/Android/PC 跨网互通
  // 2. 通道A：wss://broker.emqx.io:8084/mqtt 纯原生 WebSocket MQTT 3.1.1 客户端（零外部脚本，在线秒达）
  // 3. 通道B：https://kvdb.io 按角色分槽存储 (<roomHash>_A 与 <roomHash>_B)，永不互相覆盖，离线重连 100% 补齐
  // 4. 统一纯 JS 确定性哈希，保证 http:// 与 https:// 算出完全一致的房间 ID

  const KVDB_BUCKET = '5suUU7Br19ruZoxMcAWjJp';
  const EMQX_WSS = 'wss://broker.emqx.io:8084/mqtt';
  const MAX_OUTBOX = 45;
  const MAX_KV_BYTES = 180000; // 安全控制在 180KB 内，保证秒传秒拉

  // 纯 JS 确定性 64-bit 哈希（不依赖 crypto.subtle，任何协议算出都一致）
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
      let b = n % 128;
      n = Math.floor(n / 128);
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
    constructor(url, topic, onMessage, onState) {
      this.url = url;
      this.topic = topic;
      this.onMessage = onMessage;
      this.onState = onState;
      this.ws = null;
      this.closed = false;
      this.connected = false;
      this.pingTimer = null;
      this.reconnTimer = null;
      this.buf = new Uint8Array(0);
      this.mid = 1;
      this.connect();
    }

    connect() {
      if (this.closed) return;
      try {
        const ws = new WebSocket(this.url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
        this.ws = ws;

        ws.onopen = () => {
          const cid = 'ps_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          const vh = concatU8([
            new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x2d]),
            encodeStr(cid),
          ]);
          const pkt = concatU8([new Uint8Array([0x10, ...encodeVarLen(vh.length)]), vh]);
          ws.send(pkt);
        };

        ws.onmessage = e => {
          if (!(e.data instanceof ArrayBuffer)) return;
          this.buf = concatU8([this.buf, new Uint8Array(e.data)]);
          this.drain();
        };

        ws.onclose = () => {
          this.connected = false;
          clearInterval(this.pingTimer);
          this.onState?.(false);
          if (!this.closed) {
            clearTimeout(this.reconnTimer);
            this.reconnTimer = setTimeout(() => this.connect(), 3500);
          }
        };

        ws.onerror = () => { try { ws.close(); } catch {} };
      } catch {
        this.onState?.(false);
      }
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
          // CONNACK
          this.connected = true;
          this.subscribe(this.topic);
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === 1) {
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {}
            }
          }, 25000);
          this.onState?.(true);
        } else if (type === 3) {
          // PUBLISH
          const qos = (header >> 1) & 0x03;
          if (body.length < 2) continue;
          const tlen = (body[0] << 8) | body[1];
          let pos = 2 + tlen;
          if (qos > 0) pos += 2;
          if (pos <= body.length) {
            const text = new TextDecoder().decode(body.slice(pos));
            this.onMessage?.(text);
          }
        }
      }
    }

    subscribe(topic) {
      if (!this.ws || this.ws.readyState !== 1) return;
      const mid = this.mid++ & 0xffff;
      const body = concatU8([new Uint8Array([(mid >> 8) & 0xff, mid & 0xff]), encodeStr(topic), new Uint8Array([0x00])]);
      const pkt = concatU8([new Uint8Array([0x82, ...encodeVarLen(body.length)]), body]);
      try { this.ws.send(pkt); } catch {}
    }

    publish(topic, text) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
      const payload = new TextEncoder().encode(text);
      const body = concatU8([encodeStr(topic), payload]);
      const pkt = concatU8([new Uint8Array([0x30, ...encodeVarLen(body.length)]), body]);
      try { this.ws.send(pkt); return true; } catch { return false; }
    }

    close() {
      this.closed = true;
      this.connected = false;
      clearInterval(this.pingTimer);
      clearTimeout(this.reconnTimer);
      if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
    }
  }

  // ==================== 统一同步调度器 ====================
  const engine = {
    roomCode: '',
    roomHash: '',
    role: 'A',
    mqtt: null,
    mqttOnline: false,
    kvOnline: false,
    partnerSeenTs: 0,
    pollTimer: null,
    flushTimer: null,
    outbox: [], // 仅保存我方最近发出的事件，持久化到 <roomHash>_<myRole>
    onEvent: null,
    onStatus: null,
    getSnapshot: null,
  };

  function lsOutboxKey() {
    return `ps_outbox_v5_${engine.roomHash}_${engine.role}`;
  }
  function loadOutbox() {
    try { const r = localStorage.getItem(lsOutboxKey()); if (r) return JSON.parse(r); } catch {}
    return [];
  }
  function saveOutbox() {
    try { localStorage.setItem(lsOutboxKey(), JSON.stringify(engine.outbox)); } catch {}
  }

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

  // 将我方最新状态快照 + 最近事件列表持久化到我的云槽位（不会覆盖对方的槽位）
  async function flushMySlot() {
    if (!engine.roomHash) return;
    const snap = engine.getSnapshot ? engine.getSnapshot() : {};
    // 裁剪过大的历史事件（保留最新事件，保证总包体在限制内）
    let events = engine.outbox.slice(-MAX_OUTBOX);
    let body = JSON.stringify({ role: engine.role, updatedAt: Date.now(), snap, events });
    while (body.length > MAX_KV_BYTES && events.length > 5) {
      events = events.slice(Math.ceil(events.length / 2));
      body = JSON.stringify({ role: engine.role, updatedAt: Date.now(), snap, events });
    }
    // 如果快照里因为大图仍超限，去掉重型字段保证状态/文字/小屋一定能同步
    if (body.length > MAX_KV_BYTES && snap.plus?.avatars) {
      const lightSnap = JSON.parse(JSON.stringify(snap));
      delete lightSnap.plus.avatars;
      body = JSON.stringify({ role: engine.role, updatedAt: Date.now(), snap: lightSnap, events: events.slice(-15) });
    }

    try {
      const res = await fetch(kvUrl(engine.role), {
        method: 'PUT',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body,
      });
      if (res.ok) {
        engine.kvOnline = true;
        notifyStatus();
      }
    } catch {}
  }

  function scheduleFlush(immediate = false) {
    clearTimeout(engine.flushTimer);
    if (immediate) flushMySlot();
    else engine.flushTimer = setTimeout(flushMySlot, 350);
  }

  // 从对方云槽位拉取对方最新快照 + 所有离线期间发出的事件
  async function pullPartnerSlot(isInitial = false) {
    if (!engine.roomHash) return;
    const ptRole = engine.role === 'A' ? 'B' : 'A';
    try {
      const res = await fetch(kvUrl(ptRole) + '?t=' + Date.now(), { cache: 'no-store' });
      if (res.status === 404) {
        engine.kvOnline = true;
        notifyStatus();
        return;
      }
      if (!res.ok) return;
      engine.kvOnline = true;
      const data = await res.json();
      if (!data) return;
      if (data.updatedAt && data.updatedAt > engine.partnerSeenTs) {
        engine.partnerSeenTs = data.updatedAt;
      }
      // 1. 先回放对方快照（保证状态、昵称、城市、头像、小家、共同记忆立即可见）
      if (data.snap) {
        applyPartnerSnapshot(data.snap, ptRole, data.updatedAt || Date.now());
      }
      // 2. 再按时间顺序回放对方最近事件（拍一拍、便利贴、照片、音乐、投票等）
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
    if (snap.home) emitSynthetic('sn_home', 'home_free_sync', { snapshot: snap.home });
    if (typeof snap.aiMemory === 'string' && snap.aiMemory) {
      emitSynthetic('sn_aimem', 'ai_shared_memory_sync', { memory: snap.aiMemory });
    }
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
    engine.getSnapshot = opts.getSnapshot;
    engine.outbox = loadOutbox();
    engine.partnerSeenTs = 0;

    // 1. 启动 EMQX WebSocket 实时通道
    const mqttTopic = `penguin_sheep_v5/${engine.roomHash}/evt`;
    engine.mqtt = new MiniMqttClient(
      EMQX_WSS,
      mqttTopic,
      rawText => {
        try {
          const ev = JSON.parse(rawText);
          if (ev && ev.role && ev.role !== engine.role) {
            engine.partnerSeenTs = Math.max(engine.partnerSeenTs, ev.ts || Date.now());
            engine.onEvent?.(ev, true);
            notifyStatus();
          }
        } catch {}
      },
      connected => {
        engine.mqttOnline = connected;
        notifyStatus();
        if (connected) {
          // 刚连上实时通道，广播一次自己的档案+状态，方便同时在线的对方秒收
          const snap = engine.getSnapshot ? engine.getSnapshot() : {};
          if (snap.profile) publishRaw({ id: 'hello_' + Date.now().toString(36), type: 'profile', role: engine.role, fromName: snap.profile.name, ts: Date.now(), payload: snap.profile }, false);
          if (snap.plus) publishRaw({ id: 'psnap_' + Date.now().toString(36), type: 'plus_snapshot', role: engine.role, fromName: snap.profile?.name, ts: Date.now(), payload: snap.plus }, false);
        }
      }
    );

    // 2. 启动 KVDB 持久化通道：立刻推送我的槽位 + 拉取对方槽位 + 每 6 秒兜底拉取
    scheduleFlush(true);
    pullPartnerSlot(true);
    engine.pollTimer = setInterval(() => pullPartnerSlot(false), 6000);
  }

  function stop() {
    if (engine.mqtt) { engine.mqtt.close(); engine.mqtt = null; }
    clearInterval(engine.pollTimer); engine.pollTimer = null;
    clearTimeout(engine.flushTimer); engine.flushTimer = null;
    engine.mqttOnline = false;
    engine.kvOnline = false;
    engine.roomHash = '';
  }

  function publishRaw(evt, persist = true) {
    if (!engine.roomHash || !evt) return;
    // 通道 A：EMQX 实时秒推
    const mqttTopic = `penguin_sheep_v5/${engine.roomHash}/evt`;
    if (engine.mqtt && engine.mqttOnline) {
      engine.mqtt.publish(mqttTopic, JSON.stringify(evt));
    }
    // 通道 B：KVDB 持久落盘（presence 心跳不入持久队列，避免刷屏）
    if (persist && evt.type !== 'presence') {
      // 同一类大快照替换旧的，避免队列膨胀
      if (evt.type === 'home_free_sync' || evt.type === 'plus_snapshot') {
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
    flushNow: () => scheduleFlush(true),
    pullNow: () => pullPartnerSlot(false),
    hashRoom,
    isPartnerConnected: () => engine.partnerSeenTs > 0,
  };
})();

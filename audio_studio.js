(() => {
  'use strict';

  // ==================== 企鹅与小羊首页黑胶音乐盒 V9 ====================
  // 升级：
  // 1. 最高 25MB 歌曲按房间哈希分片云同步（换房间/踢出重邀后自动补传）
  // 2. 对方歌单立刻显示“TA分享的歌”（即使正在下载 10MB 也实时可见进度，可点击重试/手动同步）
  // 3. 任意曲目（含内置八音盒）均可删除，悬浮条在首页自动隐藏且可点 ✕ 关闭
  const BUILTIN_MELODIES = [
    {
      id: 'builtin_lullaby',
      name: '🌙 企鹅与小羊八音盒（内置）',
      bpm: 72,
      notes: [523.25, 659.25, 783.99, 659.25, 493.88, 587.33, 783.99, 587.33, 440.00, 523.25, 659.25, 523.25, 392.00, 493.88, 587.33, 659.25],
    },
    {
      id: 'builtin_sunset',
      name: '🌇 粉蓝晚霞微风（内置）',
      bpm: 64,
      notes: [349.23, 440.00, 523.25, 659.25, 392.00, 493.88, 587.33, 659.25, 329.63, 392.00, 493.88, 587.33, 440.00, 523.25, 659.25, 523.25],
    },
  ];

  const DB_NAME = 'penguin_sheep_music_v3';
  const STORE_NAME = 'tracks';
  const LS_MUSIC = 'penguin_sheep_music_cfg_v4';
  const MAX_SONG_MB = 25;

  function loadCfg() { try { return JSON.parse(localStorage.getItem(LS_MUSIC) || '{}'); } catch { return {}; } }
  function saveCfg() {
    try {
      localStorage.setItem(LS_MUSIC, JSON.stringify({
        autoPlay: st.autoPlay,
        musicVol: st.musicVol,
        activeId: st.currentTrackId,
        sharedLinks: st.sharedLinks,
        hiddenBuiltins: st.hiddenBuiltins,
        deletedIds: st.deletedIds,
      }));
    } catch {}
  }

  const saved = loadCfg();
  const st = {
    ctx: null,
    masterGain: null,
    audioEl: null,
    blobUrl: null,
    dbReady: false,
    localTracks: [],
    remoteCatalog: [], // 对方云端已有、本机正在下载或待下载的歌曲元数据列表（立即可见！）
    uploadingIds: new Map(), // id -> pct
    downloadingIds: new Map(), // id -> pct
    sharedLinks: Array.isArray(saved.sharedLinks) ? saved.sharedLinks : [],
    hiddenBuiltins: Array.isArray(saved.hiddenBuiltins) ? saved.hiddenBuiltins : [],
    deletedIds: Array.isArray(saved.deletedIds) ? saved.deletedIds : [],
    syncProgressText: '',
    currentTrackId: saved.activeId || 'builtin_lullaby',
    isMusicPlaying: false,
    autoPlay: saved.autoPlay !== false,
    musicVol: typeof saved.musicVol === 'number' ? saved.musicVol : 0.78,
    melodyTimer: null,
    melodyStep: 0,
    waitingFirstGesture: false,
    isSeeking: false,
    floatDismissed: false,
    activeTab: 'viewCouple',
  };

  const $ = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const curRoomHash = () => (window.BunnySync?.getRoomHash ? window.BunnySync.getRoomHash() : '');
  const fmtSec = sec => {
    if (!sec || !isFinite(sec)) return '00:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  function ensureAudioCtx() {
    if (!st.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      st.ctx = new AC();
      st.masterGain = st.ctx.createGain();
      st.masterGain.gain.value = 1.0;
      st.masterGain.connect(st.ctx.destination);
    }
    if (st.ctx.state === 'suspended') st.ctx.resume().catch(() => {});
  }

  function ensureAudioEl() {
    if (st.audioEl) return st.audioEl;
    const el = document.createElement('audio');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.preload = 'auto';
    el.loop = true;
    el.volume = st.musicVol;

    el.addEventListener('playing', () => { st.isMusicPlaying = true; st.waitingFirstGesture = false; syncMusicUI(); });
    el.addEventListener('pause', () => { if (!st.melodyTimer) { st.isMusicPlaying = false; syncMusicUI(); } });
    el.addEventListener('timeupdate', () => {
      if (st.isSeeking || !el.duration) return;
      if ($('audioCurTime')) $('audioCurTime').textContent = fmtSec(el.currentTime);
      if ($('audioDurTime')) $('audioDurTime').textContent = fmtSec(el.duration);
      if ($('audioSeekBar')) $('audioSeekBar').value = Math.round((el.currentTime / el.duration) * 100);
    });
    el.addEventListener('loadedmetadata', () => { if ($('audioDurTime')) $('audioDurTime').textContent = fmtSec(el.duration); });
    el.addEventListener('error', () => {
      const code = el.error ? el.error.code : 0;
      st.isMusicPlaying = false;
      syncMusicUI();
      const reasons = { 1: '加载中止', 2: '网络拉取失败', 3: '解码失败', 4: '不支持此音频格式，请用 MP3/M4A/WAV' };
      window.BunnyBridge?.toast('🎵 无法播放：' + (reasons[code] || '请换标准 MP3/M4A'));
    });

    document.body.appendChild(el);
    st.audioEl = el;
    return el;
  }

  function stopBuiltinMelody() { if (st.melodyTimer) { clearInterval(st.melodyTimer); st.melodyTimer = null; } }

  async function playBuiltinMelody(melody) {
    stopBuiltinMelody();
    if (st.audioEl) st.audioEl.pause();
    ensureAudioCtx();
    try { await st.ctx.resume(); } catch {}
    if (st.ctx.state !== 'running') { st.isMusicPlaying = false; st.waitingFirstGesture = true; syncMusicUI(); return; }

    const intervalMs = Math.round((60 / melody.bpm) * 1000);
    st.melodyStep = 0;
    const triggerNote = () => {
      if (!st.ctx || st.ctx.state !== 'running') return;
      const freq = melody.notes[st.melodyStep % melody.notes.length];
      st.melodyStep++;
      const now = st.ctx.currentTime;
      const osc = st.ctx.createOscillator(), osc2 = st.ctx.createOscillator(), gain = st.ctx.createGain(), g2 = st.ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle'; osc2.frequency.setValueAtTime(freq * 2, now);
      g2.gain.value = 0.08;
      osc2.connect(g2); g2.connect(gain); osc.connect(gain); gain.connect(st.masterGain);
      const peak = 0.16 * st.musicVol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.start(now); osc2.start(now); osc.stop(now + 1.5); osc2.stop(now + 1.5);
    };

    st.isMusicPlaying = true; st.waitingFirstGesture = false;
    if ($('audioCurTime')) $('audioCurTime').textContent = 'LIVE';
    if ($('audioDurTime')) $('audioDurTime').textContent = '∞';
    if ($('audioSeekBar')) $('audioSeekBar').value = 50;
    triggerNote();
    st.melodyTimer = setInterval(triggerNote, intervalMs);
    syncMusicUI();
  }

  function getAllTracks() {
    const builtins = BUILTIN_MELODIES
      .filter(m => !st.hiddenBuiltins.includes(m.id))
      .map(m => ({ id: m.id, name: m.name, kind: 'builtin', melody: m }));
    const localIds = new Set(st.localTracks.map(t => t.id));
    const pendingRemotes = st.remoteCatalog
      .filter(m => !localIds.has(m.id) && !st.deletedIds.includes(m.id))
      .map(m => ({ id: m.id, name: m.name, kind: 'remote_pending', meta: m }));
    return [
      ...st.localTracks.map(t => ({
        id: t.id, name: t.name, kind: 'local', mime: t.mime, buffer: t.buffer,
        cloudChunks: t.cloudChunks || 0, cloudRoomHash: t.cloudRoomHash || '',
      })),
      ...pendingRemotes,
      ...st.sharedLinks.map(t => ({ id: t.id, name: t.name, kind: 'link', url: t.url, by: t.by })),
      ...builtins,
    ];
  }

  function getCurrentTrack() {
    const all = getAllTracks().filter(t => t.kind !== 'remote_pending');
    return all.find(t => t.id === st.currentTrackId) || all[0] || null;
  }

  async function playTrackById(id, isAutoAttempt = false) {
    const all = getAllTracks();
    const trk = all.find(t => t.id === id) || getCurrentTrack();
    if (!trk) {
      pauseAudio();
      if (!isAutoAttempt) window.BunnyBridge?.toast('歌单还是空的，点 🎶 导入喜欢的歌吧~');
      return;
    }
    if (trk.kind === 'remote_pending') {
      downloadCloudTrack(trk.meta, true);
      return;
    }

    st.currentTrackId = trk.id;
    if (!isAutoAttempt) st.floatDismissed = false;
    saveCfg();

    if (trk.kind === 'builtin') { await playBuiltinMelody(trk.melody); return; }

    stopBuiltinMelody();
    const el = ensureAudioEl();
    el.volume = st.musicVol;

    if (trk.kind === 'local') {
      if (!trk.buffer || !(trk.buffer.byteLength > 0)) {
        window.BunnyBridge?.toast('这首歌缓存为空，请重新导入一次~');
        return;
      }
      if (st.blobUrl) { URL.revokeObjectURL(st.blobUrl); st.blobUrl = null; }
      st.blobUrl = URL.createObjectURL(new Blob([trk.buffer], { type: trk.mime || 'audio/mpeg' }));
      el.src = st.blobUrl;
      el.load();
    } else if (trk.kind === 'link') {
      el.src = trk.url;
      el.load();
    }

    try {
      await el.play();
      st.isMusicPlaying = true; st.waitingFirstGesture = false;
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: trk.name, artist: '企鹅与小羊 · 双城BGM' });
      if (!isAutoAttempt) window.BunnyBridge?.shareNowPlaying(trk.name);
    } catch (err) {
      st.isMusicPlaying = false;
      if (err && err.name === 'NotAllowedError') st.waitingFirstGesture = true;
      else if (!isAutoAttempt) window.BunnyBridge?.toast('请使用标准 MP3/M4A/WAV 格式（非加密 .ncm/.qmc）');
    }
    syncMusicUI();
  }

  function togglePlayPause() { if (st.isMusicPlaying) pauseAudio(); else playTrackById(st.currentTrackId, false); }
  function pauseAudio() { stopBuiltinMelody(); if (st.audioEl) st.audioEl.pause(); st.isMusicPlaying = false; st.waitingFirstGesture = false; syncMusicUI(); }
  function playNextTrack() {
    const playable = getAllTracks().filter(t => t.kind !== 'remote_pending');
    if (!playable.length) return;
    const idx = playable.findIndex(t => t.id === st.currentTrackId);
    playTrackById(playable[(idx + 1) % playable.length].id, false);
  }

  function openMusicDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function guessAudioMime(filename, rawType) {
    if (rawType && rawType.startsWith('audio/')) return rawType;
    const ext = (filename.split('.').pop() || '').toLowerCase();
    const map = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac' };
    return map[ext] || 'audio/mpeg';
  }

  async function saveBufferTrack(item) {
    const db = await openMusicDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = rej; });
  }

  async function loadTracksFromDb() {
    try {
      const db = await openMusicDb();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      st.localTracks = await new Promise((res, rej) => { req.onsuccess = () => res(req.result || []); req.onerror = () => rej(req.error); });
    } catch { st.localTracks = []; }
    st.dbReady = true;
    syncMusicUI();
    // 数据库读完后，如果房间已经连上，自动检查是否有未同步到当前房间的本地歌曲
    if (curRoomHash()) syncPendingLocalTracks();
  }

  function exportManifest() {
    const rh = curRoomHash();
    return st.localTracks
      .filter(t => t.cloudChunks > 0 && (!rh || t.cloudRoomHash === rh))
      .map(t => ({ id: t.id, name: t.name, mime: t.mime, chunks: t.cloudChunks, size: t.buffer?.byteLength || 0, addedAt: t.addedAt || Date.now() }));
  }

  async function uploadTrackToCloud(item) {
    const rh = curRoomHash();
    if (!rh || !window.BunnySync) return;
    if (st.uploadingIds.has(item.id)) return;
    if (!item.buffer || !(item.buffer.byteLength > 0)) return;

    const sizeMb = (item.buffer.byteLength / (1024 * 1024)).toFixed(1);
    st.uploadingIds.set(item.id, 0);
    st.syncProgressText = `☁️ 正在上传《${item.name}》(${sizeMb}MB) 同步给 TA：0%`;
    syncMusicUI();

    try {
      const info = await window.BunnySync.uploadBinaryChunked('aud_' + item.id, item.buffer, pct => {
        st.uploadingIds.set(item.id, pct);
        st.syncProgressText = `☁️ 正在同步《${item.name}》(${sizeMb}MB)：${pct}%`;
        syncMusicUI();
      });
      if (info && info.totalChunks) {
        item.cloudChunks = info.totalChunks;
        item.cloudRoomHash = rh;
        await saveBufferTrack(item);
        st.uploadingIds.delete(item.id);
        st.syncProgressText = '';
        syncMusicUI();
        window.BunnyBridge?.publish('bgm_chunked_add', {
          id: item.id, name: item.name, mime: item.mime, chunks: info.totalChunks, size: info.totalBytes,
        });
        window.BunnyBridge?.publish('bgm_manifest_sync', { list: exportManifest() });
        window.BunnySync?.flushNow?.();
        window.BunnyBridge?.toast(`🎵 《${item.name}》(${sizeMb}MB) 已云同步给 TA，TA 打开歌单即可看到！`);
      }
    } catch (err) {
      st.uploadingIds.delete(item.id);
      st.syncProgressText = '';
      syncMusicUI();
      window.BunnyBridge?.toast(`⚠️ 《${item.name}》同步中断，可在歌单点「☁️同步」重试`);
    }
  }

  async function downloadCloudTrack(meta, autoPlayAfter = false) {
    if (!meta || !meta.id || !meta.chunks) return;
    if (st.deletedIds.includes(meta.id)) return;
    if (!st.remoteCatalog.some(x => x.id === meta.id)) {
      st.remoteCatalog.unshift(meta);
      syncMusicUI();
    }
    if (st.localTracks.some(t => t.id === meta.id) || st.downloadingIds.has(meta.id)) return;
    const rh = curRoomHash();
    if (!rh || !window.BunnySync) return;

    st.downloadingIds.set(meta.id, 0);
    st.syncProgressText = `⬇️ 正在接收 TA 分享的《${meta.name}》：0%`;
    syncMusicUI();
    try {
      const buffer = await window.BunnySync.downloadBinaryChunked('aud_' + meta.id, meta.chunks, pct => {
        st.downloadingIds.set(meta.id, pct);
        st.syncProgressText = `⬇️ 正在接收《${meta.name}》：${pct}%`;
        syncMusicUI();
      });
      if (buffer && buffer.byteLength > 0) {
        const item = {
          id: meta.id, name: meta.name || 'TA 分享的歌 💕', mime: meta.mime || 'audio/mpeg',
          buffer, cloudChunks: meta.chunks, cloudRoomHash: rh, addedAt: meta.addedAt || Date.now(),
        };
        await saveBufferTrack(item);
        if (!st.localTracks.some(t => t.id === item.id)) st.localTracks.unshift(item);
        st.remoteCatalog = st.remoteCatalog.filter(x => x.id !== item.id);
        st.currentTrackId = item.id;
        saveCfg();
        st.downloadingIds.delete(meta.id);
        st.syncProgressText = '';
        syncMusicUI();
        if (st.autoPlay || autoPlayAfter) playTrackById(item.id, !autoPlayAfter);
        window.BunnyBridge?.toast(`🎵 已成功接收 TA 的《${item.name}》！`);
      }
    } catch {
      st.downloadingIds.delete(meta.id);
      st.syncProgressText = '';
      syncMusicUI();
    }
  }

  function syncPendingLocalTracks() {
    const rh = curRoomHash();
    if (!rh || !st.dbReady) return;
    const need = st.localTracks.filter(t => !t.cloudChunks || t.cloudRoomHash !== rh);
    need.forEach(t => uploadTrackToCloud(t));
    // 已传到当前房间的也立刻推一次歌单目录，确保对方能看到
    const manifest = exportManifest();
    if (manifest.length) {
      window.BunnyBridge?.publish('bgm_manifest_sync', { list: manifest });
      window.BunnySync?.flushNow?.();
    }
  }

  async function addLocalFiles(fileList) {
    if (!fileList || !fileList.length) return;
    let lastAdded = null;
    for (const file of Array.from(fileList)) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (['ncm', 'qmc0', 'qmc3', 'qmcflac', 'mgg', 'kgm'].includes(ext)) {
        window.BunnyBridge?.toast(`❌ ${file.name} 是加密格式，请先转成标准 MP3`);
        continue;
      }
      if (file.size > MAX_SONG_MB * 1024 * 1024) {
        window.BunnyBridge?.toast(`文件 ${file.name} 超过 ${MAX_SONG_MB}MB，请压缩后导入`);
        continue;
      }
      const buffer = await file.arrayBuffer();
      const item = {
        id: 'trk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, ''),
        mime: guessAudioMime(file.name, file.type),
        buffer,
        cloudChunks: 0,
        cloudRoomHash: '',
        addedAt: Date.now(),
      };
      st.localTracks.unshift(item);
      lastAdded = item;
      await saveBufferTrack(item);
      uploadTrackToCloud(item);
    }

    if (lastAdded) {
      await playTrackById(lastAdded.id, false);
      if (!curRoomHash()) window.BunnyBridge?.toast(`🎵 已导入《${lastAdded.name}》（配对进房间后会自动云同步给 TA）`);
    }
  }

  function addSharedMusicLink(name, url, fromRemote = false, by = '') {
    const cleanUrl = (url || '').trim();
    if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
      if (!fromRemote) window.BunnyBridge?.toast('请输入 http:// 或 https:// 开头的音频直链');
      return;
    }
    const item = {
      id: 'lnk_' + Date.now().toString(36),
      name: (name || '').trim() || '我们的专属背景歌 💕',
      url: cleanUrl,
      by: by || (window.BunnyBridge ? window.BunnyBridge.getMyName() : '小企鹅'),
    };
    if (!st.sharedLinks.some(x => x.url === cleanUrl)) {
      st.sharedLinks.unshift(item);
      st.sharedLinks = st.sharedLinks.slice(0, 12);
    }
    st.currentTrackId = item.id;
    saveCfg(); syncMusicUI();
    if (!fromRemote) {
      playTrackById(item.id, false);
      window.BunnyBridge?.publish('bgm_link_add', item);
      window.BunnyBridge?.toast('🎶 共享链接已同步给 TA！');
    } else if (st.autoPlay) {
      playTrackById(item.id, true);
    }
  }

  async function deleteTrack(id, fromRemote = false) {
    if (st.currentTrackId === id) pauseAudio();
    st.remoteCatalog = st.remoteCatalog.filter(x => x.id !== id);

    if (id.startsWith('builtin_')) {
      if (!st.hiddenBuiltins.includes(id)) st.hiddenBuiltins.push(id);
      saveCfg();
    } else if (id.startsWith('lnk_')) {
      st.sharedLinks = st.sharedLinks.filter(x => x.id !== id);
      saveCfg();
      if (!fromRemote) window.BunnyBridge?.publish('bgm_link_del', { id });
    } else if (id.startsWith('trk_')) {
      st.localTracks = st.localTracks.filter(x => x.id !== id);
      if (!st.deletedIds.includes(id)) st.deletedIds.push(id);
      saveCfg();
      try {
        const db = await openMusicDb();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
      } catch {}
      if (!fromRemote) {
        window.BunnyBridge?.publish('bgm_track_del', { id });
        window.BunnyBridge?.publish('bgm_manifest_sync', { list: exportManifest() });
      }
    }

    const remain = getAllTracks().filter(t => t.kind !== 'remote_pending');
    st.currentTrackId = remain[0] ? remain[0].id : '';
    saveCfg();
    syncMusicUI();
    if (!fromRemote) window.BunnyBridge?.toast('🗑️ 已从歌单删除该歌曲');
  }

  function syncMusicUI() {
    const cur = getCurrentTrack();
    const rh = curRoomHash();
    if ($('homeVinylTitle')) $('homeVinylTitle').textContent = cur ? cur.name : '歌单为空 · 点 🎶 导入歌曲';
    if ($('homeVinylSub')) {
      if (st.syncProgressText) $('homeVinylSub').textContent = st.syncProgressText;
      else if (st.isMusicPlaying) $('homeVinylSub').textContent = cur && cur.kind === 'local' && cur.cloudRoomHash === rh && rh ? '💕 已双人云同步 · 温柔循环中' : '🎵 正在温柔循环播放...';
      else if (st.waitingFirstGesture) $('homeVinylSub').textContent = '✨ 轻点屏幕任意处或点 ▶ 立即自动播';
      else $('homeVinylSub').textContent = cur ? (st.autoPlay ? '已开启谁登都自动播 · 点 ▶ 播放' : '已暂停') : '点击右侧 🎶 导入你们喜欢的歌';
    }
    if ($('btnHomePlayPause')) $('btnHomePlayPause').textContent = st.isMusicPlaying ? '⏸' : '▶';
    if ($('homeVinylDisc')) $('homeVinylDisc').classList.toggle('spinning', st.isMusicPlaying);
    if ($('chkAutoPlay')) $('chkAutoPlay').checked = st.autoPlay;

    const host = $('homeTrackList');
    if (host) {
      const all = getAllTracks();
      const rows = all.map(t => {
        const active = t.id === st.currentTrackId && st.isMusicPlaying;
        let tagHtml = '';
        if (t.kind === 'remote_pending') {
          const dpct = st.downloadingIds.get(t.id);
          tagHtml = dpct !== undefined
            ? `<span class="track-kind">⬇️ 接收 ${dpct}%</span>`
            : `<button type="button" class="track-sync-btn" data-act="redownload">⬇️ 下载播放</button>`;
        } else if (t.kind === 'local') {
          const upct = st.uploadingIds.get(t.id);
          if (upct !== undefined) tagHtml = `<span class="track-kind">☁️ 同步 ${upct}%</span>`;
          else if (rh && t.cloudChunks > 0 && t.cloudRoomHash === rh) tagHtml = `<span class="track-kind">✅ 已云同步</span>`;
          else if (rh) tagHtml = `<button type="button" class="track-sync-btn" data-act="resync">☁️ 同步给TA</button>`;
          else tagHtml = `<span class="track-kind">本地</span>`;
        } else {
          tagHtml = `<span class="track-kind">${t.kind === 'link' ? '直链共享' : '内置'}</span>`;
        }

        return `
          <div class="track-row ${active ? 'playing' : ''}" data-tid="${t.id}">
            <button type="button" class="track-play-btn" data-act="play">${t.kind === 'remote_pending' ? '⬇' : (active ? '⏸' : '▶')}</button>
            <span class="track-name">${esc(t.name)}</span>
            ${tagHtml}
            <button type="button" class="track-del-btn" data-act="del" title="删除歌曲">🗑️</button>
          </div>
        `;
      }).join('');
      const restoreBtn = st.hiddenBuiltins.length
        ? `<button type="button" class="restore-builtin-btn" id="btnRestoreBuiltins">↺ 恢复已删除的内置八音盒</button>` : '';
      host.innerHTML = (rows || '<div class="wish-empty-hint">歌单空空的，点上方「+ 导入歌曲」吧~</div>') + restoreBtn;

      host.querySelectorAll('.track-row').forEach(row => {
        const tid = row.dataset.tid;
        row.querySelector('[data-act="play"]')?.addEventListener('click', () => {
          if (tid === st.currentTrackId && st.isMusicPlaying) togglePlayPause();
          else playTrackById(tid, false);
        });
        row.querySelector('[data-act="resync"]')?.addEventListener('click', () => {
          const trk = st.localTracks.find(x => x.id === tid);
          if (trk) uploadTrackToCloud(trk);
        });
        row.querySelector('[data-act="redownload"]')?.addEventListener('click', () => {
          const meta = st.remoteCatalog.find(x => x.id === tid);
          if (meta) downloadCloudTrack(meta, true);
        });
        row.querySelector('[data-act="del"]')?.addEventListener('click', () => deleteTrack(tid, false));
      });
      $('btnRestoreBuiltins')?.addEventListener('click', () => {
        st.hiddenBuiltins = [];
        saveCfg();
        if (!st.currentTrackId) st.currentTrackId = BUILTIN_MELODIES[0].id;
        syncMusicUI();
      });
    }

    const bar = $('audioFloatBar');
    if (bar) {
      const shouldShow = st.isMusicPlaying && !st.floatDismissed && st.activeTab !== 'viewCouple';
      bar.classList.toggle('show', shouldShow);
      if (shouldShow && $('audioFloatText')) $('audioFloatText').textContent = `🎵 ${cur ? cur.name : '音乐播放中'}`;
    }
  }

  function setupAutoPlayUnlock() {
    if (!st.autoPlay || !getCurrentTrack()) return;
    playTrackById(st.currentTrackId, true);
    const onFirstGesture = () => {
      if (st.autoPlay && st.waitingFirstGesture && !st.isMusicPlaying) playTrackById(st.currentTrackId, false);
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, true);
    window.addEventListener('touchstart', onFirstGesture, true);
  }

  async function applyRemoteEvent(evt) {
    if (!evt || !evt.type) return false;
    const p = evt.payload || {};
    if (evt.type === 'bgm_link_add' && p.url) { addSharedMusicLink(p.name, p.url, true, p.by); return true; }
    if (evt.type === 'bgm_link_del' && p.id) { st.sharedLinks = st.sharedLinks.filter(x => x.id !== p.id); saveCfg(); syncMusicUI(); return true; }
    if (evt.type === 'bgm_track_del' && p.id) { await deleteTrack(p.id, true); return true; }
    if (evt.type === 'bgm_chunked_add' && p.id && p.chunks) { downloadCloudTrack(p, false); return true; }
    if (evt.type === 'bgm_manifest_sync' && Array.isArray(p.list)) {
      for (const m of p.list) downloadCloudTrack(m, false);
      return true;
    }
    return false;
  }

  async function initAudioStudio() {
    await loadTracksFromDb();
    $('inpHomeMusicFiles')?.addEventListener('change', e => { addLocalFiles(e.target.files); e.target.value = ''; });
    $('btnHomePlayPause')?.addEventListener('click', togglePlayPause);
    $('btnHomeNextTrack')?.addEventListener('click', playNextTrack);
    $('btnTogglePlaylist')?.addEventListener('click', () => { $('homeMusicDrawer')?.classList.toggle('open'); });
    $('chkAutoPlay')?.addEventListener('change', e => { st.autoPlay = e.target.checked; saveCfg(); syncMusicUI(); });
    if ($('homeVolSlider')) {
      $('homeVolSlider').value = Math.round(st.musicVol * 100);
      $('homeVolSlider').addEventListener('input', e => { st.musicVol = Number(e.target.value) / 100; if (st.audioEl) st.audioEl.volume = st.musicVol; saveCfg(); });
    }
    if ($('audioSeekBar')) {
      $('audioSeekBar').addEventListener('pointerdown', () => { st.isSeeking = true; });
      $('audioSeekBar').addEventListener('pointerup', () => { st.isSeeking = false; });
      $('audioSeekBar').addEventListener('change', e => {
        st.isSeeking = false;
        if (st.audioEl && st.audioEl.duration) st.audioEl.currentTime = (Number(e.target.value) / 100) * st.audioEl.duration;
      });
    }
    $('btnAddMusicLink')?.addEventListener('click', () => {
      addSharedMusicLink($('inpMusicLinkName')?.value, $('inpMusicLinkUrl')?.value, false);
      if ($('inpMusicLinkName')) $('inpMusicLinkName').value = '';
      if ($('inpMusicLinkUrl')) $('inpMusicLinkUrl').value = '';
    });
    $('btnFloatStopAudio')?.addEventListener('click', pauseAudio);
    $('btnFloatCloseBar')?.addEventListener('click', () => { st.floatDismissed = true; syncMusicUI(); });

    syncMusicUI();
    setupAutoPlayUnlock();
  }

  window.BunnyAudio = {
    init: initAudioStudio,
    togglePlay: togglePlayPause,
    pause: pauseAudio,
    next: playNextTrack,
    getCurrentName: () => getCurrentTrack()?.name || '',
    setActiveTab: tabId => { st.activeTab = tabId; syncMusicUI(); },
    exportManifest,
    syncPendingLocalTracks,
    applyRemoteEvent,
  };
})();

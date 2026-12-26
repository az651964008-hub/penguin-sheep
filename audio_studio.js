(() => {
  'use strict';

  // ==================== 企鹅与小羊首页黑胶音乐盒 V10 ====================
  // 彻底修复：先拷贝 FileList 再清空 input、立即 ObjectURL 秒播、非阻塞 IndexedDB、双人自动分片同步（最高35MB）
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
  const MAX_SONG_MB = 35;

  function loadCfg() { try { return JSON.parse(localStorage.getItem(LS_MUSIC) || '{}'); } catch { return {}; } }
  function saveCfg() {
    try {
      localStorage.setItem(LS_MUSIC, JSON.stringify({
        autoPlay: st.autoPlay,
        musicVol: st.musicVol,
        activeId: st.currentTrackId,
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
    localTracks: [], // { id, name, mime, buffer, cloudChunks, cloudRoomHash, addedAt }
    remoteCatalog: [],
    uploadingIds: new Map(),
    downloadingIds: new Map(),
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
    lyrics: [], // [{ t: seconds, text: '...' }]
    lyricTrackId: '',
    currentLyricLine: '',
    lastSharedTrackName: '',
  };

  // ==================== 实时同步滚动歌词引擎（自动匹配 lrclib.net） ====================
  function parseLrc(lrcText) {
    const out = [];
    String(lrcText || '').split(/\r?\n/).forEach(line => {
      const m = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/);
      if (m) {
        const sec = Number(m[1]) * 60 + Number(m[2]);
        const txt = m[3].trim();
        if (txt) out.push({ t: sec, text: txt });
      }
    });
    return out.sort((a, b) => a.t - b.t);
  }

  async function loadLyricsForTrack(trk) {
    if (!trk || trk.kind === 'builtin') {
      st.lyrics = []; st.lyricTrackId = trk?.id || ''; st.currentLyricLine = '';
      return;
    }
    if (st.lyricTrackId === trk.id && st.lyrics.length) return;
    st.lyricTrackId = trk.id;
    st.lyrics = [];
    st.currentLyricLine = '';

    const cleanName = String(trk.name || '').replace(/\(.*?\)|\[.*?\]|（.*?）|【.*?】/g, ' ').replace(/[-_]+/g, ' ').trim();
    if (!cleanName) return;

    const cacheKey = 'ps_lrc_' + cleanName.toLowerCase().slice(0, 48);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        st.lyrics = JSON.parse(cached);
        if (st.lyrics.length) { st.currentLyricLine = st.lyrics[0].text; syncMusicUI(); return; }
      }
    } catch {}

    try {
      const res = await fetch('https://lrclib.net/api/search?q=' + encodeURIComponent(cleanName));
      if (!res.ok) return;
      const list = await res.json();
      const hit = Array.isArray(list) ? (list.find(x => x.syncedLyrics) || list[0]) : null;
      if (hit && hit.syncedLyrics) {
        const parsed = parseLrc(hit.syncedLyrics);
        if (parsed.length && st.lyricTrackId === trk.id) {
          st.lyrics = parsed;
          st.currentLyricLine = parsed[0].text;
          try { localStorage.setItem(cacheKey, JSON.stringify(parsed)); } catch {}
          syncMusicUI();
        }
      }
    } catch {}
  }

  function updateCurrentLyric(sec) {
    if (!st.lyrics.length) return;
    let line = st.lyrics[0].text;
    for (let i = 0; i < st.lyrics.length; i++) {
      if (sec >= st.lyrics[i].t - 0.15) line = st.lyrics[i].text;
      else break;
    }
    if (line !== st.currentLyricLine) {
      st.currentLyricLine = line;
      if ($('homeVinylSub') && !st.syncProgressText && st.isMusicPlaying) {
        $('homeVinylSub').textContent = `♪ ${line}`;
      }
      if ($('audioFloatText') && st.isMusicPlaying) {
        $('audioFloatText').textContent = `♪ ${line}`;
      }
    }
  }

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
      st.masterGain.gain.setValueAtTime(0.001, st.ctx.currentTime);
      st.masterGain.connect(st.ctx.destination);
    }
    if (st.ctx.state === 'suspended') st.ctx.resume().catch(() => {});
  }

  function fadeInMasterGain(duration = 1.2) {
    if (!st.ctx || !st.masterGain) return;
    const now = st.ctx.currentTime;
    try {
      st.masterGain.gain.cancelScheduledValues(now);
      st.masterGain.gain.setValueAtTime(0.001, now);
      st.masterGain.gain.linearRampToValueAtTime(1.0, now + duration);
    } catch {}
  }

  function fadeInAudioEl(el, targetVol, durationMs = 1100) {
    if (!el) return;
    clearInterval(st.fadeTimer);
    const startTs = performance.now();
    el.volume = 0.01;
    st.fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - startTs) / durationMs);
      el.volume = Math.max(0.01, Math.min(1, targetVol * k));
      if (k >= 1) { clearInterval(st.fadeTimer); st.fadeTimer = null; }
    }, 45);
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
      updateCurrentLyric(el.currentTime);
    });
    el.addEventListener('loadedmetadata', () => { if ($('audioDurTime')) $('audioDurTime').textContent = fmtSec(el.duration); });
    el.addEventListener('error', () => {
      const code = el.error ? el.error.code : 0;
      st.isMusicPlaying = false;
      syncMusicUI();
      const reasons = { 1: '加载中止', 2: '网络拉取失败', 3: '解码失败', 4: '不支持该音频格式，请选 MP3/M4A/WAV' };
      window.BunnyBridge?.toast('🎵 无法播放：' + (reasons[code] || '请换标准 MP3/M4A 歌曲'));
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
    fadeInMasterGain(1.3);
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
        id: t.id, name: t.name, kind: 'local', mime: t.mime, buffer: t.buffer, liveUrl: t.liveUrl || '',
        cloudChunks: t.cloudChunks || 0, cloudRoomHash: t.cloudRoomHash || '',
      })),
      ...pendingRemotes,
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
    if (trk.kind === 'remote_pending') { downloadCloudTrack(trk.meta, true); return; }

    st.currentTrackId = trk.id;
    if (!isAutoAttempt) st.floatDismissed = false;
    saveCfg();

    if (trk.kind === 'builtin') { await playBuiltinMelody(trk.melody); return; }

    stopBuiltinMelody();
    const el = ensureAudioEl();
    el.volume = st.musicVol;

    if (trk.liveUrl) {
      el.src = trk.liveUrl;
    } else if (trk.buffer && trk.buffer.byteLength > 0) {
      if (st.blobUrl) { URL.revokeObjectURL(st.blobUrl); st.blobUrl = null; }
      st.blobUrl = URL.createObjectURL(new Blob([trk.buffer], { type: trk.mime || 'audio/mpeg' }));
      el.src = st.blobUrl;
    } else {
      window.BunnyBridge?.toast('这首歌还在加载中，请稍候 1 秒再点播放~');
      return;
    }
    el.load();

    try {
      await el.play();
      fadeInAudioEl(el, st.musicVol, 1100);
      st.isMusicPlaying = true; st.waitingFirstGesture = false;
      loadLyricsForTrack(trk);
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: trk.name, artist: '企鹅与小羊 · 双城BGM' });
      // 同一首歌只发一次播放动态，不再重复刷屏
      if (!isAutoAttempt && st.lastSharedTrackName !== trk.name) {
        st.lastSharedTrackName = trk.name;
        window.BunnyBridge?.shareNowPlaying(trk.name);
      }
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
    try {
      const db = await openMusicDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      // 不把临时 liveUrl 存进 IndexedDB
      const copy = {
        id: item.id, name: item.name, mime: item.mime, buffer: item.buffer,
        cloudChunks: item.cloudChunks || 0, cloudRoomHash: item.cloudRoomHash || '', addedAt: item.addedAt || Date.now(),
      };
      tx.objectStore(STORE_NAME).put(copy);
      await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = rej; });
    } catch {}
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
    st.syncProgressText = `☁️ 正在同步《${item.name}》(${sizeMb}MB)：0%`;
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
        saveBufferTrack(item);
        st.uploadingIds.delete(item.id);
        st.syncProgressText = '';
        syncMusicUI();
        window.BunnyBridge?.publish('bgm_chunked_add', {
          id: item.id, name: item.name, mime: item.mime, chunks: info.totalChunks, size: info.totalBytes,
        });
        window.BunnyBridge?.publish('bgm_manifest_sync', { list: exportManifest() });
        window.BunnySync?.flushNow?.();
        window.BunnyBridge?.toast(`🎵 《${item.name}》已同步给 TA！`);
      }
    } catch {
      st.uploadingIds.delete(item.id);
      st.syncProgressText = '';
      syncMusicUI();
      window.BunnyBridge?.toast(`⚠️ 《${item.name}》同步中断，可点歌单里的「☁️ 同步给TA」重试`);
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
    st.syncProgressText = `⬇️ 正在接收 TA 的《${meta.name}》：0%`;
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
        window.BunnyBridge?.toast(`🎵 已收到 TA 同步的《${item.name}》！`);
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
    st.localTracks.filter(t => !t.cloudChunks || t.cloudRoomHash !== rh).forEach(t => uploadTrackToCloud(t));
    const manifest = exportManifest();
    if (manifest.length) {
      window.BunnyBridge?.publish('bgm_manifest_sync', { list: manifest });
      window.BunnySync?.flushNow?.();
    }
  }

  async function addLocalFiles(files) {
    if (!files || !files.length) return;
    // 确保歌单展开让用户立刻看见导入的歌曲
    $('homeMusicDrawer')?.classList.add('open');
    let firstPlayItem = null;

    for (const file of files) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (['ncm', 'qmc0', 'qmc3', 'qmcflac', 'mgg', 'kgm'].includes(ext)) {
        window.BunnyBridge?.toast(`❌ ${file.name} 是加密格式，请先转为标准 MP3`);
        continue;
      }
      if (file.size > MAX_SONG_MB * 1024 * 1024) {
        window.BunnyBridge?.toast(`文件 ${file.name} 超过 ${MAX_SONG_MB}MB，请压缩后导入`);
        continue;
      }

      // 1. 立即建立临时 ObjectURL，保持用户手势秒级起播 + 立刻上屏显示！
      const liveUrl = URL.createObjectURL(file);
      const item = {
        id: 'trk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, ''),
        mime: guessAudioMime(file.name, file.type),
        liveUrl,
        buffer: null,
        cloudChunks: 0,
        cloudRoomHash: '',
        addedAt: Date.now(),
      };
      st.localTracks.unshift(item);
      if (!firstPlayItem) firstPlayItem = item;
      syncMusicUI();

      // 2. 立即开始播放第一首（不等磁盘和网络）
      if (item === firstPlayItem) {
        playTrackById(item.id, false);
      }

      // 3. 后台读取字节 -> 非阻塞存 IndexedDB -> 自动分片同步给对方
      file.arrayBuffer().then(buf => {
        item.buffer = buf;
        saveBufferTrack(item);
        if (curRoomHash()) uploadTrackToCloud(item);
        else window.BunnyBridge?.toast(`🎵 《${item.name}》已导入播放（配对房间后自动同步给 TA）`);
      }).catch(() => {
        window.BunnyBridge?.toast(`⚠️ 读取《${item.name}》失败，请重试`);
      });
    }
  }

  async function deleteTrack(id, fromRemote = false) {
    if (st.currentTrackId === id) pauseAudio();
    st.remoteCatalog = st.remoteCatalog.filter(x => x.id !== id);

    if (id.startsWith('builtin_')) {
      if (!st.hiddenBuiltins.includes(id)) st.hiddenBuiltins.push(id);
      saveCfg();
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
    if (!fromRemote) window.BunnyBridge?.toast('🗑️ 已删除该歌曲');
  }

  function syncMusicUI() {
    const cur = getCurrentTrack();
    const rh = curRoomHash();
    if ($('homeVinylTitle')) $('homeVinylTitle').textContent = cur ? cur.name : '歌单为空 · 点 🎶 导入歌曲';
    if ($('homeVinylSub')) {
      if (st.syncProgressText) $('homeVinylSub').textContent = st.syncProgressText;
      else if (st.isMusicPlaying) {
        if (st.currentLyricLine) $('homeVinylSub').textContent = `♪ ${st.currentLyricLine}`;
        else $('homeVinylSub').textContent = cur && cur.kind === 'builtin' ? '♪ 温柔八音盒旋律流淌中...' : '♪ 正在匹配同步歌词...';
      } else if (st.waitingFirstGesture) $('homeVinylSub').textContent = '✨ 轻点屏幕或点 ▶ 自动播放';
      else $('homeVinylSub').textContent = cur ? '已暂停 · 点 ▶ 继续听歌' : '点右侧 🎶 导入你们喜欢的歌';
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
          else if (rh && t.cloudChunks > 0 && t.cloudRoomHash === rh) tagHtml = `<span class="track-kind">✅ 已同步</span>`;
          else if (rh) tagHtml = `<button type="button" class="track-sync-btn" data-act="resync">☁️ 同步给TA</button>`;
          else tagHtml = `<span class="track-kind">本地</span>`;
        } else {
          tagHtml = `<span class="track-kind">内置</span>`;
        }

        return `
          <div class="track-row ${active ? 'playing' : ''}" data-tid="${t.id}">
            <button type="button" class="track-play-btn" data-act="play">${t.kind === 'remote_pending' ? '⬇' : (active ? '⏸' : '▶')}</button>
            <span class="track-name">${esc(t.name)}</span>
            ${tagHtml}
            <button type="button" class="track-del-btn" data-act="del" title="删除">🗑️</button>
          </div>
        `;
      }).join('');
      const restoreBtn = st.hiddenBuiltins.length
        ? `<button type="button" class="restore-builtin-btn" id="btnRestoreBuiltins">↺ 恢复内置八音盒</button>` : '';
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
      const shouldShow = st.isMusicPlaying && !st.floatDismissed && st.activeTab !== 'viewCouple' && st.activeTab !== 'viewAi';
      bar.classList.toggle('show', shouldShow);
      document.body.classList.toggle('has-audio-float', shouldShow);
      if (shouldShow && $('audioFloatText')) $('audioFloatText').textContent = `🎵 ${cur ? cur.name : '音乐播放中'}`;
    }
  }

  function setupAutoPlayUnlock() {
    if (!st.autoPlay || !getCurrentTrack()) return;
    // P2-8 静默待机：不在页面首次加载时强行创建 AudioContext 触发浏览器警告，改为首次轻触或微信桥接就绪时柔和淡入播放
    st.waitingFirstGesture = true;
    syncMusicUI();
    const onFirstGesture = () => {
      if (st.autoPlay && st.waitingFirstGesture && !st.isMusicPlaying) playTrackById(st.currentTrackId, false);
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      document.removeEventListener('WeixinJSBridgeReady', onFirstGesture, false);
    };
    window.addEventListener('pointerdown', onFirstGesture, true);
    window.addEventListener('touchstart', onFirstGesture, true);
    document.addEventListener('WeixinJSBridgeReady', onFirstGesture, false);
  }

  async function applyRemoteEvent(evt) {
    if (!evt || !evt.type) return false;
    const p = evt.payload || {};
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
    // 关键修复：必须先把 live FileList 拷贝成普通 Array，再清空 e.target.value！
    $('inpHomeMusicFiles')?.addEventListener('change', e => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (files.length) addLocalFiles(files);
    });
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

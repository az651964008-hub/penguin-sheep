(() => {
  'use strict';

  // ==================== 企鹅与小羊首页黑胶音乐盒（V4纯净版：已移除白噪音，专注歌曲播放与自动播） ====================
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

  function loadCfg() {
    try { return JSON.parse(localStorage.getItem(LS_MUSIC) || '{}'); } catch { return {}; }
  }
  function saveCfg() {
    try {
      localStorage.setItem(LS_MUSIC, JSON.stringify({
        autoPlay: st.autoPlay,
        musicVol: st.musicVol,
        activeId: st.currentTrackId,
        sharedLinks: st.sharedLinks,
      }));
    } catch {}
  }

  const saved = loadCfg();
  const st = {
    ctx: null,
    masterGain: null,
    audioEl: null,
    blobUrl: null,
    localTracks: [],
    sharedLinks: Array.isArray(saved.sharedLinks) ? saved.sharedLinks : [],
    currentTrackId: saved.activeId || 'builtin_lullaby',
    isMusicPlaying: false,
    autoPlay: saved.autoPlay !== false,
    musicVol: typeof saved.musicVol === 'number' ? saved.musicVol : 0.78,
    melodyTimer: null,
    melodyStep: 0,
    waitingFirstGesture: false,
    isSeeking: false,
  };

  const $ = id => document.getElementById(id);
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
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

    el.addEventListener('playing', () => {
      st.isMusicPlaying = true;
      st.waitingFirstGesture = false;
      syncMusicUI();
    });
    el.addEventListener('pause', () => {
      if (!st.melodyTimer) {
        st.isMusicPlaying = false;
        syncMusicUI();
      }
    });
    el.addEventListener('timeupdate', () => {
      if (st.isSeeking || !el.duration) return;
      if ($('audioCurTime')) $('audioCurTime').textContent = fmtSec(el.currentTime);
      if ($('audioDurTime')) $('audioDurTime').textContent = fmtSec(el.duration);
      if ($('audioSeekBar')) $('audioSeekBar').value = Math.round((el.currentTime / el.duration) * 100);
    });
    el.addEventListener('loadedmetadata', () => {
      if ($('audioDurTime')) $('audioDurTime').textContent = fmtSec(el.duration);
    });
    el.addEventListener('error', () => {
      const code = el.error ? el.error.code : 0;
      st.isMusicPlaying = false;
      syncMusicUI();
      const reasons = {
        1: '加载被中止',
        2: '网络中断导致音频拉取失败',
        3: '音频解码失败（可能是不支持的加密格式）',
        4: '该音频格式不受当前浏览器支持，请使用标准 MP3 / M4A / WAV',
      };
      if (window.BunnyBridge) window.BunnyBridge.toast('🎵 无法播放：' + (reasons[code] || '请换标准 MP3/M4A 音频'));
    });

    document.body.appendChild(el);
    st.audioEl = el;
    return el;
  }

  function stopBuiltinMelody() {
    if (st.melodyTimer) {
      clearInterval(st.melodyTimer);
      st.melodyTimer = null;
    }
  }

  async function playBuiltinMelody(melody) {
    stopBuiltinMelody();
    if (st.audioEl) st.audioEl.pause();
    ensureAudioCtx();
    try { await st.ctx.resume(); } catch {}

    if (st.ctx.state !== 'running') {
      st.isMusicPlaying = false;
      st.waitingFirstGesture = true;
      syncMusicUI();
      return;
    }

    const intervalMs = Math.round((60 / melody.bpm) * 1000);
    st.melodyStep = 0;

    const triggerNote = () => {
      if (!st.ctx || st.ctx.state !== 'running') return;
      const freq = melody.notes[st.melodyStep % melody.notes.length];
      st.melodyStep++;
      const now = st.ctx.currentTime;
      const osc = st.ctx.createOscillator();
      const osc2 = st.ctx.createOscillator();
      const gain = st.ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle'; osc2.frequency.setValueAtTime(freq * 2, now);
      const g2 = st.ctx.createGain(); g2.gain.value = 0.08;
      osc2.connect(g2); g2.connect(gain); osc.connect(gain); gain.connect(st.masterGain);

      const peak = 0.16 * st.musicVol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.start(now); osc2.start(now);
      osc.stop(now + 1.5); osc2.stop(now + 1.5);
    };

    st.isMusicPlaying = true;
    st.waitingFirstGesture = false;
    if ($('audioCurTime')) $('audioCurTime').textContent = 'LIVE';
    if ($('audioDurTime')) $('audioDurTime').textContent = '∞';
    if ($('audioSeekBar')) $('audioSeekBar').value = 50;
    triggerNote();
    st.melodyTimer = setInterval(triggerNote, intervalMs);
    syncMusicUI();
  }

  function getAllTracks() {
    return [
      ...st.localTracks.map(t => ({ id: t.id, name: t.name, kind: 'local', mime: t.mime, buffer: t.buffer })),
      ...st.sharedLinks.map(t => ({ id: t.id, name: t.name, kind: 'link', url: t.url, by: t.by })),
      ...BUILTIN_MELODIES.map(m => ({ id: m.id, name: m.name, kind: 'builtin', melody: m })),
    ];
  }

  function getCurrentTrack() {
    const all = getAllTracks();
    return all.find(t => t.id === st.currentTrackId) || all[0];
  }

  async function playTrackById(id, isAutoAttempt = false) {
    const all = getAllTracks();
    const trk = all.find(t => t.id === id) || all[0];
    if (!trk) return;

    st.currentTrackId = trk.id;
    saveCfg();

    if (trk.kind === 'builtin') {
      await playBuiltinMelody(trk.melody);
      return;
    }

    stopBuiltinMelody();
    const el = ensureAudioEl();
    el.volume = st.musicVol;

    if (trk.kind === 'local') {
      if (!trk.buffer || !(trk.buffer.byteLength > 0)) {
        if (window.BunnyBridge) window.BunnyBridge.toast('这首歌缓存为空，请重新导入一次~');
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
      st.isMusicPlaying = true;
      st.waitingFirstGesture = false;
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: trk.name, artist: '企鹅与小羊 · 双城BGM' });
      }
      if (!isAutoAttempt && window.BunnyBridge) {
        window.BunnyBridge.shareNowPlaying(trk.name);
      }
    } catch (err) {
      st.isMusicPlaying = false;
      if (err && err.name === 'NotAllowedError') st.waitingFirstGesture = true;
      else if (!isAutoAttempt && window.BunnyBridge) window.BunnyBridge.toast('请使用标准 MP3/M4A/WAV 格式（非网易云.ncm/QQ.qmc）');
    }
    syncMusicUI();
  }

  function togglePlayPause() {
    if (st.isMusicPlaying) {
      stopBuiltinMelody();
      if (st.audioEl) st.audioEl.pause();
      st.isMusicPlaying = false;
      st.waitingFirstGesture = false;
      syncMusicUI();
    } else {
      playTrackById(st.currentTrackId, false);
    }
  }

  function pauseAudio() {
    stopBuiltinMelody();
    if (st.audioEl) st.audioEl.pause();
    st.isMusicPlaying = false;
    st.waitingFirstGesture = false;
    syncMusicUI();
  }

  function playNextTrack() {
    const all = getAllTracks();
    if (!all.length) return;
    const idx = all.findIndex(t => t.id === st.currentTrackId);
    playTrackById(all[(idx + 1) % all.length].id, false);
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
      st.localTracks = await new Promise((res, rej) => {
        req.onsuccess = () => res(req.result || []);
        req.onerror = () => rej(req.error);
      });
    } catch { st.localTracks = []; }
    syncMusicUI();
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  function base64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function addLocalFiles(fileList) {
    if (!fileList || !fileList.length) return;
    let lastAdded = null, added = 0;

    for (const file of Array.from(fileList)) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (['ncm', 'qmc0', 'qmc3', 'qmcflac', 'mgg', 'kgm'].includes(ext)) {
        if (window.BunnyBridge) window.BunnyBridge.toast(`❌ ${file.name} 是加密音乐格式，请先转为标准 MP3 再导入`);
        continue;
      }
      if (file.size > 40 * 1024 * 1024) {
        if (window.BunnyBridge) window.BunnyBridge.toast(`文件 ${file.name} 超过 40MB，已跳过`);
        continue;
      }
      const buffer = await file.arrayBuffer();
      const item = {
        id: 'trk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, ''),
        mime: guessAudioMime(file.name, file.type),
        buffer,
        addedAt: Date.now(),
      };
      st.localTracks.unshift(item);
      lastAdded = item;
      added++;
      saveBufferTrack(item).catch(() => {});
    }

    if (lastAdded) {
      await playTrackById(lastAdded.id, false);
      if (lastAdded.buffer.byteLength <= 3 * 1024 * 1024 && window.BunnyBridge) {
        try {
          window.BunnyBridge.publish('bgm_file_sync', {
            id: lastAdded.id, name: lastAdded.name, mime: lastAdded.mime,
            b64: arrayBufferToBase64(lastAdded.buffer),
          });
          window.BunnyBridge.toast(`🎵 已导入并同步给 TA，以后谁登录都会自动播放！`);
          return;
        } catch {}
      }
      if (window.BunnyBridge) window.BunnyBridge.toast(`🎵 已导入 ${added} 首歌并开始播放！（>3MB 仅存本机，大歌请贴音频直链双人共享）`);
    }
  }

  function addSharedMusicLink(name, url, fromRemote = false, by = '') {
    const cleanUrl = (url || '').trim();
    if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
      if (!fromRemote && window.BunnyBridge) window.BunnyBridge.toast('请输入 http:// 或 https:// 开头的音频直链');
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
    saveCfg();
    syncMusicUI();

    if (!fromRemote) {
      playTrackById(item.id, false);
      if (window.BunnyBridge) {
        window.BunnyBridge.publish('bgm_link_add', item);
        window.BunnyBridge.toast('🎶 共享歌曲已同步给 TA，TA 打开首页也会自动播放！');
      }
    } else if (st.autoPlay) {
      playTrackById(item.id, true);
    }
  }

  async function deleteTrack(id) {
    if (st.currentTrackId === id) {
      pauseAudio();
      st.currentTrackId = 'builtin_lullaby';
    }
    if (id.startsWith('lnk_')) {
      st.sharedLinks = st.sharedLinks.filter(x => x.id !== id);
      saveCfg();
      if (window.BunnyBridge) window.BunnyBridge.publish('bgm_link_del', { id });
    } else if (id.startsWith('trk_')) {
      st.localTracks = st.localTracks.filter(x => x.id !== id);
      try {
        const db = await openMusicDb();
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
      } catch {}
    }
    syncMusicUI();
  }

  function syncMusicUI() {
    const cur = getCurrentTrack();
    if ($('homeVinylTitle')) $('homeVinylTitle').textContent = cur ? cur.name : '点🎶导入歌曲';
    if ($('homeVinylSub')) {
      if (st.isMusicPlaying) {
        $('homeVinylSub').textContent = cur && cur.kind === 'link' ? '💕 双人共享 BGM 播放中' : '🎵 正在温柔循环播放...';
      } else if (st.waitingFirstGesture) {
        $('homeVinylSub').textContent = '✨ 轻点屏幕任意处或点 ▶ 立即自动播';
      } else {
        $('homeVinylSub').textContent = st.autoPlay ? '已开启谁登都自动播 · 点 ▶ 播放' : '已暂停';
      }
    }
    if ($('btnHomePlayPause')) $('btnHomePlayPause').textContent = st.isMusicPlaying ? '⏸' : '▶';
    if ($('homeVinylDisc')) $('homeVinylDisc').classList.toggle('spinning', st.isMusicPlaying);
    if ($('chkAutoPlay')) $('chkAutoPlay').checked = st.autoPlay;

    const host = $('homeTrackList');
    if (host) {
      const all = getAllTracks();
      host.innerHTML = all.map(t => {
        const active = t.id === st.currentTrackId && st.isMusicPlaying;
        const tag = t.kind === 'local' ? '已导入' : (t.kind === 'link' ? '双人共享' : '内置');
        return `
          <div class="track-row ${active ? 'playing' : ''}" data-tid="${t.id}">
            <button type="button" class="track-play-btn" data-act="play">${active ? '⏸' : '▶'}</button>
            <span class="track-name">${esc(t.name)}</span>
            <span class="track-kind">${tag}</span>
            ${t.kind !== 'builtin' ? '<button type="button" class="wish-del" data-act="del" title="删除">✕</button>' : ''}
          </div>
        `;
      }).join('');
      host.querySelectorAll('.track-row').forEach(row => {
        const tid = row.dataset.tid;
        row.querySelector('[data-act="play"]').addEventListener('click', () => {
          if (tid === st.currentTrackId && st.isMusicPlaying) togglePlayPause();
          else playTrackById(tid, false);
        });
        const delBtn = row.querySelector('[data-act="del"]');
        if (delBtn) delBtn.addEventListener('click', () => deleteTrack(tid));
      });
    }

    const bar = $('audioFloatBar');
    if (bar) {
      bar.classList.toggle('show', st.isMusicPlaying);
      if (st.isMusicPlaying && $('audioFloatText')) {
        $('audioFloatText').textContent = `🎵 ${cur ? cur.name : '音乐播放中'}`;
      }
    }
  }

  function setupAutoPlayUnlock() {
    if (!st.autoPlay) return;
    playTrackById(st.currentTrackId, true);
    const onFirstGesture = () => {
      if (st.autoPlay && st.waitingFirstGesture && !st.isMusicPlaying) {
        playTrackById(st.currentTrackId, false);
      }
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
    if (evt.type === 'bgm_file_sync' && p.id && p.b64) {
      if (!st.localTracks.some(x => x.id === p.id)) {
        try {
          const item = { id: p.id, name: p.name || 'TA分享的歌 💕', mime: p.mime || 'audio/mpeg', buffer: base64ToArrayBuffer(p.b64), addedAt: Date.now() };
          await saveBufferTrack(item);
          st.localTracks.unshift(item);
          st.currentTrackId = item.id;
          saveCfg(); syncMusicUI();
          if (st.autoPlay) playTrackById(item.id, true);
          if (window.BunnyBridge) window.BunnyBridge.toast(`🎵 TA 导入了《${item.name}》，已同步到你的首页音乐盒！`);
        } catch {}
      }
      return true;
    }
    return false;
  }

  async function initAudioStudio() {
    await loadTracksFromDb();
    if ($('inpHomeMusicFiles')) $('inpHomeMusicFiles').addEventListener('change', e => { addLocalFiles(e.target.files); e.target.value = ''; });
    if ($('btnHomePlayPause')) $('btnHomePlayPause').addEventListener('click', togglePlayPause);
    if ($('btnHomeNextTrack')) $('btnHomeNextTrack').addEventListener('click', playNextTrack);
    if ($('btnTogglePlaylist')) $('btnTogglePlaylist').addEventListener('click', () => { $('homeMusicDrawer')?.classList.toggle('open'); });
    if ($('chkAutoPlay')) $('chkAutoPlay').addEventListener('change', e => { st.autoPlay = e.target.checked; saveCfg(); syncMusicUI(); });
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
    if ($('btnAddMusicLink')) {
      $('btnAddMusicLink').addEventListener('click', () => {
        addSharedMusicLink($('inpMusicLinkName')?.value, $('inpMusicLinkUrl')?.value, false);
        if ($('inpMusicLinkName')) $('inpMusicLinkName').value = '';
        if ($('inpMusicLinkUrl')) $('inpMusicLinkUrl').value = '';
      });
    }
    if ($('btnFloatStopAudio')) $('btnFloatStopAudio').addEventListener('click', pauseAudio);

    syncMusicUI();
    setupAutoPlayUnlock();
  }

  window.BunnyAudio = {
    init: initAudioStudio,
    togglePlay: togglePlayPause,
    pause: pauseAudio,
    next: playNextTrack,
    getCurrentName: () => getCurrentTrack()?.name || '',
    applyRemoteEvent,
  };
})();

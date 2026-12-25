(() => {
  'use strict';

  // ==================== 🏰 企鹅与小羊 · 真 3D 宏伟大平层别墅 V12 (Three.js) ====================
  // 大升级：
  // 1. 空间扩大至 16 x 7.4 x 14 宽奢大平层，三面内向单面剔除墙体（从外看绝不挡视线，走进屋内360°环绕）
  // 2. 拍照上传室内图 → 自动「5面透视立体拆解」(左墙/主墙/右墙/天花/地板) 告别双墙重复 2D 贴图！
  // 3. 内置「🛋️ 一键精装现代3D大客厅」（真3D奶油沙发/壁挂大电视/大理石茶几/黑框拱门/绿植/落地灯），全可移动删除
  // 4. 新增「🚶 走进屋内 / 🏰 全景」视角切换 + 横屏3D沉浸 + 彻底消除同步重绘抽搐

  const LS_HOME_3D = 'penguin_sheep_home3d_v12';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;
  const IMG_DB = 'penguin_sheep_3dimgs_v1';
  const IMG_STORE = 'imgs';
  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';

  const ROOM_W = 16, ROOM_H = 7.4, ROOM_D = 14;

  // 现代奶油大平层 3D 精装预设部件（与用户喜欢的现代奶油风大客厅一致，全部真 3D 可拖拽/删除）
  function makeModernLivingItems() {
    return [
      {
        id: 'furn_sofa', kind: 'ai3d', name: '奶油大沙发', x: 3.6, y: 0, z: 0.6, scale: 1.15, rotY: -Math.PI / 2,
        parts: [
          { shape: 'box', pos: [0, 0.35, 0], size: [4.2, 0.55, 1.45], color: '#f7f1e8' },
          { shape: 'box', pos: [0, 0.95, -0.58], size: [4.2, 0.95, 0.32], color: '#efe6d8' },
          { shape: 'box', pos: [-2.0, 0.65, 0], size: [0.28, 0.72, 1.45], color: '#efe6d8' },
          { shape: 'box', pos: [2.0, 0.65, 0], size: [0.28, 0.72, 1.45], color: '#efe6d8' },
          { shape: 'box', pos: [-1.45, 0.35, 1.15], size: [1.3, 0.55, 1.1], color: '#f7f1e8' },
          { shape: 'sphere', pos: [-1.2, 0.86, -0.22], size: [0.55, 0.45, 0.25], color: '#fbcfe8' },
          { shape: 'sphere', pos: [1.1, 0.86, -0.22], size: [0.55, 0.45, 0.25], color: '#bae6fd' },
        ],
      },
      {
        id: 'furn_table', kind: 'ai3d', name: '大理石茶几', x: 0.4, y: 0, z: 0.8, scale: 1.05, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.48, 0], size: [1.8, 0.1, 1.8], color: '#fffdfa', glossy: true },
          { shape: 'cylinder', pos: [0, 0.24, 0], size: [0.75, 0.46, 0.75], color: '#d6c3b0' },
          { shape: 'cylinder', pos: [0.35, 0.62, 0.1], size: [0.24, 0.22, 0.24], color: '#fef08a' },
          { shape: 'sphere', pos: [-0.35, 0.64, -0.15], size: [0.28, 0.24, 0.28], color: '#fda4af' },
        ],
      },
      {
        id: 'furn_tv', kind: 'ai3d', name: '巨幕电视柜', x: -7.1, y: 0, z: 0.6, scale: 1.1, rotY: Math.PI / 2,
        parts: [
          { shape: 'box', pos: [0, 0.36, 0], size: [4.4, 0.48, 0.72], color: '#f5efe6' },
          { shape: 'box', pos: [0, 2.35, -0.22], size: [3.6, 2.05, 0.1], color: '#111827', glossy: true },
          { shape: 'box', pos: [0, 2.35, -0.15], size: [3.42, 1.88, 0.04], color: '#1e293b', emissive: '#1e3a5f' },
        ],
      },
      {
        id: 'furn_arch', kind: 'ai3d', name: '黑框拱形玻璃门', x: 2.2, y: 0, z: -5.8, scale: 1.1, rotY: 0,
        parts: [
          { shape: 'box', pos: [-1.1, 2.1, 0], size: [0.1, 4.2, 0.12], color: '#1f2937', metal: true },
          { shape: 'box', pos: [1.1, 2.1, 0], size: [0.1, 4.2, 0.12], color: '#1f2937', metal: true },
          { shape: 'box', pos: [0, 2.1, 0], size: [0.06, 4.2, 0.08], color: '#1f2937', metal: true },
          { shape: 'box', pos: [0, 1.2, 0], size: [2.2, 0.06, 0.08], color: '#1f2937', metal: true },
          { shape: 'box', pos: [0, 2.5, 0], size: [2.2, 0.06, 0.08], color: '#1f2937', metal: true },
          { shape: 'torus', pos: [0, 4.15, 0], size: [2.4, 0.35, 0.35], color: '#1f2937', metal: true },
        ],
      },
      {
        id: 'furn_lamp', kind: 'ai3d', name: '轻奢暖光落地灯', x: 5.8, y: 0, z: -3.2, scale: 1.05, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.06, 0], size: [0.65, 0.12, 0.65], color: '#d4a373', metal: true },
          { shape: 'cylinder', pos: [0, 1.65, 0], size: [0.07, 3.2, 0.07], color: '#d4a373', metal: true },
          { shape: 'sphere', pos: [0, 3.35, 0], size: [0.75, 0.72, 0.75], color: '#fef3c7', emissive: '#fde68a' },
        ],
      },
      {
        id: 'furn_plant', kind: 'ai3d', name: '琴叶榕大绿植', x: -5.6, y: 0, z: -4.6, scale: 1.15, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.42, 0], size: [0.78, 0.84, 0.62], color: '#f3e8dc' },
          { shape: 'cylinder', pos: [0, 1.35, 0], size: [0.12, 1.6, 0.12], color: '#8b5e3c' },
          { shape: 'sphere', pos: [0, 2.35, 0], size: [1.1, 0.95, 1.1], color: '#4ade80' },
          { shape: 'sphere', pos: [-0.45, 1.95, 0.3], size: [0.78, 0.7, 0.78], color: '#22c55e' },
          { shape: 'sphere', pos: [0.48, 2.05, -0.22], size: [0.82, 0.72, 0.82], color: '#16a34a' },
        ],
      },
    ];
  }

  function makeDefaultRoom(name = '我们的 3D 奶油大平层', id = 'rm3d_main') {
    return {
      id,
      name,
      bg: {
        mode: 'villa', // 'villa' | 'photo_room'
        wallColor: '#f7f1e8',
        floorColor: '#dcc4a6',
        ambientTint: '#fff2dc',
        showWindow: true,
        backImgId: '',
        leftImgId: '',
        rightImgId: '',
        floorImgId: '',
        ceilImgId: '',
        isSplit5: false,
      },
      items: [
        { id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.6, y: 0, z: 3.1, scale: 1.15, rotY: 0.32 },
        { id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.5, y: 0, z: 3.1, scale: 1.15, rotY: -0.32 },
        ...makeModernLivingItems(),
      ],
      updatedAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(LS_HOME_3D);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Array.isArray(p.rooms) && p.rooms.length) return p;
      }
    } catch {}
    return {
      activeRoomId: 'rm3d_main',
      rooms: [makeDefaultRoom()],
      logs: [{ id: 'lg_3d_v12', text: '🏰 宽奢 3D 奶油大平层已落成！支持 360° 环绕、走进屋内漫游与拍照立体建房~', ts: Date.now() }],
      updatedAt: Date.now(),
    };
  }

  let st = loadState();
  let editMode = false;
  let insideView = false; // false = 全景大平层 | true = 走进屋内第一视角
  let selectedId = null;
  let isGenerating = false;
  let lastSceneSig = '';

  const imgCache = new Map();
  const imgFetching = new Set();

  const gfx = {
    ready: false,
    renderer: null,
    scene: null,
    camera: null,
    roomGroup: null,
    itemGroup: null,
    animId: 0,
    clock: null,
    theta: 0.56,
    phi: 1.10,
    radius: 21.5,
    target: { x: 0, y: 2.3, z: 0 },
    penguinMesh: null,
    sheepMesh: null,
    spinMeshes: [],
    rainPoints: null,
    itemMeshes: new Map(),
    floorPlane: null,
    raycaster: null,
  };

  const $ = id => document.getElementById(id);
  const save = () => { st.updatedAt = Date.now(); try { localStorage.setItem(LS_HOME_3D, JSON.stringify(st)); } catch {} };
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const bridge = () => window.BunnyBridge || null;
  const uid = (p = 'i3_') => p + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const getRoom = () => st.rooms.find(r => r.id === st.activeRoomId) || st.rooms[0];

  // ==================== AI 每日 10 次额度 ====================
  function loadAiQuota() {
    const today = todayStr();
    try { const q = JSON.parse(localStorage.getItem(LS_HOME_AI_QUOTA) || '{}'); if (q && q.date === today) return { date: today, count: Number(q.count) || 0 }; } catch {}
    return { date: today, count: 0 };
  }
  function saveAiQuota(q) { try { localStorage.setItem(LS_HOME_AI_QUOTA, JSON.stringify(q)); } catch {} }
  function getHomeAiRemaining() { return Math.max(0, HOME_AI_DAILY_LIMIT - loadAiQuota().count); }
  function consumeHomeAiQuota() {
    const q = loadAiQuota(); if (q.count >= HOME_AI_DAILY_LIMIT) return false;
    q.count++; saveAiQuota(q); renderAiQuotaBadge(); return true;
  }
  function refundHomeAiQuota() {
    const q = loadAiQuota(); if (q.count > 0) { q.count--; saveAiQuota(q); } renderAiQuotaBadge();
  }
  function renderAiQuotaBadge() {
    const rem = getHomeAiRemaining();
    if ($('homeAiQuotaBadge')) $('homeAiQuotaBadge').textContent = `今日剩余 ${rem}/${HOME_AI_DAILY_LIMIT} 次`;
    if ($('btnHomeAiTab')) $('btnHomeAiTab').textContent = `✨ AI造3D(${rem})`;
  }

  function addLog(text) {
    st.logs.unshift({ id: uid('lg_'), text, ts: Date.now() });
    st.logs = st.logs.slice(0, 20);
  }
  function syncHome() {
    const r = getRoom(); if (r) r.updatedAt = Date.now();
    save();
    if (bridge()) bridge().publish('home_3d_sync', { snapshot: st });
  }

  // ==================== 图片缓存 IndexedDB + KVDB 同步 ====================
  function openImgDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IMG_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IMG_STORE)) db.createObjectStore(IMG_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function saveImgLocal(id, dataUrl) {
    imgCache.set(id, dataUrl);
    try {
      const db = await openImgDb();
      const tx = db.transaction(IMG_STORE, 'readwrite');
      tx.objectStore(IMG_STORE).put({ id, dataUrl });
    } catch {}
  }
  async function loadAllImgsLocal() {
    try {
      const db = await openImgDb();
      const tx = db.transaction(IMG_STORE, 'readonly');
      const req = tx.objectStore(IMG_STORE).getAll();
      const list = await new Promise((res, rej) => { req.onsuccess = () => res(req.result || []); req.onerror = () => rej(req.error); });
      list.forEach(it => { if (it.id && it.dataUrl) imgCache.set(it.id, it.dataUrl); });
    } catch {}
  }
  async function ensureImgLoaded(imgId) {
    if (!imgId) return null;
    if (imgCache.has(imgId)) return imgCache.get(imgId);
    if (imgFetching.has(imgId) || !window.BunnySync?.getJsonBlob) return null;
    imgFetching.add(imgId);
    try {
      const rec = await window.BunnySync.getJsonBlob('h3d_' + imgId);
      if (rec && rec.dataUrl) {
        await saveImgLocal(imgId, rec.dataUrl);
        rebuildScene(true);
        return rec.dataUrl;
      }
    } catch {} finally { imgFetching.delete(imgId); }
    return null;
  }
  async function storeAndSyncImage(dataUrl) {
    const id = uid('img_');
    await saveImgLocal(id, dataUrl);
    if (window.BunnySync?.isConnected?.()) window.BunnySync.putJsonBlob('h3d_' + id, { id, dataUrl }).catch(() => {});
    return id;
  }

  function processPhotoFile(file, maxEdge = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
        try {
          const sample = ctx.getImageData(0, 0, w, h).data;
          const step = Math.max(4, Math.floor((w * h) / 200)) * 4;
          for (let i = 0; i < sample.length; i += step) {
            rSum += sample[i]; gSum += sample[i + 1]; bSum += sample[i + 2]; cnt++;
          }
        } catch {}
        const avgHex = cnt
          ? '#' + [rSum / cnt, gSum / cnt, bSum / cnt].map(v => Math.min(255, Math.max(85, Math.round(v * 0.6 + 100))).toString(16).padStart(2, '0')).join('')
          : '#fff3e0';
        resolve({ dataUrl: c.toDataURL('image/jpeg', quality), aspect: w / h, ambientHex: avgHex });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  // ==================== 核心算法：单张室内透视图 → 5 面 3D 立体房间内景投影（告别重复 2D 贴图！） ====================
  function makeSubCropTexture(dataUrl, sxPct, syPct, swPct, shPct, flipX = false) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const cw = 768, ch = 512;
      c.width = cw; c.height = ch;
      const ctx = c.getContext('2d');
      const sx = Math.round(img.width * sxPct);
      const sy = Math.round(img.height * syPct);
      const sw = Math.max(1, Math.round(img.width * swPct));
      const sh = Math.max(1, Math.round(img.height * shPct));
      if (flipX) { ctx.translate(cw, 0); ctx.scale(-1, 1); }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      tex.image = c;
      tex.needsUpdate = true;
    };
    img.src = dataUrl;
    return tex;
  }

  function textureFromDataUrl(dataUrl) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = () => { tex.image = img; tex.needsUpdate = true; };
    img.src = dataUrl;
    return tex;
  }

  function makeWoodFloorTexture(baseHex = '#dcc4a6') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
    const rows = 10, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,55,30,0.04)';
      ctx.fillRect(0, r * rh, 512, rh);
      ctx.strokeStyle = 'rgba(110,72,42,0.18)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(512, r * rh); ctx.stroke();
      const off = (r % 2) * 128;
      for (let x = off; x < 512; x += 256) {
        ctx.beginPath(); ctx.moveTo(x, r * rh); ctx.lineTo(x, (r + 1) * rh); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function makeSkyTexture(wb) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    if (wb.isDay === 0) { g.addColorStop(0, '#0b1026'); g.addColorStop(0.55, '#1e1b4b'); g.addColorStop(1, '#4c1d95'); }
    else if (wb.sunsetHigh) { g.addColorStop(0, '#be123c'); g.addColorStop(0.45, '#fb7185'); g.addColorStop(1, '#fde68a'); }
    else if (wb.isRain) { g.addColorStop(0, '#475569'); g.addColorStop(0.6, '#94a3b8'); g.addColorStop(1, '#cbd5e1'); }
    else { g.addColorStop(0, '#0284c7'); g.addColorStop(0.55, '#7dd3fc'); g.addColorStop(1, '#fef9c3'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);
    if (wb.isDay === 0) {
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(380, 90, 24, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#ffffff';
        ctx.beginPath(); ctx.arc((i * 73) % 500, (i * 41) % 210, (i % 2) + 1.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (wb.sunsetHigh) {
      ctx.fillStyle = 'rgba(254,240,138,0.92)'; ctx.beginPath(); ctx.arc(256, 236, 44, 0, Math.PI * 2); ctx.fill();
    } else if (!wb.isRain) {
      ctx.fillStyle = 'rgba(254,240,138,0.9)'; ctx.beginPath(); ctx.arc(380, 88, 28, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = wb.isDay === 0 ? 'rgba(30,27,75,0.85)' : (wb.sunsetHigh ? 'rgba(136,19,55,0.55)' : 'rgba(59,130,246,0.35)');
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(130, 220, 260, 285); ctx.quadraticCurveTo(380, 225, 512, 280); ctx.lineTo(512, 384); ctx.lineTo(0, 384); ctx.closePath(); ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  // ==================== 3D 角色与摆件模型 ====================
  function build3DPenguin() {
    const g = new THREE.Group();
    const matBlue = new THREE.MeshStandardMaterial({ color: 0x3b5b8a, roughness: 0.45 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const matOrange = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.4 });
    const matEye = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
    const matBow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    const matBlush = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 20), matBlue);
    body.scale.set(0.95, 1.28, 0.88); body.position.y = 0.88; body.castShadow = true; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 18), matWhite);
    belly.scale.set(0.92, 1.18, 0.65); belly.position.set(0, 0.82, 0.28); g.add(belly);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 22, 18), matBlue);
    head.position.y = 1.62; head.castShadow = true; g.add(head);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), matWhite);
    face.scale.set(1.0, 0.88, 0.62); face.position.set(0, 1.56, 0.22); g.add(face);
    [-0.15, 0.15].forEach(x => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), matEye);
      eye.position.set(x, 1.66, 0.41); g.add(eye);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), matBlush);
      blush.scale.set(1.2, 0.6, 0.4); blush.position.set(x * 1.6, 1.56, 0.38); g.add(blush);
    });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 14), matOrange);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.55, 0.48); g.add(beak);
    [-1, 1].forEach(s => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), matBlue);
      wing.scale.set(0.55, 2.2, 0.85); wing.position.set(s * 0.62, 0.96, 0); wing.rotation.z = s * 0.28; wing.castShadow = true; g.add(wing);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), matOrange);
      foot.scale.set(1.0, 0.42, 1.45); foot.position.set(s * 0.24, 0.08, 0.14); foot.castShadow = true; g.add(foot);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 10), matBow);
      bow.rotation.z = s * (Math.PI / 2); bow.position.set(s * 0.09, 1.28, 0.44); g.add(bow);
    });
    return g;
  }

  function build3DSheep() {
    const g = new THREE.Group();
    const matWool = new THREE.MeshStandardMaterial({ color: 0xfffaf6, roughness: 0.85 });
    const matFace = new THREE.MeshStandardMaterial({ color: 0xffe4d6, roughness: 0.55 });
    const matLeg = new THREE.MeshStandardMaterial({ color: 0xc9967e, roughness: 0.6 });
    const matPink = new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.35 });
    const matEye = new THREE.MeshStandardMaterial({ color: 0x3b2833, roughness: 0.2 });

    [[0, 0.86, 0, 0.58], [-0.34, 0.84, 0.15, 0.36], [0.34, 0.84, 0.15, 0.36], [0, 0.88, -0.32, 0.42], [-0.26, 0.82, -0.25, 0.34], [0.26, 0.82, -0.25, 0.34], [0, 1.24, -0.05, 0.38]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), matWool);
      m.position.set(x, y, z); m.castShadow = true; g.add(m);
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matFace);
    head.scale.set(1.05, 0.92, 0.95); head.position.set(0, 1.48, 0.28); head.castShadow = true; g.add(head);
    [[-0.18, 1.82, 0.24, 0.18], [0, 1.88, 0.26, 0.2], [0.18, 1.82, 0.24, 0.18]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), matWool);
      m.position.set(x, y, z); g.add(m);
    });
    [-1, 1].forEach(s => {
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matPink);
      bow.scale.set(1.3, 0.8, 0.5); bow.position.set(0.24 + s * 0.08, 1.88, 0.4); g.add(bow);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), matFace);
      ear.scale.set(1.4, 0.65, 0.5); ear.position.set(s * 0.48, 1.54, 0.24); ear.rotation.z = -s * 0.35; g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), matEye);
      eye.position.set(s * 0.14, 1.52, 0.65); g.add(eye);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), matPink);
      blush.scale.set(1.2, 0.55, 0.3); blush.position.set(s * 0.24, 1.42, 0.62); g.add(blush);
    });
    [[-0.24, 0.2, 0.2], [0.24, 0.2, 0.2], [-0.24, 0.2, -0.2], [0.24, 0.2, -0.2]].forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 12), matLeg);
      leg.position.set(x, y, z); leg.castShadow = true; g.add(leg);
    });
    return g;
  }

  function build3DPhotoObject(it) {
    const g = new THREE.Group();
    const dataUrl = imgCache.get(it.imgId);
    if (!dataUrl && it.imgId) ensureImgLoaded(it.imgId);
    const photoMat = dataUrl
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(dataUrl), roughness: 0.35 })
      : new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd9a77a, roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const style = it.photoStyle || 'standee';
    const aspect = Math.max(0.6, Math.min(1.8, it.aspect || 1));

    if (style === 'cube') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 0.16, 24), woodMat);
      base.position.y = 0.08; base.castShadow = true; g.add(base);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), photoMat);
      cube.position.y = 1.15; cube.castShadow = true; g.add(cube);
      gfx.spinMeshes.push(cube);
    } else if (style === 'wall_frame') {
      const w = 2.6 * Math.min(1.3, aspect), h = w / aspect;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.14), woodMat);
      frame.position.y = Math.max(2.8, h / 2 + 1.5); frame.castShadow = true; g.add(frame);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
      pic.position.set(0, frame.position.y, 0.078); g.add(pic);
    } else if (style === 'screen') {
      const w = 1.7, h = 2.9;
      [-1, 1].forEach(s => {
        const panel = new THREE.Group();
        const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.09), woodMat);
        border.castShadow = true; panel.add(border);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); front.position.z = 0.05; panel.add(front);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); back.position.z = -0.05; back.rotation.y = Math.PI; panel.add(back);
        panel.position.set(s * (w * 0.48), h / 2 + 0.06, 0); panel.rotation.y = -s * 0.28; g.add(panel);
      });
    } else {
      const w = 1.75 * Math.min(1.25, aspect), h = w / aspect;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.16, 0.55), woodMat);
      base.position.y = 0.08; base.castShadow = true; g.add(base);
      const card = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.32, 0.1), whiteMat);
      card.position.set(0, h / 2 + 0.26, 0); card.castShadow = true; g.add(card);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); front.position.set(0, card.position.y + 0.05, 0.058); g.add(front);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); back.position.set(0, card.position.y + 0.05, -0.058); back.rotation.y = Math.PI; g.add(back);
    }
    return g;
  }

  function build3DCustomParts(parts) {
    const g = new THREE.Group();
    if (!Array.isArray(parts)) return g;
    parts.slice(0, 20).forEach(p => {
      try {
        const s = Array.isArray(p.size) ? p.size.map(v => Math.max(0.05, Math.min(6, Number(v) || 0.5))) : [0.6, 0.6, 0.6];
        const pos = Array.isArray(p.pos) ? p.pos.map(v => Number(v) || 0) : [0, 0.5, 0];
        const rot = Array.isArray(p.rot) ? p.rot.map(v => Number(v) || 0) : [0, 0, 0];
        let geo;
        if (p.shape === 'sphere') geo = new THREE.SphereGeometry(s[0] * 0.5, 18, 14);
        else if (p.shape === 'cylinder') geo = new THREE.CylinderGeometry(s[0] * 0.5, s[2] * 0.5, s[1], 18);
        else if (p.shape === 'cone') geo = new THREE.ConeGeometry(s[0] * 0.5, s[1], 16);
        else if (p.shape === 'torus') geo = new THREE.TorusGeometry(s[0] * 0.45, Math.max(0.04, s[1] * 0.18), 12, 24, Math.PI);
        else geo = new THREE.BoxGeometry(s[0], s[1], s[2]);

        const matOpts = {
          color: new THREE.Color(p.color || '#f9a8d4'),
          roughness: p.glossy ? 0.18 : 0.62,
          metalness: p.metal ? 0.48 : 0.05,
        };
        if (p.emissive) {
          matOpts.emissive = new THREE.Color(p.emissive === true ? (p.color || '#fde047') : p.emissive);
          matOpts.emissiveIntensity = 0.72;
        }
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matOpts));
        mesh.position.set(pos[0], pos[1], pos[2]);
        mesh.rotation.set(rot[0], rot[1], rot[2]);
        if (p.shape === 'sphere') mesh.scale.set(1, s[1] / Math.max(0.05, s[0]), s[2] / Math.max(0.05, s[0]));
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
      } catch {}
    });
    return g;
  }

  function build3DSignObject(it) {
    const g = new THREE.Group();
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    const style = it.textStyle || 'neon';
    if (style === 'wood') {
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 498, 146); ctx.fillStyle = '#78350f';
    } else {
      ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, 500, 148); ctx.fillStyle = '#fbcfe8';
    }
    ctx.font = 'bold 48px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(it.text || '我们的小屋').slice(0, 14), 256, 82);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.94, 0.16),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.35, emissive: style === 'neon' ? new THREE.Color(0x50183a) : new THREE.Color(0x000000) })
    );
    board.position.y = 0.72; board.castShadow = true; g.add(board);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 0.48), new THREE.MeshStandardMaterial({ color: 0xd9a77a }));
    stand.position.y = 0.08; stand.castShadow = true; g.add(stand);
    return g;
  }

  // ==================== 搭建宏伟 16x7.4x14 大平层 3D 建筑 + 5 面立体透视实景投影 ====================
  function rebuildRoomShell() {
    if (!gfx.roomGroup) return;
    while (gfx.roomGroup.children.length) gfx.roomGroup.remove(gfx.roomGroup.children[0]);
    gfx.rainPoints = null;

    const room = getRoom();
    const bg = room.bg || {};
    const W = ROOM_W, H = ROOM_H, D = ROOM_D;
    const wb = bridge() ? bridge().getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };

    const backData = bg.backImgId ? imgCache.get(bg.backImgId) : null;
    if (bg.backImgId && !backData) ensureImgLoaded(bg.backImgId);
    const leftData = bg.leftImgId ? imgCache.get(bg.leftImgId) : null;
    if (bg.leftImgId && !leftData) ensureImgLoaded(bg.leftImgId);
    const floorData = bg.floorImgId ? imgCache.get(bg.floorImgId) : null;
    if (bg.floorImgId && !floorData) ensureImgLoaded(bg.floorImgId);

    const isPhoto5 = bg.mode === 'photo_room' && bg.isSplit5 && backData;

    // 1. 宽奢 3D 地板（带厚实建筑底座）
    let floorTex;
    if (floorData) floorTex = textureFromDataUrl(floorData);
    else if (isPhoto5) floorTex = makeSubCropTexture(backData, 0.08, 0.74, 0.84, 0.26);
    else floorTex = makeWoodFloorTexture(bg.floorColor || '#dcc4a6');

    const floorTopMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.05 });
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xe6d6c6, roughness: 0.78 });
    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.55, D + 0.4), [slabMat, slabMat, floorTopMat, slabMat, slabMat, slabMat]);
    floorSlab.position.y = -0.275;
    floorSlab.receiveShadow = true;
    gfx.roomGroup.add(floorSlab);

    // 客厅大块奶油地毯（仅非地板贴图时加，增强大平层温馨层次感）
    if (!floorData && !isPhoto5) {
      const rug = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 6.2), new THREE.MeshStandardMaterial({ color: 0xfbf6f0, roughness: 0.95 }));
      rug.position.set(1.2, 0.02, 0.8); rug.receiveShadow = true; gfx.roomGroup.add(rug);
    }

    // 2. 三面内向单面剔除墙体（THREE.FrontSide：从外旋转看时，靠近镜头那面墙自动透明，绝不挡视线！走进屋内四周全环绕！）
    const wallBaseMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bg.wallColor || '#f7f1e8'), roughness: 0.78, side: THREE.FrontSide });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

    // 正面后墙 (z = -D/2, 朝 +Z)
    const backMat = isPhoto5
      ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.22, 0.16, 0.56, 0.62), roughness: 0.58, side: THREE.FrontSide })
      : (backData ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(backData), roughness: 0.58, side: THREE.FrontSide }) : wallBaseMat);
    const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backMat);
    backPlane.position.set(0, H / 2, -D / 2);
    backPlane.receiveShadow = true;
    gfx.roomGroup.add(backPlane);

    // 左侧墙 (x = -W/2, 朝 +X)：单图 5 面拆解时取原图最左 25%（例如客厅电视墙！）
    const leftMat = leftData
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(leftData), roughness: 0.58, side: THREE.FrontSide })
      : (isPhoto5 ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.0, 0.14, 0.26, 0.68), roughness: 0.58, side: THREE.FrontSide }) : wallBaseMat);
    const leftPlane = new THREE.Mesh(new THREE.PlaneGeometry(D, H), leftMat);
    leftPlane.position.set(-W / 2, H / 2, 0);
    leftPlane.rotation.y = Math.PI / 2;
    leftPlane.receiveShadow = true;
    gfx.roomGroup.add(leftPlane);

    // 右侧墙 (x = +W/2, 朝 -X)：单图 5 面拆解时取原图最右 25%（例如沙发侧墙！），从外看自动单面剔除不挡视野
    const rightMat = isPhoto5
      ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.74, 0.14, 0.26, 0.68), roughness: 0.58, side: THREE.FrontSide })
      : wallBaseMat;
    const rightPlane = new THREE.Mesh(new THREE.PlaneGeometry(D, H), rightMat);
    rightPlane.position.set(W / 2, H / 2, 0);
    rightPlane.rotation.y = -Math.PI / 2;
    rightPlane.receiveShadow = true;
    gfx.roomGroup.add(rightPlane);

    // 吊顶天花板 (y = H, 朝 -Y)：俯视时自动透明不遮挡，走进屋内抬头看是真实天花吊顶！
    const ceilMat = isPhoto5
      ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.12, 0.0, 0.76, 0.22), roughness: 0.75, side: THREE.FrontSide })
      : new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.85, side: THREE.FrontSide });
    const ceilPlane = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
    ceilPlane.position.set(0, H, 0);
    ceilPlane.rotation.x = Math.PI / 2;
    gfx.roomGroup.add(ceilPlane);

    // 精致踢脚线 & 顶部暖光灯带
    const kickBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.26, 0.08), trimMat);
    kickBack.position.set(0, 0.13, -D / 2 + 0.04); gfx.roomGroup.add(kickBack);
    const kickLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, D), trimMat);
    kickLeft.position.set(-W / 2 + 0.04, 0.13, 0); gfx.roomGroup.add(kickLeft);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
    ledStrip.position.set(0, H - 0.18, -D / 2 + 0.12); gfx.roomGroup.add(ledStrip);

    // 3. 宏伟 3D 实时天气落地全景窗（默认大平层模式下在后墙左侧开一扇 7m 宽景观大窗）
    if (bg.mode !== 'photo_room' && bg.showWindow !== false) {
      const winW = 6.6, winH = 4.9, winY = 3.6, winX = -3.4, winZ = -D / 2 + 0.06;
      const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshBasicMaterial({ map: makeSkyTexture(wb) }));
      skyPlane.position.set(winX, winY, winZ); gfx.roomGroup.add(skyPlane);
      const bars = [
        [winW + 0.3, 0.18, 0.18, winX, winY + winH / 2 + 0.06],
        [winW + 0.3, 0.2, 0.24, winX, winY - winH / 2 - 0.06],
        [0.18, winH + 0.24, 0.18, winX - winW / 2 - 0.06, winY],
        [0.18, winH + 0.24, 0.18, winX + winW / 2 + 0.06, winY],
        [0.1, winH, 0.12, winX, winY],
      ];
      bars.forEach(([bw, bh, bd, bx, by]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), trimMat);
        bar.position.set(bx, by, winZ + 0.05); gfx.roomGroup.add(bar);
      });
    }

    // 4. 顶部轻奢双环暖光吊灯（大平层主光源）
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0xb48a6c }));
    cord.position.set(0.4, H - 0.65, 0.5); gfx.roomGroup.add(cord);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.055, 12, 36), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.7 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0.4, H - 1.32, 0.5); gfx.roomGroup.add(ring);
    const warmLight = new THREE.PointLight(new THREE.Color(bg.ambientTint || '#ffe7c2'), wb.isDay === 0 ? 1.55 : 0.95, 28);
    warmLight.position.set(0.4, H - 1.5, 0.5);
    warmLight.castShadow = true;
    gfx.roomGroup.add(warmLight);

    if (wb.isRain && bg.mode !== 'photo_room') {
      const geo = new THREE.BufferGeometry();
      const pts = [];
      for (let i = 0; i < 65; i++) pts.push(-6.5 + Math.random() * 6.2, 1.4 + Math.random() * 4.5, -D / 2 + 0.22);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      gfx.rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.09 }));
      gfx.roomGroup.add(gfx.rainPoints);
    }
  }

  function rebuildItems() {
    if (!gfx.itemGroup) return;
    while (gfx.itemGroup.children.length) gfx.itemGroup.remove(gfx.itemGroup.children[0]);
    gfx.itemMeshes.clear();
    gfx.spinMeshes = [];
    gfx.penguinMesh = null;
    gfx.sheepMesh = null;

    const room = getRoom();
    room.items.forEach(it => {
      let obj;
      if (it.kind === 'duo_penguin') { obj = build3DPenguin(); gfx.penguinMesh = obj; }
      else if (it.kind === 'duo_sheep') { obj = build3DSheep(); gfx.sheepMesh = obj; }
      else if (it.kind === 'photo3d') { obj = build3DPhotoObject(it); }
      else if (it.kind === 'ai3d') { obj = build3DCustomParts(it.parts); }
      else if (it.kind === 'sign3d') { obj = build3DSignObject(it); }
      else return;

      obj.position.set(it.x || 0, it.y || 0, it.z || 0);
      obj.rotation.y = it.rotY || 0;
      const sc = it.scale || 1;
      obj.scale.set(sc, sc, sc);
      obj.userData.itemId = it.id;
      gfx.itemGroup.add(obj);
      gfx.itemMeshes.set(it.id, obj);
    });
  }

  function rebuildScene(force = false) {
    if (!gfx.ready) return;
    const room = getRoom();
    const sig = JSON.stringify({ bg: room.bg, items: room.items });
    if (!force && sig === lastSceneSig) return;
    lastSceneSig = sig;
    rebuildRoomShell();
    rebuildItems();
  }

  function updateCameraPosition() {
    if (!gfx.camera) return;
    const sinP = Math.sin(gfx.phi);
    gfx.camera.position.set(
      gfx.target.x + gfx.radius * sinP * Math.sin(gfx.theta),
      gfx.target.y + gfx.radius * Math.cos(gfx.phi),
      gfx.target.z + gfx.radius * sinP * Math.cos(gfx.theta)
    );
    gfx.camera.lookAt(gfx.target.x, gfx.target.y, gfx.target.z);
  }

  function applyViewPreset(isInside) {
    insideView = !!isInside;
    if (insideView) {
      // 走进房间内部：视角拉进客厅中央，体验 360° 沉浸式室内 3D！
      gfx.target = { x: 0, y: 2.3, z: -0.6 };
      gfx.radius = 5.4;
      gfx.theta = 0.08;
      gfx.phi = 1.44;
    } else {
      // 全景大平层鸟瞰
      gfx.target = { x: 0, y: 2.3, z: 0 };
      gfx.radius = 21.5;
      gfx.theta = 0.56;
      gfx.phi = 1.10;
    }
    updateCameraPosition();
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景视图' : '🚶 走进屋内';
  }

  function initThreeEngine() {
    const host = $('homeFreeStage');
    if (!host || gfx.ready || !window.THREE) return;
    const w = Math.max(280, host.clientWidth || 360);
    const h = Math.max(280, host.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.2, 120);

    scene.add(new THREE.HemisphereLight(0xfffaf5, 0xcbd5e1, 0.92));
    const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.78);
    dirLight.position.set(10, 18, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -12; dirLight.shadow.camera.right = 12;
    dirLight.shadow.camera.top = 12; dirLight.shadow.camera.bottom = -12;
    scene.add(dirLight);

    const roomGroup = new THREE.Group();
    const itemGroup = new THREE.Group();
    scene.add(roomGroup); scene.add(itemGroup);

    gfx.renderer = renderer; gfx.scene = scene; gfx.camera = camera;
    gfx.roomGroup = roomGroup; gfx.itemGroup = itemGroup;
    gfx.clock = new THREE.Clock(); gfx.raycaster = new THREE.Raycaster();
    gfx.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    gfx.ready = true;

    updateCameraPosition();
    rebuildScene(true);
    bind3DGestures(renderer.domElement);

    if (window.ResizeObserver) new ResizeObserver(() => resize3D()).observe(host);
    window.addEventListener('resize', resize3D);

    const animate = () => {
      gfx.animId = requestAnimationFrame(animate);
      const t = gfx.clock.getElapsedTime();
      if (gfx.penguinMesh) gfx.penguinMesh.position.y = Math.sin(t * 2.1) * 0.03;
      if (gfx.sheepMesh) {
        gfx.sheepMesh.position.y = Math.sin(t * 1.9 + 1.2) * 0.025;
        gfx.sheepMesh.rotation.z = Math.sin(t * 1.2) * 0.022;
      }
      gfx.spinMeshes.forEach(m => { m.rotation.y += 0.008; m.rotation.x = Math.sin(t * 0.9) * 0.14; });
      if (gfx.rainPoints) {
        const pos = gfx.rainPoints.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - 0.07; if (y < 1.2) y = 5.8; pos.setY(i, y);
        }
        pos.needsUpdate = true;
      }
      renderer.render(scene, camera);
    };
    animate();
  }

  function resize3D() {
    const host = $('homeFreeStage');
    if (!host || !gfx.ready) return;
    const w = Math.max(100, host.clientWidth), h = Math.max(100, host.clientHeight);
    gfx.camera.aspect = w / h;
    gfx.camera.updateProjectionMatrix();
    gfx.renderer.setSize(w, h, false);
    gfx.renderer.domElement.style.width = '100%';
    gfx.renderer.domElement.style.height = '100%';
  }

  function bind3DGestures(canvas) {
    const pointers = new Map();
    let mode = 'none', dragItemId = null, lastX = 0, lastY = 0, lastPinchDist = 0;

    function pointerToNdc(e) {
      const rect = canvas.getBoundingClientRect();
      const isRot = !!document.querySelector('.free-home-card.grand-landscape');
      if (isRot) {
        const u = (e.clientY - rect.top) / Math.max(1, rect.height);
        const v = 1 - (e.clientX - rect.left) / Math.max(1, rect.width);
        return new THREE.Vector2(u * 2 - 1, -(v * 2 - 1));
      }
      return new THREE.Vector2(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
      );
    }

    function pickItemAt(e) {
      gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
      const hits = gfx.raycaster.intersectObjects(gfx.itemGroup.children, true);
      if (!hits.length) return null;
      let cur = hits[0].object;
      while (cur && !cur.userData.itemId) cur = cur.parent;
      return cur ? cur.userData.itemId : null;
    }

    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        mode = 'pinch';
        const pts = Array.from(pointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        return;
      }
      lastX = e.clientX; lastY = e.clientY;
      if (editMode && !document.querySelector('.free-home-card.grand-landscape')) {
        const hitId = pickItemAt(e);
        if (hitId) { selectedId = hitId; dragItemId = hitId; mode = 'drag_item'; renderEditDock(); return; }
      }
      mode = 'orbit';
    });

    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (mode === 'pinch' && pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        gfx.radius = Math.max(3.5, Math.min(34, gfx.radius - (dist - lastPinchDist) * 0.045));
        lastPinchDist = dist; updateCameraPosition(); return;
      }

      const rawDx = e.clientX - lastX, rawDy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;

      if (mode === 'drag_item' && dragItemId) {
        gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
        const hitPt = new THREE.Vector3();
        if (gfx.raycaster.ray.intersectPlane(gfx.floorPlane, hitPt)) {
          const room = getRoom(), it = room.items.find(x => x.id === dragItemId), mesh = gfx.itemMeshes.get(dragItemId);
          if (it && mesh) {
            it.x = Math.max(-ROOM_W / 2 + 0.9, Math.min(ROOM_W / 2 - 0.9, +hitPt.x.toFixed(2)));
            it.z = Math.max(-ROOM_D / 2 + 0.9, Math.min(ROOM_D / 2 - 0.9, +hitPt.z.toFixed(2)));
            mesh.position.x = it.x; mesh.position.z = it.z;
          }
        }
        return;
      }

      if (mode === 'orbit') {
        const isRot = !!document.querySelector('.free-home-card.grand-landscape');
        const dx = isRot ? rawDy : rawDx, dy = isRot ? -rawDx : rawDy;
        gfx.theta -= dx * 0.008;
        gfx.phi = Math.max(0.32, Math.min(1.56, gfx.phi - dy * 0.007));
        updateCameraPosition();
      }
    });

    const onUp = e => {
      pointers.delete(e.pointerId);
      if (mode === 'drag_item' && dragItemId) syncHome();
      if (pointers.size === 0) { mode = 'none'; dragItemId = null; }
    };
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      gfx.radius = Math.max(3.5, Math.min(34, gfx.radius + e.deltaY * 0.015));
      updateCameraPosition();
    }, { passive: false });
  }

  // ==================== 拍照 5 面立体透视建 3D 室内空间 ====================
  async function applyPhotoTo3DRoom(file, targetWall = 'all') {
    if (!file) return;
    try {
      bridge()?.toast('🏛️ 正在把照片按 5 面立体透视重建 3D 室内空间...');
      const { dataUrl, ambientHex } = await processPhotoFile(file, 1280, 0.82);
      const imgId = await storeAndSyncImage(dataUrl);
      const room = getRoom();
      room.bg.mode = 'photo_room';
      room.bg.ambientTint = ambientHex;
      if (targetWall === 'all') {
        room.bg.backImgId = imgId;
        room.bg.leftImgId = '';
        room.bg.floorImgId = '';
        room.bg.isSplit5 = true; // 启用 5 面立体透视拆解（左墙/主墙/右墙/天花/地板无缝立体展开！）
      } else if (targetWall === 'back') {
        room.bg.backImgId = imgId; room.bg.isSplit5 = false;
      } else if (targetWall === 'left') {
        room.bg.leftImgId = imgId;
      } else if (targetWall === 'floor') {
        room.bg.floorImgId = imgId;
      }

      const who = bridge() ? bridge().getMyName() : '小企鹅';
      addLog(`🏛️ ${who} 把实景照片重建成了 3D 立体室内空间！`);
      syncHome();
      rebuildScene(true);
      if (targetWall === 'all') applyViewPreset(true); // 自动走进屋内看 3D 实景纵深！
      renderHome();
      bridge()?.hearts(12, ['🏛️', '✨', '💕']);
      bridge()?.toast('✨ 已展开为 5 面 3D 室内空间并走进屋内，单指环视 360° 看看吧~');
    } catch {
      bridge()?.toast('照片处理失败，请重试');
    }
  }

  async function add3DPhotoItem(file, photoStyle = 'standee') {
    if (!file) return;
    try {
      const { dataUrl, aspect } = await processPhotoFile(file, 640, 0.78);
      const imgId = await storeAndSyncImage(dataUrl);
      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      const names = { standee: '3D照片立牌', wall_frame: '3D挂墙画框', cube: '3D旋转魔方', screen: '3D立体屏风' };
      const isWall = photoStyle === 'wall_frame';
      const item = {
        id: uid('p3d_'), kind: 'photo3d', photoStyle, imgId, aspect,
        name: names[photoStyle] || '3D照片摆件',
        x: isWall ? 0 : +(Math.random() * 6 - 3).toFixed(2),
        y: 0,
        z: isWall ? (-ROOM_D / 2 + 0.15) : +(Math.random() * 5 - 2).toFixed(2),
        scale: 1, rotY: 0,
      };
      room.items.push(item);
      addLog(`🖼️ ${who} 放进了一个【${item.name}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🧊', '🖼️', '💕']);
      bridge()?.toast(`✨ 已把照片变成【${item.name}】放进 3D 房间！`);
    } catch { bridge()?.toast('生成失败，请重试'); }
  }

  async function createAiItem(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) {
      bridge()?.toast(`✨ 3D 造物今日 ${HOME_AI_DAILY_LIMIT} 次额度已用完，明天 0 点自动刷新~`);
      return;
    }
    isGenerating = true;
    setAiBusyUI(true, `✨ 正在拼装 3D 家具「${prompt}」...`);

    const sys = [
      '你是 Three.js 3D 微缩家具设计师。用户给你一个想放进 3D 情侣大平层的家具/摆件描述。',
      '请只输出合法 JSON 数组（无多余文字），每项代表一个 3D 部件：',
      '[{"shape":"box|sphere|cylinder|cone|torus","pos":[x,y,z],"size":[sx,sy,sz],"rot":[rx,ry,rz],"color":"#hex","emissive":false,"glossy":false}]',
      '底面紧贴 y=0，宽深 1.0~3.2，高 0.7~3.0，用 5~14 个部件拼出精致立体造型，只输出纯 JSON 数组！',
    ].join('\n');

    try {
      const res = await fetch(DEFAULT_AI_PROXY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'system', content: sys }, { role: 'user', content: `请设计 3D 家具：${prompt}` }], temperature: 0.65, max_tokens: 1400 }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || `服务繁忙`);
      const m = (json?.choices?.[0]?.message?.content || '').match(/\[[\s\S]*\]/);
      if (!m) throw new Error('请换个家具描述重试');
      const parts = JSON.parse(m[0]);
      if (!Array.isArray(parts) || !parts.length) throw new Error('3D 部件为空');

      const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
      const item = {
        id: uid('ai3d_'), kind: 'ai3d', name: prompt.slice(0, 16), parts: parts.slice(0, 18),
        x: +(Math.random() * 6 - 3).toFixed(2), y: 0, z: +(Math.random() * 5 - 2).toFixed(2), scale: 1, rotY: 0,
      };
      room.items.push(item);
      addLog(`✨ ${who} 造出了 3D【${item.name}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['✨', '🏰', '💕']);
      bridge()?.toast(`✨ 3D【${item.name}】已放进大平层！`);
    } catch (err) {
      refundHomeAiQuota();
      bridge()?.toast('⚠️ 造物失败（已退还本次次数）：' + err.message);
    } finally { isGenerating = false; setAiBusyUI(false); }
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim(); if (!text) return;
    const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
    room.items.push({ id: uid('sg_'), kind: 'sign3d', name: text.slice(0, 14), text: text.slice(0, 16), textStyle: style, x: 0, y: 0, z: -3.2, scale: 1, rotY: 0 });
    addLog(`✍️ ${who} 摆上了 3D 灯牌「${text.slice(0, 14)}」`);
    syncHome(); rebuildScene(true); renderHome();
    bridge()?.toast('✨ 3D 立体灯牌已摆进小屋！');
  }

  function setAiBusyUI(busy, tip = '') {
    if ($('btnHomeAiMakeItem')) $('btnHomeAiMakeItem').disabled = busy;
    if ($('homeAiStatus')) { $('homeAiStatus').style.display = busy ? 'block' : 'none'; $('homeAiStatus').textContent = tip; }
  }

  function renderEditDock() {
    const dock = $('homeEditDock'); if (!dock) return;
    const isImm = !!document.querySelector('.free-home-card.grand-landscape, .free-home-card.grand-fullscreen');
    if (!editMode || isImm) { dock.style.display = 'none'; return; }
    dock.style.display = 'flex';
    const room = getRoom(), it = room.items.find(x => x.id === selectedId);
    if ($('editDockTitle')) $('editDockTitle').textContent = it ? `已选：${it.name}` : '点中 3D 摆件即可拖动';
    ['btn3dSmaller', 'btn3dBigger', 'btn3dRot', 'btn3dDel'].forEach(id => { if ($(id)) $(id).disabled = !it; });
  }

  function renderRoomTabs() {
    const host = $('homeRoomTabs'); if (!host) return;
    const active = getRoom();
    host.innerHTML = st.rooms.map(r => `<button type="button" class="room-tab-chip ${r.id === active.id ? 'active' : ''}" data-rid="${r.id}">${esc(r.name)}</button>`).join('')
      + `<button type="button" class="room-tab-chip add" id="btnAddNewRoom">＋ 新建3D房</button>`;
    host.querySelectorAll('[data-rid]').forEach(btn => btn.addEventListener('click', () => {
      st.activeRoomId = btn.dataset.rid; selectedId = null; save(); rebuildScene(true); renderHome();
    }));
    $('btnAddNewRoom')?.addEventListener('click', () => {
      const name = prompt('给新 3D 房间起个名字（如：海景卧室、雪山木屋）：', '海景卧室');
      if (!name || !name.trim()) return;
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm3d_'));
      st.rooms.push(nr); st.activeRoomId = nr.id; selectedId = null;
      addLog(`🚪 开辟了新 3D 房间【${nr.name}】`);
      syncHome(); rebuildScene(true); renderHome();
    });
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    if (!gfx.ready && window.THREE) initThreeEngine();
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '我们的 3D 奶油大平层';
    if ($('homeItemCount')) $('homeItemCount').textContent = `${room.items.length} 个3D物`;
    if ($('btnToggle3DEdit')) {
      $('btnToggle3DEdit').textContent = editMode ? '✓ 完成' : '✋ 移动';
      $('btnToggle3DEdit').classList.toggle('active-edit', editMode);
    }
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 走进屋内';
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wallColor || '#f7f1e8';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floorColor || '#dcc4a6';
    if ($('chkShowWeatherWin')) $('chkShowWeatherWin').checked = room.bg?.showWindow !== false;
    if ($('btnDelRoom')) $('btnDelRoom').style.display = st.rooms.length > 1 ? 'inline-flex' : 'none';

    renderRoomTabs(); renderEditDock(); renderAiQuotaBadge();
    setTimeout(resize3D, 40);

    const logHost = $('homeLogList');
    if (logHost) {
      logHost.innerHTML = st.logs.slice(0, 6).map(l => `<div class="poke-item"><span>${esc(l.text)}</span><time>${new Date(l.ts).toTimeString().slice(0, 5)}</time></div>`).join('');
    }
  }

  function applyRemoteEvent(evt, fromPartner) {
    if (!evt || evt.type !== 'home_3d_sync' || !evt.payload?.snapshot) return false;
    const remote = evt.payload.snapshot;
    if (!Array.isArray(remote.rooms) || !remote.rooms.length) return true;
    const prevSig = JSON.stringify(st.rooms);

    const localMap = new Map(st.rooms.map(r => [r.id, r]));
    remote.rooms.forEach(rr => {
      const lr = localMap.get(rr.id);
      if (!lr || (rr.updatedAt || 0) >= (lr.updatedAt || 0)) localMap.set(rr.id, rr);
    });
    st.rooms = Array.from(localMap.values());
    if (!st.rooms.some(r => r.id === st.activeRoomId)) st.activeRoomId = st.rooms[0].id;
    if (Array.isArray(remote.logs)) {
      const seen = new Set(st.logs.map(x => x.id));
      remote.logs.forEach(l => { if (!seen.has(l.id)) st.logs.push(l); });
      st.logs.sort((a, b) => b.ts - a.ts); st.logs = st.logs.slice(0, 20);
    }
    save();
    // 只有真正变化时才重建 3D 场景，避免 6s 轮询触发重绘抽搐！
    if (JSON.stringify(st.rooms) !== prevSig) {
      rebuildScene();
      renderHome();
      if (fromPartner) bridge()?.toast('🏰 TA 刚刚装扮了我们的 3D 大平层！');
    }
    return true;
  }

  async function initHome() {
    await loadAllImgsLocal();
    renderHome();

    $('btnToggle3DEdit')?.addEventListener('click', () => { editMode = !editMode; if (!editMode) selectedId = null; renderHome(); });
    $('btnToggleInside')?.addEventListener('click', () => applyViewPreset(!insideView));
    $('btnReset3DView')?.addEventListener('click', () => applyViewPreset(false));

    const modifySel = fn => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      fn(it, room); syncHome(); rebuildScene(true); renderEditDock();
    };
    $('btn3dSmaller')?.addEventListener('click', () => modifySel(it => { it.scale = Math.max(0.45, +((it.scale || 1) - 0.15).toFixed(2)); }));
    $('btn3dBigger')?.addEventListener('click', () => modifySel(it => { it.scale = Math.min(2.6, +((it.scale || 1) + 0.15).toFixed(2)); }));
    $('btn3dRot')?.addEventListener('click', () => modifySel(it => { it.rotY = +(((it.rotY || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(2); }));
    $('btn3dDel')?.addEventListener('click', () => {
      modifySel((it, room) => { room.items = room.items.filter(x => x.id !== it.id); selectedId = null; });
      renderHome();
    });
    $('btn3dDone')?.addEventListener('click', () => { editMode = false; selectedId = null; renderHome(); });

    $('btnHomeFullscreen')?.addEventListener('click', () => {
      const card = document.querySelector('.free-home-card'); if (!card) return;
      const isOpen = card.classList.contains('grand-fullscreen') || card.classList.contains('grand-landscape');
      if (isOpen) {
        card.classList.remove('grand-fullscreen', 'grand-landscape');
        document.body.classList.remove('home-immersive-lock');
        $('btnHomeFullscreen').textContent = '📱 横屏3D';
      } else {
        editMode = false; selectedId = null;
        if (window.innerHeight > window.innerWidth) card.classList.add('grand-landscape');
        else card.classList.add('grand-fullscreen');
        document.body.classList.add('home-immersive-lock');
        $('btnHomeFullscreen').textContent = '↙ 退出';
      }
      renderEditDock(); setTimeout(resize3D, 80);
    });

    $('btnRenameHome')?.addEventListener('click', () => {
      const room = getRoom();
      const next = prompt('给这个 3D 房间起个名字：', room.name);
      if (next && next.trim()) { room.name = next.trim().slice(0, 16); syncHome(); renderHome(); }
    });

    $('homeToolTabs')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      $('homeToolTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tool === tool));
      document.querySelectorAll('.home-tool-pane').forEach(p => p.classList.toggle('active', p.id === 'pane_' + tool));
    }));

    const bindPhotoRoom = (inputId, wall) => {
      $(inputId)?.addEventListener('change', e => {
        const file = e.target.files?.[0]; e.target.value = '';
        if (file) applyPhotoTo3DRoom(file, wall);
      });
    };
    bindPhotoRoom('inpPhoto3DRoomAll', 'all');
    bindPhotoRoom('inpPhoto3DBack', 'back');
    bindPhotoRoom('inpPhoto3DLeft', 'left');
    bindPhotoRoom('inpPhoto3DFloor', 'floor');

    $('inpHomePhotoItem')?.addEventListener('change', e => {
      const file = e.target.files?.[0]; e.target.value = '';
      if (file) add3DPhotoItem(file, $('selPhotoFrame')?.value || 'standee');
    });

    $('btnHomeAiMakeItem')?.addEventListener('click', () => {
      const v = $('inpHomeAiPrompt')?.value.trim();
      if (!v) { bridge()?.toast('输入任意家具或萌宠，例如：奶油双人沙发、发光蓝水母台灯'); return; }
      createAiItem(v);
    });
    $('inpHomeAiPrompt')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('btnHomeAiMakeItem')?.click(); });
    $('homeAiIdeas')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      if ($('inpHomeAiPrompt')) $('inpHomeAiPrompt').value = btn.dataset.idea;
      createAiItem(btn.dataset.idea);
    }));
    $('btnAddHomeText')?.addEventListener('click', () => {
      const t = $('inpHomeText')?.value.trim(); if (!t) return;
      addTextOrEmojiItem(t, $('selHomeTextStyle')?.value || 'neon');
      $('inpHomeText').value = '';
    });

    const updateColors = () => {
      const room = getRoom();
      room.bg.wallColor = $('inpWallColor')?.value || '#f7f1e8';
      room.bg.floorColor = $('inpFloorColor')?.value || '#dcc4a6';
      room.bg.showWindow = !!$('chkShowWeatherWin')?.checked;
      syncHome(); rebuildScene(true);
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);
    $('chkShowWeatherWin')?.addEventListener('change', updateColors);

    $('btnFurnishModern')?.addEventListener('click', () => {
      const room = getRoom();
      const ids = new Set(room.items.map(x => x.id));
      makeModernLivingItems().forEach(it => { if (!ids.has(it.id)) room.items.push(it); });
      addLog('🛋️ 一键精装了现代奶油风 3D 大客厅！');
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🛋️', '🏰', '✨']);
      bridge()?.toast('🛋️ 已一键摆好全套 3D 现代客厅家具！');
    });

    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      room.bg = { mode: 'villa', wallColor: '#f7f1e8', floorColor: '#dcc4a6', ambientTint: '#fff2dc', showWindow: true, backImgId: '', leftImgId: '', rightImgId: '', floorImgId: '', ceilImgId: '', isSplit5: false };
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
      bridge()?.toast('🏰 已恢复默认 3D 奶油大平层');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      if (!room.items.some(x => x.kind === 'duo_penguin')) room.items.push({ id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.6, y: 0, z: 3.1, scale: 1.15, rotY: 0.32 });
      if (!room.items.some(x => x.kind === 'duo_sheep')) room.items.push({ id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.5, y: 0, z: 3.1, scale: 1.15, rotY: -0.32 });
      syncHome(); rebuildScene(true); renderHome();
    });
    $('btnDelRoom')?.addEventListener('click', () => {
      if (st.rooms.length <= 1) return;
      const room = getRoom();
      if (!confirm(`确定删除 3D 房间「${room.name}」吗？`)) return;
      st.rooms = st.rooms.filter(r => r.id !== room.id); st.activeRoomId = st.rooms[0].id;
      selectedId = null; syncHome(); rebuildScene(true); renderHome();
    });
  }

  window.BunnyHome = {
    init: initHome,
    render: renderHome,
    createAiItem,
    createAiScene: () => bridge()?.toast('📸 点「📸 拍照建3D房」拍一张室内图即可立体展开 3D 实景！'),
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => {
      const room = getRoom();
      return `3D 大平层「${room.name}」，共有 ${room.items.length} 件 3D 家具与摆件`;
    },
  };
})();

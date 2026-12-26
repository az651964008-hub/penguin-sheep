(() => {
  'use strict';

  // ==================== 🏰 企鹅与小羊 · 超真实异形 3D 造梦别墅 V13 ====================
  // 升级亮点：
  // 1. 告别单一正方形！支持 5 种真实异形 3D 建筑结构：
  //    - loft_duplex (双层挑高复式 Loft + 真实悬浮楼梯 + 二层玻璃露台)
  //    - l_villa     (L 型宽奢大平层 + 客厅/餐厅岛台分区 + 黑框拱门)
  //    - bay_sea     (弧形全景海景玻璃房 + 外挑木质海景露台)
  //    - attic_cabin (人字尖顶木屋阁楼 + 原木横梁 + 屋顶天窗)
  //    - photo_interior (按照片比例定制长宽深的 5 面立体实景厅)
  // 2. 拍照建 3D 房：智能分析照片色调/明暗/构图，自动大改 3D 户型架构、墙地材质、暖光色温与立体实景投影！
  // 3. 移动物品时脚下高亮 3D 发光呼吸光圈（防误点，实时跟随拖拽！）
  // 4. 3D 小企鹅 & 小绵羊全面升级为图 2 治愈 Q 萌风格 + 随爱心等级逐步长大

  const LS_HOME_3D = 'penguin_sheep_home3d_v13';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;
  const IMG_DB = 'penguin_sheep_3dimgs_v1';
  const IMG_STORE = 'imgs';
  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';

  const ARCH_NAMES = {
    loft_duplex: '双层复式 Loft',
    l_villa: 'L型奶油大平层',
    bay_sea: '弧形海景玻璃房',
    attic_cabin: '尖顶木屋阁楼',
    photo_interior: '5面实景纵深厅',
  };

  function makeModernLivingItems() {
    return [
      {
        id: 'furn_sofa', kind: 'ai3d', name: '云朵奶油大沙发', x: 3.4, y: 0, z: 0.6, scale: 1.12, rotY: -Math.PI / 2,
        parts: [
          { shape: 'box', pos: [0, 0.36, 0], size: [4.2, 0.56, 1.48], color: '#fff8f0' },
          { shape: 'box', pos: [0, 0.96, -0.58], size: [4.2, 0.96, 0.34], color: '#f5eadf' },
          { shape: 'box', pos: [-2.0, 0.66, 0], size: [0.3, 0.72, 1.48], color: '#f5eadf' },
          { shape: 'box', pos: [2.0, 0.66, 0], size: [0.3, 0.72, 1.48], color: '#f5eadf' },
          { shape: 'box', pos: [-1.45, 0.36, 1.15], size: [1.3, 0.56, 1.1], color: '#fff8f0' },
          { shape: 'sphere', pos: [-1.15, 0.88, -0.2], size: [0.58, 0.48, 0.28], color: '#fbcfe8' },
          { shape: 'sphere', pos: [1.1, 0.88, -0.2], size: [0.58, 0.48, 0.28], color: '#bae6fd' },
        ],
      },
      {
        id: 'furn_table', kind: 'ai3d', name: '奶油大理石茶几', x: 0.2, y: 0, z: 0.9, scale: 1.05, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.48, 0], size: [1.85, 0.11, 1.85], color: '#fffdfa', glossy: true },
          { shape: 'cylinder', pos: [0, 0.24, 0], size: [0.78, 0.46, 0.78], color: '#decbb7' },
          { shape: 'cylinder', pos: [0.35, 0.64, 0.1], size: [0.24, 0.24, 0.24], color: '#fef08a' },
          { shape: 'sphere', pos: [-0.36, 0.65, -0.15], size: [0.3, 0.25, 0.3], color: '#fda4af' },
        ],
      },
      {
        id: 'furn_tv', kind: 'ai3d', name: '影院巨幕电视柜', x: -6.8, y: 0, z: 0.5, scale: 1.1, rotY: Math.PI / 2,
        parts: [
          { shape: 'box', pos: [0, 0.36, 0], size: [4.5, 0.48, 0.74], color: '#f8f2ea' },
          { shape: 'box', pos: [0, 2.38, -0.22], size: [3.7, 2.1, 0.1], color: '#111827', glossy: true },
          { shape: 'box', pos: [0, 2.38, -0.15], size: [3.5, 1.92, 0.04], color: '#1e293b', emissive: '#1e3a5f' },
        ],
      },
      {
        id: 'furn_lamp', kind: 'ai3d', name: '暖光云朵落地灯', x: 5.4, y: 0, z: -2.8, scale: 1.05, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.06, 0], size: [0.65, 0.12, 0.65], color: '#d4a373', metal: true },
          { shape: 'cylinder', pos: [0, 1.65, 0], size: [0.07, 3.2, 0.07], color: '#d4a373', metal: true },
          { shape: 'sphere', pos: [0, 3.35, 0], size: [0.78, 0.74, 0.78], color: '#fef3c7', emissive: '#fde68a' },
        ],
      },
      {
        id: 'furn_plant', kind: 'ai3d', name: '治愈琴叶榕', x: -5.4, y: 0, z: -4.2, scale: 1.15, rotY: 0,
        parts: [
          { shape: 'cylinder', pos: [0, 0.42, 0], size: [0.8, 0.84, 0.64], color: '#f5ebe0' },
          { shape: 'cylinder', pos: [0, 1.35, 0], size: [0.12, 1.6, 0.12], color: '#8b5e3c' },
          { shape: 'sphere', pos: [0, 2.38, 0], size: [1.15, 0.98, 1.15], color: '#4ade80' },
          { shape: 'sphere', pos: [-0.46, 1.95, 0.3], size: [0.8, 0.72, 0.8], color: '#22c55e' },
          { shape: 'sphere', pos: [0.48, 2.05, -0.22], size: [0.82, 0.74, 0.82], color: '#16a34a' },
        ],
      },
    ];
  }

  function makeDefaultRoom(name = '双层复式梦想家', id = 'rm3d_main', archType = 'loft_duplex') {
    return {
      id,
      name,
      bg: {
        archType, // loft_duplex | l_villa | bay_sea | attic_cabin | photo_interior
        mode: 'villa',
        wallColor: '#faf3eb',
        floorColor: '#dec6a8',
        ambientTint: '#fff2dc',
        showWindow: true,
        backImgId: '',
        leftImgId: '',
        floorImgId: '',
        photoAspect: 1.45,
        isSplit5: false,
      },
      items: [
        { id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.6, y: 0, z: 3.2, scale: 1.0, rotY: 0.3 },
        { id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.5, y: 0, z: 3.2, scale: 1.0, rotY: -0.3 },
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
      logs: [{ id: 'lg_v13', text: '🏰 双层复式 3D 梦想家落成！上传照片可智能改建异形 3D 豪宅~', ts: Date.now() }],
      updatedAt: Date.now(),
    };
  }

  let st = loadState();
  let editMode = false;
  let insideView = false;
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
    selRing: null, // 3D 脚下发光选中光圈！
    animId: 0,
    clock: null,
    theta: 0.54,
    phi: 1.08,
    radius: 22.5,
    target: { x: 0, y: 2.8, z: 0 },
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
  function refundHomeAiQuota() { const q = loadAiQuota(); if (q.count > 0) { q.count--; saveAiQuota(q); } renderAiQuotaBadge(); }
  function renderAiQuotaBadge() {
    const rem = getHomeAiRemaining();
    if ($('homeAiQuotaBadge')) $('homeAiQuotaBadge').textContent = `今日剩余 ${rem}/${HOME_AI_DAILY_LIMIT} 次`;
    if ($('btnHomeAiTab')) $('btnHomeAiTab').textContent = `✨ AI造3D(${rem})`;
  }

  function addLog(text) { st.logs.unshift({ id: uid('lg_'), text, ts: Date.now() }); st.logs = st.logs.slice(0, 20); }
  function syncHome() { const r = getRoom(); if (r) r.updatedAt = Date.now(); save(); bridge()?.publish('home_3d_sync', { snapshot: st }); }

  // ==================== 图片缓存 IndexedDB + KVDB ====================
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
    try { const db = await openImgDb(); db.transaction(IMG_STORE, 'readwrite').objectStore(IMG_STORE).put({ id, dataUrl }); } catch {}
  }
  async function loadAllImgsLocal() {
    try {
      const db = await openImgDb();
      const req = db.transaction(IMG_STORE, 'readonly').objectStore(IMG_STORE).getAll();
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
      if (rec && rec.dataUrl) { await saveImgLocal(imgId, rec.dataUrl); rebuildScene(true); return rec.dataUrl; }
    } catch {} finally { imgFetching.delete(imgId); }
    return null;
  }
  async function storeAndSyncImage(dataUrl) {
    const id = uid('img_');
    await saveImgLocal(id, dataUrl);
    if (window.BunnySync?.isConnected?.()) window.BunnySync.putJsonBlob('h3d_' + id, { id, dataUrl }).catch(() => {});
    return id;
  }

  // 智能视觉分析上传的照片：提取墙色、地板色、氛围色、并智能推荐最贴合的 3D 异形建筑！
  function analyzeAndProcessPhoto(file, maxEdge = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const sampleRegion = (y0, y1) => {
          const sy = Math.floor(h * y0), sh = Math.max(1, Math.floor(h * (y1 - y0)));
          const data = ctx.getImageData(0, sy, w, sh).data;
          let r = 0, g = 0, b = 0, n = 0;
          const step = Math.max(4, Math.floor((w * sh) / 160)) * 4;
          for (let i = 0; i < data.length; i += step) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
          return n ? [r / n, g / n, b / n] : [245, 238, 230];
        };

        const toHex = ([r, g, b], lift = 0) => '#' + [r, g, b].map(v => Math.min(255, Math.max(40, Math.round(v * (1 - lift) + 255 * lift))).toString(16).padStart(2, '0')).join('');

        let topRgb = [245, 240, 235], midRgb = [238, 228, 218], botRgb = [210, 190, 168];
        try {
          topRgb = sampleRegion(0, 0.25);
          midRgb = sampleRegion(0.25, 0.72);
          botRgb = sampleRegion(0.72, 1.0);
        } catch {}

        const aspect = w / Math.max(1, h);
        const topBlueScore = topRgb[2] - (topRgb[0] + topRgb[1]) * 0.5;
        const warmWoodScore = (botRgb[0] - botRgb[2]) + (midRgb[0] - midRgb[2]) * 0.5;
        const avgLum = (midRgb[0] + midRgb[1] + midRgb[2]) / 3;

        // 根据照片特征自动匹配最逼真的非正方形 3D 建筑户型！
        let suggestedArch = 'l_villa';
        if (topBlueScore > 20) suggestedArch = 'bay_sea';          // 照片含大片蓝天/海景 → 弧形海景全景玻璃房
        else if (aspect < 0.92) suggestedArch = 'loft_duplex';     // 竖构图/挑高空间 → 双层挑高复式 Loft（带楼梯）
        else if (warmWoodScore > 42 && avgLum < 155) suggestedArch = 'attic_cabin'; // 暖木温馨暗调 → 尖顶木屋阁楼
        else if (aspect > 1.38) suggestedArch = 'l_villa';         // 宽横大客厅 → L 型宽奢大平层
        else suggestedArch = 'loft_duplex';

        resolve({
          dataUrl: c.toDataURL('image/jpeg', quality),
          aspect,
          suggestedArch,
          wallColor: toHex(midRgb, 0.35),
          floorColor: toHex(botRgb, 0.12),
          ambientHex: toHex(topRgb, 0.45),
        });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  function makeSubCropTexture(dataUrl, sxPct, syPct, swPct, shPct) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 768; c.height = 512;
      c.getContext('2d').drawImage(img, Math.round(img.width * sxPct), Math.round(img.height * syPct), Math.max(1, Math.round(img.width * swPct)), Math.max(1, Math.round(img.height * shPct)), 0, 0, 768, 512);
      tex.image = c; tex.needsUpdate = true;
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

  function makeWoodFloorTexture(baseHex = '#dec6a8') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 512);
    const rows = 10, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,55,30,0.04)';
      ctx.fillRect(0, r * rh, 512, rh);
      ctx.strokeStyle = 'rgba(110,72,42,0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(512, r * rh); ctx.stroke();
      const off = (r % 2) * 128;
      for (let x = off; x < 512; x += 256) { ctx.beginPath(); ctx.moveTo(x, r * rh); ctx.lineTo(x, (r + 1) * rh); ctx.stroke(); }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    return tex;
  }

  function makeSkyTexture(wb) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    if (wb.isDay === 0) { g.addColorStop(0, '#0b1026'); g.addColorStop(0.55, '#1e1b4b'); g.addColorStop(1, '#4c1d95'); }
    else if (wb.sunsetHigh) { g.addColorStop(0, '#be123c'); g.addColorStop(0.45, '#fb7185'); g.addColorStop(1, '#fde68a'); }
    else if (wb.isRain) { g.addColorStop(0, '#475569'); g.addColorStop(0.6, '#94a3b8'); g.addColorStop(1, '#cbd5e1'); }
    else { g.addColorStop(0, '#0284c7'); g.addColorStop(0.55, '#7dd3fc'); g.addColorStop(1, '#fef9c3'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);
    if (wb.isDay === 0) {
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(380, 90, 24, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 50; i++) { ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#fff'; ctx.beginPath(); ctx.arc((i * 73) % 500, (i * 41) % 210, (i % 2) + 1.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (wb.sunsetHigh) {
      ctx.fillStyle = 'rgba(254,240,138,0.92)'; ctx.beginPath(); ctx.arc(256, 230, 46, 0, Math.PI * 2); ctx.fill();
    } else if (!wb.isRain) {
      ctx.fillStyle = 'rgba(254,240,138,0.9)'; ctx.beginPath(); ctx.arc(380, 88, 28, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = wb.isDay === 0 ? 'rgba(30,27,75,0.85)' : (wb.sunsetHigh ? 'rgba(136,19,55,0.52)' : 'rgba(59,130,246,0.34)');
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(130, 220, 260, 285); ctx.quadraticCurveTo(380, 225, 512, 280); ctx.lineTo(512, 384); ctx.lineTo(0, 384); ctx.closePath(); ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  // ==================== 5 种超真实异形 3D 建筑生成器 ====================
  function rebuildRoomShell() {
    if (!gfx.roomGroup) return;
    while (gfx.roomGroup.children.length) gfx.roomGroup.remove(gfx.roomGroup.children[0]);
    gfx.rainPoints = null;

    const room = getRoom();
    const bg = room.bg || {};
    const arch = bg.archType || 'loft_duplex';
    const wb = bridge() ? bridge().getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };

    const backData = bg.backImgId ? imgCache.get(bg.backImgId) : null;
    if (bg.backImgId && !backData) ensureImgLoaded(bg.backImgId);
    const leftData = bg.leftImgId ? imgCache.get(bg.leftImgId) : null;
    if (bg.leftImgId && !leftData) ensureImgLoaded(bg.leftImgId);
    const floorData = bg.floorImgId ? imgCache.get(bg.floorImgId) : null;
    if (bg.floorImgId && !floorData) ensureImgLoaded(bg.floorImgId);

    const floorTex = floorData ? textureFromDataUrl(floorData) : makeWoodFloorTexture(bg.floorColor || '#dec6a8');
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.06 });
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xe6d6c6, roughness: 0.78 });
    const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bg.wallColor || '#faf3eb'), roughness: 0.76, side: THREE.FrontSide });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.35, metalness: 0.65 });
    const oakMat = new THREE.MeshStandardMaterial({ color: 0xc5976c, roughness: 0.52 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.15 });

    // 主墙与左墙贴图（支持 5 面实景透视投影）
    const isPhoto = !!backData;
    const backWallMat = isPhoto
      ? new THREE.MeshStandardMaterial({ map: bg.isSplit5 ? makeSubCropTexture(backData, 0.20, 0.14, 0.60, 0.66) : textureFromDataUrl(backData), roughness: 0.56, side: THREE.FrontSide })
      : wallMat;
    const leftWallMat = leftData
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(leftData), roughness: 0.56, side: THREE.FrontSide })
      : (isPhoto && bg.isSplit5 ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.0, 0.14, 0.26, 0.68), roughness: 0.58, side: THREE.FrontSide }) : wallMat);
    const rightWallMat = (isPhoto && bg.isSplit5)
      ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.74, 0.14, 0.26, 0.68), roughness: 0.58, side: THREE.FrontSide })
      : wallMat;

    const addRectSlab = (w, d, x = 0, z = 0, y = -0.28, h = 0.56, topM = floorMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [slabMat, slabMat, topM, slabMat, slabMat, slabMat]);
      m.position.set(x, y, z); m.receiveShadow = true; gfx.roomGroup.add(m);
    };

    let lightH = 7.2;

    if (arch === 'loft_duplex') {
      // ========== 户型 1：双层挑高复式 Loft（16×9.2×14 + 二层实木夹层 + 11阶悬浮实木楼梯 + 玻璃护栏！） ==========
      const W = 16, H = 9.2, D = 14;
      lightH = 8.4;
      addRectSlab(W + 0.4, D + 0.4, 0, 0);

      // 三面挑高墙体（单面内向剔除，不遮视线）
      const bw = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backWallMat);
      bw.position.set(0, H / 2, -D / 2); bw.receiveShadow = true; gfx.roomGroup.add(bw);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), leftWallMat);
      lw.position.set(-W / 2, H / 2, 0); lw.rotation.y = Math.PI / 2; lw.receiveShadow = true; gfx.roomGroup.add(lw);
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), rightWallMat);
      rw.position.set(W / 2, H / 2, 0); rw.rotation.y = -Math.PI / 2; rw.receiveShadow = true; gfx.roomGroup.add(rw);

      // 二层夹层楼板（挑高 4.6m，占后半区，真正复式立体感！）
      const mez = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.36, 5.4), [trimMat, trimMat, floorMat, trimMat, trimMat, trimMat]);
      mez.position.set(2.7, 4.6, -4.3); mez.castShadow = true; mez.receiveShadow = true; gfx.roomGroup.add(mez);
      // 二层无框玻璃护栏 + 实木扶手
      const railGlass = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.05, 0.08), glassMat);
      railGlass.position.set(2.7, 5.3, -1.65); gfx.roomGroup.add(railGlass);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.09, 0.12), oakMat);
      railTop.position.set(2.7, 5.86, -1.65); gfx.roomGroup.add(railTop);
      // 二层左侧护栏
      const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 5.3), glassMat);
      railSide.position.set(-2.55, 5.3, -4.3); gfx.roomGroup.add(railSide);
      // 二层小床与暖灯装饰
      const upBed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 2.5), new THREE.MeshStandardMaterial({ color: 0xfff1f2 }));
      upBed.position.set(5.4, 5.05, -4.8); upBed.castShadow = true; gfx.roomGroup.add(upBed);

      // 11 阶实木悬浮楼梯（沿右后侧一路通向二层夹层！）
      for (let i = 0; i < 11; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.56), oakMat);
        step.position.set(6.8, 0.38 + i * 0.41, 3.6 - i * 0.52);
        step.castShadow = true; step.receiveShadow = true;
        gfx.roomGroup.add(step);
      }

      // 左侧 7.5m 挑高双层落地幕墙窗
      if (!isPhoto && bg.showWindow !== false) {
        const sky = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 7.6), new THREE.MeshBasicMaterial({ map: makeSkyTexture(wb) }));
        sky.position.set(-5.0, 4.4, -D / 2 + 0.06); gfx.roomGroup.add(sky);
        [[5.4, 0.16, -5.0, 8.2], [5.4, 0.16, -5.0, 0.6], [5.4, 0.12, -5.0, 4.5], [0.14, 7.7, -7.6, 4.4], [0.14, 7.7, -2.4, 4.4]].forEach(([bw2, bh2, bx, by]) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(bw2, bh2, 0.14), darkMetal);
          bar.position.set(bx, by, -D / 2 + 0.1); gfx.roomGroup.add(bar);
        });
      }
    } else if (arch === 'l_villa') {
      // ========== 户型 2：L 型宽奢大平层（主客厅 + 右后方独立餐厅露台 + 大理石岛台 + 拱门隔断） ==========
      const W = 16, H = 7.4, D = 13;
      addRectSlab(16.4, 13.4, 0, 0);
      // 额外伸出的 L 型餐厅/阳光房翼区！
      addRectSlab(7.2, 6.2, 11.4, -3.6);

      const bw = new THREE.Mesh(new THREE.PlaneGeometry(23.2, H), backWallMat);
      bw.position.set(3.6, H / 2, -6.5); bw.receiveShadow = true; gfx.roomGroup.add(bw);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), leftWallMat);
      lw.position.set(-8, H / 2, 0); lw.rotation.y = Math.PI / 2; lw.receiveShadow = true; gfx.roomGroup.add(lw);
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(6.2, H), rightWallMat);
      rw.position.set(15.0, H / 2, -3.6); rw.rotation.y = -Math.PI / 2; rw.receiveShadow = true; gfx.roomGroup.add(rw);

      // L 型连接处的黑框拱形玻璃隔断 + 大理石中岛吧台
      const island = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.35), new THREE.MeshStandardMaterial({ color: 0xfffdfa, roughness: 0.25 }));
      island.position.set(10.8, 0.525, -3.4); island.castShadow = true; island.receiveShadow = true; gfx.roomGroup.add(island);
      const archPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 0.14), darkMetal);
      archPillar.position.set(8.0, 2.6, -6.3); gfx.roomGroup.add(archPillar);
      const archTop = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 10, 24, Math.PI), darkMetal);
      archTop.position.set(9.5, 4.4, -6.3); gfx.roomGroup.add(archTop);

      if (!isPhoto && bg.showWindow !== false) {
        const sky = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.0), new THREE.MeshBasicMaterial({ map: makeSkyTexture(wb) }));
        sky.position.set(-3.2, 3.6, -6.44); gfx.roomGroup.add(sky);
      }
    } else if (arch === 'bay_sea') {
      // ========== 户型 3：八角弧形全景海景玻璃房（多面环绕落地窗 + 外挑海景木露台！） ==========
      const H = 7.4;
      // 室内八角形地板 + 外挑海景大露台
      const octFloor = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.5, 0.56, 8), [slabMat, floorMat, slabMat]);
      octFloor.position.set(0, -0.28, 0); octFloor.receiveShadow = true; gfx.roomGroup.add(octFloor);
      // 外挑露台甲板
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.35, 4.4), oakMat);
      deck.position.set(0, -0.22, -8.8); deck.receiveShadow = true; gfx.roomGroup.add(deck);
      const deckRail = new THREE.Mesh(new THREE.BoxGeometry(12, 1.0, 0.08), glassMat);
      deckRail.position.set(0, 0.45, -10.9); gfx.roomGroup.add(deckRail);

      // 5 面弧形环绕全景落地窗（面向后方和两侧，绝非正方形！）
      const skyTex = isPhoto ? textureFromDataUrl(backData) : makeSkyTexture(wb);
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI * 0.85 + i * (Math.PI * 0.425);
        const R = 8.4;
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, H - 0.6), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.FrontSide }));
        pane.position.set(Math.sin(ang) * R, H / 2, Math.cos(ang) * R);
        pane.lookAt(0, H / 2, 0);
        gfx.roomGroup.add(pane);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, H, 10), trimMat);
        col.position.set(Math.sin(ang + 0.21) * R, H / 2, Math.cos(ang + 0.21) * R);
        gfx.roomGroup.add(col);
      }
    } else if (arch === 'attic_cabin') {
      // ========== 户型 4：尖顶人字坡屋顶治愈木屋阁楼（斜坡顶 + 粗实木横梁 + 屋顶天窗！） ==========
      const W = 15.6, D = 14, sideH = 4.2, peakH = 8.8;
      lightH = 7.4;
      addRectSlab(W + 0.4, D + 0.4, 0, 0);

      // 后方五边形山墙（人字屋顶形状！）
      const shape = new THREE.Shape();
      shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, sideH);
      shape.lineTo(0, peakH); shape.lineTo(-W / 2, sideH); shape.closePath();
      const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape), backWallMat);
      gable.position.set(0, 0, -D / 2); gable.receiveShadow = true; gfx.roomGroup.add(gable);

      // 左/右矮墙 + 人字形斜坡木屋顶
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, sideH), leftWallMat);
      lw.position.set(-W / 2, sideH / 2, 0); lw.rotation.y = Math.PI / 2; gfx.roomGroup.add(lw);
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(D, sideH), rightWallMat);
      rw.position.set(W / 2, sideH / 2, 0); rw.rotation.y = -Math.PI / 2; gfx.roomGroup.add(rw);

      const slopeLen = Math.hypot(W / 2, peakH - sideH);
      const slopeAng = Math.atan2(peakH - sideH, W / 2);
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xe7cfa8, roughness: 0.72, side: THREE.FrontSide });
      const leftRoof = new THREE.Mesh(new THREE.PlaneGeometry(slopeLen, D), roofMat);
      leftRoof.position.set(-W / 4, (sideH + peakH) / 2, 0);
      leftRoof.rotation.x = Math.PI / 2; leftRoof.rotation.y = slopeAng; gfx.roomGroup.add(leftRoof);
      // 3 根粗实木横梁
      [-4.2, 0, 4.2].forEach(z => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.28, 0.28), oakMat);
        beam.position.set(0, sideH + 0.4, z); gfx.roomGroup.add(beam);
      });
      // 山墙三角拱窗
      if (!isPhoto && bg.showWindow !== false) {
        const sky = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), new THREE.MeshBasicMaterial({ map: makeSkyTexture(wb) }));
        sky.position.set(0, 5.4, -D / 2 + 0.08); gfx.roomGroup.add(sky);
      }
    } else {
      // ========== 户型 5：按上传照片比例动态定制的 5 面立体实景纵深厅 ==========
      const asp = Math.max(0.85, Math.min(1.9, bg.photoAspect || 1.45));
      const W = +(13.5 * Math.min(1.35, asp)).toFixed(1);
      const H = 7.4, D = 14.5;
      const floor5Mat = isPhoto && bg.isSplit5 && !floorData
        ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.08, 0.74, 0.84, 0.26), roughness: 0.45 })
        : floorMat;
      addRectSlab(W + 0.4, D + 0.4, 0, 0, -0.28, 0.56, floor5Mat);

      const bw = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backWallMat);
      bw.position.set(0, H / 2, -D / 2); bw.receiveShadow = true; gfx.roomGroup.add(bw);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), leftWallMat);
      lw.position.set(-W / 2, H / 2, 0); lw.rotation.y = Math.PI / 2; gfx.roomGroup.add(lw);
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), rightWallMat);
      rw.position.set(W / 2, H / 2, 0); rw.rotation.y = -Math.PI / 2; gfx.roomGroup.add(rw);
      const ceilM = isPhoto && bg.isSplit5
        ? new THREE.MeshStandardMaterial({ map: makeSubCropTexture(backData, 0.12, 0.0, 0.76, 0.22), roughness: 0.75, side: THREE.FrontSide })
        : new THREE.MeshStandardMaterial({ color: 0xfffcf8, roughness: 0.85, side: THREE.FrontSide });
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilM);
      ceil.position.set(0, H, 0); ceil.rotation.x = Math.PI / 2; gfx.roomGroup.add(ceil);
    }

    // 客厅大奶油地毯 + 顶部暖光轻奢环灯（所有户型标配高级氛围光）
    if (!floorData && arch !== 'photo_interior') {
      const rug = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0xfff9f5, roughness: 0.95 }));
      rug.position.set(0.6, 0.025, 0.9); rug.receiveShadow = true; gfx.roomGroup.add(rug);
    }

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), oakMat);
    cord.position.set(0.3, lightH + 0.6, 0.4); gfx.roomGroup.add(cord);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 12, 36), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.75 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0.3, lightH - 0.05, 0.4); gfx.roomGroup.add(ring);
    const warmLight = new THREE.PointLight(new THREE.Color(bg.ambientTint || '#ffe7c2'), wb.isDay === 0 ? 1.55 : 0.95, 34);
    warmLight.position.set(0.3, lightH - 0.4, 0.4); warmLight.castShadow = true; gfx.roomGroup.add(warmLight);
  }

  // ==================== 3D 选中脚下发光光圈（防误点神器！） ====================
  function ensureSelectionRing() {
    if (gfx.selRing || !gfx.scene) return;
    const g = new THREE.Group();
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.82, 1.02, 36),
      new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    inner.rotation.x = -Math.PI / 2;
    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(1.14, 0.045, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    outer.rotation.x = Math.PI / 2;
    g.add(inner, outer);
    g.position.y = 0.06;
    g.visible = false;
    gfx.scene.add(g);
    gfx.selRing = g;
  }

  function updateSelectionRing() {
    if (!gfx.selRing) return;
    if (!editMode || !selectedId) {
      gfx.selRing.visible = false;
      return;
    }
    const mesh = gfx.itemMeshes.get(selectedId);
    if (!mesh) { gfx.selRing.visible = false; return; }
    gfx.selRing.visible = true;
    gfx.selRing.position.set(mesh.position.x, 0.07, mesh.position.z);
  }

  // ==================== 摆件构建（使用图 2 同款治愈 Q 萌 3D 企鹅小羊 + 成长缩放！） ====================
  function build3DPhotoObject(it) {
    const g = new THREE.Group();
    const dataUrl = imgCache.get(it.imgId);
    if (!dataUrl && it.imgId) ensureImgLoaded(it.imgId);
    const photoMat = dataUrl ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(dataUrl), roughness: 0.35 }) : new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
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
        const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.09), woodMat); border.castShadow = true; panel.add(border);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); front.position.z = 0.05; panel.add(front);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); back.position.z = -0.05; back.rotation.y = Math.PI; panel.add(back);
        panel.position.set(s * (w * 0.48), h / 2 + 0.06, 0); panel.rotation.y = -s * 0.28; g.add(panel);
      });
    } else {
      const w = 1.75 * Math.min(1.25, aspect), h = w / aspect;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.16, 0.55), woodMat); base.position.y = 0.08; base.castShadow = true; g.add(base);
      const card = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.32, 0.1), whiteMat); card.position.set(0, h / 2 + 0.26, 0); card.castShadow = true; g.add(card);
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

        const matOpts = { color: new THREE.Color(p.color || '#fbcfe8'), roughness: p.glossy ? 0.18 : 0.62, metalness: p.metal ? 0.48 : 0.05 };
        if (p.emissive) { matOpts.emissive = new THREE.Color(p.emissive === true ? (p.color || '#fde047') : p.emissive); matOpts.emissiveIntensity = 0.72; }
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matOpts));
        mesh.position.set(pos[0], pos[1], pos[2]); mesh.rotation.set(rot[0], rot[1], rot[2]);
        if (p.shape === 'sphere') mesh.scale.set(1, s[1] / Math.max(0.05, s[0]), s[2] / Math.max(0.05, s[0]));
        mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
      } catch {}
    });
    return g;
  }

  function build3DSignObject(it) {
    const g = new THREE.Group();
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    const style = it.textStyle || 'neon';
    if (style === 'wood') { ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, 512, 160); ctx.strokeStyle = '#d97706'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 498, 146); ctx.fillStyle = '#78350f'; }
    else { ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, 512, 160); ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, 500, 148); ctx.fillStyle = '#fbcfe8'; }
    ctx.font = 'bold 48px "PingFang SC","Microsoft YaHei",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(it.text || '我们的小屋').slice(0, 14), 256, 82);
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.94, 0.16), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.35, emissive: style === 'neon' ? new THREE.Color(0x50183a) : new THREE.Color(0x000000) }));
    board.position.y = 0.72; board.castShadow = true; g.add(board);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 0.48), new THREE.MeshStandardMaterial({ color: 0xd9a77a }));
    stand.position.y = 0.08; stand.castShadow = true; g.add(stand);
    return g;
  }

  function rebuildItems() {
    if (!gfx.itemGroup) return;
    while (gfx.itemGroup.children.length) gfx.itemGroup.remove(gfx.itemGroup.children[0]);
    gfx.itemMeshes.clear(); gfx.spinMeshes = []; gfx.penguinMesh = null; gfx.sheepMesh = null;

    const growth = bridge()?.getGrowthInfo ? bridge().getGrowthInfo() : { cur: { lv: 1, scale: 0.85 } };
    const room = getRoom();
    room.items.forEach(it => {
      let obj;
      let sc = it.scale || 1;
      if (it.kind === 'duo_penguin') {
        obj = window.Bunny3DMascot ? window.Bunny3DMascot.buildChibi3DPenguin(growth.cur.lv) : new THREE.Group();
        gfx.penguinMesh = obj;
        sc = (it.scale || 1) * (growth.cur.scale * 1.15);
      } else if (it.kind === 'duo_sheep') {
        obj = window.Bunny3DMascot ? window.Bunny3DMascot.buildChibi3DSheep(growth.cur.lv) : new THREE.Group();
        gfx.sheepMesh = obj;
        sc = (it.scale || 1) * (growth.cur.scale * 1.15);
      } else if (it.kind === 'photo3d') obj = build3DPhotoObject(it);
      else if (it.kind === 'ai3d') obj = build3DCustomParts(it.parts);
      else if (it.kind === 'sign3d') obj = build3DSignObject(it);
      else return;

      obj.position.set(it.x || 0, it.y || 0, it.z || 0);
      obj.rotation.y = it.rotY || 0;
      obj.scale.set(sc, sc, sc);
      obj.userData.itemId = it.id;
      gfx.itemGroup.add(obj);
      gfx.itemMeshes.set(it.id, obj);
    });
    updateSelectionRing();
  }

  function rebuildScene(force = false) {
    if (!gfx.ready) return;
    const room = getRoom();
    const gLv = bridge()?.getGrowthInfo ? bridge().getGrowthInfo().cur.lv : 1;
    const sig = JSON.stringify({ bg: room.bg, items: room.items, gLv });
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
      gfx.target = { x: 0, y: 2.3, z: -0.6 }; gfx.radius = 5.4; gfx.theta = 0.08; gfx.phi = 1.44;
    } else {
      gfx.target = { x: 0, y: 2.8, z: 0 }; gfx.radius = 22.5; gfx.theta = 0.54; gfx.phi = 1.08;
    }
    updateCameraPosition();
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 走进屋内';
  }

  function initThreeEngine() {
    const host = $('homeFreeStage');
    if (!host || gfx.ready || !window.THREE) return;
    const w = Math.max(280, host.clientWidth || 360), h = Math.max(280, host.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = ''; host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w / h, 0.2, 130);

    scene.add(new THREE.HemisphereLight(0xfffaf5, 0xffd6e7, 0.96));
    const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.78);
    dirLight.position.set(11, 20, 13); dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -14; dirLight.shadow.camera.right = 14;
    dirLight.shadow.camera.top = 14; dirLight.shadow.camera.bottom = -14;
    scene.add(dirLight);

    const roomGroup = new THREE.Group(), itemGroup = new THREE.Group();
    scene.add(roomGroup); scene.add(itemGroup);

    gfx.renderer = renderer; gfx.scene = scene; gfx.camera = camera;
    gfx.roomGroup = roomGroup; gfx.itemGroup = itemGroup;
    gfx.clock = new THREE.Clock(); gfx.raycaster = new THREE.Raycaster();
    gfx.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    gfx.ready = true;

    ensureSelectionRing();
    updateCameraPosition();
    rebuildScene(true);
    bind3DGestures(renderer.domElement);

    if (window.ResizeObserver) new ResizeObserver(() => resize3D()).observe(host);
    window.addEventListener('resize', resize3D);

    const animate = () => {
      gfx.animId = requestAnimationFrame(animate);
      const t = gfx.clock.getElapsedTime();
      if (gfx.penguinMesh) gfx.penguinMesh.position.y = Math.sin(t * 2.1) * 0.035;
      if (gfx.sheepMesh) {
        gfx.sheepMesh.position.y = Math.sin(t * 1.9 + 1.2) * 0.03;
        gfx.sheepMesh.rotation.z = Math.sin(t * 1.2) * 0.025;
      }
      gfx.spinMeshes.forEach(m => { m.rotation.y += 0.008; m.rotation.x = Math.sin(t * 0.9) * 0.14; });
      if (gfx.selRing && gfx.selRing.visible) {
        const pulse = 1 + Math.sin(t * 5) * 0.08;
        gfx.selRing.scale.set(pulse, 1, pulse);
        gfx.selRing.rotation.y = t * 1.2;
      }
      renderer.render(scene, camera);
    };
    animate();
  }

  function resize3D() {
    const host = $('homeFreeStage'); if (!host || !gfx.ready) return;
    const w = Math.max(100, host.clientWidth), h = Math.max(100, host.clientHeight);
    gfx.camera.aspect = w / h; gfx.camera.updateProjectionMatrix();
    gfx.renderer.setSize(w, h, false);
    gfx.renderer.domElement.style.width = '100%'; gfx.renderer.domElement.style.height = '100%';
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
      return new THREE.Vector2(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1);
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
        if (hitId) {
          selectedId = hitId; dragItemId = hitId; mode = 'drag_item';
          updateSelectionRing();
          renderEditDock();
          return;
        }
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
        gfx.radius = Math.max(3.5, Math.min(36, gfx.radius - (dist - lastPinchDist) * 0.045));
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
            it.x = Math.max(-7.6, Math.min(13.5, +hitPt.x.toFixed(2)));
            it.z = Math.max(-6.4, Math.min(6.4, +hitPt.z.toFixed(2)));
            mesh.position.x = it.x; mesh.position.z = it.z;
            updateSelectionRing();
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
      gfx.radius = Math.max(3.5, Math.min(36, gfx.radius + e.deltaY * 0.015));
      updateCameraPosition();
    }, { passive: false });
  }

  // ==================== 拍照智能设计 3D 异形房子（不再死板正方形！） ====================
  async function applyPhotoTo3DRoom(file, targetWall = 'all') {
    if (!file) return;
    try {
      bridge()?.toast('🏛️ 正在分析照片结构并为你定制 3D 异形房型...');
      const info = await analyzeAndProcessPhoto(file, 1280, 0.82);
      const imgId = await storeAndSyncImage(info.dataUrl);
      const room = getRoom();
      room.bg.mode = 'photo_room';
      room.bg.wallColor = info.wallColor;
      room.bg.floorColor = info.floorColor;
      room.bg.ambientTint = info.ambientHex;
      room.bg.photoAspect = info.aspect;

      if (targetWall === 'all') {
        // 自动根据照片构图与光影特征切换为最匹配的真实 3D 异形房型（双层复式/L型厅/海景玻璃房/木屋阁楼）！
        room.bg.archType = info.suggestedArch;
        room.bg.backImgId = imgId;
        room.bg.leftImgId = '';
        room.bg.floorImgId = '';
        room.bg.isSplit5 = true;
      } else if (targetWall === 'back') {
        room.bg.backImgId = imgId; room.bg.isSplit5 = false;
      } else if (targetWall === 'left') {
        room.bg.leftImgId = imgId;
      } else if (targetWall === 'floor') {
        room.bg.floorImgId = imgId;
      }

      const archLabel = ARCH_NAMES[room.bg.archType] || '3D 实景房';
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      addLog(`🏛️ ${who} 根据照片设计了「${archLabel}」3D 空间！`);
      syncHome();
      rebuildScene(true);
      renderHome();
      bridge()?.hearts(12, ['🏛️', '✨', '💕']);
      bridge()?.toast(`✨ 已按照片特征改建为【${archLabel}】，下方也可随时换其他 3D 户型！`);
    } catch { bridge()?.toast('照片处理失败，请重试'); }
  }

  async function add3DPhotoItem(file, photoStyle = 'standee') {
    if (!file) return;
    try {
      const info = await analyzeAndProcessPhoto(file, 640, 0.78);
      const imgId = await storeAndSyncImage(info.dataUrl);
      const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
      const names = { standee: '3D照片立牌', wall_frame: '3D挂墙画框', cube: '3D旋转魔方', screen: '3D立体屏风' };
      const isWall = photoStyle === 'wall_frame';
      const item = {
        id: uid('p3d_'), kind: 'photo3d', photoStyle, imgId, aspect: info.aspect,
        name: names[photoStyle] || '3D照片摆件',
        x: isWall ? 0 : +(Math.random() * 6 - 3).toFixed(2), y: 0, z: isWall ? -6.6 : +(Math.random() * 5 - 2).toFixed(2), scale: 1, rotY: 0,
      };
      room.items.push(item);
      addLog(`🖼️ ${who} 放入了【${item.name}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🧊', '🖼️', '💕']);
      bridge()?.toast(`✨ 【${item.name}】已放进 3D 别墅！`);
    } catch { bridge()?.toast('生成失败，请重试'); }
  }

  async function createAiItem(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) { bridge()?.toast(`✨ 3D 造物今日 ${HOME_AI_DAILY_LIMIT} 次已用完，明天 0 点刷新~`); return; }
    isGenerating = true; setAiBusyUI(true, `✨ 正在捏制 Q 萌 3D 摆件「${prompt}」...`);

    const sys = [
      '你是治愈系软糯 Q 萌粘土风（类似韩国手绘奶油萌宠/动森风格）3D 设计师。',
      '请把用户描述的家具/萌宠设计成一个纯 JSON 数组（不要任何解释）：',
      '[{"shape":"box|sphere|cylinder|cone|torus","pos":[x,y,z],"size":[sx,sy,sz],"rot":[rx,ry,rz],"color":"#hex","emissive":false,"glossy":false}]',
      '配色偏奶油白、樱花粉、宝宝蓝、薄荷绿、暖杏色等柔和治愈马卡龙色；造型圆润可爱；底面贴 y=0，宽深 1.0~3.2，高 0.7~3.0，用 5~14 个部件。只输出纯 JSON 数组！',
    ].join('\n');

    try {
      const res = await fetch(DEFAULT_AI_PROXY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'system', content: sys }, { role: 'user', content: `请用超萌治愈奶油风设计 3D：${prompt}` }], temperature: 0.68, max_tokens: 1400 }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error('服务繁忙');
      const m = (json?.choices?.[0]?.message?.content || '').match(/\[[\s\S]*\]/);
      if (!m) throw new Error('请换个可爱描述再试');
      const parts = JSON.parse(m[0]);
      if (!Array.isArray(parts) || !parts.length) throw new Error('部件为空');

      const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
      room.items.push({ id: uid('ai3d_'), kind: 'ai3d', name: prompt.slice(0, 16), parts: parts.slice(0, 18), x: +(Math.random() * 6 - 3).toFixed(2), y: 0, z: +(Math.random() * 5 - 2).toFixed(2), scale: 1, rotY: 0 });
      addLog(`✨ ${who} 捏出了软萌 3D【${prompt.slice(0, 14)}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['✨', '🌸', '💕']);
      bridge()?.toast(`✨ 超萌 3D【${prompt.slice(0, 14)}】已放进小屋！`);
    } catch (err) {
      refundHomeAiQuota();
      bridge()?.toast('⚠️ 造物失败（已退还次数）：' + err.message);
    } finally { isGenerating = false; setAiBusyUI(false); }
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim(); if (!text) return;
    const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
    room.items.push({ id: uid('sg_'), kind: 'sign3d', name: text.slice(0, 14), text: text.slice(0, 16), textStyle: style, x: 0, y: 0, z: -3.2, scale: 1, rotY: 0 });
    addLog(`✍️ ${who} 摆上了 3D 灯牌「${text.slice(0, 14)}」`);
    syncHome(); rebuildScene(true); renderHome();
  }

  function setAiBusyUI(busy, tip = '') {
    if ($('btnHomeAiMakeItem')) $('btnHomeAiMakeItem').disabled = busy;
    if ($('homeAiStatus')) { $('homeAiStatus').style.display = busy ? 'block' : 'none'; $('homeAiStatus').textContent = tip; }
  }

  function renderEditDock() {
    const dock = $('homeEditDock'); if (!dock) return;
    const isImm = !!document.querySelector('.free-home-card.grand-landscape, .free-home-card.grand-fullscreen');
    if (!editMode || isImm) { dock.style.display = 'none'; updateSelectionRing(); return; }
    dock.style.display = 'flex';
    const room = getRoom(), it = room.items.find(x => x.id === selectedId);
    if ($('editDockTitle')) $('editDockTitle').textContent = it ? `🔵 选中：${it.name}` : '点中 3D 物品（脚下亮圈即可拖）';
    ['btn3dSmaller', 'btn3dBigger', 'btn3dRot', 'btn3dDel'].forEach(id => { if ($(id)) $(id).disabled = !it; });
    updateSelectionRing();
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
      const name = prompt('给新 3D 房子起个名字（如：海景玻璃房、森林木屋）：', '海景玻璃房');
      if (!name || !name.trim()) return;
      const archGuess = name.includes('海') ? 'bay_sea' : (name.includes('木') || name.includes('阁') ? 'attic_cabin' : 'l_villa');
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm3d_'), archGuess);
      st.rooms.push(nr); st.activeRoomId = nr.id; selectedId = null;
      addLog(`🚪 建造了新 3D 房【${nr.name}】`);
      syncHome(); rebuildScene(true); renderHome();
    });
  }

  function renderArchChips() {
    const host = $('archStyleChips'); if (!host) return;
    const cur = getRoom().bg?.archType || 'loft_duplex';
    host.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.arch === cur));
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    if (!gfx.ready && window.THREE) initThreeEngine();
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '双层复式梦想家';
    if ($('homeItemCount')) $('homeItemCount').textContent = ARCH_NAMES[room.bg?.archType] || '3D别墅';
    if ($('btnToggle3DEdit')) {
      $('btnToggle3DEdit').textContent = editMode ? '✓ 完成' : '✋ 移动';
      $('btnToggle3DEdit').classList.toggle('active-edit', editMode);
    }
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 走进屋内';
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wallColor || '#faf3eb';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floorColor || '#dec6a8';
    if ($('chkShowWeatherWin')) $('chkShowWeatherWin').checked = room.bg?.showWindow !== false;
    if ($('btnDelRoom')) $('btnDelRoom').style.display = st.rooms.length > 1 ? 'inline-flex' : 'none';

    renderRoomTabs(); renderArchChips(); renderEditDock(); renderAiQuotaBadge();
    setTimeout(resize3D, 40);

    const logHost = $('homeLogList');
    if (logHost) logHost.innerHTML = st.logs.slice(0, 6).map(l => `<div class="poke-item"><span>${esc(l.text)}</span><time>${new Date(l.ts).toTimeString().slice(0, 5)}</time></div>`).join('');
  }

  function applyRemoteEvent(evt, fromPartner) {
    if (!evt || evt.type !== 'home_3d_sync' || !evt.payload?.snapshot) return false;
    const remote = evt.payload.snapshot;
    if (!Array.isArray(remote.rooms) || !remote.rooms.length) return true;
    const prevSig = JSON.stringify(st.rooms);
    const localMap = new Map(st.rooms.map(r => [r.id, r]));
    remote.rooms.forEach(rr => { const lr = localMap.get(rr.id); if (!lr || (rr.updatedAt || 0) >= (lr.updatedAt || 0)) localMap.set(rr.id, rr); });
    st.rooms = Array.from(localMap.values());
    if (!st.rooms.some(r => r.id === st.activeRoomId)) st.activeRoomId = st.rooms[0].id;
    if (Array.isArray(remote.logs)) {
      const seen = new Set(st.logs.map(x => x.id));
      remote.logs.forEach(l => { if (!seen.has(l.id)) st.logs.push(l); });
      st.logs.sort((a, b) => b.ts - a.ts); st.logs = st.logs.slice(0, 20);
    }
    save();
    if (JSON.stringify(st.rooms) !== prevSig) {
      rebuildScene(); renderHome();
      if (fromPartner) bridge()?.toast('🏰 TA 刚刚装扮了我们的 3D 梦想家！');
    }
    return true;
  }

  async function initHome() {
    await loadAllImgsLocal();
    renderHome();

    $('btnToggle3DEdit')?.addEventListener('click', () => { editMode = !editMode; if (!editMode) selectedId = null; renderHome(); });
    $('btnToggleInside')?.addEventListener('click', () => applyViewPreset(!insideView));
    $('btnReset3DView')?.addEventListener('click', () => applyViewPreset(false));

    // 一键切换 5 种真实异形 3D 建筑结构
    $('archStyleChips')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const room = getRoom();
      room.bg.archType = btn.dataset.arch;
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.toast(`🏛️ 已改建为【${ARCH_NAMES[btn.dataset.arch] || '3D新房型'}】！`);
    }));

    const modifySel = fn => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      fn(it, room); syncHome(); rebuildScene(true); renderEditDock();
    };
    $('btn3dSmaller')?.addEventListener('click', () => modifySel(it => { it.scale = Math.max(0.45, +((it.scale || 1) - 0.15).toFixed(2)); }));
    $('btn3dBigger')?.addEventListener('click', () => modifySel(it => { it.scale = Math.min(2.6, +((it.scale || 1) + 0.15).toFixed(2)); }));
    $('btn3dRot')?.addEventListener('click', () => modifySel(it => { it.rotY = +(((it.rotY || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(2); }));
    $('btn3dDel')?.addEventListener('click', () => { modifySel((it, room) => { room.items = room.items.filter(x => x.id !== it.id); selectedId = null; }); renderHome(); });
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
      const next = prompt('给这个 3D 房子起个名字：', room.name);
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
      if (!v) { bridge()?.toast('输入任意可爱家具或萌宠，如：云朵沙发、粉色小猫窝'); return; }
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
      room.bg.wallColor = $('inpWallColor')?.value || '#faf3eb';
      room.bg.floorColor = $('inpFloorColor')?.value || '#dec6a8';
      room.bg.showWindow = !!$('chkShowWeatherWin')?.checked;
      syncHome(); rebuildScene(true);
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);
    $('chkShowWeatherWin')?.addEventListener('change', updateColors);

    $('btnFurnishModern')?.addEventListener('click', () => {
      const room = getRoom(), ids = new Set(room.items.map(x => x.id));
      makeModernLivingItems().forEach(it => { if (!ids.has(it.id)) room.items.push(it); });
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🛋️', '🏰', '✨']); bridge()?.toast('🛋️ 已一键摆好全套现代 3D 家具！');
    });

    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      room.bg = { archType: 'loft_duplex', mode: 'villa', wallColor: '#faf3eb', floorColor: '#dec6a8', ambientTint: '#fff2dc', showWindow: true, backImgId: '', leftImgId: '', floorImgId: '', photoAspect: 1.45, isSplit5: false };
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
      bridge()?.toast('🏰 已恢复默认双层复式 3D 梦想家');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      if (!room.items.some(x => x.kind === 'duo_penguin')) room.items.push({ id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.6, y: 0, z: 3.2, scale: 1.0, rotY: 0.3 });
      if (!room.items.some(x => x.kind === 'duo_sheep')) room.items.push({ id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.5, y: 0, z: 3.2, scale: 1.0, rotY: -0.3 });
      syncHome(); rebuildScene(true); renderHome();
    });
    $('btnDelRoom')?.addEventListener('click', () => {
      if (st.rooms.length <= 1) return;
      const room = getRoom();
      if (!confirm(`确定删除 3D 房子「${room.name}」吗？`)) return;
      st.rooms = st.rooms.filter(r => r.id !== room.id); st.activeRoomId = st.rooms[0].id;
      selectedId = null; syncHome(); rebuildScene(true); renderHome();
    });
  }

  window.BunnyHome = {
    init: initHome,
    render: renderHome,
    refreshGrowth: () => rebuildScene(true),
    createAiItem,
    createAiScene: () => bridge()?.toast('📸 点「📸 拍照设计3D房」拍一张照片即可智能大改 3D 房型！'),
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => {
      const room = getRoom();
      return `3D 房子「${room.name}」（${ARCH_NAMES[room.bg?.archType] || '3D别墅'}），共 ${room.items.length} 件 3D 物件`;
    },
  };
})();

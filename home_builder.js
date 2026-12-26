(() => {
  'use strict';

  // ==================== 🏡 企鹅与小羊 · 精雕 3D 庭院复式微缩别墅 + 真 .GLB 模型导入 V14 ====================
  // 核心大升级：
  // 1. 1:1 参照用户心仪的「庭院双层弧形微缩别墅」（图1）精雕真实 3D 建筑：
  //    - 实木框绿植庭院底座 + 层次草坪 + 石板花园小径 + 庭院树丛 & 景石 & 小水井 + 暖光庭院小路灯
  //    - 左侧 11 级白色曲线室外楼梯，顺着弧形挑空一路登上二楼
  //    - 一楼半圆形下沉客厅（红棕圆地毯 + 弧形软包沙发 + 木质矮茶几 + 落地全景推拉门 + 弧形玻璃护栏）
  //    - 二楼弧形无框玻璃大露台 + 圆形休闲茶座 + 左侧全木质温馨主卧（大床+枕头+木饰面墙+床头灯）
  //    - 二楼中间木质开放小厨房/书吧 + 顶部实木格栅凉棚 + 右侧圆桌小餐厅与花架绿植 + 真实分层暖光！
  // 2. 支持直接导入真实 `.glb` 3D 房子模型（如用混元3D/Tripo3D把任意照片转出的真3D网格），自动缩放居中+双人同步！
  // 3. 彻底取消「把整张模型图糊满两面墙」的畸变贴图，上传的参考图以高清立体画框优雅挂墙，不再拉变形！
  // 4. 移动物品时脚下高亮 3D 发光呼吸光圈，零误点。

  const LS_HOME_3D = 'penguin_sheep_home3d_v14';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;
  const IMG_DB = 'penguin_sheep_3dimgs_v1';
  const IMG_STORE = 'imgs';
  const GLB_DB = 'penguin_sheep_glb_v1';
  const GLB_STORE = 'models';
  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';
  const PHOTO_TO_3D_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/photo-to-3d';

  const ARCH_NAMES = {
    courtyard_villa: '🌿 庭院双层别墅',
    loft_duplex: '🏢 极简复式 Loft',
    bay_sea: '🌊 弧形海景玻璃房',
    attic_cabin: '🏡 尖顶木屋阁楼',
    custom_glb: '📸 照片生成的 3D 房子',
  };

  function makeDefaultRoom(name = '庭院双层梦想别墅', id = 'rm3d_main', archType = 'courtyard_villa') {
    return {
      id,
      name,
      bg: {
        archType,
        wallColor: '#faf4ec',
        floorColor: '#dec5a4',
        ambientTint: '#ffdfb0',
        showWindow: true,
        glbId: '',
        glbChunks: 0,
        glbRoomHash: '',
      },
      items: [
        // 默认让 3D 小企鹅和小绵羊站在庭院双层别墅温暖的二楼弧形大露台 / 庭院里！
        { id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.1, y: 0, z: 5.4, scale: 0.95, rotY: 0.25 },
        { id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.1, y: 0, z: 5.4, scale: 0.95, rotY: -0.25 },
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
      logs: [{ id: 'lg_v14', text: '🏡 庭院双层 3D 微缩别墅落成！单指 360° 欣赏每一层暖光与花园~', ts: Date.now() }],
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
  const glbCache = new Map(); // glbId -> ArrayBuffer
  const glbFetching = new Set();

  const gfx = {
    ready: false,
    renderer: null,
    scene: null,
    camera: null,
    roomGroup: null,
    itemGroup: null,
    selRing: null,
    animId: 0,
    clock: null,
    theta: 0.62,
    phi: 1.04,
    radius: 24.5,
    target: { x: 0, y: 2.2, z: 0.5 },
    penguinMesh: null,
    sheepMesh: null,
    spinMeshes: [],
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
  function consumeHomeAiQuota() { const q = loadAiQuota(); if (q.count >= HOME_AI_DAILY_LIMIT) return false; q.count++; saveAiQuota(q); renderAiQuotaBadge(); return true; }
  function refundHomeAiQuota() { const q = loadAiQuota(); if (q.count > 0) { q.count--; saveAiQuota(q); } renderAiQuotaBadge(); }
  function renderAiQuotaBadge() {
    const rem = getHomeAiRemaining();
    if ($('homeAiQuotaBadge')) $('homeAiQuotaBadge').textContent = `今日剩余 ${rem}/${HOME_AI_DAILY_LIMIT} 次`;
    if ($('btnHomeAiTab')) $('btnHomeAiTab').textContent = `✨ AI造3D(${rem})`;
  }

  function addLog(text) { st.logs.unshift({ id: uid('lg_'), text, ts: Date.now() }); st.logs = st.logs.slice(0, 20); }
  function syncHome() { const r = getRoom(); if (r) r.updatedAt = Date.now(); save(); bridge()?.publish('home_3d_sync', { snapshot: st }); }

  // ==================== IndexedDB（图片 & .GLB 3D 模型二进制缓存） ====================
  function openIdb(name, store) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(store)) req.result.createObjectStore(store, { keyPath: 'id' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function saveImgLocal(id, dataUrl) {
    imgCache.set(id, dataUrl);
    try { const db = await openIdb(IMG_DB, IMG_STORE); db.transaction(IMG_STORE, 'readwrite').objectStore(IMG_STORE).put({ id, dataUrl }); } catch {}
  }
  async function saveGlbLocal(id, buffer) {
    glbCache.set(id, buffer);
    try { const db = await openIdb(GLB_DB, GLB_STORE); db.transaction(GLB_STORE, 'readwrite').objectStore(GLB_STORE).put({ id, buffer }); } catch {}
  }
  async function loadAllLocalAssets() {
    try {
      const db1 = await openIdb(IMG_DB, IMG_STORE);
      const list1 = await new Promise(res => { const r = db1.transaction(IMG_STORE, 'readonly').objectStore(IMG_STORE).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); });
      list1.forEach(it => { if (it.id && it.dataUrl) imgCache.set(it.id, it.dataUrl); });
    } catch {}
    try {
      const db2 = await openIdb(GLB_DB, GLB_STORE);
      const list2 = await new Promise(res => { const r = db2.transaction(GLB_STORE, 'readonly').objectStore(GLB_STORE).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); });
      list2.forEach(it => { if (it.id && it.buffer) glbCache.set(it.id, it.buffer); });
    } catch {}
  }

  async function ensureImgLoaded(imgId) {
    if (!imgId || imgCache.has(imgId) || imgFetching.has(imgId) || !window.BunnySync?.getJsonBlob) return;
    imgFetching.add(imgId);
    try {
      const rec = await window.BunnySync.getJsonBlob('h3d_' + imgId);
      if (rec?.dataUrl) { await saveImgLocal(imgId, rec.dataUrl); rebuildScene(true); }
    } catch {} finally { imgFetching.delete(imgId); }
  }

  async function ensureGlbLoaded(glbId, chunks) {
    if (!glbId || !chunks || glbCache.has(glbId) || glbFetching.has(glbId) || !window.BunnySync?.downloadBinaryChunked) return;
    glbFetching.add(glbId);
    bridge()?.toast('📦 正在下载 TA 分享的真实 3D 模型...');
    try {
      const buf = await window.BunnySync.downloadBinaryChunked('glb_' + glbId, chunks);
      if (buf && buf.byteLength > 0) {
        await saveGlbLocal(glbId, buf);
        rebuildScene(true);
        bridge()?.toast('✨ 已加载 TA 的真实 3D 别墅模型！');
      }
    } catch {} finally { glbFetching.delete(glbId); }
  }

  async function storeAndSyncImage(dataUrl) {
    const id = uid('img_');
    await saveImgLocal(id, dataUrl);
    if (window.BunnySync?.isConnected?.()) window.BunnySync.putJsonBlob('h3d_' + id, { id, dataUrl }).catch(() => {});
    return id;
  }

  function processPhotoSimple(file, maxEdge = 768, quality = 0.80) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio)), h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve({ dataUrl: c.toDataURL('image/jpeg', quality), aspect: w / Math.max(1, h) });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  // ==================== 材质纹理生成器 ====================
  function makeWoodFloorTex(hex = '#dec5a4') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 10; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,55,30,0.05)';
      ctx.fillRect(0, r * 51.2, 512, 51.2);
      ctx.strokeStyle = 'rgba(110,72,42,0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * 51.2); ctx.lineTo(512, r * 51.2); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    return tex;
  }

  function makeGrassTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#738c4e'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#87a15d' : (i % 3 === 1 ? '#5e753c' : '#96ad69');
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 4);
    return tex;
  }

  function textureFromDataUrl(dataUrl) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = () => { tex.image = img; tex.needsUpdate = true; };
    img.src = dataUrl;
    return tex;
  }

  function makeSkyTexture(wb) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    if (wb.isDay === 0) { g.addColorStop(0, '#0b1026'); g.addColorStop(1, '#4c1d95'); }
    else if (wb.sunsetHigh) { g.addColorStop(0, '#be123c'); g.addColorStop(0.5, '#fb7185'); g.addColorStop(1, '#fde68a'); }
    else { g.addColorStop(0, '#0284c7'); g.addColorStop(0.6, '#7dd3fc'); g.addColorStop(1, '#fef9c3'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);
    return new THREE.CanvasTexture(c);
  }

  // ==================== 🌳 精致微缩树 / 灌木 / 庭院灯小部件 ====================
  function makeGardenTree(h = 3.2, foliageHex = 0x4f6f3b) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.19, h * 0.52, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
    );
    trunk.position.y = h * 0.26; trunk.castShadow = true; g.add(trunk);

    const leafM1 = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.85 });
    const leafM2 = new THREE.MeshStandardMaterial({ color: foliageHex + 0x10140a, roughness: 0.85 });
    [
      [0, h * 0.62, 0, 0.78, leafM1],
      [-0.42, h * 0.55, 0.22, 0.54, leafM2],
      [0.44, h * 0.58, -0.18, 0.56, leafM1],
      [0.05, h * 0.86, 0.05, 0.58, leafM2],
      [-0.22, h * 0.76, -0.32, 0.44, leafM1],
    ].forEach(([x, y, z, r, mat]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(x, y, z); puff.castShadow = true; puff.receiveShadow = true; g.add(puff);
    });
    return g;
  }

  // ==================== 🏡 1:1 精雕图 1 同款「庭院双层弧形微缩别墅」！ ====================
  function buildCourtyardDreamVilla(group, bg, wb) {
    const wallHex = bg.wallColor || '#faf4ec';
    const woodHex = bg.floorColor || '#dec5a4';

    const mPlaster = new THREE.MeshStandardMaterial({ color: new THREE.Color(wallHex), roughness: 0.72 });
    const mWood = new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(woodHex), roughness: 0.48 });
    const mWarmWood = new THREE.MeshStandardMaterial({ color: 0xc59262, roughness: 0.54 });
    const mDarkWood = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.68 });
    const mSoil = new THREE.MeshStandardMaterial({ color: 0x4b3527, roughness: 0.9 });
    const mGrass = new THREE.MeshStandardMaterial({ map: makeGrassTex(), roughness: 0.92 });
    const mSand = new THREE.MeshStandardMaterial({ color: 0xf4e4c8, roughness: 0.75 });
    const mRedRug = new THREE.MeshStandardMaterial({ color: 0x9c4a32, roughness: 0.92 });
    const mSofa = new THREE.MeshStandardMaterial({ color: 0xdccbb8, roughness: 0.82 });
    const mBed = new THREE.MeshStandardMaterial({ color: 0xf5e8d8, roughness: 0.85 });
    const mPillow = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.75 });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.30, roughness: 0.08, metalness: 0.15 });
    const mMetal = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.35, metalness: 0.65 });
    const mGlow = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });

    const box = (w, h, d, mat, x, y, z, shadow = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (shadow) { m.castShadow = true; m.receiveShadow = true; }
      group.add(m);
      return m;
    };

    // ===== 1. 微缩实木底座 + 绿植庭院花园 + 浅沙色庭院广场 =====
    box(17.8, 0.75, 17.8, mDarkWood, 0, -0.45, 0.4, false);
    box(17.2, 0.25, 17.2, mGrass, 0, -0.05, 0.4, false);
    // 庭院右前浅色沙石小广场 + 暖色圆形装饰石井
    const patio = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.16, 28), mSand);
    patio.position.set(3.2, 0.04, 5.1); patio.receiveShadow = true; group.add(patio);
    const well = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.55, 18), mPlaster);
    well.position.set(3.8, 0.35, 5.2); well.castShadow = true; group.add(well);

    // ===== 2. 建筑主体白色 L 形外墙（还原图1左上&右上厚实建筑墙体！） =====
    // 后墙 (z=-7.2) + 左墙 (x=-7.4) + 右墙 (x=6.8)
    box(14.8, 6.2, 0.55, mPlaster, -0.3, 3.1, -7.2);
    box(0.55, 6.2, 8.8, mPlaster, -7.4, 3.1, -3.0);
    box(0.55, 6.2, 11.4, mPlaster, 6.8, 3.1, -1.7);
    // 左卧室上方平整白屋顶
    box(7.8, 0.32, 6.2, mPlaster, -3.7, 6.1, -4.4);
    // 右前方落地黑色大玻璃窗（图1右下角暖光玻璃房！）
    box(0.45, 4.4, 4.2, mPlaster, 6.8, 2.2, 3.9);
    const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.5), new THREE.MeshBasicMaterial({ color: 0xffd79b }));
    winGlow.rotation.y = Math.PI / 2; winGlow.position.set(7.06, 2.1, 3.9); group.add(winGlow);
    // 黑框窗棂
    box(0.12, 3.7, 0.12, mMetal, 7.08, 2.1, 2.1, false);
    box(0.12, 3.7, 0.12, mMetal, 7.08, 2.1, 5.7, false);
    box(0.12, 3.7, 0.1, mMetal, 7.08, 2.1, 3.9, false);
    box(0.12, 0.12, 3.8, mMetal, 7.08, 3.9, 3.9, false);
    box(0.12, 0.12, 3.8, mMetal, 7.08, 0.3, 3.9, false);

    // ===== 3. 一楼半圆形下沉客厅（红棕圆地毯 + 弧形沙发 + 茶几 + 电视柜 + 弧形玻璃幕墙） =====
    box(13.8, 0.25, 8.6, mWood, -0.3, 0.12, -2.7);
    // 向前外凸的优雅弧形一楼露台底座
    const f1Arc = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.32, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mPlaster);
    f1Arc.position.set(-0.6, 0.16, 0.4); f1Arc.receiveShadow = true; group.add(f1Arc);
    // 一楼红棕色温暖圆地毯
    const rug1 = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.06, 30), mRedRug);
    rug1.position.set(-0.8, 0.30, 0.3); rug1.receiveShadow = true; group.add(rug1);
    // 一楼低矮木茶几 + 弧形客厅沙发 + 暖光电视矮柜
    box(1.5, 0.38, 0.95, mDarkWood, -0.8, 0.52, 0.3);
    box(3.4, 0.55, 1.15, mSofa, -1.0, 0.58, -1.55);
    box(3.4, 0.95, 0.26, mSofa, -1.0, 0.85, -2.05);
    box(2.5, 0.82, 0.55, mWarmWood, 1.8, 0.72, 1.1);
    // 一楼弧形玻璃护栏
    const gRail1 = new THREE.Mesh(new THREE.CylinderGeometry(4.95, 4.95, 1.05, 32, 1, true, -Math.PI * 0.42, Math.PI * 0.84), mGlass);
    gRail1.position.set(-0.6, 0.85, 0.4); group.add(gRail1);

    // ===== 4. 左侧 11 级白色雕塑曲线室外楼梯（图1最惊艳标志！） =====
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 0.62), mPlaster);
      step.position.set(-6.1 + Math.sin(t * 0.8) * 0.45, 0.22 + i * 0.28, 3.8 - i * 0.52);
      step.rotation.y = 0.22 - t * 0.18;
      step.castShadow = true; step.receiveShadow = true;
      group.add(step);
    }

    // ===== 5. 二楼悬挑弧形楼板 + 无框玻璃大露台 + 圆形休闲茶座 =====
    box(13.9, 0.34, 8.2, mWood, -0.3, 3.18, -3.0);
    // 二楼弧形挑出露台（还原图1优美曲线！）
    const f2Arc = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.85, 0.34, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mPlaster);
    f2Arc.position.set(-0.8, 3.18, 0.1); f2Arc.castShadow = true; f2Arc.receiveShadow = true; group.add(f2Arc);
    const f2ArcTop = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.55, 0.05, 32, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mWood);
    f2ArcTop.position.set(-0.8, 3.36, 0.1); f2ArcTop.receiveShadow = true; group.add(f2ArcTop);
    // 二楼弧形无框玻璃护栏 + 金属顶扶手
    const gRail2 = new THREE.Mesh(new THREE.CylinderGeometry(4.72, 4.72, 0.92, 32, 1, true, -Math.PI * 0.43, Math.PI * 0.86), mGlass);
    gRail2.position.set(-0.8, 3.82, 0.1); group.add(gRail2);
    const topBar2 = new THREE.Mesh(new THREE.TorusGeometry(4.72, 0.045, 8, 36, Math.PI * 0.86), mMetal);
    topBar2.rotation.x = Math.PI / 2; topBar2.rotation.z = Math.PI * 0.07;
    topBar2.position.set(-0.8, 4.28, 0.1); group.add(topBar2);
    // 二楼弧形下沉休闲沙发座 + 单人休闲椅
    const arcBench = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.32, 10, 24, Math.PI * 1.1), mPlaster);
    arcBench.rotation.x = Math.PI / 2; arcBench.rotation.z = -0.3;
    arcBench.position.set(-1.1, 3.62, 0.45); arcBench.castShadow = true; group.add(arcBench);
    box(0.82, 0.72, 0.78, mSofa, -0.7, 3.75, 0.15);

    // ===== 6. 二楼左侧：全木质温暖大主卧（大床 + 三个软枕 + 木饰墙 + 暖光） =====
    box(0.24, 2.7, 5.4, mWarmWood, -0.05, 4.65, -4.4); // 卧室木隔断墙
    box(6.6, 2.6, 0.2, mWarmWood, -3.7, 4.65, -6.85);  // 卧室床头木护墙板
    box(2.9, 0.56, 3.2, mBed, -4.4, 3.62, -4.8);       // 双人大床
    box(2.95, 1.05, 0.22, mWarmWood, -4.4, 4.15, -6.42); // 床头板
    [-5.1, -4.4, -3.7].forEach(px => box(0.62, 0.24, 0.45, mPillow, px, 3.98, -6.02)); // 3 个软枕
    box(0.65, 0.58, 0.55, mWarmWood, -6.35, 3.64, -5.9); // 床头柜

    // ===== 7. 二楼中区：开放木质厨房吧台 + 顶部实木格栅凉棚 =====
    box(2.9, 2.4, 2.4, mDarkWood, 1.55, 4.55, -5.6);
    box(2.6, 0.9, 0.75, mWarmWood, 1.55, 3.80, -4.5); // 橱柜台面
    // 顶部木质格栅凉棚（还原图1最上方超有设计感的木条格栅！）
    for (let i = 0; i < 6; i++) {
      box(3.1, 0.16, 0.28, mWarmWood, 1.55, 6.22, -6.6 + i * 0.48);
    }

    // ===== 8. 二楼右侧：阳光圆桌小餐厅 + 花架盆栽 =====
    const dTable = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 22), mPlaster);
    dTable.position.set(4.0, 4.02, -3.8); dTable.castShadow = true; group.add(dTable);
    const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.22, 0.7, 12), mWarmWood);
    dLeg.position.set(4.0, 3.68, -3.8); group.add(dLeg);
    [[3.0, -3.8], [5.0, -3.8], [4.0, -2.85]].forEach(([cx, cz]) => box(0.45, 0.52, 0.45, mPlaster, cx, 3.60, cz));
    box(2.6, 0.92, 0.68, mWarmWood, 5.2, 3.82, -1.6); // 餐边绿植柜
    // 柜顶绿植小盆栽
    [4.4, 5.2, 6.0].forEach(gx => {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshStandardMaterial({ color: 0x5d823b, roughness: 0.85 }));
      pot.position.set(gx, 4.55, -1.6); pot.castShadow = true; group.add(pot);
    });

    // ===== 9. 庭院真实层次树木 + 景石 + 发光小草坪灯（图1同款治愈微缩氛围！） =====
    const treeSpecs = [
      [-8.0, 0, -2.2, 4.2, 0x456232],
      [-0.6, 0, 7.6, 3.8, 0x4c6b36],
      [6.4, 0, 5.8, 4.4, 0x56773d],
      [8.0, 0, 2.2, 3.9, 0x446030],
      [-5.6, 0, 5.4, 2.2, 0x628246],
    ];
    treeSpecs.forEach(([tx, ty, tz, th, col]) => {
      const tr = makeGardenTree(th, col);
      tr.position.set(tx, ty, tz);
      group.add(tr);
    });
    // 散落小景石 & 暖光草坪小柱灯
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.92 });
    [[-6.8, 4.4, 0.42], [-4.5, 6.8, 0.36], [-2.5, 7.2, 0.30], [1.6, 7.5, 0.34], [6.8, 7.0, 0.4]].forEach(([rx, rz, rr]) => {
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
      rk.scale.set(1.2, 0.65, 1.0); rk.position.set(rx, 0.16, rz); rk.castShadow = true; group.add(rk);
    });
    [[-4.2, 5.8], [-1.8, 6.4], [1.9, 6.4], [5.4, 6.8]].forEach(([lx, lz]) => {
      box(0.10, 0.55, 0.10, mDarkWood, lx, 0.30, lz, false);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mGlow);
      tip.position.set(lx, 0.62, lz); group.add(tip);
    });

    // ===== 10. 三点真实分层暖光照明（一楼客厅暖光 + 二楼主卧暖光 + 露台柔光） =====
    const isNight = wb.isDay === 0;
    const l1 = new THREE.PointLight(0xffcf87, isNight ? 1.8 : 1.15, 16);
    l1.position.set(-0.6, 2.6, -0.5); group.add(l1);
    const l2 = new THREE.PointLight(0xffdda6, isNight ? 1.7 : 1.05, 16);
    l2.position.set(-3.6, 5.4, -4.6); group.add(l2);
    const l3 = new THREE.PointLight(0xffe7bd, isNight ? 1.4 : 0.85, 18);
    l3.position.set(3.4, 5.6, -2.5); group.add(l3);
  }

  // ==================== 其他 3 种真实 3D 户型 + 真 .GLB 模型加载 ====================
  function buildAltArchitectures(group, arch, bg, wb) {
    const mWall = new THREE.MeshStandardMaterial({ color: new THREE.Color(bg.wallColor || '#faf4ec'), roughness: 0.75, side: THREE.FrontSide });
    const mFloor = new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(bg.floorColor || '#dec5a4'), roughness: 0.48 });
    const mSlab = new THREE.MeshStandardMaterial({ color: 0xe6d6c6, roughness: 0.78 });
    const mOak = new THREE.MeshStandardMaterial({ color: 0xc59262, roughness: 0.52 });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.28, roughness: 0.08 });

    if (arch === 'bay_sea') {
      const oct = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.5, 0.56, 8), [mSlab, mFloor, mSlab]);
      oct.position.y = -0.28; oct.receiveShadow = true; group.add(oct);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.35, 4.4), mOak);
      deck.position.set(0, -0.22, -8.8); deck.receiveShadow = true; group.add(deck);
      const skyTex = makeSkyTexture(wb);
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI * 0.85 + i * (Math.PI * 0.425);
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), new THREE.MeshBasicMaterial({ map: skyTex }));
        pane.position.set(Math.sin(ang) * 8.4, 3.6, Math.cos(ang) * 8.4); pane.lookAt(0, 3.6, 0); group.add(pane);
      }
    } else if (arch === 'attic_cabin') {
      const W = 15.6, D = 14, sideH = 4.2, peakH = 8.8;
      const fl = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.56, D + 0.4), [mSlab, mSlab, mFloor, mSlab, mSlab, mSlab]);
      fl.position.y = -0.28; fl.receiveShadow = true; group.add(fl);
      const shape = new THREE.Shape();
      shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, sideH); shape.lineTo(0, peakH); shape.lineTo(-W / 2, sideH); shape.closePath();
      const gb = new THREE.Mesh(new THREE.ShapeGeometry(shape), mWall); gb.position.z = -D / 2; group.add(gb);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, sideH), mWall); lw.position.set(-W / 2, sideH / 2, 0); lw.rotation.y = Math.PI / 2; group.add(lw);
      const slopeLen = Math.hypot(W / 2, peakH - sideH), slopeAng = Math.atan2(peakH - sideH, W / 2);
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(slopeLen, D), new THREE.MeshStandardMaterial({ color: 0xe7cfa8, roughness: 0.72, side: THREE.FrontSide }));
      roof.position.set(-W / 4, (sideH + peakH) / 2, 0); roof.rotation.x = Math.PI / 2; roof.rotation.y = slopeAng; group.add(roof);
      [-4, 0, 4].forEach(z => { const b = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.28, 0.28), mOak); b.position.set(0, sideH + 0.4, z); group.add(b); });
    } else {
      // loft_duplex
      const W = 16, H = 9.0, D = 14;
      const fl = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.56, D + 0.4), [mSlab, mSlab, mFloor, mSlab, mSlab, mSlab]);
      fl.position.y = -0.28; fl.receiveShadow = true; group.add(fl);
      const bw = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mWall); bw.position.set(0, H / 2, -D / 2); group.add(bw);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), mWall); lw.position.set(-W / 2, H / 2, 0); lw.rotation.y = Math.PI / 2; group.add(lw);
      const mez = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.36, 5.4), [mSlab, mSlab, mFloor, mSlab, mSlab, mSlab]);
      mez.position.set(2.7, 4.5, -4.3); mez.castShadow = true; mez.receiveShadow = true; group.add(mez);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.0, 0.08), mGlass); rail.position.set(2.7, 5.2, -1.65); group.add(rail);
      for (let i = 0; i < 11; i++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.56), mOak);
        s.position.set(6.8, 0.38 + i * 0.40, 3.6 - i * 0.52); s.castShadow = true; group.add(s);
      }
    }
    const warm = new THREE.PointLight(0xffe4b5, 1.1, 32); warm.position.set(0, 7.2, 0); group.add(warm);
  }

  function loadCustomGlbIntoGroup(group, glbId, chunks) {
    // 精美微缩木框庭院草坪底座，让照片生成的真 3D 房子像高端微缩建筑模型一样稳稳落地，企鹅与小羊可站在屋前互动
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc28a56, roughness: 0.6 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x9fc47e, roughness: 0.9 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xede3d5, roughness: 0.85 });
    const baseRim = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.56, 17.6), rimMat);
    baseRim.position.y = -0.30; baseRim.receiveShadow = true; group.add(baseRim);
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.14, 16.9), lawnMat);
    lawn.position.y = -0.05; lawn.receiveShadow = true; group.add(lawn);
    const courtyardPad = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 0.06, 40), pathMat);
    courtyardPad.position.set(0, 0.02, 0.4); courtyardPad.receiveShadow = true; group.add(courtyardPad);

    const fillL = new THREE.PointLight(0xfff5e4, 0.85, 36); fillL.position.set(8, 10, 9); group.add(fillL);
    const fillR = new THREE.PointLight(0xe0f2fe, 0.65, 34); fillR.position.set(-9, 8, 7); group.add(fillR);

    const buf = glbCache.get(glbId);
    if (!buf) {
      ensureGlbLoaded(glbId, chunks);
      return;
    }
    if (!THREE.GLTFLoader) return;
    const loader = new THREE.GLTFLoader();
    loader.parse(buf.slice(0), '', gltf => {
      const model = gltf.scene || gltf.scenes[0];
      if (!model) return;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3(); box.getSize(size);
      const center = new THREE.Vector3(); box.getCenter(center);
      const maxDim = Math.max(0.01, size.x, size.y, size.z);
      const sc = 13.8 / maxDim;
      model.scale.setScalar(sc);
      model.position.set(-center.x * sc, -box.min.y * sc + 0.05, -center.z * sc - 0.6);
      model.traverse(n => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          const mats = Array.isArray(n.material) ? n.material : [n.material];
          mats.forEach(m => {
            if (!m) return;
            if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.18);
            if (typeof m.roughness === 'number') m.roughness = Math.max(0.38, m.roughness);
          });
        }
      });
      group.add(model);
    }, () => {
      bridge()?.toast('⚠️ 3D 房子载入失败，请换一张清晰正面的房子照片重试');
    });
  }

  function rebuildRoomShell() {
    if (!gfx.roomGroup) return;
    while (gfx.roomGroup.children.length) gfx.roomGroup.remove(gfx.roomGroup.children[0]);
    const room = getRoom(), bg = room.bg || {};
    const arch = bg.archType || 'courtyard_villa';
    const wb = bridge() ? bridge().getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };

    if (arch === 'custom_glb' && bg.glbId) {
      loadCustomGlbIntoGroup(gfx.roomGroup, bg.glbId, bg.glbChunks || 0);
    } else if (arch === 'courtyard_villa') {
      buildCourtyardDreamVilla(gfx.roomGroup, bg, wb);
    } else {
      buildAltArchitectures(gfx.roomGroup, arch, bg, wb);
    }
  }

  // ==================== 3D 选中脚下发光光圈 ====================
  function ensureSelectionRing() {
    if (gfx.selRing || !gfx.scene) return;
    const g = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.04, 36), new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    inner.rotation.x = -Math.PI / 2;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.048, 10, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }));
    outer.rotation.x = Math.PI / 2;
    g.add(inner, outer); g.position.y = 0.14; g.visible = false;
    gfx.scene.add(g); gfx.selRing = g;
  }

  function updateSelectionRing() {
    if (!gfx.selRing) return;
    if (!editMode || !selectedId) { gfx.selRing.visible = false; return; }
    const mesh = gfx.itemMeshes.get(selectedId);
    if (!mesh) { gfx.selRing.visible = false; return; }
    gfx.selRing.visible = true;
    gfx.selRing.position.set(mesh.position.x, (mesh.position.y || 0) + 0.14, mesh.position.z);
  }

  // ==================== 摆件构建 ====================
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
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 0.16, 24), woodMat); base.position.y = 0.08; base.castShadow = true; g.add(base);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), photoMat); cube.position.y = 1.1; cube.castShadow = true; g.add(cube);
      gfx.spinMeshes.push(cube);
    } else if (style === 'wall_frame') {
      const w = 2.4 * Math.min(1.3, aspect), h = w / aspect;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.14), woodMat); frame.position.y = Math.max(2.6, h / 2 + 1.4); frame.castShadow = true; g.add(frame);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); pic.position.set(0, frame.position.y, 0.078); g.add(pic);
    } else if (style === 'screen') {
      const w = 1.6, h = 2.6;
      [-1, 1].forEach(s => {
        const panel = new THREE.Group();
        const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.09), woodMat); border.castShadow = true; panel.add(border);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); front.position.z = 0.05; panel.add(front);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat); back.position.z = -0.05; back.rotation.y = Math.PI; panel.add(back);
        panel.position.set(s * (w * 0.48), h / 2 + 0.06, 0); panel.rotation.y = -s * 0.28; g.add(panel);
      });
    } else {
      const w = 1.6 * Math.min(1.25, aspect), h = w / aspect;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.16, 0.52), woodMat); base.position.y = 0.08; base.castShadow = true; g.add(base);
      const card = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.3, 0.1), whiteMat); card.position.set(0, h / 2 + 0.24, 0); card.castShadow = true; g.add(card);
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
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.88, 0.15), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.35 }));
    board.position.y = 0.68; board.castShadow = true; g.add(board);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 0.45), new THREE.MeshStandardMaterial({ color: 0xd9a77a }));
    stand.position.y = 0.07; g.add(stand);
    return g;
  }

  function rebuildItems() {
    if (!gfx.itemGroup) return;
    while (gfx.itemGroup.children.length) gfx.itemGroup.remove(gfx.itemGroup.children[0]);
    gfx.itemMeshes.clear(); gfx.spinMeshes = []; gfx.penguinMesh = null; gfx.sheepMesh = null;

    const growth = bridge()?.getGrowthInfo ? bridge().getGrowthInfo() : { cur: { lv: 1, scale: 0.78 } };
    const room = getRoom();
    room.items.forEach(it => {
      let obj, sc = it.scale || 1;
      if (it.kind === 'duo_penguin') {
        obj = window.Bunny3DMascot ? window.Bunny3DMascot.buildChibi3DPenguin(growth.cur.lv) : new THREE.Group();
        gfx.penguinMesh = obj; sc = (it.scale || 1) * (growth.cur.scale * 1.12);
      } else if (it.kind === 'duo_sheep') {
        obj = window.Bunny3DMascot ? window.Bunny3DMascot.buildChibi3DSheep(growth.cur.lv) : new THREE.Group();
        gfx.sheepMesh = obj; sc = (it.scale || 1) * (growth.cur.scale * 1.12);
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
      gfx.target = { x: -0.6, y: 2.2, z: -1.4 }; gfx.radius = 6.4; gfx.theta = 0.25; gfx.phi = 1.36;
    } else {
      gfx.target = { x: 0, y: 2.2, z: 0.5 }; gfx.radius = 24.5; gfx.theta = 0.62; gfx.phi = 1.04;
    }
    updateCameraPosition();
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 走进屋内';
  }

  function initThreeEngine() {
    const host = $('homeFreeStage'); if (!host || gfx.ready || !window.THREE) return;
    const w = Math.max(280, host.clientWidth || 360), h = Math.max(280, host.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = ''; host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 140);

    scene.add(new THREE.HemisphereLight(0xfff7ec, 0x94a3b8, 0.85));
    const dirLight = new THREE.DirectionalLight(0xfff2dc, 0.85);
    dirLight.position.set(14, 24, 15); dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -15; dirLight.shadow.camera.right = 15;
    dirLight.shadow.camera.top = 15; dirLight.shadow.camera.bottom = -15;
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
      if (gfx.penguinMesh) gfx.penguinMesh.position.y = (getRoom().items.find(x => x.id === 'duo_penguin')?.y || 0) + Math.sin(t * 2.1) * 0.035;
      if (gfx.sheepMesh) {
        gfx.sheepMesh.position.y = (getRoom().items.find(x => x.id === 'duo_sheep')?.y || 0) + Math.sin(t * 1.9 + 1.2) * 0.03;
        gfx.sheepMesh.rotation.z = Math.sin(t * 1.2) * 0.024;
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
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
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
        if (hitId) { selectedId = hitId; dragItemId = hitId; mode = 'drag_item'; updateSelectionRing(); renderEditDock(); return; }
      }
      mode = 'orbit';
    });

    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      e.preventDefault(); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === 'pinch' && pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        gfx.radius = Math.max(4.5, Math.min(40, gfx.radius - (dist - lastPinchDist) * 0.05));
        lastPinchDist = dist; updateCameraPosition(); return;
      }
      const rawDx = e.clientX - lastX, rawDy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      if (mode === 'drag_item' && dragItemId) {
        const room = getRoom(), it = room.items.find(x => x.id === dragItemId), mesh = gfx.itemMeshes.get(dragItemId);
        if (it && mesh) {
          const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(it.y || 0));
          gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
          const hitPt = new THREE.Vector3();
          if (gfx.raycaster.ray.intersectPlane(dragPlane, hitPt)) {
            it.x = Math.max(-7.8, Math.min(7.8, +hitPt.x.toFixed(2)));
            it.z = Math.max(-6.8, Math.min(7.8, +hitPt.z.toFixed(2)));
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
        gfx.phi = Math.max(0.28, Math.min(1.52, gfx.phi - dy * 0.007));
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
      e.preventDefault(); gfx.radius = Math.max(4.5, Math.min(40, gfx.radius + e.deltaY * 0.016)); updateCameraPosition();
    }, { passive: false });
  }

  // ==================== 📸 仅上传一张照片 → 云端 AI 自动建真实 360° 全彩 3D 房子（双人自动同步！） ====================
  let isBuildingPhoto3D = false;

  function setPhoto3DProgress(text, busy = true) {
    const stEl = $('photo3dStatus');
    const lbl = $('lblPhotoTo3D');
    if (stEl) {
      stEl.style.display = text ? 'block' : 'none';
      stEl.textContent = text || '';
    }
    if (lbl) {
      lbl.classList.toggle('is-busy', !!busy);
      lbl.style.pointerEvents = busy ? 'none' : '';
      lbl.style.opacity = busy ? '0.68' : '';
    }
  }

  async function postPhoto3D(payload) {
    const r = await fetch(PHOTO_TO_3D_PROXY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch {}
    if (!r.ok || !j) throw new Error(j?.error || `云端建模服务响应异常 (${r.status})`);
    return j;
  }

  async function buildReal3DHouseFromPhoto(file) {
    if (!file || isBuildingPhoto3D) return;
    isBuildingPhoto3D = true;
    try {
      setPhoto3DProgress('🎨 1/3 正在智能识别照片中的建筑轮廓与抠图...', true);
      const imgInfo = await processPhotoSimple(file, 768, 0.90);
      const mimeMatch = imgInfo.dataUrl.match(/^data:([^;]+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

      let glbUrl = '';
      // 主引擎：Stability AI Stable Fast 3D（全彩 PBR 真实 3D 建模，约 6~9 秒）
      const p1 = await postPhoto3D({ action: 'sf3d_prepare', imageBase64: imgInfo.dataUrl, mimeType });
      if (p1.ok && p1.sessionHash && p1.fileObj) {
        setPhoto3DProgress('🏗️ 2/3 AI 正在把你的照片重塑成 360° 立体 3D 房子与贴图...', true);
        const p2 = await postPhoto3D({ action: 'sf3d_run', sessionHash: p1.sessionHash, fileObj: p1.fileObj });
        if (p2.ok && p2.glbUrl) glbUrl = p2.glbUrl;
      }

      // 备用引擎：如果主 GPU 引擎短暂排队，自动无缝切到备用 AI 3D 建模引擎
      if (!glbUrl) {
        setPhoto3DProgress('🔄 主引擎排队中，自动切换备用 AI 3D 建模引擎...', true);
        const pf = await postPhoto3D({ action: 'frogleo_gen', imageBase64: imgInfo.dataUrl, mimeType });
        if (pf.ok && pf.glbUrl) glbUrl = pf.glbUrl;
        else throw new Error(pf.error || p1.error || '云端 3D 算力暂时繁忙，请过几秒再试一次');
      }

      setPhoto3DProgress('✨ 3/3 正在载入你的专属真 3D 房子并同步给 TA...', true);
      const dlRes = await fetch(PHOTO_TO_3D_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'download', url: glbUrl }),
      });
      if (!dlRes.ok) throw new Error('3D 模型下载失败，请重试');
      const buffer = await dlRes.arrayBuffer();
      if (!buffer || buffer.byteLength < 256) throw new Error('生成的 3D 数据不完整，请重试');

      const glbId = uid('glb_');
      await saveGlbLocal(glbId, buffer);
      const room = getRoom();
      room.bg.archType = 'custom_glb';
      room.bg.glbId = glbId;
      room.bg.glbChunks = 0;
      // 把企鹅和小羊轻柔请到新房子前面的庭院草坪上，避免被挡在房子里面
      room.items.forEach(it => {
        if (it.kind === 'duo_penguin') { it.x = -2.2; it.y = 0; it.z = 6.2; }
        if (it.kind === 'duo_sheep') { it.x = 2.2; it.y = 0; it.z = 6.2; }
      });
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      addLog(`📸 ${who} 上传照片，AI 自动建好了专属 3D 房子`);
      rebuildScene(true);
      applyViewPreset(false);
      renderHome();
      bridge()?.hearts(16, ['📸', '🏡', '✨', '💕']);
      bridge()?.toast('🎉 照片已自动变成真实 360° 3D 房子！手指拖动可全角度旋转查看');
      setPhoto3DProgress('✅ 3D 房子已生成！正在后台自动同步给 TA...', false);

      if (window.BunnySync?.isConnected?.()) {
        const info = await window.BunnySync.uploadBinaryChunked('glb_' + glbId, buffer);
        if (info?.totalChunks) {
          room.bg.glbChunks = info.totalChunks;
          room.bg.glbRoomHash = window.BunnySync.getRoomHash();
          syncHome();
          setPhoto3DProgress('☁️ 专属照片 3D 房子已双人同步完成！', false);
          setTimeout(() => setPhoto3DProgress('', false), 3500);
        }
      } else {
        setTimeout(() => setPhoto3DProgress('', false), 3500);
      }
    } catch (err) {
      setPhoto3DProgress('', false);
      bridge()?.toast(`⚠️ 自动生成 3D 房子失败：${err?.message || '请换一张清晰照片重试'}`);
    } finally {
      isBuildingPhoto3D = false;
      const lbl = $('lblPhotoTo3D');
      if (lbl) { lbl.classList.remove('is-busy'); lbl.style.pointerEvents = ''; lbl.style.opacity = ''; }
    }
  }

  async function add3DPhotoItem(file, photoStyle = 'standee') {
    if (!file) return;
    try {
      const info = await processPhotoSimple(file, 640, 0.78);
      const imgId = await storeAndSyncImage(info.dataUrl);
      const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
      const names = { standee: '3D照片立牌', wall_frame: '3D挂墙画框', cube: '3D旋转魔方', screen: '3D立体屏风' };
      const item = {
        id: uid('p3d_'), kind: 'photo3d', photoStyle, imgId, aspect: info.aspect,
        name: names[photoStyle] || '3D照片摆件',
        x: +(Math.random() * 5 - 2.5).toFixed(2), y: 0, z: +(3.6 + Math.random() * 2.5).toFixed(2), scale: 1, rotY: 0,
      };
      room.items.push(item);
      addLog(`🖼️ ${who} 放入了【${item.name}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🧊', '🖼️', '💕']);
      bridge()?.toast(`✨ 【${item.name}】已放进 3D 别墅，绝不变形！`);
    } catch { bridge()?.toast('生成失败，请重试'); }
  }

  async function createAiItem(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) { bridge()?.toast(`✨ 3D 造物今日 ${HOME_AI_DAILY_LIMIT} 次已用完，明天 0 点刷新~`); return; }
    isGenerating = true; setAiBusyUI(true, `✨ 正在捏制软萌 3D「${prompt}」...`);

    const sys = [
      '你是治愈系软糯 Q 萌粘土风 3D 设计师。请把用户描述的家具/萌宠设计成一个纯 JSON 数组（无多余文字）：',
      '[{"shape":"box|sphere|cylinder|cone|torus","pos":[x,y,z],"size":[sx,sy,sz],"rot":[rx,ry,rz],"color":"#hex","emissive":false,"glossy":false}]',
      '配色柔和马卡龙色、造型圆润可爱；底面贴 y=0，宽深 0.9~2.8，高 0.6~2.6，用 5~14 个部件。只输出纯 JSON 数组！',
    ].join('\n');

    try {
      const res = await fetch(DEFAULT_AI_PROXY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'system', content: sys }, { role: 'user', content: `请用超萌治愈风设计 3D：${prompt}` }], temperature: 0.68, max_tokens: 1400 }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error('服务繁忙');
      const m = (json?.choices?.[0]?.message?.content || '').match(/\[[\s\S]*\]/);
      if (!m) throw new Error('请换个可爱描述再试');
      const parts = JSON.parse(m[0]);
      const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
      room.items.push({ id: uid('ai3d_'), kind: 'ai3d', name: prompt.slice(0, 16), parts: parts.slice(0, 18), x: +(Math.random() * 5 - 2.5).toFixed(2), y: 0, z: +(3.8 + Math.random() * 2.5).toFixed(2), scale: 1, rotY: 0 });
      addLog(`✨ ${who} 捏出了软萌 3D【${prompt.slice(0, 14)}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['✨', '🌸', '💕']);
      bridge()?.toast(`✨ 超萌 3D【${prompt.slice(0, 14)}】已放进庭院！`);
    } catch (err) {
      refundHomeAiQuota(); bridge()?.toast('⚠️ 造物失败（已退还次数）：' + err.message);
    } finally { isGenerating = false; setAiBusyUI(false); }
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim(); if (!text) return;
    const room = getRoom(), who = bridge() ? bridge().getMyName() : '小企鹅';
    room.items.push({ id: uid('sg_'), kind: 'sign3d', name: text.slice(0, 14), text: text.slice(0, 16), textStyle: style, x: 0, y: 0, z: 6.2, scale: 1, rotY: 0 });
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
    if ($('editDockTitle')) $('editDockTitle').textContent = it ? `🔵 选中：${it.name}` : '点中 3D 物品（脚下亮圈可拖）';
    ['btn3dFloor', 'btn3dSmaller', 'btn3dBigger', 'btn3dRot', 'btn3dDel'].forEach(id => { if ($(id)) $(id).disabled = !it; });
    if ($('btn3dFloor') && it) $('btn3dFloor').textContent = (it.y || 0) > 1.5 ? '⬇1楼' : '⬆2楼';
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
      const name = prompt('给新 3D 别墅起个名字（如：海景玻璃房、森林木屋）：', '海景玻璃房');
      if (!name || !name.trim()) return;
      const archGuess = name.includes('海') ? 'bay_sea' : (name.includes('木') || name.includes('阁') ? 'attic_cabin' : 'courtyard_villa');
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm3d_'), archGuess);
      st.rooms.push(nr); st.activeRoomId = nr.id; selectedId = null;
      addLog(`🚪 建造了新 3D 别墅【${nr.name}】`);
      syncHome(); rebuildScene(true); renderHome();
    });
  }

  function renderArchChips() {
    const host = $('archStyleChips'); if (!host) return;
    const cur = getRoom().bg?.archType || 'courtyard_villa';
    host.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.arch === cur));
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    if (!gfx.ready && window.THREE) initThreeEngine();
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '庭院双层梦想别墅';
    if ($('homeItemCount')) $('homeItemCount').textContent = ARCH_NAMES[room.bg?.archType] || '3D别墅';
    if ($('btnToggle3DEdit')) {
      $('btnToggle3DEdit').textContent = editMode ? '✓ 完成' : '✋ 移动';
      $('btnToggle3DEdit').classList.toggle('active-edit', editMode);
    }
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 走进屋内';
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wallColor || '#faf4ec';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floorColor || '#dec5a4';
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
      if (fromPartner) bridge()?.toast('🏡 TA 刚刚装扮了我们的 3D 庭院别墅！');
    }
    return true;
  }

  async function initHome() {
    await loadAllLocalAssets();
    renderHome();

    $('btnToggle3DEdit')?.addEventListener('click', () => { editMode = !editMode; if (!editMode) selectedId = null; renderHome(); });
    $('btnToggleInside')?.addEventListener('click', () => applyViewPreset(!insideView));
    $('btnReset3DView')?.addEventListener('click', () => applyViewPreset(false));

    $('archStyleChips')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const room = getRoom();
      room.bg.archType = btn.dataset.arch;
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.toast(`🏡 已切换为【${ARCH_NAMES[btn.dataset.arch]}】！`);
    }));

    const modifySel = fn => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      fn(it, room); syncHome(); rebuildScene(true); renderEditDock();
    };
    // 支持一键把企鹅、小羊或任意摆件送上二楼弧形大露台或放回一楼庭院！
    $('btn3dFloor')?.addEventListener('click', () => modifySel(it => {
      if ((it.y || 0) > 1.5) { it.y = 0; it.z = Math.max(3.5, it.z || 4.8); }
      else { it.y = 3.4; it.x = Math.max(-4.5, Math.min(4.5, it.x || 0)); it.z = Math.max(-4.5, Math.min(2.2, it.z || -1.2)); }
    }));
    $('btn3dSmaller')?.addEventListener('click', () => modifySel(it => { it.scale = Math.max(0.45, +((it.scale || 1) - 0.15).toFixed(2)); }));
    $('btn3dBigger')?.addEventListener('click', () => modifySel(it => { it.scale = Math.min(2.4, +((it.scale || 1) + 0.15).toFixed(2)); }));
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
      const next = prompt('给这个 3D 别墅起个名字：', room.name);
      if (next && next.trim()) { room.name = next.trim().slice(0, 16); syncHome(); renderHome(); }
    });

    $('homeToolTabs')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      $('homeToolTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tool === tool));
      document.querySelectorAll('.home-tool-pane').forEach(p => p.classList.toggle('active', p.id === 'pane_' + tool));
    }));

    $('inpPhotoTo3DHouse')?.addEventListener('change', e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) buildReal3DHouseFromPhoto(f);
    });

    $('inpHomePhotoItem')?.addEventListener('change', e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) add3DPhotoItem(f, $('selPhotoFrame')?.value || 'standee');
    });

    $('btnHomeAiMakeItem')?.addEventListener('click', () => {
      const v = $('inpHomeAiPrompt')?.value.trim();
      if (!v) { bridge()?.toast('写下想放进别墅的可爱家具或萌宠，如：云朵秋千、粉色小猫窝'); return; }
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
      room.bg.wallColor = $('inpWallColor')?.value || '#faf4ec';
      room.bg.floorColor = $('inpFloorColor')?.value || '#dec5a4';
      syncHome(); rebuildScene(true);
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);

    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      room.bg = { archType: 'courtyard_villa', wallColor: '#faf4ec', floorColor: '#dec5a4', ambientTint: '#ffdfb0', showWindow: true, glbId: '', glbChunks: 0, glbRoomHash: '' };
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
      bridge()?.toast('🏡 已恢复精雕庭院双层 3D 别墅');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      if (!room.items.some(x => x.kind === 'duo_penguin')) room.items.push({ id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.1, y: 0, z: 5.4, scale: 0.95, rotY: 0.25 });
      if (!room.items.some(x => x.kind === 'duo_sheep')) room.items.push({ id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.1, y: 0, z: 5.4, scale: 0.95, rotY: -0.25 });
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
    createAiScene: () => {},
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => `3D 别墅「${getRoom().name}」（${ARCH_NAMES[getRoom().bg?.archType] || '庭院别墅'}）`,
  };
})();

(() => {
  'use strict';

  // ==================== 🏰 企鹅与小羊 · 真 3D 造梦别墅 (Three.js WebGL) ====================
  // 特性：
  // 1. 真正可 360° 旋转、双指缩放、带实时光影的 3D 立体房间 + 3D 小企鹅 & 3D 小绵羊
  // 2. 拍照一键建 3D 实景房（主墙/左墙/地板独立或全景智能立体贴图 + 自动取色氛围灯光）
  // 3. 拍照变 3D 立体摆件（3D 挂墙画框 / 3D 亚克力立牌 / 3D 自转照片魔方 / 3D 屏风）
  // 4. AI 一句话造真 3D 家具（DeepSeek 生成 3D 几何积木蓝图，每日限 10 次）
  // 5. 默认纯净漫游模式：绝不乱弹编辑框！仅在主动点「✋ 移动摆件」时出现极简浮条

  const LS_HOME_3D = 'penguin_sheep_home3d_v11';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;
  const IMG_DB = 'penguin_sheep_3dimgs_v1';
  const IMG_STORE = 'imgs';

  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';

  function makeDefaultRoom(name = '我们的 3D 云端别墅', id = 'rm3d_main') {
    return {
      id,
      name,
      // bgMode: 'villa' (默认落地窗3D大别墅) | 'photo_room' (拍照建3D实景房)
      bg: {
        mode: 'villa',
        wallColor: '#fff6ef',
        floorColor: '#dfc0a0',
        ambientTint: '#fff3e0',
        showWindow: true,
        backImgId: '',
        leftImgId: '',
        floorImgId: '',
      },
      items: [
        { id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.35, y: 0, z: 0.7, scale: 1, rotY: 0.28 },
        { id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.35, y: 0, z: 0.7, scale: 1, rotY: -0.28 },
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
      logs: [{ id: 'lg_3d_init', text: '🏰 3D 造梦别墅落成！单指旋转 360° 参观，拍照即可把现实世界变成 3D~', ts: Date.now() }],
      updatedAt: Date.now(),
    };
  }

  let st = loadState();
  let editMode = false; // false = 纯净漫游(绝不弹框!) | true = 移动摆件模式
  let selectedId = null;
  let isGenerating = false;

  // 本地图片缓存 Map: imgId -> dataUrl（同时存 IndexedDB + 云端独立 KVDB 键 h3d_img_<id>）
  const imgCache = new Map();
  const imgFetching = new Set();

  // Three.js 核心场景对象
  const gfx = {
    ready: false,
    renderer: null,
    scene: null,
    camera: null,
    roomGroup: null,
    itemGroup: null,
    animId: 0,
    clock: null,
    // 球面轨道相机状态
    theta: 0.68,      // 水平角
    phi: 1.06,        // 俯仰角
    radius: 13.8,     // 距离
    target: { x: 0, y: 1.8, z: 0 },
    // 可动画引用
    penguinMesh: null,
    sheepMesh: null,
    spinMeshes: [],
    rainPoints: null,
    itemMeshes: new Map(), // id -> THREE.Object3D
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

  // ==================== 每日 10 次 AI 3D 造物额度 ====================
  function loadAiQuota() {
    const today = todayStr();
    try { const q = JSON.parse(localStorage.getItem(LS_HOME_AI_QUOTA) || '{}'); if (q && q.date === today) return { date: today, count: Number(q.count) || 0 }; } catch {}
    return { date: today, count: 0 };
  }
  function saveAiQuota(q) { try { localStorage.setItem(LS_HOME_AI_QUOTA, JSON.stringify(q)); } catch {} }
  function getHomeAiRemaining() { return Math.max(0, HOME_AI_DAILY_LIMIT - loadAiQuota().count); }
  function consumeHomeAiQuota() {
    const q = loadAiQuota();
    if (q.count >= HOME_AI_DAILY_LIMIT) return false;
    q.count++; saveAiQuota(q); renderAiQuotaBadge(); return true;
  }
  function refundHomeAiQuota() {
    const q = loadAiQuota();
    if (q.count > 0) { q.count--; saveAiQuota(q); }
    renderAiQuotaBadge();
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
    const r = getRoom();
    if (r) r.updatedAt = Date.now();
    save();
    if (bridge()) bridge().publish('home_3d_sync', { snapshot: st });
  }

  // ==================== 3D 图片库 IndexedDB + KVDB 独立键同步 ====================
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
    if (imgFetching.has(imgId)) return null;
    if (!window.BunnySync?.getJsonBlob) return null;
    imgFetching.add(imgId);
    try {
      const rec = await window.BunnySync.getJsonBlob('h3d_' + imgId);
      if (rec && rec.dataUrl) {
        await saveImgLocal(imgId, rec.dataUrl);
        rebuildScene();
        return rec.dataUrl;
      }
    } catch {} finally {
      imgFetching.delete(imgId);
    }
    return null;
  }

  async function storeAndSyncImage(dataUrl) {
    const id = uid('img_');
    await saveImgLocal(id, dataUrl);
    if (window.BunnySync?.isConnected?.()) {
      window.BunnySync.putJsonBlob('h3d_' + id, { id, dataUrl }).catch(() => {});
    }
    return id;
  }

  // 图片压缩 + 提取氛围主色（用于拍照建 3D 房时自动匹配室内 3D 灯光色调）
  function processPhotoFile(file, maxEdge = 1024, quality = 0.80) {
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

        // 采样平均氛围色调
        let rSum = 0, gSum = 0, bSum = 0, cnt = 0;
        try {
          const sample = ctx.getImageData(0, 0, w, h).data;
          const step = Math.max(4, Math.floor((w * h) / 200)) * 4;
          for (let i = 0; i < sample.length; i += step) {
            rSum += sample[i]; gSum += sample[i + 1]; bSum += sample[i + 2]; cnt++;
          }
        } catch {}
        const avgHex = cnt
          ? '#' + [rSum / cnt, gSum / cnt, bSum / cnt].map(v => Math.min(255, Math.max(60, Math.round(v * 0.6 + 100))).toString(16).padStart(2, '0')).join('')
          : '#fff3e0';

        resolve({ dataUrl: c.toDataURL('image/jpeg', quality), aspect: w / h, ambientHex: avgHex });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  // ==================== Three.js 纹理与 3D 模型构造工厂 ====================
  function makeWoodFloorTexture(baseHex = '#dfc0a0') {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    // 绘制柔和木地板拼接纹理
    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,55,30,0.05)';
      ctx.fillRect(0, r * rh, 512, rh);
      ctx.strokeStyle = 'rgba(110,72,42,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(512, r * rh); ctx.stroke();
      const offset = (r % 2) * 128;
      for (let x = offset; x < 512; x += 256) {
        ctx.beginPath(); ctx.moveTo(x, r * rh); ctx.lineTo(x, (r + 1) * rh); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeSkyTexture(wb) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 384;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    if (wb.isDay === 0) {
      g.addColorStop(0, '#0b1026'); g.addColorStop(0.55, '#1e1b4b'); g.addColorStop(1, '#4c1d95');
    } else if (wb.sunsetHigh) {
      g.addColorStop(0, '#be123c'); g.addColorStop(0.45, '#fb7185'); g.addColorStop(1, '#fde68a');
    } else if (wb.isRain) {
      g.addColorStop(0, '#475569'); g.addColorStop(0.6, '#94a3b8'); g.addColorStop(1, '#cbd5e1');
    } else {
      g.addColorStop(0, '#0284c7'); g.addColorStop(0.55, '#7dd3fc'); g.addColorStop(1, '#fef9c3');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);

    // 太阳 / 月亮 / 星星 / 远山海景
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
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(140, 110, 28, 0, Math.PI * 2); ctx.arc(174, 102, 34, 0, Math.PI * 2); ctx.arc(210, 112, 24, 0, Math.PI * 2); ctx.fill();
    }
    // 远山与海
    ctx.fillStyle = wb.isDay === 0 ? 'rgba(30,27,75,0.85)' : (wb.sunsetHigh ? 'rgba(136,19,55,0.6)' : 'rgba(59,130,246,0.38)');
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(130, 220, 260, 285); ctx.quadraticCurveTo(380, 225, 512, 280); ctx.lineTo(512, 384); ctx.lineTo(0, 384); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wb.isDay === 0 ? 'rgba(15,23,42,0.85)' : (wb.sunsetHigh ? 'rgba(244,63,94,0.45)' : 'rgba(56,189,248,0.55)');
    ctx.fillRect(0, 308, 512, 76);

    return new THREE.CanvasTexture(c);
  }

  function textureFromDataUrl(dataUrl, onReady) {
    const tex = new THREE.Texture();
    const img = new Image();
    img.onload = () => {
      tex.image = img;
      tex.needsUpdate = true;
      onReady?.(img.width / Math.max(1, img.height));
    };
    img.src = dataUrl;
    return tex;
  }

  // ==================== 3D 立体小企鹅 🐧 & 3D 立体小绵羊 🐑 ====================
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

    // 毛茸茸云朵身体（多个蓬松球体组合）
    const puffs = [[0, 0.86, 0, 0.58], [-0.34, 0.84, 0.15, 0.36], [0.34, 0.84, 0.15, 0.36], [0, 0.88, -0.32, 0.42], [-0.26, 0.82, -0.25, 0.34], [0.26, 0.82, -0.25, 0.34], [0, 1.24, -0.05, 0.38]];
    puffs.forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), matWool);
      m.position.set(x, y, z); m.castShadow = true; g.add(m);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), matFace);
    head.scale.set(1.05, 0.92, 0.95); head.position.set(0, 1.48, 0.28); head.castShadow = true; g.add(head);

    // 头顶蓬松小卷毛
    [[-0.18, 1.82, 0.24, 0.18], [0, 1.88, 0.26, 0.2], [0.18, 1.82, 0.24, 0.18]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 12), matWool);
      m.position.set(x, y, z); g.add(m);
    });

    // 蝴蝶结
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

    // 4 只可爱小脚
    [[-0.24, 0.2, 0.2], [0.24, 0.2, 0.2], [-0.24, 0.2, -0.2], [0.24, 0.2, -0.2]].forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 12), matLeg);
      leg.position.set(x, y, z); leg.castShadow = true; g.add(leg);
    });
    return g;
  }

  // ==================== 拍照变 3D 立体摆件（立牌 / 画框 / 旋转照片魔方 / 屏风） ====================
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
      // 🧊 3D 旋转照片魔方（6 面全贴你们的照片，带发光底座，优雅自转！）
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.14, 24), woodMat);
      base.position.y = 0.07; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), photoMat);
      cube.position.y = 0.95; cube.castShadow = true; cube.userData.spin = true; g.add(cube);
      gfx.spinMeshes.push(cube);
    } else if (style === 'wall_frame') {
      // 🖼️ 3D 立体挂墙画框（带实木厚框与立体画布）
      const w = 1.9 * Math.min(1.3, aspect), h = w / aspect;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), woodMat);
      frame.position.y = Math.max(2.2, h / 2 + 1.2); frame.castShadow = true; g.add(frame);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
      pic.position.set(0, frame.position.y, 0.068); g.add(pic);
    } else if (style === 'screen') {
      // 🪞 3D 双折立式照片屏风
      const w = 1.35, h = 2.3;
      [-1, 1].forEach(s => {
        const panel = new THREE.Group();
        const border = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08), woodMat);
        border.castShadow = true; panel.add(border);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
        front.position.z = 0.045; panel.add(front);
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
        back.position.z = -0.045; back.rotation.y = Math.PI; panel.add(back);
        panel.position.set(s * (w * 0.48), h / 2 + 0.05, 0);
        panel.rotation.y = -s * 0.28;
        g.add(panel);
      });
    } else {
      // 🪧 默认：3D 亚克力桌面立牌（带实木底座 + 白色拍立得立体相框厚片）
      const w = 1.45 * Math.min(1.25, aspect), h = w / aspect;
      const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.14, 0.48), woodMat);
      base.position.y = 0.07; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const card = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.28, 0.09), whiteMat);
      card.position.set(0, h / 2 + 0.24, 0); card.castShadow = true; g.add(card);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
      front.position.set(0, card.position.y + 0.05, 0.052); g.add(front);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
      back.position.set(0, card.position.y + 0.05, -0.052); back.rotation.y = Math.PI; g.add(back);
    }
    return g;
  }

  // ==================== AI 生成的真 3D 几何积木模型渲染器 ====================
  function build3DCustomParts(parts) {
    const g = new THREE.Group();
    if (!Array.isArray(parts)) return g;
    parts.slice(0, 20).forEach(p => {
      try {
        const s = Array.isArray(p.size) ? p.size.map(v => Math.max(0.05, Math.min(5, Number(v) || 0.5))) : [0.6, 0.6, 0.6];
        const pos = Array.isArray(p.pos) ? p.pos.map(v => Number(v) || 0) : [0, 0.5, 0];
        const rot = Array.isArray(p.rot) ? p.rot.map(v => Number(v) || 0) : [0, 0, 0];
        let geo;
        if (p.shape === 'sphere') geo = new THREE.SphereGeometry(s[0] * 0.5, 18, 14);
        else if (p.shape === 'cylinder') geo = new THREE.CylinderGeometry(s[0] * 0.5, s[2] * 0.5, s[1], 18);
        else if (p.shape === 'cone') geo = new THREE.ConeGeometry(s[0] * 0.5, s[1], 16);
        else if (p.shape === 'torus') geo = new THREE.TorusGeometry(s[0] * 0.45, Math.max(0.04, s[1] * 0.18), 12, 24);
        else geo = new THREE.BoxGeometry(s[0], s[1], s[2]);

        const matOpts = {
          color: new THREE.Color(p.color || '#f9a8d4'),
          roughness: p.glossy ? 0.2 : 0.62,
          metalness: p.metal ? 0.45 : 0.05,
        };
        if (p.emissive) {
          matOpts.emissive = new THREE.Color(p.emissive === true ? (p.color || '#fde047') : p.emissive);
          matOpts.emissiveIntensity = 0.75;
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

  // 3D 文字霓虹/木牌摆件
  function build3DSignObject(it) {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    const style = it.textStyle || 'neon';
    if (style === 'wood') {
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 498, 146);
      ctx.fillStyle = '#78350f';
    } else {
      ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, 500, 148);
      ctx.fillStyle = '#fbcfe8';
    }
    ctx.font = 'bold 48px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(it.text || '我们的小屋').slice(0, 14), 256, 82);

    const tex = new THREE.CanvasTexture(c);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.82, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, emissive: style === 'neon' ? new THREE.Color(0x50183a) : new THREE.Color(0x000000) })
    );
    board.position.y = 0.65; board.castShadow = true; g.add(board);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.42), new THREE.MeshStandardMaterial({ color: 0xd9a77a }));
    stand.position.y = 0.07; stand.castShadow = true; g.add(stand);
    return g;
  }

  // ==================== 搭建 3D 房间建筑结构（支持拍照一键建 3D 实景房！） ====================
  function rebuildRoomShell() {
    if (!gfx.roomGroup) return;
    while (gfx.roomGroup.children.length) gfx.roomGroup.remove(gfx.roomGroup.children[0]);
    gfx.rainPoints = null;

    const room = getRoom();
    const bg = room.bg || {};
    const W = 10, H = 6.2, D = 10;
    const wb = bridge() ? bridge().getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };

    // 1. 3D 地板（支持拍照贴图或程序化木地板）
    const floorData = bg.floorImgId ? imgCache.get(bg.floorImgId) : null;
    if (bg.floorImgId && !floorData) ensureImgLoaded(bg.floorImgId);
    const floorMat = floorData
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(floorData), roughness: 0.42, metalness: 0.08 })
      : new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture(bg.floorColor || '#dfc0a0'), roughness: 0.52, metalness: 0.04 });

    const slabMat = new THREE.MeshStandardMaterial({ color: 0xe6d5c3, roughness: 0.75 });
    const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.45, D + 0.6), [slabMat, slabMat, floorMat, slabMat, slabMat, slabMat]);
    floorMesh.position.y = -0.225;
    floorMesh.receiveShadow = true;
    gfx.roomGroup.add(floorMesh);

    // 2. 3D 正面后墙 & 3D 左侧墙（拍照建 3D 实景房的核心立体投影！）
    const backData = bg.backImgId ? imgCache.get(bg.backImgId) : null;
    if (bg.backImgId && !backData) ensureImgLoaded(bg.backImgId);
    const leftData = bg.leftImgId ? imgCache.get(bg.leftImgId) : null;
    if (bg.leftImgId && !leftData) ensureImgLoaded(bg.leftImgId);

    const wallColorMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bg.wallColor || '#fff6ef'), roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const outerMat = new THREE.MeshStandardMaterial({ color: 0xe2d4c8, roughness: 0.85 });

    // 后墙
    const backFaceMat = backData
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(backData), roughness: 0.5 })
      : wallColorMat;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H, 0.35), [outerMat, outerMat, outerMat, outerMat, backFaceMat, outerMat]);
    backWall.position.set(0, H / 2, -D / 2 - 0.125);
    backWall.receiveShadow = true;
    gfx.roomGroup.add(backWall);

    // 左墙（如果拍了一张全景房照但没单独拍左墙，则把主照片柔和延展映射到左墙形成真实 3D 沉浸包裹感！）
    const leftFaceMat = leftData
      ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(leftData), roughness: 0.5 })
      : (bg.mode === 'photo_room' && backData
        ? new THREE.MeshStandardMaterial({ map: textureFromDataUrl(backData), color: 0xf4ede8, roughness: 0.65 })
        : wallColorMat);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, D + 0.3), [leftFaceMat, outerMat, outerMat, outerMat, outerMat, outerMat]);
    leftWall.position.set(-W / 2 - 0.125, H / 2, 0);
    leftWall.receiveShadow = true;
    gfx.roomGroup.add(leftWall);

    // 踢脚线 & 顶部建筑冠线（增强 3D 豪宅精致感）
    const baseBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, 0.08), trimMat);
    baseBack.position.set(0, 0.12, -D / 2 + 0.06); gfx.roomGroup.add(baseBack);
    const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, D), trimMat);
    baseLeft.position.set(-W / 2 + 0.06, 0.12, 0); gfx.roomGroup.add(baseLeft);
    const crownBack = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.2, 0.22), trimMat);
    crownBack.position.set(0, H - 0.1, -D / 2 + 0.04); gfx.roomGroup.add(crownBack);
    const crownLeft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, D + 0.2), trimMat);
    crownLeft.position.set(-W / 2 + 0.04, H - 0.1, 0); gfx.roomGroup.add(crownLeft);

    // 3. 宏伟 3D 实时天气落地全景窗（仅在 villa 模式且开启窗户时显示）
    if (bg.mode !== 'photo_room' && bg.showWindow !== false) {
      const winW = 5.4, winH = 4.1, winY = 3.25, winZ = -D / 2 + 0.07;
      const skyPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(winW, winH),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(wb) })
      );
      skyPlane.position.set(0.3, winY, winZ);
      gfx.roomGroup.add(skyPlane);

      // 立体白色窗框与中梃
      const frameBars = [
        [winW + 0.28, 0.16, 0.16, 0.3, winY + winH / 2 + 0.06],
        [winW + 0.28, 0.18, 0.22, 0.3, winY - winH / 2 - 0.06],
        [0.16, winH + 0.24, 0.16, 0.3 - winW / 2 - 0.06, winY],
        [0.16, winH + 0.24, 0.16, 0.3 + winW / 2 + 0.06, winY],
        [0.09, winH, 0.1, 0.3 - winW / 6, winY],
        [0.09, winH, 0.1, 0.3 + winW / 6, winY],
        [winW, 0.09, 0.1, 0.3, winY + 0.35],
      ];
      frameBars.forEach(([bw, bh, bd, bx, by]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), trimMat);
        bar.position.set(bx, by, winZ + 0.05); bar.castShadow = true; gfx.roomGroup.add(bar);
      });
    }

    // 4. 顶部 3D 暖光水晶吊灯（自带真实暖光点光源！）
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0xb48a6c }));
    cord.position.set(0, H - 0.4, 0); gfx.roomGroup.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.36, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfef3c7, side: THREE.DoubleSide, roughness: 0.3 }));
    shade.position.set(0, H - 1.05, 0); gfx.roomGroup.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    bulb.position.set(0, H - 1.18, 0); gfx.roomGroup.add(bulb);
    const warmLight = new THREE.PointLight(new THREE.Color(bg.ambientTint || '#ffe4b5'), wb.isDay === 0 ? 1.45 : 0.85, 18);
    warmLight.position.set(0, H - 1.4, 0.5);
    warmLight.castShadow = true;
    gfx.roomGroup.add(warmLight);

    // 5. 下雨时窗外飘落 3D 细雨粒子
    if (wb.isRain && bg.mode !== 'photo_room') {
      const geo = new THREE.BufferGeometry();
      const pts = [];
      for (let i = 0; i < 60; i++) pts.push((Math.random() - 0.5) * 5 + 0.3, 1.5 + Math.random() * 3.8, -D / 2 + 0.2);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      gfx.rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.08 }));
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

  function rebuildScene() {
    if (!gfx.ready) return;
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

  // ==================== 初始化 Three.js WebGL 引擎 & 手势控制 ====================
  function initThreeEngine() {
    const host = $('homeFreeStage');
    if (!host || gfx.ready || !window.THREE) return;

    const w = Math.max(280, host.clientWidth || 360);
    const h = Math.max(260, host.clientHeight || 340);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 80);

    // 柔和三点摄影棚布光（让 3D 房子像精致微缩艺术品）
    scene.add(new THREE.HemisphereLight(0xfffaf5, 0xcbd5e1, 0.88));
    const dirLight = new THREE.DirectionalLight(0xfff6e5, 0.82);
    dirLight.position.set(7, 13, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -8; dirLight.shadow.camera.right = 8;
    dirLight.shadow.camera.top = 8; dirLight.shadow.camera.bottom = -8;
    scene.add(dirLight);

    const roomGroup = new THREE.Group();
    const itemGroup = new THREE.Group();
    scene.add(roomGroup);
    scene.add(itemGroup);

    gfx.renderer = renderer;
    gfx.scene = scene;
    gfx.camera = camera;
    gfx.roomGroup = roomGroup;
    gfx.itemGroup = itemGroup;
    gfx.clock = new THREE.Clock();
    gfx.raycaster = new THREE.Raycaster();
    gfx.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    gfx.ready = true;

    updateCameraPosition();
    rebuildScene();
    bind3DGestures(renderer.domElement);

    // 自适应尺寸变化（含横屏/全屏切换）
    if (window.ResizeObserver) {
      new ResizeObserver(() => resize3D()).observe(host);
    }
    window.addEventListener('resize', resize3D);

    // 60fps 柔和呼吸 & 魔方自转动画循环
    const animate = () => {
      gfx.animId = requestAnimationFrame(animate);
      const t = gfx.clock.getElapsedTime();
      if (gfx.penguinMesh) gfx.penguinMesh.position.y = Math.sin(t * 2.4) * 0.035;
      if (gfx.sheepMesh) {
        gfx.sheepMesh.position.y = Math.sin(t * 2.1 + 1.2) * 0.03;
        gfx.sheepMesh.rotation.z = Math.sin(t * 1.4) * 0.03;
      }
      gfx.spinMeshes.forEach(m => { m.rotation.y += 0.008; m.rotation.x = Math.sin(t * 0.9) * 0.14; });
      if (gfx.rainPoints) {
        const pos = gfx.rainPoints.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) - 0.06;
          if (y < 1.2) y = 5.2;
          pos.setY(i, y);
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
    // 在横屏旋转90度时，clientWidth/clientHeight 才是元素真实排版宽高！
    const w = Math.max(100, host.clientWidth);
    const h = Math.max(100, host.clientHeight);
    gfx.camera.aspect = w / h;
    gfx.camera.updateProjectionMatrix();
    gfx.renderer.setSize(w, h, false);
    gfx.renderer.domElement.style.width = '100%';
    gfx.renderer.domElement.style.height = '100%';
  }

  // ==================== 零误触 3D 手势：默认纯漫游旋转缩放，编辑态才拖动 3D 物品 ====================
  function bind3DGestures(canvas) {
    const pointers = new Map();
    let mode = 'none'; // 'orbit' | 'drag_item' | 'pinch'
    let dragItemId = null;
    let lastX = 0, lastY = 0, lastPinchDist = 0;

    function pointerToNdc(e) {
      const rect = canvas.getBoundingClientRect();
      const isRot = !!document.querySelector('.free-home-card.grand-landscape');
      if (isRot) {
        // 顺时针旋转 90° 后的归一化设备坐标映射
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
      // 仅在主动开启「✋ 移动摆件」模式时才选中和拖动 3D 物体；默认模式绝不弹任何框！
      if (editMode && !document.querySelector('.free-home-card.grand-landscape')) {
        const hitId = pickItemAt(e);
        if (hitId) {
          selectedId = hitId;
          dragItemId = hitId;
          mode = 'drag_item';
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
        gfx.radius = Math.max(6.2, Math.min(22, gfx.radius - (dist - lastPinchDist) * 0.032));
        lastPinchDist = dist;
        updateCameraPosition();
        return;
      }

      const rawDx = e.clientX - lastX, rawDy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;

      if (mode === 'drag_item' && dragItemId) {
        gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
        const hitPt = new THREE.Vector3();
        if (gfx.raycaster.ray.intersectPlane(gfx.floorPlane, hitPt)) {
          const room = getRoom();
          const it = room.items.find(x => x.id === dragItemId);
          const mesh = gfx.itemMeshes.get(dragItemId);
          if (it && mesh) {
            it.x = Math.max(-4.3, Math.min(4.3, +hitPt.x.toFixed(2)));
            it.z = Math.max(-4.3, Math.min(4.3, +hitPt.z.toFixed(2)));
            mesh.position.x = it.x;
            mesh.position.z = it.z;
          }
        }
        return;
      }

      if (mode === 'orbit') {
        const isRot = !!document.querySelector('.free-home-card.grand-landscape');
        const dx = isRot ? rawDy : rawDx;
        const dy = isRot ? -rawDx : rawDy;
        gfx.theta -= dx * 0.0085;
        gfx.phi = Math.max(0.32, Math.min(1.48, gfx.phi - dy * 0.0075));
        updateCameraPosition();
      }
    });

    const onUp = e => {
      pointers.delete(e.pointerId);
      if (mode === 'drag_item' && dragItemId) {
        syncHome();
      }
      if (pointers.size === 0) { mode = 'none'; dragItemId = null; }
    };
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      gfx.radius = Math.max(6.2, Math.min(22, gfx.radius + e.deltaY * 0.01));
      updateCameraPosition();
    }, { passive: false });
  }

  // ==================== 📸 拍照一键建 3D 实景房 & 3D 照片摆件 ====================
  async function applyPhotoTo3DRoom(file, targetWall = 'all') {
    if (!file) return;
    try {
      bridge()?.toast('🏛️ 正在把照片立体建造成 3D 房间...');
      const { dataUrl, ambientHex } = await processPhotoFile(file, 1024, 0.80);
      const imgId = await storeAndSyncImage(dataUrl);
      const room = getRoom();
      room.bg.mode = 'photo_room';
      room.bg.ambientTint = ambientHex;
      if (targetWall === 'all' || targetWall === 'back') room.bg.backImgId = imgId;
      if (targetWall === 'left') room.bg.leftImgId = imgId;
      if (targetWall === 'floor') room.bg.floorImgId = imgId;
      if (targetWall === 'all') { room.bg.leftImgId = ''; }

      const who = bridge() ? bridge().getMyName() : '小企鹅';
      addLog(`🏛️ ${who} 拍了实景照片把「${room.name}」建成了 3D 实景房！`);
      syncHome();
      rebuildScene();
      renderHome();
      bridge()?.hearts(12, ['🏛️', '✨', '💕']);
      bridge()?.toast('✨ 3D 实景房已建成！单指滑动 360° 看看立体效果吧~');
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
        id: uid('p3d_'),
        kind: 'photo3d',
        photoStyle,
        imgId,
        aspect,
        name: names[photoStyle] || '3D照片摆件',
        x: isWall ? 0 : (Math.random() * 4 - 2),
        y: 0,
        z: isWall ? -4.75 : (Math.random() * 3.5 - 1.5),
        scale: 1,
        rotY: 0,
      };
      room.items.push(item);
      addLog(`🖼️ ${who} 放进了一个【${item.name}】`);
      syncHome();
      rebuildItems();
      renderHome();
      bridge()?.hearts(10, ['🧊', '🖼️', '💕']);
      bridge()?.toast(`✨ 已把照片变成【${item.name}】放进 3D 房间！`);
    } catch {
      bridge()?.toast('照片生成 3D 摆件失败，请重试');
    }
  }

  // ==================== ✨ AI 一句话造真 3D 几何模型（每日 10 次） ====================
  async function createAiItem(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) {
      bridge()?.toast(`✨ 3D 造物今日 ${HOME_AI_DAILY_LIMIT} 次额度已用完，明天 0 点自动刷新（拍照建 3D 房和照片摆件不限次哦~）`);
      return;
    }
    isGenerating = true;
    setAiBusyUI(true, `✨ 正在凭空拼装 3D 模型「${prompt}」...`);

    const sys = [
      '你是 Three.js 3D 低多边形(Low-Poly)微缩家具设计师。用户会给你一个想放进 3D 情侣小屋里的物品描述。',
      '请只输出一个合法 JSON 数组（不要任何解释或 Markdown 之外文字），每个元素代表一个 3D 积木部件：',
      '[{"shape":"box|sphere|cylinder|cone|torus","pos":[x,y,z],"size":[sx,sy,sz],"rot":[rx,ry,rz],"color":"#hex","emissive":false,"glossy":false}]',
      '严格规范：',
      '1. 整个物品底面紧贴 y=0 地面，总宽/深在 0.8~2.8 之间，总高在 0.6~2.6 之间，中心在 x=0,z=0。',
      '2. 用 4~14 个精致部件拼出高辨识度、圆润温馨的立体造型（如沙发有底座+靠背+扶手+抱枕；台灯有底座+灯杆+发光灯罩；小猫有身体+头+耳朵+尾巴）。',
      '3. 发光部分设置 "emissive":"#ffe082" 等暖色。只输出纯 JSON 数组！',
    ].join('\n');

    try {
      const res = await fetch(DEFAULT_AI_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'system', content: sys }, { role: 'user', content: `请设计这个 3D 立体家具/摆件：${prompt}` }],
          temperature: 0.65,
          max_tokens: 1400,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || `服务繁忙 (${res.status})`);
      const raw = json?.choices?.[0]?.message?.content || '';
      const m = raw.match(/\[[\s\S]*\]/);
      if (!m) throw new Error('未生成有效 3D 蓝图，请换个描述再试');
      const parts = JSON.parse(m[0]);
      if (!Array.isArray(parts) || !parts.length) throw new Error('3D 部件为空');

      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      const item = {
        id: uid('ai3d_'),
        kind: 'ai3d',
        name: prompt.slice(0, 16),
        parts: parts.slice(0, 18),
        x: +(Math.random() * 4 - 2).toFixed(2),
        y: 0,
        z: +(Math.random() * 3.2 - 1.4).toFixed(2),
        scale: 1,
        rotY: 0,
      };
      room.items.push(item);
      addLog(`✨ ${who} 用想象力造出了 3D【${item.name}】`);
      syncHome();
      rebuildItems();
      renderHome();
      bridge()?.hearts(10, ['✨', '🏰', '💕']);
      bridge()?.toast(`✨ 真 3D【${item.name}】已落户小屋！点「✋ 移动摆件」可任意调整位置`);
    } catch (err) {
      refundHomeAiQuota();
      bridge()?.toast('⚠️ 3D 造物失败（已退还本次额度）：' + err.message);
    } finally {
      isGenerating = false;
      setAiBusyUI(false);
    }
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim();
    if (!text) return;
    const room = getRoom();
    const who = bridge() ? bridge().getMyName() : '小企鹅';
    const item = {
      id: uid('sg_'),
      kind: 'sign3d',
      name: text.slice(0, 14),
      text: text.slice(0, 16),
      textStyle: style,
      x: 0, y: 0, z: -2.4, scale: 1, rotY: 0,
    };
    room.items.push(item);
    addLog(`✍️ ${who} 在 3D 小屋摆上了「${item.name}」`);
    syncHome(); rebuildItems(); renderHome();
    bridge()?.toast('✨ 3D 立体文字牌已放进小屋！');
  }

  function setAiBusyUI(busy, tip = '') {
    if ($('btnHomeAiMakeItem')) $('btnHomeAiMakeItem').disabled = busy;
    if ($('homeAiStatus')) {
      $('homeAiStatus').style.display = busy ? 'block' : 'none';
      $('homeAiStatus').textContent = tip;
    }
  }

  // ==================== UI 渲染（零弹窗纯净漫游 + 极简编辑浮条） ====================
  function renderEditDock() {
    const dock = $('homeEditDock');
    if (!dock) return;
    const isImm = !!document.querySelector('.free-home-card.grand-landscape, .free-home-card.grand-fullscreen');
    if (!editMode || isImm) {
      dock.style.display = 'none';
      return;
    }
    dock.style.display = 'flex';
    const room = getRoom();
    const it = room.items.find(x => x.id === selectedId);
    if ($('editDockTitle')) $('editDockTitle').textContent = it ? `已选：${it.name}` : '点一下 3D 摆件再拖动';
    const hasSel = !!it;
    ['btn3dSmaller', 'btn3dBigger', 'btn3dRot', 'btn3dDel'].forEach(id => {
      if ($(id)) $(id).disabled = !hasSel;
    });
  }

  function renderRoomTabs() {
    const host = $('homeRoomTabs');
    if (!host) return;
    const active = getRoom();
    host.innerHTML = st.rooms.map(r => `
      <button type="button" class="room-tab-chip ${r.id === active.id ? 'active' : ''}" data-rid="${r.id}">${esc(r.name)}</button>
    `).join('') + `<button type="button" class="room-tab-chip add" id="btnAddNewRoom">＋ 新建3D房</button>`;

    host.querySelectorAll('[data-rid]').forEach(btn => btn.addEventListener('click', () => {
      st.activeRoomId = btn.dataset.rid;
      selectedId = null; save(); rebuildScene(); renderHome();
    }));
    $('btnAddNewRoom')?.addEventListener('click', () => {
      const name = prompt('给新 3D 房间起个名字（如：海景卧室、雪山木屋）：', '海景卧室');
      if (!name || !name.trim()) return;
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm3d_'));
      st.rooms.push(nr); st.activeRoomId = nr.id; selectedId = null;
      addLog(`🚪 开辟了新 3D 空间【${nr.name}】`);
      syncHome(); rebuildScene(); renderHome();
    });
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    if (!gfx.ready && window.THREE) initThreeEngine();
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '我们的 3D 云端别墅';
    if ($('homeItemCount')) $('homeItemCount').textContent = `${room.items.length} 个3D物`;
    if ($('btnToggle3DEdit')) {
      $('btnToggle3DEdit').textContent = editMode ? '✓ 完成摆放' : '✋ 移动摆件';
      $('btnToggle3DEdit').classList.toggle('active-edit', editMode);
    }
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wallColor || '#fff6ef';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floorColor || '#dfc0a0';
    if ($('chkShowWeatherWin')) $('chkShowWeatherWin').checked = room.bg?.showWindow !== false;
    if ($('btnDelRoom')) $('btnDelRoom').style.display = st.rooms.length > 1 ? 'inline-flex' : 'none';

    renderRoomTabs();
    renderEditDock();
    renderAiQuotaBadge();
    setTimeout(resize3D, 40);

    const logHost = $('homeLogList');
    if (logHost) {
      logHost.innerHTML = st.logs.slice(0, 6).map(l =>
        `<div class="poke-item"><span>${esc(l.text)}</span><time>${new Date(l.ts).toTimeString().slice(0, 5)}</time></div>`
      ).join('');
    }
  }

  // ==================== 双人跨网同步 ====================
  function applyRemoteEvent(evt, fromPartner) {
    if (!evt || evt.type !== 'home_3d_sync' || !evt.payload?.snapshot) return false;
    const remote = evt.payload.snapshot;
    if (!Array.isArray(remote.rooms) || !remote.rooms.length) return true;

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
      st.logs.sort((a, b) => b.ts - a.ts);
      st.logs = st.logs.slice(0, 20);
    }
    save();
    rebuildScene();
    renderHome();
    if (fromPartner) bridge()?.toast('🏰 TA 刚刚装扮了我们的 3D 小屋！');
    return true;
  }

  // ==================== 初始化绑定 ====================
  async function initHome() {
    await loadAllImgsLocal();
    renderHome();

    // 切换纯净漫游 / 移动摆件模式
    $('btnToggle3DEdit')?.addEventListener('click', () => {
      editMode = !editMode;
      if (!editMode) selectedId = null;
      renderHome();
    });

    // 视角重置
    $('btnReset3DView')?.addEventListener('click', () => {
      gfx.theta = 0.68; gfx.phi = 1.06; gfx.radius = 13.8;
      updateCameraPosition();
    });

    // 极简编辑浮条控制
    const modifySel = fn => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      fn(it, room);
      syncHome();
      rebuildItems();
      renderEditDock();
    };
    $('btn3dSmaller')?.addEventListener('click', () => modifySel(it => { it.scale = Math.max(0.45, +((it.scale || 1) - 0.15).toFixed(2)); }));
    $('btn3dBigger')?.addEventListener('click', () => modifySel(it => { it.scale = Math.min(2.4, +((it.scale || 1) + 0.15).toFixed(2)); }));
    $('btn3dRot')?.addEventListener('click', () => modifySel(it => { it.rotY = +(((it.rotY || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(2); }));
    $('btn3dDel')?.addEventListener('click', () => {
      modifySel((it, room) => { room.items = room.items.filter(x => x.id !== it.id); selectedId = null; });
      renderHome();
    });
    $('btn3dDone')?.addEventListener('click', () => { editMode = false; selectedId = null; renderHome(); });

    // 横屏/全屏 3D 大视界（零弹窗零遮挡）
    $('btnHomeFullscreen')?.addEventListener('click', () => {
      const card = document.querySelector('.free-home-card');
      if (!card) return;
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
      renderEditDock();
      setTimeout(resize3D, 80);
    });

    $('btnRenameHome')?.addEventListener('click', () => {
      const room = getRoom();
      const next = prompt('给这个 3D 房间起个名字：', room.name);
      if (next && next.trim()) { room.name = next.trim().slice(0, 16); syncHome(); renderHome(); }
    });

    // 底部 4 个极简创作 Tab（拍照建3D房 / 3D照片摆件 / AI造3D / 空间调色）
    $('homeToolTabs')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      $('homeToolTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tool === tool));
      document.querySelectorAll('.home-tool-pane').forEach(p => p.classList.toggle('active', p.id === 'pane_' + tool));
    }));

    // 📸 拍照一键建 3D 实景房（支持直接拍全景 或 分别拍主墙/左墙/地板）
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

    // 🖼️ 拍照变 3D 立体摆件（立牌/画框/旋转魔方/屏风）
    $('inpHomePhotoItem')?.addEventListener('change', e => {
      const file = e.target.files?.[0]; e.target.value = '';
      if (file) add3DPhotoItem(file, $('selPhotoFrame')?.value || 'standee');
    });

    // ✨ AI 造真 3D 家具
    $('btnHomeAiMakeItem')?.addEventListener('click', () => {
      const v = $('inpHomeAiPrompt')?.value.trim();
      if (!v) { bridge()?.toast('写下你想放进 3D 房子的家具或萌宠，如：奶油双人沙发、发光蓝水母台灯'); return; }
      createAiItem(v);
    });
    $('inpHomeAiPrompt')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('btnHomeAiMakeItem')?.click(); });
    $('homeAiIdeas')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      if ($('inpHomeAiPrompt')) $('inpHomeAiPrompt').value = btn.dataset.idea;
      createAiItem(btn.dataset.idea);
    }));

    // ✍️ 3D 文字灯牌
    $('btnAddHomeText')?.addEventListener('click', () => {
      const t = $('inpHomeText')?.value.trim();
      if (!t) return;
      addTextOrEmojiItem(t, $('selHomeTextStyle')?.value || 'neon');
      $('inpHomeText').value = '';
    });

    // 🎨 房间配色 & 恢复默认 3D 别墅 & 召回企鹅小羊
    const updateColors = () => {
      const room = getRoom();
      room.bg.wallColor = $('inpWallColor')?.value || '#fff6ef';
      room.bg.floorColor = $('inpFloorColor')?.value || '#dfc0a0';
      room.bg.showWindow = !!$('chkShowWeatherWin')?.checked;
      syncHome(); rebuildRoomShell();
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);
    $('chkShowWeatherWin')?.addEventListener('change', updateColors);

    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      room.bg = { mode: 'villa', wallColor: '#fff6ef', floorColor: '#dfc0a0', ambientTint: '#fff3e0', showWindow: true, backImgId: '', leftImgId: '', floorImgId: '' };
      syncHome(); rebuildScene(); renderHome();
      bridge()?.toast('🏰 已恢复默认 3D 落地窗大别墅');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      if (!room.items.some(x => x.kind === 'duo_penguin')) room.items.push({ id: 'duo_penguin', kind: 'duo_penguin', name: '小企鹅', x: -1.35, y: 0, z: 0.7, scale: 1, rotY: 0.28 });
      if (!room.items.some(x => x.kind === 'duo_sheep')) room.items.push({ id: 'duo_sheep', kind: 'duo_sheep', name: '小绵羊', x: 1.35, y: 0, z: 0.7, scale: 1, rotY: -0.28 });
      syncHome(); rebuildItems(); renderHome();
    });
    $('btnDelRoom')?.addEventListener('click', () => {
      if (st.rooms.length <= 1) return;
      const room = getRoom();
      if (!confirm(`确定删除 3D 房间「${room.name}」吗？`)) return;
      st.rooms = st.rooms.filter(r => r.id !== room.id);
      st.activeRoomId = st.rooms[0].id;
      selectedId = null; syncHome(); rebuildScene(); renderHome();
    });
  }

  window.BunnyHome = {
    init: initHome,
    render: renderHome,
    createAiItem,
    createAiScene: () => bridge()?.toast('📸 点「🏛️ 拍照建3D房」拍一张照片即可把房间变成 3D 实景哦！'),
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => {
      const room = getRoom();
      return `3D 房间「${room.name}」（${room.bg.mode === 'photo_room' ? '拍照实景3D房' : '3D落地窗别墅'}），共摆放 ${room.items.length} 个 3D 物件：${room.items.map(i => i.name).slice(0, 8).join('、')}`;
    },
  };
})();

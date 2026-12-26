(() => {
  'use strict';

  // ==================== 🏡 企鹅与小羊 · 电影级微缩 3D 庭院别墅 & AI 视觉读图建真 3D 房 V16 ====================
  // 1. 电影级 ACESFilmicToneMapping + SRGBColorSpace + 2048 柔光阴影 + 室内分层暖光（告别灰暗塑料感！）
  // 2. 上传任意房子照片 → 云端多模态视觉 AI (MiniCPM-V-4.7) 深度识别照片户型/楼层/配色/屋顶/泳池/庭院/树种/房间布局 → 实时编译为 100% 端正、锐利、可走进、可双人秒同步的真 3D 精装小屋（彻底告别倾斜糊泥块！）
  // 3. 1:1 电影级精雕「庭院双层弧形微缩别墅」（开放暖光木质厨房 + 顶部实木凉棚 + 暖光木饰主卧 + 二楼弧形玻璃露台 + 一楼下沉圆形客厅 + 11 级曲线白楼梯 + 庭院树丛草坪灯）
  // 4. 移动物品脚下高亮 3D 发光呼吸光圈，支持一键送企鹅小羊上二楼 / 横屏沉浸 3D / AI 造 3D 家具。

  const LS_HOME_3D = 'penguin_sheep_home3d_v14';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;
  const IMG_DB = 'penguin_sheep_3dimgs_v1';
  const IMG_STORE = 'imgs';
  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';
  const PHOTO_TO_3D_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/photo-to-3d';

  const ARCH_NAMES = {
    courtyard_villa: '🌿 庭院双层别墅',
    loft_duplex: '🏢 极简复式',
    bay_sea: '🌊 海景玻璃房',
    attic_cabin: '🏡 尖顶木屋',
    photo_blueprint: '📸 照片定制3D',
  };

  const DEFAULT_VILLA_BLUEPRINT = {
    name: '庭院双层梦想别墅',
    summary: '白色外墙双层弧形庭院别墅，左侧曲线白楼梯、一层下沉红毯客厅、二层弧形玻璃露台与暖光木质卧室厨房',
    archStyle: 'courtyard_villa',
    floors: 2,
    palette: {
      wall: '#fbf6ef',
      floor: '#e2c7a4',
      wood: '#b98250',
      accent: '#d6976c',
      rug: '#9c422f',
      roof: '#c88d5c',
      lawn: '#799550',
      light: '#ffcb7d',
    },
    features: {
      hasCourtyard: true,
      hasPool: false,
      hasWell: true,
      hasPergola: true,
      hasGlassRail: true,
      stairsStyle: 'left_curved',
      roofStyle: 'open_cutaway',
      windowStyle: 'right_floor_window',
      treeCount: 5,
      treeStyle: 'bonsai',
      lanternCount: 6,
      lightingMood: 'warm_cozy',
    },
    rooms: [
      { type: 'sunken_living', floor: 1, pos: 'center', color: '#9c422f' },
      { type: 'bedroom', floor: 2, pos: 'back_left', color: '#f5e8d8' },
      { type: 'kitchen', floor: 2, pos: 'back_center', color: '#e2c7a4' },
      { type: 'dining', floor: 2, pos: 'back_right', color: '#ffffff' },
      { type: 'balcony_lounge', floor: 2, pos: 'front_center', color: '#f8f2e8' },
    ],
    extraProps: [],
  };

  function makePresetBlueprint(archType, bg) {
    const wall = bg?.wallColor || '#fbf6ef';
    const floor = bg?.floorColor || '#e2c7a4';
    if (archType === 'loft_duplex') {
      return {
        name: '极简复式 Loft',
        summary: '挑高双层现代复式空间，悬浮原木楼梯、全景大窗与屋顶木质凉棚',
        archStyle: 'modern_duplex',
        floors: 2,
        palette: { wall, floor, wood: '#b88252', accent: '#64748b', rug: '#cbd5e1', roof: '#94a3b8', lawn: '#7e9b56', light: '#ffd494' },
        features: { hasCourtyard: true, hasPool: false, hasWell: false, hasPergola: true, hasGlassRail: true, stairsStyle: 'right_straight', roofStyle: 'flat_terrace', windowStyle: 'wrap_glass', treeCount: 3, treeStyle: 'bonsai', lanternCount: 4, lightingMood: 'warm_cozy' },
        rooms: [
          { type: 'living', floor: 1, pos: 'center' },
          { type: 'bedroom', floor: 2, pos: 'back_left' },
          { type: 'study', floor: 2, pos: 'back_right' },
        ],
        extraProps: [{ type: 'bookshelf', floor: 1 }],
      };
    }
    if (archType === 'bay_sea') {
      return {
        name: '弧形海景玻璃房',
        summary: '270° 全景落地海景玻璃房，自带恒温海景泳池与椰林露台',
        archStyle: 'glass_pavilion',
        floors: 1,
        palette: { wall: '#ffffff', floor, wood: '#c99766', accent: '#38bdf8', rug: '#e0f2fe', roof: '#f8fafc', lawn: '#89aa62', light: '#ffe0a8' },
        features: { hasCourtyard: true, hasPool: true, hasWell: false, hasPergola: true, hasGlassRail: true, stairsStyle: 'none', roofStyle: 'curved_glass', windowStyle: 'wrap_glass', treeCount: 4, treeStyle: 'palm', lanternCount: 4, lightingMood: 'sunny_bright' },
        rooms: [
          { type: 'living', floor: 1, pos: 'center', color: '#38bdf8' },
          { type: 'bedroom', floor: 1, pos: 'back_left' },
          { type: 'dining', floor: 1, pos: 'back_right' },
        ],
        extraProps: [{ type: 'sun_lounger', floor: 1 }],
      };
    }
    if (archType === 'attic_cabin') {
      return {
        name: '尖顶木屋阁楼',
        summary: '北欧原木人字尖顶山林木屋，暖光壁炉、露木横梁与松林小院',
        archStyle: 'gable_cabin',
        floors: 2,
        palette: { wall: '#f6ebd9', floor, wood: '#a36b3e', accent: '#c96f4a', rug: '#a65038', roof: '#8b4f32', lawn: '#6c8a47', light: '#ffbe6e' },
        features: { hasCourtyard: true, hasPool: false, hasWell: false, hasPergola: false, hasGlassRail: false, stairsStyle: 'right_straight', roofStyle: 'gable', windowStyle: 'classic', treeCount: 5, treeStyle: 'pine', lanternCount: 5, lightingMood: 'warm_cozy' },
        rooms: [
          { type: 'fireplace', floor: 1, pos: 'back_center' },
          { type: 'living', floor: 1, pos: 'center', color: '#a65038' },
          { type: 'bedroom', floor: 2, pos: 'back_left' },
        ],
        extraProps: [{ type: 'campfire', floor: 1 }],
      };
    }
    // courtyard_villa 默认 1:1 电影级庭院双层微缩别墅
    const bp = JSON.parse(JSON.stringify(DEFAULT_VILLA_BLUEPRINT));
    bp.palette.wall = wall;
    bp.palette.floor = floor;
    return bp;
  }

  function makeDefaultRoom(name = '庭院双层梦想别墅', id = 'rm3d_main', archType = 'courtyard_villa') {
    return {
      id,
      name,
      bg: {
        archType,
        wallColor: '#fbf6ef',
        floorColor: '#e2c7a4',
        ambientTint: '#ffdfb0',
        showWindow: true,
        blueprint: null,
      },
      items: [
        { id: 'duo_penguin', kind: 'duo_penguin', name: '企鹅', x: -1.15, y: 0, z: 5.5, scale: 0.96, rotY: 0.25 },
        { id: 'duo_sheep', kind: 'duo_sheep', name: '小羊', x: 1.15, y: 0, z: 5.5, scale: 0.96, rotY: -0.25 },
      ],
      updatedAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(LS_HOME_3D);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Array.isArray(p.rooms) && p.rooms.length) {
          // 自动清理旧版低质量倾斜模型状态，确保直接展示清晰精雕的 3D 别墅
          p.rooms.forEach(r => {
            if (r?.bg?.archType === 'custom_glb') {
              r.bg.archType = 'courtyard_villa';
              r.bg.glbId = '';
              r.bg.glbChunks = 0;
            }
          });
          return p;
        }
      }
    } catch {}
    return {
      activeRoomId: 'rm3d_main',
      rooms: [makeDefaultRoom()],
      logs: [{ id: 'lg_v16', text: '🏡 电影级庭院双层 3D 别墅落成！上传任意房子照片即可 AI 定制专属 3D 小屋~', ts: Date.now() }],
      updatedAt: Date.now(),
    };
  }

  let st = loadState();
  let editMode = false;
  let dragAxisMode = 'plane'; // 'plane' (水平X/Y平面) | 'vertical' (上下Z高度轴)
  let insideView = false;
  let selectedId = null;
  let isGenerating = false;
  let isBuildingPhoto3D = false;
  let lastSceneSig = '';
  const MAX_ITEM_HEIGHT = 6.8;
  const MAX_UNDO_STEPS = 25;
  const undoStack = []; // [{ label, activeRoomId, rooms }]
  const redoStack = []; // [{ label, activeRoomId, rooms }]

  const LIGHT_MOODS = {
    day:    { label: '☀️ 白天柔光', hemiTop: 0xfff8ed, hemiBot: 0xb99a78, hemiInt: 0.48, keyCol: 0xffeed2, keyInt: 1.32, rimCol: 0xb8dcff, rimInt: 0.34, exp: 1.00, stageBg: 'radial-gradient(circle at 50% 25%, #fff5ee 0%, #e0f2fe 58%, #fce7f3 100%)' },
    sunset: { label: '🌇 傍晚暖灯', hemiTop: 0xffc694, hemiBot: 0x7d4c49, hemiInt: 0.42, keyCol: 0xff8b3d, keyInt: 1.18, rimCol: 0xf472b6, rimInt: 0.42, exp: 0.94, stageBg: 'radial-gradient(circle at 50% 22%, #ffedd5 0%, #fbcfe8 54%, #c4b5fd 100%)' },
    night:  { label: '🌙 深夜氛围', hemiTop: 0x6f8ad9, hemiBot: 0x261a38, hemiInt: 0.34, keyCol: 0x84a5ff, keyInt: 0.46, rimCol: 0xffb05c, rimInt: 0.56, exp: 0.86, stageBg: 'radial-gradient(circle at 50% 20%, #312e81 0%, #1e1b4b 62%, #0f172a 100%)' },
  };

  const QUICK_FURN_PRESETS = {
    sofa: {
      name: '奶油双人沙发',
      parts: [
        { shape: 'box', pos: [0, 0.32, 0], size: [2.2, 0.48, 0.98], color: '#f8efe4' },
        { shape: 'box', pos: [0, 0.78, -0.36], size: [2.2, 0.68, 0.24], color: '#f4e7d8' },
        { shape: 'box', pos: [-1.0, 0.58, 0.02], size: [0.22, 0.52, 0.96], color: '#efe0ce' },
        { shape: 'box', pos: [1.0, 0.58, 0.02], size: [0.22, 0.52, 0.96], color: '#efe0ce' },
        { shape: 'sphere', pos: [-0.55, 0.68, -0.08], size: [0.44, 0.38, 0.28], color: '#f9a8d4' },
        { shape: 'sphere', pos: [0.55, 0.68, -0.08], size: [0.44, 0.38, 0.28], color: '#93c5fd' },
      ],
    },
    lamp: {
      name: '暖光落地灯',
      parts: [
        { shape: 'cylinder', pos: [0, 0.06, 0], size: [0.58, 0.1, 0.58], color: '#d4a373', metal: true },
        { shape: 'cylinder', pos: [0, 1.15, 0], size: [0.08, 2.2, 0.08], color: '#e2c290', metal: true },
        { shape: 'cylinder', pos: [0, 2.26, 0], size: [0.55, 0.46, 0.72], color: '#fff3d6', emissive: '#ffcf7d' },
      ],
    },
    plant: {
      name: '龟背竹盆栽',
      parts: [
        { shape: 'cylinder', pos: [0, 0.3, 0], size: [0.58, 0.58, 0.42], color: '#f3ebe0' },
        { shape: 'cylinder', pos: [0, 0.85, 0], size: [0.1, 0.75, 0.12], color: '#6b8e4e' },
        { shape: 'sphere', pos: [0, 1.38, 0], size: [0.95, 0.78, 0.92], color: '#4d7c4f' },
        { shape: 'sphere', pos: [-0.36, 1.18, 0.25], size: [0.58, 0.46, 0.58], color: '#659b5e' },
        { shape: 'sphere', pos: [0.38, 1.24, -0.18], size: [0.55, 0.48, 0.55], color: '#588c53' },
      ],
    },
    table: {
      name: '原木圆茶几',
      parts: [
        { shape: 'cylinder', pos: [0, 0.52, 0], size: [1.35, 0.1, 1.35], color: '#d4a373' },
        { shape: 'cylinder', pos: [0, 0.26, 0], size: [0.22, 0.5, 0.36], color: '#b5835a' },
        { shape: 'cylinder', pos: [-0.22, 0.64, 0.08], size: [0.22, 0.16, 0.18], color: '#ffffff', glossy: true },
        { shape: 'cylinder', pos: [0.22, 0.66, -0.1], size: [0.22, 0.18, 0.18], color: '#fbcfe8', glossy: true },
      ],
    },
    heart: {
      name: '浪漫爱心气球',
      parts: [
        { shape: 'cylinder', pos: [0, 0.65, 0], size: [0.03, 1.3, 0.03], color: '#fda4af' },
        { shape: 'sphere', pos: [-0.26, 1.56, 0], size: [0.68, 0.68, 0.5], color: '#ec4899', glossy: true, emissive: '#be185d' },
        { shape: 'sphere', pos: [0.26, 1.56, 0], size: [0.68, 0.68, 0.5], color: '#ec4899', glossy: true, emissive: '#be185d' },
        { shape: 'cone', pos: [0, 1.18, 0], size: [0.78, 0.66, 0.5], rot: [3.14, 0, 0], color: '#ec4899', glossy: true },
      ],
    },
  };

  const imgCache = new Map();
  const imgFetching = new Set();

  const gfx = {
    ready: false,
    renderer: null,
    scene: null,
    camera: null,
    roomGroup: null,
    itemGroup: null,
    selRing: null,
    selLiftHandle: null,
    selPlumbLine: null,
    selGroundDot: null,
    animId: 0,
    clock: null,
    theta: 0.48,
    phi: 1.01,
    radius: 25.4,
    target: { x: 0, y: 2.1, z: 0.4 },
    penguinMesh: null,
    sheepMesh: null,
    spinMeshes: [],
    waterMeshes: [],
    itemMeshes: new Map(),
    floorPlane: null,
    raycaster: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    envTex: null,
    isActive: false,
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

  // ==================== ↩️ 多步撤回 & ↪️ 重做栈（最多保留 25 步，覆盖全量操作） ====================
  function cloneRoomsSnapshot() {
    return JSON.parse(JSON.stringify(st.rooms));
  }
  function pushUndo(label = '修改小屋', preRooms = null, preActiveId = null) {
    undoStack.push({
      label,
      activeRoomId: preActiveId || st.activeRoomId,
      rooms: preRooms || cloneRoomsSnapshot(),
    });
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    redoStack.length = 0; // 新操作发生后清空重做栈
    updateUndoButton();
  }
  function updateUndoButton() {
    const btn = $('btnUndo3D');
    if (btn) {
      const n = undoStack.length;
      btn.disabled = n === 0;
      btn.title = n ? `撤回「${undoStack[n - 1].label}」(可撤回 ${n} 步)` : '暂无可撤回操作';
      btn.textContent = n ? `↩️ 撤回(${n})` : '↩️ 撤回';
    }
    const rbtn = $('btnRedo3D');
    if (rbtn) {
      const rn = redoStack.length;
      rbtn.disabled = rn === 0;
      rbtn.title = rn ? `重做「${redoStack[rn - 1].label}」(可重做 ${rn} 步)` : '暂无可重做操作';
      rbtn.textContent = rn ? `↪️(${rn})` : '↪️';
    }
  }
  function undoLastAction() {
    if (!undoStack.length) {
      bridge()?.toast('已经回到最初状态，没有可撤回的步骤啦~');
      return false;
    }
    const snap = undoStack.pop();
    redoStack.push({ label: snap.label, activeRoomId: st.activeRoomId, rooms: cloneRoomsSnapshot() });
    if (redoStack.length > MAX_UNDO_STEPS) redoStack.shift();
    const now = Date.now();
    st.rooms = snap.rooms;
    st.rooms.forEach(r => { r.updatedAt = now; });
    st.activeRoomId = st.rooms.some(r => r.id === snap.activeRoomId) ? snap.activeRoomId : st.rooms[0].id;
    const curRoom = getRoom();
    if (selectedId && !curRoom.items.some(x => x.id === selectedId)) selectedId = null;
    addLog(`↩️ 撤回了「${snap.label}」`);
    syncHome();
    rebuildScene(true);
    applyViewPreset(insideView);
    renderHome();
    updateUndoButton();
    bridge()?.toast(`↩️ 已撤回「${snap.label}」并同步给 TA`);
    return true;
  }
  function redoLastAction() {
    if (!redoStack.length) {
      bridge()?.toast('没有可重做的步骤啦~');
      return false;
    }
    const snap = redoStack.pop();
    undoStack.push({ label: snap.label, activeRoomId: st.activeRoomId, rooms: cloneRoomsSnapshot() });
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    const now = Date.now();
    st.rooms = snap.rooms;
    st.rooms.forEach(r => { r.updatedAt = now; });
    st.activeRoomId = st.rooms.some(r => r.id === snap.activeRoomId) ? snap.activeRoomId : st.rooms[0].id;
    const curRoom = getRoom();
    if (selectedId && !curRoom.items.some(x => x.id === selectedId)) selectedId = null;
    addLog(`↪️ 重做了「${snap.label}」`);
    syncHome();
    rebuildScene(true);
    applyViewPreset(insideView);
    renderHome();
    updateUndoButton();
    bridge()?.toast(`↪️ 已恢复「${snap.label}」并同步给 TA`);
    return true;
  }

  function applyLightingMood(moodKey = 'day') {
    const m = LIGHT_MOODS[moodKey] || LIGHT_MOODS.day;
    if (gfx.hemiLight) {
      gfx.hemiLight.color.setHex(m.hemiTop);
      gfx.hemiLight.groundColor.setHex(m.hemiBot);
      gfx.hemiLight.intensity = m.hemiInt;
    }
    if (gfx.keyLight) {
      gfx.keyLight.color.setHex(m.keyCol);
      gfx.keyLight.intensity = m.keyInt;
    }
    if (gfx.rimLight) {
      gfx.rimLight.color.setHex(m.rimCol);
      gfx.rimLight.intensity = m.rimInt;
    }
    if (gfx.renderer) gfx.renderer.toneMappingExposure = m.exp;
    const wrap = document.querySelector('.stage-3d-wrap');
    if (wrap) wrap.style.background = m.stageBg;
    if ($('lightMoodChips')) {
      $('lightMoodChips').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.mood === moodKey));
    }
  }

  function addQuickFurniture(key) {
    const spec = QUICK_FURN_PRESETS[key];
    if (!spec) return;
    const room = getRoom(), who = bridge() ? bridge().getMyName() : '企鹅';
    const isIndoor = room.bg?.archType === 'photo_blueprint' && room.bg?.blueprint?.sceneKind === 'indoor_room';
    pushUndo(`添置「${spec.name}」`);
    const item = {
      id: uid('qf_'), kind: 'ai3d', name: spec.name, parts: JSON.parse(JSON.stringify(spec.parts)),
      x: +(Math.random() * 4 - 2).toFixed(2),
      y: 0,
      z: +(isIndoor ? (1.2 + Math.random() * 1.6) : (3.6 + Math.random() * 2.2)).toFixed(2),
      scale: 0.92, rotY: 0,
    };
    room.items.push(item);
    selectedId = item.id;
    editMode = true;
    addLog(`🛋️ ${who} 添置了【${spec.name}】`);
    syncHome(); rebuildScene(true); renderHome();
    bridge()?.hearts(8, ['🛋️', '✨', '💕']);
    bridge()?.toast(`✨ 已添置【${spec.name}】并选中！拖平面移位 · 拖金色箭头或滑块调 Z 轴高度`);
  }

  // ==================== IndexedDB（照片摆件缓存） ====================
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
  async function loadAllLocalAssets() {
    try {
      const db1 = await openIdb(IMG_DB, IMG_STORE);
      const list1 = await new Promise(res => { const r = db1.transaction(IMG_STORE, 'readonly').objectStore(IMG_STORE).getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); });
      list1.forEach(it => { if (it.id && it.dataUrl) imgCache.set(it.id, it.dataUrl); });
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
  async function storeAndSyncImage(dataUrl) {
    const id = uid('img_');
    await saveImgLocal(id, dataUrl);
    if (window.BunnySync?.isConnected?.()) window.BunnySync.putJsonBlob('h3d_' + id, { id, dataUrl }).catch(() => {});
    return id;
  }

  function processPhotoSimple(file, maxEdge = 768, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio)), h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        // 同步提取主色特征供云端备用引擎参考
        let hints = {};
        try {
          const sw = 32, sh = 32, sc = document.createElement('canvas'); sc.width = sw; sc.height = sh;
          const sctx = sc.getContext('2d'); sctx.drawImage(img, 0, 0, sw, sh);
          const px = sctx.getImageData(0, 0, sw, sh).data;
          let r = 0, g = 0, b = 0, greenCnt = 0, blueCnt = 0, warmCnt = 0, n = sw * sh;
          for (let i = 0; i < px.length; i += 4) {
            const R = px[i], G = px[i + 1], B = px[i + 2];
            r += R; g += G; b += B;
            if (G > R + 12 && G > B + 8) greenCnt++;
            if (B > R + 20 && B > G + 5) blueCnt++;
            if (R > 180 && G > 130 && B < 130) warmCnt++;
          }
          const toHex = (a, c2, d) => '#' + [a, c2, d].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
          hints = {
            avgHex: toHex(r / n, g / n, b / n),
            greenRatio: +(greenCnt / n).toFixed(2),
            blueRatio: +(blueCnt / n).toFixed(2),
            warmGlowRatio: +(warmCnt / n).toFixed(2),
            aspect: +(w / Math.max(1, h)).toFixed(2),
          };
        } catch {}
        resolve({ dataUrl: c.toDataURL('image/jpeg', quality), aspect: w / Math.max(1, h), hints });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  // ==================== 电影级 PBR 程序化微缩纹理（漫反射 + 凹凸法线 + 接触阴影） ====================
  function setSrgb(tex) {
    if (tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function shiftHex(hex, amt) {
    const col = new THREE.Color(hex || '#ffffff');
    const hsl = {}; col.getHSL(hsl);
    col.setHSL(hsl.h, hsl.s, Math.max(0.24, Math.min(0.96, hsl.l + amt)));
    return '#' + col.getHexString();
  }

  // 程序化微缩建筑壁面灰泥纹理（自带细腻颗粒与微弱光影起伏，彻底消除塑料平滑感！）
  const pbrTexCache = new Map();
  function makePlasterTex(hex = '#fbf6ef') {
    const key = 'plaster_' + hex;
    if (pbrTexCache.has(key)) return pbrTexCache.get(key);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 256);
    const hi = shiftHex(hex, 0.03), lo = shiftHex(hex, -0.04);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? hi : lo;
      ctx.globalAlpha = 0.28;
      ctx.fillRect((i * 73) % 256, (i * 137) % 256, 2 + (i % 3), 2);
    }
    ctx.globalAlpha = 1;
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    pbrTexCache.set(key, tex);
    return tex;
  }

  function makeNoiseBumpTex(scale = 2, pattern = 'plaster') {
    const key = 'bump_' + pattern + '_' + scale;
    if (pbrTexCache.has(key)) return pbrTexCache.get(key);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
    if (pattern === 'wood') {
      const planks = 12, ph = 256 / planks;
      for (let r = 0; r < planks; r++) {
        ctx.fillStyle = r % 2 === 0 ? '#8c8c8c' : '#767676';
        ctx.fillRect(0, r * ph, 256, ph);
        ctx.strokeStyle = '#525252'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, r * ph); ctx.lineTo(256, r * ph); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1;
        for (let g = 0; g < 3; g++) {
          const yy = r * ph + (g + 0.5) * (ph / 3);
          ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(85, yy + 2, 170, yy - 2, 256, yy); ctx.stroke();
        }
      }
    } else if (pattern === 'fabric') {
      for (let y = 0; y < 256; y += 4) {
        ctx.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
        ctx.fillRect(0, y, 256, 2);
      }
      for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x, 0, 1.5, 256);
      }
    } else if (pattern === 'roof') {
      for (let y = 0; y < 256; y += 16) {
        ctx.fillStyle = '#9a9a9a'; ctx.fillRect(0, y, 256, 12);
        ctx.fillStyle = '#4e4e4e'; ctx.fillRect(0, y + 12, 256, 4);
      }
    } else {
      for (let i = 0; i < 3200; i++) {
        const v = 104 + ((i * 29) % 48);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect((i * 53) % 256, (i * 97) % 256, 2 + (i % 2), 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(scale, scale);
    pbrTexCache.set(key, tex);
    return tex;
  }

  function makeContactShadowTex() {
    if (pbrTexCache.has('ao_contact')) return pbrTexCache.get('ao_contact');
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(38, 28, 20, 0.34)');
    g.addColorStop(0.52, 'rgba(38, 28, 20, 0.14)');
    g.addColorStop(1, 'rgba(38, 28, 20, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    pbrTexCache.set('ao_contact', tex);
    return tex;
  }

  function makeStudioEnvMap(renderer) {
    try {
      if (!THREE.PMREMGenerator) return null;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      // 中暗灰暖基调 + 局域高亮灯箱，既能让玻璃/金属/水面出现锐利高级倒影，又绝不冲白漫反射材质！
      envScene.background = new THREE.Color(0x524b46);
      const topPanel = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: 0xfff6ea, side: THREE.DoubleSide }));
      topPanel.position.set(0, 9, 0); topPanel.rotation.x = Math.PI / 2; envScene.add(topPanel);
      const warmBox = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: 0xffcf96, side: THREE.DoubleSide }));
      warmBox.position.set(10, 4, 7); warmBox.lookAt(0, 0, 0); envScene.add(warmBox);
      const skyBox = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide }));
      skyBox.position.set(-10, 5, -6); skyBox.lookAt(0, 0, 0); envScene.add(skyBox);
      const floorBounce = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0x3f362e, side: THREE.DoubleSide }));
      floorBounce.position.set(0, -7, 0); floorBounce.rotation.x = -Math.PI / 2; envScene.add(floorBounce);
      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      return rt.texture;
    } catch { return null; }
  }

  function makeWoodFloorTex(hex = '#e2c7a4') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 512);
    const planks = 12, ph = 512 / planks;
    for (let r = 0; r < planks; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,250,240,0.08)' : 'rgba(110,68,32,0.06)';
      ctx.fillRect(0, r * ph, 512, ph);
      // 细腻木纹
      ctx.strokeStyle = 'rgba(120,76,38,0.08)'; ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        ctx.beginPath();
        const yy = r * ph + (g + 0.5) * (ph / 4);
        ctx.moveTo(0, yy); ctx.bezierCurveTo(170, yy + 2, 340, yy - 2, 512, yy); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(105,68,36,0.18)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, r * ph); ctx.lineTo(512, r * ph); ctx.stroke();
      const jointX = ((r * 173 + 90) % 420) + 46;
      ctx.beginPath(); ctx.moveTo(jointX, r * ph); ctx.lineTo(jointX, (r + 1) * ph); ctx.stroke();
    }
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
    return tex;
  }

  function makeGrassTex(lawnHex = '#799550') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = lawnHex; ctx.fillRect(0, 0, 256, 256);
    const c1 = shiftHex(lawnHex, 0.06), c2 = shiftHex(lawnHex, -0.07), c3 = shiftHex(lawnHex, 0.11);
    for (let i = 0; i < 1900; i++) {
      ctx.fillStyle = i % 3 === 0 ? c1 : (i % 3 === 1 ? c2 : c3);
      ctx.fillRect((i * 53) % 256, (i * 97) % 256, 2 + (i % 2), 3 + (i % 3));
    }
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5, 5);
    return tex;
  }

  function makeRugTex(rugHex = '#9c422f') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = rugHex; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,235,215,0.12)'; ctx.lineWidth = 2;
    for (let r = 20; r < 126; r += 16) { ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect((i * 37) % 256, (i * 71) % 256, 2, 2);
    }
    return setSrgb(new THREE.CanvasTexture(c));
  }

  function makeWaterTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#38bdf8'); g.addColorStop(0.5, '#67e8f9'); g.addColorStop(1, '#22d3ee');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2;
    for (let y = 16; y < 256; y += 28) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = y + Math.sin(x * 0.08 + y) * 5;
        if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
    return tex;
  }

  function textureFromDataUrl(dataUrl) {
    const tex = new THREE.Texture();
    setSrgb(tex);
    const img = new Image();
    img.onload = () => { tex.image = img; tex.needsUpdate = true; };
    img.src = dataUrl;
    return tex;
  }

  // ==================== 🌳 高精微缩树种库（盆景阔叶 / 松柏 / 樱花 / 热带棕榈） ====================
  function makeGardenTree(h = 3.4, style = 'bonsai') {
    const g = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.9 });

    if (style === 'palm') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.21, h * 0.84, 10), new THREE.MeshStandardMaterial({ color: 0x8f6b4a, roughness: 0.85 }));
      trunk.position.y = h * 0.42; trunk.rotation.z = 0.08; trunk.castShadow = true; g.add(trunk);
      const frondM = new THREE.MeshStandardMaterial({ color: 0x528f3e, roughness: 0.72, side: THREE.DoubleSide });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const frondG = new THREE.Group();
        frondG.position.set(0.12, h * 0.83, 0);
        frondG.rotation.y = ang;
        const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 1.05), frondM);
        leaf1.position.set(0, 0.05, 0.55); leaf1.rotation.x = -0.18; leaf1.castShadow = true; frondG.add(leaf1);
        const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 4), frondM);
        leaf2.scale.set(1, 1, 0.2); leaf2.position.set(0, -0.18, 1.32); leaf2.rotation.x = Math.PI * 0.68; frondG.add(leaf2);
        g.add(frondG);
      }
      return g;
    }

    // 树干 + 主分枝
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, h * 0.56, 10), bark);
    trunk.position.y = h * 0.28; trunk.castShadow = true; g.add(trunk);
    const br1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, h * 0.28, 7), bark);
    br1.position.set(-0.22, h * 0.48, 0.10); br1.rotation.z = 0.55; g.add(br1);
    const br2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, h * 0.26, 7), bark);
    br2.position.set(0.22, h * 0.52, -0.10); br2.rotation.z = -0.5; g.add(br2);

    if (style === 'pine') {
      const m1 = new THREE.MeshStandardMaterial({ color: 0x3b5e36, roughness: 0.84 });
      const m2 = new THREE.MeshStandardMaterial({ color: 0x4b7440, roughness: 0.82 });
      const m3 = new THREE.MeshStandardMaterial({ color: 0x5c894b, roughness: 0.8 });
      [
        [0, h * 0.48, 0, 1.05, h * 0.36, m1],
        [0, h * 0.68, 0, 0.82, h * 0.34, m2],
        [0, h * 0.88, 0, 0.56, h * 0.30, m3],
      ].forEach(([x, y, z, r, ch, mat]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 9), mat);
        cone.position.set(x, y, z); cone.castShadow = true; cone.receiveShadow = true; g.add(cone);
      });
      return g;
    }

    const palette = style === 'sakura'
      ? [0xf9a8d4, 0xfbcfe8, 0xfdf2f8]
      : [0x4c6e35, 0x5f8442, 0x769a52];
    const mats = palette.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }));
    [
      [0, h * 0.64, 0, 0.72, 0],
      [-0.46, h * 0.56, 0.24, 0.50, 1],
      [0.48, h * 0.60, -0.20, 0.52, 0],
      [0.06, h * 0.88, 0.06, 0.54, 2],
      [-0.26, h * 0.78, -0.32, 0.44, 1],
      [0.32, h * 0.76, 0.28, 0.42, 2],
      [-0.36, h * 0.66, -0.14, 0.38, 0],
      [0.14, h * 0.54, 0.42, 0.36, 1],
    ].forEach(([x, y, z, r, mi]) => {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats[mi]);
      puff.scale.set(1.12, 0.86, 1.05);
      puff.position.set(x, y, z); puff.castShadow = true; puff.receiveShadow = true; g.add(puff);
    });
    return g;
  }

  // ==================== 🏡 电影级微缩建筑蓝图 3D 编译器（支持预设 & 任意照片定制！） ====================
  function buildStudioBlueprintHouse(group, bp, wb) {
    const pal = bp.palette || DEFAULT_VILLA_BLUEPRINT.palette;
    const feat = bp.features || DEFAULT_VILLA_BLUEPRINT.features;
    const arch = bp.archStyle || 'courtyard_villa';
    const floors = bp.floors === 1 ? 1 : 2;
    const isNight = wb.isDay === 0 || feat.lightingMood === 'dreamy_night';
    const glowBoost = isNight ? 1.55 : (feat.lightingMood === 'sunset_amber' ? 1.3 : 1.15);

    const mPlaster = new THREE.MeshStandardMaterial({ map: makePlasterTex(pal.wall || '#f3ebe0'), bumpMap: makeNoiseBumpTex(3, 'plaster'), bumpScale: 0.036, roughness: 0.78, metalness: 0.02, envMapIntensity: 0.22 });
    const mWood = new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(pal.floor || '#d5b38a'), bumpMap: makeNoiseBumpTex(3, 'wood'), bumpScale: 0.042, roughness: 0.44, metalness: 0.04, envMapIntensity: 0.32 });
    const mWarmWood = new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(pal.wood || '#b57b48'), bumpMap: makeNoiseBumpTex(2, 'wood'), bumpScale: 0.034, roughness: 0.50, metalness: 0.04, envMapIntensity: 0.28 });
    const mDarkWood = new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(shiftHex(pal.wood || '#b57b48', -0.24)), bumpMap: makeNoiseBumpTex(2, 'wood'), bumpScale: 0.036, roughness: 0.58, metalness: 0.06, envMapIntensity: 0.25 });
    const mAccent = new THREE.MeshStandardMaterial({ color: new THREE.Color(pal.accent || '#d08b5e'), bumpMap: makeNoiseBumpTex(4, 'fabric'), bumpScale: 0.026, roughness: 0.82, envMapIntensity: 0.14 });
    const mRoof = new THREE.MeshStandardMaterial({ color: new THREE.Color(pal.roof || '#c08250'), bumpMap: makeNoiseBumpTex(4, 'roof'), bumpScale: 0.065, roughness: 0.72, envMapIntensity: 0.20 });
    const mGrass = new THREE.MeshStandardMaterial({ map: makeGrassTex(pal.lawn || '#6e8c45'), bumpMap: makeNoiseBumpTex(5, 'plaster'), bumpScale: 0.055, roughness: 0.96, envMapIntensity: 0.10 });
    const mSand = new THREE.MeshStandardMaterial({ map: makePlasterTex('#ead8bc'), bumpMap: makeNoiseBumpTex(4, 'plaster'), bumpScale: 0.04, roughness: 0.84, envMapIntensity: 0.15 });
    const mRedRug = new THREE.MeshStandardMaterial({ map: makeRugTex(pal.rug || '#9c422f'), bumpMap: makeNoiseBumpTex(5, 'fabric'), bumpScale: 0.038, roughness: 0.96, envMapIntensity: 0.10 });
    const mSofa = new THREE.MeshStandardMaterial({ color: 0xe9d9c6, bumpMap: makeNoiseBumpTex(5, 'fabric'), bumpScale: 0.028, roughness: 0.88, envMapIntensity: 0.12 });
    const mBed = new THREE.MeshStandardMaterial({ color: 0xf4eadf, bumpMap: makeNoiseBumpTex(5, 'fabric'), bumpScale: 0.022, roughness: 0.88, envMapIntensity: 0.12 });
    const mThrow = new THREE.MeshStandardMaterial({ color: new THREE.Color(pal.accent || '#c49876'), bumpMap: makeNoiseBumpTex(5, 'fabric'), bumpScale: 0.032, roughness: 0.92, envMapIntensity: 0.10 });
    const mPillow = new THREE.MeshStandardMaterial({ color: 0xfdf9f2, bumpMap: makeNoiseBumpTex(6, 'fabric'), bumpScale: 0.018, roughness: 0.82, envMapIntensity: 0.12 });
    const mGlass = new THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({ color: 0xd9efff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0.10, reflectivity: 0.95, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.4 })
      : new THREE.MeshStandardMaterial({ color: 0xd9efff, transparent: true, opacity: 0.30, roughness: 0.06, metalness: 0.16, envMapIntensity: 1.3 });
    const mMetal = new THREE.MeshStandardMaterial({ color: 0x222328, roughness: 0.24, metalness: 0.82, envMapIntensity: 1.1 });
    const mChrome = new THREE.MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.12, metalness: 0.94, envMapIntensity: 1.35 });
    const lightCol = new THREE.Color(pal.light || '#ffcb7d');
    const mGlow = new THREE.MeshBasicMaterial({ color: lightCol });
    const mWarmGlass = new THREE.MeshStandardMaterial({ color: 0xffe0a8, emissive: lightCol, emissiveIntensity: 0.85, roughness: 0.16, metalness: 0.08, envMapIntensity: 0.8 });

    const addAoPad = (x, y, z, rx = 1.6, rz = 1.6, opacity = 0.78) => {
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(rx * 2, rz * 2),
        new THREE.MeshBasicMaterial({ map: makeContactShadowTex(), transparent: true, opacity, depthWrite: false })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, y, z);
      group.add(pad);
    };

    const box = (w, h, d, mat, x, y, z, shadow = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (shadow) { m.castShadow = true; m.receiveShadow = true; }
      group.add(m);
      return m;
    };

    // ===== 1. 实木框微缩底座 + 庭院草坪 / 石板路径 / 可选泳池 / 石井 / 发光路灯 =====
    box(18.2, 0.76, 18.2, mDarkWood, 0, -0.44, 0.4, false);
    box(17.5, 0.24, 17.5, mGrass, 0, -0.06, 0.4, false);

    if (feat.hasPool) {
      // 恒温泳池（右前庭院，与主甲板留出清晰间距不穿模）
      box(5.8, 0.22, 3.3, mPlaster, 2.7, 0.06, 6.2, false);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(5.15, 2.65), new THREE.MeshStandardMaterial({ map: makeWaterTex(), roughness: 0.14, metalness: 0.15, transparent: true, opacity: 0.92 }));
      water.rotation.x = -Math.PI / 2; water.position.set(2.7, 0.18, 6.2);
      group.add(water); gfx.waterMeshes.push(water);
      // 泳池金属扶梯 + 躺椅
      box(0.07, 0.58, 0.07, mChrome, 0.35, 0.38, 5.9, false);
      box(0.07, 0.58, 0.07, mChrome, 0.35, 0.38, 6.45, false);
      box(1.5, 0.16, 0.72, mPlaster, -2.6, 0.20, 6.4);
      box(0.55, 0.42, 0.70, mAccent, -3.22, 0.38, 6.4);
    } else if (feat.hasCourtyard !== false) {
      // 浅色沙石小广场 + 曲折石板步汀
      const patio = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.12, 32), mSand);
      patio.position.set(3.1, 0.05, 5.1); patio.receiveShadow = true; group.add(patio);
      [[-2.8, 5.6], [-1.5, 5.9], [-0.2, 5.8], [1.0, 5.4]].forEach(([sx, sz]) => {
        const stn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.07, 14), mSand);
        stn.position.set(sx, 0.05, sz); stn.receiveShadow = true; group.add(stn);
      });
      if (feat.hasWell) {
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.54, 20), mPlaster);
        well.position.set(3.8, 0.34, 5.1); well.castShadow = true; group.add(well);
        const wellGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), mGlow);
        wellGlow.position.set(3.8, 0.58, 5.1); group.add(wellGlow);
      }
    }

    // ===== 2. 建筑主体外壳（6 大电影级建筑体系，彻底告别千篇一律） =====
    const H2 = floors === 2 ? 6.35 : 3.9;
    const F2Y = 3.22;

    if (arch === 'gable_cabin') {
      // 🏡 北欧/山林尖顶原木小屋（人字坡屋顶 + 露木梁 + 石质烟囱 + 暖光老虎窗）
      box(14.2, 0.34, 9.4, mWood, -0.2, 0.14, -2.4);
      box(14.2, 3.8, 0.48, mPlaster, -0.2, 2.0, -7.0);
      box(0.48, 3.8, 9.4, mPlaster, -7.2, 2.0, -2.4);
      // 人字山墙（后墙三角）
      const tri = new THREE.Shape();
      tri.moveTo(-7.1, 0); tri.lineTo(7.1, 0); tri.lineTo(0, 4.4); tri.closePath();
      const gable = new THREE.Mesh(new THREE.ShapeGeometry(tri), mWarmWood);
      gable.position.set(-0.2, 3.85, -6.95); group.add(gable);
      // 左侧完整坡屋顶 + 右侧齐脊半檐（精准交汇于屋脊无悬空！）
      const slopeLen = Math.hypot(7.2, 4.4), slopeAng = Math.atan2(4.4, 7.2);
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.26, 9.9), mRoof);
      roofL.position.set(-3.8, 6.08, -2.35); roofL.rotation.z = slopeAng; roofL.castShadow = true; roofL.receiveShadow = true; group.add(roofL);
      const rightLen = 3.6;
      const roofEaveR = new THREE.Mesh(new THREE.BoxGeometry(rightLen, 0.26, 9.9), mRoof);
      roofEaveR.position.set(-0.2 + (rightLen / 2) * Math.cos(slopeAng), 8.28 - (rightLen / 2) * Math.sin(slopeAng), -2.35);
      roofEaveR.rotation.z = -slopeAng; roofEaveR.castShadow = true; group.add(roofEaveR);
      // 屋顶石质烟囱
      box(1.1, 2.2, 1.1, new THREE.MeshStandardMaterial({ color: 0xa49488, roughness: 0.88 }), -3.4, 7.35, -4.6);
      // 木质露台前廊（位于室内地毯之外，零重叠！）
      box(13.6, 0.18, 1.8, mWarmWood, -0.2, 0.09, 3.2);
      if (floors === 2) {
        box(7.8, 0.28, 7.6, mWood, -3.2, F2Y, -3.2);
        box(7.6, 0.85, 0.08, mWarmWood, -3.2, F2Y + 0.55, 0.6);
      }
    } else if (arch === 'glass_pavilion') {
      // 🌊 弧形全景落地玻璃海景房（270° 落地玻璃幕墙 + 悬浮曲面屋檐 + 木甲板）
      const octBase = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 0.34, 36), mWood);
      octBase.position.set(-0.4, 0.15, -1.6); octBase.receiveShadow = true; group.add(octBase);
      // 后弧形白墙 + 落地玻璃幕墙 + 纤细金属立柱
      const backArc = new THREE.Mesh(new THREE.CylinderGeometry(7.05, 7.05, 4.1, 36, 1, true, Math.PI * 0.65, Math.PI * 0.72), mPlaster);
      backArc.position.set(-0.4, 2.2, -1.6); backArc.material.side = THREE.DoubleSide; group.add(backArc);
      const glassArc = new THREE.Mesh(new THREE.CylinderGeometry(6.95, 6.95, 3.85, 36, 1, true, -Math.PI * 0.35, Math.PI * 1.0), mGlass);
      glassArc.position.set(-0.4, 2.15, -1.6); group.add(glassArc);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.3 + i * (Math.PI * 0.2);
        box(0.11, 4.0, 0.11, mMetal, -0.4 + Math.sin(a) * 6.95, 2.2, -1.6 + Math.cos(a) * 6.95, false);
      }
      // 悬浮曲面半敞开白色屋檐
      const roofRing = new THREE.Mesh(new THREE.CylinderGeometry(7.35, 7.35, 0.26, 36, 1, false, Math.PI * 0.55, Math.PI * 0.95), mPlaster);
      roofRing.position.set(-0.4, 4.25, -1.6); roofRing.castShadow = true; group.add(roofRing);
      if (floors === 2) {
        const f2Deck = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.28, 32, 1, false, Math.PI * 0.6, Math.PI * 0.8), mWood);
        f2Deck.position.set(-0.4, F2Y, -1.6); group.add(f2Deck);
      }
    } else if (arch === 'courtyard_single') {
      // 🏯 静谧单层日式/北欧 L 形庭院平层（缘侧木廊 + 暖光格栅移门 + 樱花庭院）
      box(14.4, 0.32, 8.6, mWood, -0.2, 0.14, -2.8);
      box(14.6, 4.1, 0.48, mPlaster, -0.2, 2.15, -7.1);
      box(0.48, 4.1, 9.2, mPlaster, -7.3, 2.15, -2.7);
      box(0.48, 4.1, 6.0, mPlaster, 6.9, 2.15, -4.1);
      // 精致挑出木檐屋顶（半敞开便于俯视室内）
      box(8.0, 0.24, 6.2, mRoof, -3.5, 4.25, -4.3);
      // 缘侧木走廊 + 格栅暖光拉门
      box(13.8, 0.22, 2.0, mWarmWood, -0.2, 0.11, 2.3);
      box(3.8, 2.7, 0.12, mWarmGlass, 3.8, 1.55, -6.82, false);
      for (let i = 0; i < 5; i++) box(0.08, 2.7, 0.14, mWarmWood, 2.0 + i * 0.9, 1.55, -6.78, false);
    } else if (arch === 'european_manor') {
      // 🏰 欧式浪漫庄园别墅（拱形暖光大窗 + 古典柱饰 + 雕花阳台 + 坡檐）
      box(14.6, 0.32, 9.0, mWood, -0.2, 0.14, -2.6);
      box(14.8, H2, 0.56, mPlaster, -0.2, H2 / 2, -7.1);
      box(0.56, H2, 9.6, mPlaster, -7.4, H2 / 2, -2.5);
      box(0.56, H2, 9.6, mPlaster, 7.0, H2 / 2, -2.5);
      // 古典立柱 + 檐口线脚
      [-7.2, -2.2, 2.4, 6.8].forEach(px => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, H2, 14), mPlaster);
        col.position.set(px, H2 / 2, -6.75); col.castShadow = true; group.add(col);
      });
      box(15.2, 0.36, 0.9, mRoof, -0.2, H2 + 0.12, -7.0);
      // 拱形暖光玻璃窗
      [-4.6, 4.6].forEach(wx => {
        box(2.0, 2.1, 0.14, mWarmGlass, wx, 1.6, -6.78, false);
        const archTop = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.14, 20, 1, false, 0, Math.PI), mWarmGlass);
        archTop.rotation.z = Math.PI / 2; archTop.rotation.y = Math.PI / 2; archTop.position.set(wx, 2.65, -6.78); group.add(archTop);
      });
      if (floors === 2) {
        box(14.0, 0.32, 8.2, mWood, -0.2, F2Y, -3.0);
        // 朱丽叶雕花阳台护栏
        box(13.6, 0.12, 0.16, mPlaster, -0.2, F2Y + 1.02, 1.0);
        for (let i = -6.4; i <= 6.4; i += 0.95) {
          const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 8), mPlaster);
          bal.position.set(i, F2Y + 0.55, 1.0); group.add(bal);
        }
      }
    } else if (arch === 'modern_duplex') {
      // 🏢 极简现代悬挑复式 Loft
      box(14.6, 0.32, 9.0, mWood, -0.2, 0.14, -2.6);
      box(14.8, H2, 0.52, mPlaster, -0.2, H2 / 2, -7.1);
      box(0.52, H2, 9.4, mPlaster, -7.4, H2 / 2, -2.6);
      box(0.52, H2, 9.4, mPlaster, 7.0, H2 / 2, -2.6);
      // 大面落地黑框暖光窗（严格限制在墙高之内，绝不戳出屋顶！）
      const winH = Math.min(4.6, H2 - 0.85), winY = winH / 2 + 0.42;
      box(4.8, winH, 0.12, mWarmGlass, -3.5, winY, -6.82, false);
      box(0.10, winH + 0.08, 0.14, mMetal, -3.5, winY, -6.78, false);
      box(4.9, 0.10, 0.14, mMetal, -3.5, winY, -6.78, false);
      box(4.9, 0.10, 0.14, mMetal, -3.5, winY + winH / 2, -6.78, false);
      box(4.9, 0.10, 0.14, mMetal, -3.5, winY - winH / 2, -6.78, false);
      if (floors === 2) {
        box(10.6, 0.34, 6.2, mWood, -1.8, F2Y, -3.9);
        box(10.6, 0.92, 0.08, mGlass, -1.8, F2Y + 0.62, -0.82, false);
        box(10.6, 0.07, 0.10, mMetal, -1.8, F2Y + 1.08, -0.82, false);
      }
      if (feat.hasPergola) {
        for (let i = 0; i < 6; i++) box(5.4, 0.14, 0.24, mWarmWood, 2.4, H2 + 0.15, -6.4 + i * 0.55);
      }
    } else {
      // 🌿 courtyard_villa（1:1 电影级庭院双层弧形微缩别墅！）
      box(14.8, 6.35, 0.56, mPlaster, -0.3, 3.18, -7.2);
      box(0.56, 6.35, 8.9, mPlaster, -7.45, 3.18, -3.0);
      box(0.56, 6.35, 11.4, mPlaster, 6.85, 3.18, -1.7);
      // 左侧卧室上方洁白平屋顶（精准进深，从默认视角也能完整看到卧室大床、三软枕与床头暖光灯带！）
      box(7.85, 0.32, 4.75, mPlaster, -3.72, 6.22, -5.12);
      const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), mChrome);
      roofCap.rotation.z = Math.PI / 2; roofCap.position.set(-3.8, 6.50, -5.8); group.add(roofCap);
      // 右前落地暖光黑框玻璃房（电影级暖光溢出！）
      box(0.46, 4.45, 4.35, mPlaster, 6.85, 2.22, 3.9);
      const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 3.65), mWarmGlass);
      winGlow.rotation.y = Math.PI / 2; winGlow.position.set(7.10, 2.15, 3.9); group.add(winGlow);
      const winGlowIn = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 3.65), mWarmGlass);
      winGlowIn.rotation.y = -Math.PI / 2; winGlowIn.position.set(6.58, 2.15, 3.9); group.add(winGlowIn);
      box(0.12, 3.8, 0.12, mMetal, 7.13, 2.15, 2.02, false);
      box(0.12, 3.8, 0.12, mMetal, 7.13, 2.15, 5.78, false);
      box(0.12, 3.8, 0.10, mMetal, 7.13, 2.15, 3.9, false);
      box(0.12, 0.12, 3.9, mMetal, 7.13, 4.02, 3.9, false);
      box(0.12, 0.12, 3.9, mMetal, 7.13, 0.28, 3.9, false);
      // 一楼主体木地板 + 墙脚踢脚线 + 前凸优美弧形白底座
      box(13.9, 0.24, 8.7, mWood, -0.3, 0.12, -2.7);
      box(14.1, 0.18, 0.08, mDarkWood, -0.3, 0.31, -6.90, false); // 后墙踢脚线
      box(0.08, 0.18, 8.4, mDarkWood, -7.14, 0.31, -2.9, false);  // 左墙踢脚线
      box(0.08, 0.18, 10.6, mDarkWood, 6.55, 0.31, -1.7, false);  // 右墙踢脚线
      // 柔和自然窗帘（右前玻璃房内侧飘逸亚麻帘）
      const mCurtain = new THREE.MeshStandardMaterial({ color: 0xfbf4ea, bumpMap: makeNoiseBumpTex(4, 'fabric'), bumpScale: 0.02, roughness: 0.88 });
      for (let i = 0; i < 4; i++) {
        const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 10), mCurtain);
        pleat.position.set(6.48, 2.15, 2.15 + i * 0.18); pleat.castShadow = true; group.add(pleat);
      }
      // 建筑外墙底缘真实接触阴影，消除悬浮模型感
      addAoPad(-0.3, 0.075, -2.2, 7.6, 5.2, 0.55);
      const f1Arc = new THREE.Mesh(new THREE.CylinderGeometry(5.25, 5.45, 0.30, 36, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mPlaster);
      f1Arc.position.set(-0.6, 0.15, 0.4); f1Arc.receiveShadow = true; group.add(f1Arc);
      if (feat.hasGlassRail !== false) {
        const gRail1 = new THREE.Mesh(new THREE.CylinderGeometry(4.98, 4.98, 1.02, 36, 1, true, -Math.PI * 0.42, Math.PI * 0.84), mGlass);
        gRail1.position.set(-0.6, 0.82, 0.4); group.add(gRail1);
        const topBar1 = new THREE.Mesh(new THREE.TorusGeometry(4.98, 0.036, 8, 36, Math.PI * 0.84), mChrome);
        topBar1.rotation.x = Math.PI / 2; topBar1.rotation.z = Math.PI * 0.08; topBar1.position.set(-0.6, 1.33, 0.4); group.add(topBar1);
      }
      // 二楼悬挑弧形楼板 + 弧形无框玻璃大露台 + 发光露台边点
      if (floors === 2) {
        box(13.9, 0.34, 8.2, mWood, -0.3, F2Y, -3.0);
        const f2Arc = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.34, 36, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mPlaster);
        f2Arc.position.set(-0.8, F2Y, 0.15); f2Arc.castShadow = true; f2Arc.receiveShadow = true; group.add(f2Arc);
        const f2ArcTop = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.05, 36, 1, false, -Math.PI * 0.45, Math.PI * 0.9), mWood);
        f2ArcTop.position.set(-0.8, F2Y + 0.18, 0.15); f2ArcTop.receiveShadow = true; group.add(f2ArcTop);
        if (feat.hasGlassRail !== false) {
          const gRail2 = new THREE.Mesh(new THREE.CylinderGeometry(4.76, 4.76, 0.94, 36, 1, true, -Math.PI * 0.43, Math.PI * 0.86), mGlass);
          gRail2.position.set(-0.8, F2Y + 0.64, 0.15); group.add(gRail2);
          const topBar2 = new THREE.Mesh(new THREE.TorusGeometry(4.76, 0.042, 8, 40, Math.PI * 0.86), mChrome);
          topBar2.rotation.x = Math.PI / 2; topBar2.rotation.z = Math.PI * 0.07; topBar2.position.set(-0.8, F2Y + 1.11, 0.15); group.add(topBar2);
        }
        // 露台暖光氛围地脚灯
        [-3.9, -1.6, 0.8, 3.0].forEach(gx => {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mGlow);
          dot.position.set(gx, F2Y + 0.24, 3.6 - Math.abs(gx + 0.8) * 0.38); group.add(dot);
        });
      }
    }

    // ===== 3. 楼梯系统（左侧 11 级曲线白楼梯 / 右侧悬浮原木楼梯 / 旋转楼梯） =====
    if (floors === 2 && feat.stairsStyle !== 'none') {
      if (feat.stairsStyle === 'left_curved') {
        for (let i = 0; i < 11; i++) {
          const t = i / 10;
          const step = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.30, 0.62), mPlaster);
          step.position.set(-6.15 + Math.sin(t * 0.85) * 0.46, 0.22 + i * 0.285, 3.85 - i * 0.52);
          step.rotation.y = 0.22 - t * 0.18;
          step.castShadow = true; step.receiveShadow = true;
          group.add(step);
        }
      } else if (feat.stairsStyle === 'spiral') {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 12), mMetal);
        pole.position.set(5.4, 1.8, 1.2); group.add(pole);
        for (let i = 0; i < 12; i++) {
          const a = i * 0.45;
          const tread = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.52), mWarmWood);
          tread.position.set(5.4 + Math.cos(a) * 0.68, 0.28 + i * 0.27, 1.2 + Math.sin(a) * 0.68);
          tread.rotation.y = -a; tread.castShadow = true; group.add(tread);
        }
      } else {
        for (let i = 0; i < 10; i++) {
          box(1.65, 0.13, 0.52, mWarmWood, 5.4, 0.34 + i * 0.30, 3.2 - i * 0.46);
        }
      }
    }

    // ===== 4. 电影级模块化精装房间系统（根据照片识别的 rooms[] 精准摆放 + 独立暖光！） =====
    const rooms = (Array.isArray(bp.rooms) && bp.rooms.length) ? bp.rooms : DEFAULT_VILLA_BLUEPRINT.rooms;
    const placedTypes = new Set();

    const buildRoomModule = rm => {
      const fy = (rm.floor === 2 && floors === 2) ? (F2Y + 0.18) : 0.24;
      const key = `${rm.type}_${rm.floor}`;
      if (placedTypes.has(key)) return;
      placedTypes.add(key);

      if (rm.type === 'sunken_living' || rm.type === 'living') {
        const rugMat = rm.color ? new THREE.MeshStandardMaterial({ map: makeRugTex(rm.color), roughness: 0.92 }) : mRedRug;
        const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.06, 32), rugMat);
        rug.position.set(-0.7, fy + 0.09, -0.15); rug.receiveShadow = true; group.add(rug);
        // 弧形布艺大沙发 + 抱枕 + 胡桃木茶几 + 精致茶具 + 暖光电视柜 + 悬浮大屏电视 + 墙面挂画
        box(3.5, 0.52, 1.15, mSofa, -0.9, fy + 0.32, -1.85);
        box(3.5, 0.92, 0.26, mSofa, -0.9, fy + 0.62, -2.32);
        [-2.0, -0.9, 0.2].forEach(px => box(0.45, 0.36, 0.18, mAccent, px, fy + 0.64, -2.05));
        // 后墙装饰画（带细木框与暖色艺术画面，瞬间丰富客厅墙面层次）
        box(1.56, 1.16, 0.08, mWarmWood, -0.9, fy + 2.05, -6.82, false);
        const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.98), new THREE.MeshStandardMaterial({ map: makeArtCanvasTex('abstract', '#faf5ee'), roughness: 0.45 }));
        artPlane.position.set(-0.9, fy + 2.05, -6.77); group.add(artPlane);
        box(1.55, 0.34, 0.95, mDarkWood, -0.75, fy + 0.28, -0.05);
        // 茶几小茶壶 + 双只情侣瓷杯 + 精装书
        const pot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mPlaster);
        pot.position.set(-0.75, fy + 0.54, -0.05); group.add(pot);
        [-1.15, -0.40].forEach(cx => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.13, 10), mPillow);
          cup.position.set(cx, fy + 0.52, 0.12); group.add(cup);
        });
        box(0.42, 0.06, 0.30, mAccent, -0.32, fy + 0.48, -0.22);
        // 暖光悬浮电视矮柜 + 4K 纤薄大屏电视
        box(2.55, 0.78, 0.52, mWarmWood, 1.85, fy + 0.45, 0.85);
        box(2.2, 0.06, 0.08, mGlow, 1.85, fy + 0.88, 0.85, false);
        box(1.78, 1.02, 0.07, mMetal, 1.85, fy + 1.44, 0.82);
        const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.90), new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x60a5fa, emissiveIntensity: 0.22, roughness: 0.08, metalness: 0.5 }));
        tvScr.position.set(1.85, fy + 1.44, 0.86); group.add(tvScr);
        const l1 = new THREE.PointLight(lightCol, 2.1 * glowBoost, 14);
        l1.position.set(-0.5, fy + 2.3, -0.2); group.add(l1);
      } else if (rm.type === 'bedroom') {
        const bx = rm.pos === 'back_right' ? 3.8 : -4.2;
        const bz = -4.8;
        // 温暖全木饰面卧室盒体
        box(0.22, 2.65, 5.2, mWarmWood, bx > 0 ? bx - 3.3 : bx + 3.95, fy + 1.32, bz + 0.4);
        box(6.2, 2.6, 0.20, mWarmWood, bx + (bx > 0 ? -0.1 : 0.5), fy + 1.32, -6.85);
        // 卧室暖光氛围灯带 + 床头柔光小挂画
        box(3.3, 0.12, 0.08, mGlow, bx, fy + 1.32, -6.68, false);
        box(1.12, 0.86, 0.07, mPlaster, bx, fy + 1.98, -6.70, false);
        const bedArt = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.72), new THREE.MeshStandardMaterial({ map: makeArtCanvasTex('heart', '#fffaf5'), roughness: 0.5 }));
        bedArt.position.set(bx, fy + 1.98, -6.65); group.add(bedArt);
        // 卧室床边柔软长毛地毯 + 双人大床 + 折叠盖毯 + 3 个饱满软枕 + 床头柜 + 发光小台灯
        box(3.9, 0.05, 3.8, new THREE.MeshStandardMaterial({ map: makeFleeceRugTex('#f4ece0'), roughness: 0.94 }), bx, fy + 0.03, bz + 0.35, false);
        box(3.0, 0.52, 3.25, mBed, bx, fy + 0.28, bz);
        box(3.04, 0.18, 1.15, mThrow, bx, fy + 0.48, bz + 0.95);
        box(3.08, 1.08, 0.22, mWarmWood, bx, fy + 0.82, -6.42);
        [bx - 0.78, bx, bx + 0.78].forEach(px => box(0.64, 0.24, 0.46, mPillow, px, fy + 0.64, -6.0));
        box(0.68, 0.56, 0.56, mWarmWood, bx - 1.98, fy + 0.30, -5.9);
        const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 12), mGlow);
        lampShade.position.set(bx - 1.98, fy + 0.84, -5.9); group.add(lampShade);
        const lBed = new THREE.PointLight(lightCol, 2.3 * glowBoost, 13);
        lBed.position.set(bx + 0.4, fy + 2.15, bz + 0.4); group.add(lBed);
      } else if (rm.type === 'kitchen') {
        // 开放暖光木质小厨房 / 咖啡吧（彻底告别暗沉黑块！明亮木搁架 + 发光橱柜灯带 + 顶部实木凉棚）
        const kx = 1.55, kz = -5.4;
        box(2.95, 2.45, 0.16, mPlaster, kx, fy + 1.25, -6.82); // 亮白背景墙
        box(0.16, 2.45, 2.35, mWarmWood, kx - 1.45, fy + 1.25, kz - 0.25);
        box(0.16, 2.45, 2.35, mWarmWood, kx + 1.45, fy + 1.25, kz - 0.25);
        box(2.75, 0.86, 0.95, mWarmWood, kx, fy + 0.45, -6.15); // 实木操作台
        box(2.75, 0.09, 1.0, mPlaster, kx, fy + 0.91, -6.15);   // 白色岩板台面
        // 发光暖金吊柜灯带 + 两层开放原木搁架 + 迷你咖啡杯/碗碟
        box(2.55, 0.08, 0.10, mGlow, kx, fy + 1.52, -6.68, false);
        box(2.65, 0.10, 0.52, mWarmWood, kx, fy + 1.62, -6.48);
        box(2.65, 0.10, 0.52, mWarmWood, kx, fy + 2.15, -6.48);
        [-0.8, -0.2, 0.45, 0.95].forEach((cx, idx) => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 10), idx % 2 === 0 ? mPlaster : mAccent);
          cup.position.set(kx + cx, fy + 1.78, -6.45); group.add(cup);
        });
        // 前方迷你中岛小吧台 + 顶部 6 条实木格栅凉棚
        box(2.4, 0.78, 0.52, mWarmWood, kx, fy + 0.40, -4.45);
        if (feat.hasPergola !== false) {
          for (let i = 0; i < 6; i++) box(3.25, 0.16, 0.28, mWarmWood, kx, fy + 2.86, -6.65 + i * 0.48);
        }
        const lKit = new THREE.PointLight(lightCol, 2.0 * glowBoost, 11);
        lKit.position.set(kx, fy + 2.1, kz + 0.3); group.add(lKit);
      } else if (rm.type === 'dining') {
        const dx = 4.35, dz = -3.7;
        const dTable = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), mPlaster);
        dTable.position.set(dx, fy + 0.72, dz); dTable.castShadow = true; group.add(dTable);
        const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.22, 0.68, 12), mWarmWood);
        dLeg.position.set(dx, fy + 0.36, dz); group.add(dLeg);
        [[dx - 1.05, dz], [dx + 1.05, dz], [dx, dz + 0.98]].forEach(([cx, cz]) => {
          box(0.46, 0.44, 0.46, mPlaster, cx, fy + 0.24, cz);
          box(0.46, 0.42, 0.09, mPlaster, cx, fy + 0.56, cz + (cz > dz ? 0.20 : 0));
        });
        // 餐边木质绿植柜 + 层次盆栽
        box(2.6, 0.90, 0.66, mWarmWood, 5.15, fy + 0.46, -1.45);
        [4.25, 5.15, 6.0].forEach((gx, idx) => {
          const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.24, 10), mPlaster);
          potBase.position.set(gx, fy + 1.02, -1.45); group.add(potBase);
          const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + idx * 0.04, 1), new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x4d7c36 : 0x659246, roughness: 0.8 }));
          leaf.position.set(gx, fy + 1.32, -1.45); leaf.castShadow = true; group.add(leaf);
        });
      } else if (rm.type === 'balcony_lounge') {
        // 二楼弧形露台雕塑沙发座 + 精致单人休闲躺椅 + 圆形小边几
        const arcBench = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.28, 12, 28, Math.PI * 1.12), mPlaster);
        arcBench.rotation.x = Math.PI / 2; arcBench.rotation.z = -0.32;
        arcBench.position.set(-1.05, fy + 0.26, 0.48); arcBench.castShadow = true; group.add(arcBench);
        // 设计师休闲躺椅（座垫+微仰靠背+木腿）
        const chG = new THREE.Group();
        chG.position.set(-0.68, fy, 0.12); chG.rotation.y = 0.4;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.68), mSofa); seat.position.y = 0.34; seat.castShadow = true; chG.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.56, 0.14), mSofa); back.position.set(0, 0.62, -0.28); back.rotation.x = -0.22; back.castShadow = true; chG.add(back);
        [[-0.30, -0.26], [0.30, -0.26], [-0.30, 0.26], [0.30, 0.26]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), mWarmWood); leg.position.set(lx, 0.14, lz); chG.add(leg);
        });
        group.add(chG);
        const sideTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 18), mWarmWood);
        sideTbl.position.set(-1.68, fy + 0.44, 0.68); group.add(sideTbl);
        const sideLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.40, 10), mWarmWood);
        sideLeg.position.set(-1.68, fy + 0.22, 0.68); group.add(sideLeg);
      } else if (rm.type === 'study') {
        const sx = 3.9, sz = -4.6;
        box(2.4, 0.10, 0.95, mWarmWood, sx, fy + 0.74, sz);
        box(0.10, 0.74, 0.85, mDarkWood, sx - 1.05, fy + 0.37, sz);
        box(0.10, 0.74, 0.85, mDarkWood, sx + 1.05, fy + 0.37, sz);
        box(2.5, 2.1, 0.48, mWarmWood, sx, fy + 1.08, -6.5);
        const deskLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mGlow);
        deskLamp.position.set(sx + 0.85, fy + 1.05, sz - 0.2); group.add(deskLamp);
      } else if (rm.type === 'fireplace') {
        box(2.2, 2.2, 0.95, new THREE.MeshStandardMaterial({ color: 0xa69487, roughness: 0.9 }), 0, fy + 1.1, -6.4);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 8), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
        fire.position.set(0, fy + 0.48, -5.92); group.add(fire);
        const lFire = new THREE.PointLight(0xff8c2b, 2.2 * glowBoost, 12);
        lFire.position.set(0, fy + 0.9, -5.5); group.add(lFire);
      } else if (rm.type === 'bath') {
        const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.82, 0.68, 22), mPlaster);
        tub.scale.set(1.45, 1, 0.92); tub.position.set(4.1, fy + 0.36, -4.6); tub.castShadow = true; group.add(tub);
        const wtr = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15 }));
        wtr.scale.set(1.42, 1, 0.88); wtr.position.set(4.1, fy + 0.62, -4.6); group.add(wtr);
      } else if (rm.type === 'tea_room') {
        box(3.4, 0.08, 3.0, new THREE.MeshStandardMaterial({ color: 0xd9cfa2, roughness: 0.9 }), 3.8, fy + 0.06, -4.0);
        box(1.5, 0.32, 1.05, mDarkWood, 3.8, fy + 0.24, -4.0);
        [-1.05, 1.05].forEach(ox => box(0.55, 0.12, 0.55, mAccent, 3.8 + ox, fy + 0.14, -4.0));
      } else if (rm.type === 'music_corner') {
        box(1.85, 1.18, 0.72, mMetal, 4.2, fy + 0.62, -5.6);
        box(1.75, 0.12, 0.34, mPlaster, 4.2, fy + 0.72, -5.18);
      }
    };

    rooms.forEach(buildRoomModule);

    // ===== 5. 庭院层次树丛 + 景石 + 暖光小路灯 + 照片识别出的特色小景 =====
    const treeCount = Math.max(0, Math.min(6, Number(feat.treeCount ?? 5)));
    const treeStyle = feat.treeStyle || 'bonsai';
    const treeSpots = [
      [-8.0, 0, -2.1, 4.3],
      [-0.7, 0, 7.6, 3.9],
      [6.6, 0, 5.9, 4.4],
      [8.1, 0, 2.0, 3.8],
      [-5.8, 0, 5.5, 2.5],
      [7.8, 0, -4.6, 3.4],
    ];
    for (let i = 0; i < treeCount; i++) {
      const [tx, ty, tz, th] = treeSpots[i];
      // 若有泳池则微调右前树木避免插进泳池
      const adjZ = (feat.hasPool && tx > 2 && tz > 3.5) ? 7.7 : tz;
      const tr = makeGardenTree(th, treeStyle);
      tr.position.set(tx, ty, adjZ);
      group.add(tr);
      addAoPad(tx, 0.072, adjZ, th * 0.36, th * 0.36, 0.65);
    }
    // 庭院精致小花丛点缀（柔和奶油白/淡粉微缩花球，提升鲜活生活感）
    const shrubColors = [0x6f994a, 0x82ab5a, 0xfbcfe8, 0xfef08a];
    [[-6.7, 5.9, 0.36], [-6.1, 6.3, 0.28], [5.8, 7.2, 0.34], [6.4, 6.8, 0.26], [-3.6, 7.1, 0.30]].forEach(([fx, fz, fr], idx) => {
      if (feat.hasPool && fx > -0.6 && fx < 6.0 && fz > 4.2 && fz < 8.1) return;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(fr, 1), new THREE.MeshStandardMaterial({ color: shrubColors[idx % 2], roughness: 0.88 }));
      bush.scale.set(1.2, 0.72, 1.15); bush.position.set(fx, fr * 0.55, fz); bush.castShadow = true; group.add(bush);
      for (let b = 0; b < 3; b++) {
        const flw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: shrubColors[2 + ((idx + b) % 2)], roughness: 0.6 }));
        flw.position.set(fx + (b - 1) * 0.16, fr * 0.92, fz + (b % 2 ? 0.12 : -0.10)); group.add(flw);
      }
    });

    // 自然景石 + 花丛灌木（自动避开泳池）
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8e867c, roughness: 0.92 });
    [[-6.9, 4.5, 0.42], [-4.6, 6.9, 0.34], [-2.5, 7.3, 0.28], [1.6, 7.6, 0.32], [6.9, 7.2, 0.38]].forEach(([rx, rz, rr]) => {
      if (feat.hasPool && rx > -0.6 && rx < 6.0 && rz > 4.2 && rz < 8.1) return;
      const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
      rk.scale.set(1.25, 0.62, 1.0); rk.position.set(rx, 0.15, rz); rk.castShadow = true; group.add(rk);
    });
    // 庭院暖光小柱灯（自动避开泳池区域）
    const lanternSpots = [[-4.3, 5.8], [-1.9, 6.5], [1.8, 6.5], [5.4, 6.9], [-6.6, 2.2], [5.8, 3.2]];
    const lCnt = Math.max(3, Math.min(6, Number(feat.lanternCount || 4)));
    for (let i = 0; i < lCnt; i++) {
      const [lx, lz] = lanternSpots[i];
      if (feat.hasPool && lx > -0.6 && lx < 6.0 && lz > 4.2 && lz < 8.1) continue;
      box(0.10, 0.56, 0.10, mDarkWood, lx, 0.30, lz, false);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mGlow);
      tip.position.set(lx, 0.62, lz); group.add(tip);
    }

    // 特色附加道具（秋千 / 喷泉 / 花拱门 / 营地篝火）
    (bp.extraProps || []).forEach(pr => {
      if (pr.type === 'swing') {
        box(0.12, 2.1, 0.12, mWarmWood, -5.8, 1.05, 6.6);
        box(0.12, 2.1, 0.12, mWarmWood, -4.1, 1.05, 6.6);
        box(1.9, 0.12, 0.12, mWarmWood, -4.95, 2.08, 6.6);
        box(1.05, 0.10, 0.46, mPlaster, -4.95, 0.62, 6.6);
      } else if (pr.type === 'fountain') {
        const bsn = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.36, 22), mPlaster);
        bsn.position.set(3.2, 0.22, 5.2); group.add(bsn);
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.95, 12), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78 }));
        jet.position.set(3.2, 0.72, 5.2); group.add(jet);
      } else if (pr.type === 'flower_arch') {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.75 }));
        arch.position.set(0, 0.05, 6.9); group.add(arch);
      } else if (pr.type === 'campfire') {
        // 石圈 + 交叉木柴 + 双层火焰
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const stn = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
          stn.position.set(3.2 + Math.cos(a) * 0.56, 0.14, 5.4 + Math.sin(a) * 0.56); group.add(stn);
        }
        [0, Math.PI / 2, Math.PI / 4].forEach(ry => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.76, 8), mDarkWood);
          log.rotation.z = Math.PI / 2; log.rotation.y = ry; log.position.set(3.2, 0.16, 5.4); group.add(log);
        });
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 8), new THREE.MeshBasicMaterial({ color: 0xff7b1c }));
        fl.position.set(3.2, 0.44, 5.4); group.add(fl);
        const flIn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
        flIn.position.set(3.2, 0.38, 5.4); group.add(flIn);
      }
    });

    // 整体柔光顶补光（适度补光保留立体明暗层次，不冲白）
    const topWarm = new THREE.PointLight(lightCol, 0.72 * glowBoost, 22);
    topWarm.position.set(2.2, 6.8, 1.2); group.add(topWarm);
  }

  // ==================== 🛋️ 照片级室内实景切面小屋 3D 精雕引擎（纯室内，零草坪，逐物还原！） ====================
  function makePlaidTex(baseHex = '#7c2e30', lineHex = '#e6cfc0') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);
    const baseCol = new THREE.Color(baseHex || '#7c2e30');
    const lineCol = new THREE.Color(lineHex || '#f0ded2');
    const baseHsl = {}, lineHsl = {}; baseCol.getHSL(baseHsl); lineCol.getHSL(lineHsl);
    // 若传入线条色与底色对比度太低，自动改用暖米白织线，让格纹清晰可见！
    const hiLine = Math.abs(lineHsl.l - baseHsl.l) < 0.28 ? '#f3e3d6' : lineHex;
    const dark = shiftHex(baseHex, -0.16);
    ctx.fillStyle = dark;
    for (let i = 0; i < 256; i += 32) {
      ctx.globalAlpha = 0.50; ctx.fillRect(i, 0, 12, 256); ctx.fillRect(0, i, 256, 12);
    }
    ctx.fillStyle = hiLine;
    for (let i = 0; i < 256; i += 32) {
      ctx.globalAlpha = 0.78; ctx.fillRect(i + 17, 0, 2.6, 256); ctx.fillRect(0, i + 17, 256, 2.6);
      ctx.globalAlpha = 0.48; ctx.fillRect(i + 23, 0, 1.8, 256); ctx.fillRect(0, i + 23, 256, 1.8);
    }
    ctx.globalAlpha = 1;
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.4, 2.4);
    return tex;
  }

  function makeFleeceRugTex(hex = '#efe6da') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 256);
    const l1 = shiftHex(hex, 0.04), l2 = shiftHex(hex, -0.05);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? l1 : l2;
      ctx.fillRect((i * 47) % 256, (i * 89) % 256, 3, 2);
    }
    ctx.strokeStyle = 'rgba(120,100,80,0.12)'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 248);
    return setSrgb(new THREE.CanvasTexture(c));
  }

  function makeTileFloorTex(hex = '#dfd5c8') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(130,115,95,0.16)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    const tex = setSrgb(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
    return tex;
  }

  function makeIndoorBackWallTex(wallHex = '#e6dccb', effect = 'warm_wash', mobileNormX = 0.54) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, shiftHex(wallHex, 0.04));
    bg.addColorStop(0.55, wallHex);
    bg.addColorStop(1, shiftHex(wallHex, -0.06));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 512);

    // 柔和吊顶射灯洗墙光弧
    [0.2, 0.5, 0.8].forEach(u => {
      const gx = u * 1024;
      const rg = ctx.createRadialGradient(gx, 10, 8, gx, 90, 210);
      rg.addColorStop(0, 'rgba(255,248,232,0.52)');
      rg.addColorStop(0.5, 'rgba(255,238,204,0.16)');
      rg.addColorStop(1, 'rgba(255,238,204,0)');
      ctx.fillStyle = rg; ctx.fillRect(gx - 220, 0, 440, 290);
    });

    // 迪斯科镜面/星光墙面散射光斑（高度还原星星风铃投射到墙上的浪漫光影！）
    if (effect === 'starlight') {
      const cx = Math.max(220, Math.min(820, mobileNormX * 1024)), cy = 152;
      const halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
      halo.addColorStop(0, 'rgba(255,255,250,0.88)');
      halo.addColorStop(0.32, 'rgba(255,252,240,0.34)');
      halo.addColorStop(1, 'rgba(255,250,235,0)');
      ctx.fillStyle = halo; ctx.fillRect(cx - 260, 0, 520, 400);
      // 环绕星光散斑椭圆
      for (let i = 0; i < 30; i++) {
        const ang = (i / 30) * Math.PI * 2 + (i % 3) * 0.14;
        const dist = 52 + (i % 4) * 56 + ((i * 29) % 24);
        const sx = cx + Math.cos(ang) * dist * 1.42;
        const sy = cy + Math.sin(ang) * dist * 0.72;
        if (sy < 18 || sy > 365 || sx < 24 || sx > 1000) continue;
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(ang);
        ctx.fillStyle = `rgba(255,254,248,${0.38 + (i % 3) * 0.18})`;
        ctx.beginPath(); ctx.ellipse(0, 0, 14 + (i % 4) * 5, 6 + (i % 3) * 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    return setSrgb(new THREE.CanvasTexture(c));
  }

  function makeArtCanvasTex(motif = 'tree', bgHex = '#f8f5ef') {
    const c = document.createElement('canvas'); c.width = 256; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 256, 320);
    if (motif === 'tree') {
      ctx.fillStyle = '#2c2c30';
      // 精致黑白极简圣诞树与小剪影画
      for (let k = 0; k < 5; k++) {
        const y = 78 + k * 34, w = 22 + k * 17;
        ctx.beginPath(); ctx.moveTo(154, y - 28); ctx.lineTo(154 - w, y + 18); ctx.lineTo(154 + w, y + 18); ctx.closePath(); ctx.fill();
      }
      ctx.fillRect(148, 232, 12, 28);
      // 左侧可爱小人剪影
      ctx.beginPath(); ctx.arc(76, 212, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(76, 224); ctx.lineTo(58, 260); ctx.lineTo(94, 260); ctx.closePath(); ctx.fill();
    } else if (motif === 'heart') {
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(104, 130, 34, Math.PI, 0); ctx.arc(152, 130, 34, Math.PI, 0);
      ctx.lineTo(128, 214); ctx.closePath(); ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#fde68a'); g.addColorStop(0.55, '#fca5a5'); g.addColorStop(1, '#93c5fd');
      ctx.fillStyle = g; ctx.fillRect(18, 18, 220, 284);
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(128, 128, 36, 0, Math.PI * 2); ctx.fill();
    }
    return setSrgb(new THREE.CanvasTexture(c));
  }

  function makeHeartBalloonMesh(colorHex = '#c7345a') {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0, 0.35, -0.58, 0.65, -0.58, 1.05);
    s.bezierCurveTo(-0.58, 1.48, -0.1, 1.56, 0, 1.24);
    s.bezierCurveTo(0.1, 1.56, 0.58, 1.48, 0.58, 1.05);
    s.bezierCurveTo(0.58, 0.65, 0, 0.35, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.20, bevelSize: 0.16, bevelSegments: 6, curveSegments: 20 });
    geo.center();
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), roughness: 0.18, metalness: 0.32 });
    const heart = new THREE.Mesh(geo, mat);
    heart.scale.set(1.12, 1.15, 1.0);
    heart.castShadow = true; heart.receiveShadow = true;
    g.add(heart);
    // 底部气球打结小尾口
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 8), mat);
    tail.position.y = -0.96; g.add(tail);
    return g;
  }

  function makeMiniPlushie(animal = 'sheep', colorHex = '#ffffff', accentHex = '#222226') {
    const g = new THREE.Group();
    const mMain = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex || '#ffffff'), roughness: 0.88 });
    const mAcc = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#222226'), roughness: 0.78 });
    if (animal === 'cat') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), mMain);
      body.scale.set(1.0, 0.78, 1.35); body.position.y = 0.20; body.castShadow = true; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), mMain);
      head.position.set(0, 0.34, 0.24); head.castShadow = true; g.add(head);
      [-0.11, 0.11].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 6), mMain);
        ear.position.set(ex, 0.52, 0.24); g.add(ear);
      });
      // 白爪小细节
      [-0.10, 0.10].forEach(px => {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mAcc);
        paw.position.set(px, 0.08, 0.32); g.add(paw);
      });
    } else {
      // 圆滚滚软萌小羊/小狗/兔子毛绒公仔
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mMain);
      body.scale.set(1.05, 0.88, 1.2); body.position.y = 0.24; body.castShadow = true; g.add(body);
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mAcc);
      face.position.set(0, 0.27, 0.27); g.add(face);
      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mAcc);
        ear.scale.set(0.6, 1.3, 0.7); ear.position.set(ex, 0.29, 0.22); g.add(ear);
      });
    }
    return g;
  }

  function makeStarMobile(accentHex = '#3b82f6') {
    const g = new THREE.Group();
    const wireM = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.25, metalness: 0.75 });
    const mirrorM = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.08, metalness: 0.92, emissive: 0xffffff, emissiveIntensity: 0.25 });
    const starM = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex || '#3b82f6'), roughness: 0.18, metalness: 0.65, emissive: new THREE.Color(accentHex || '#3b82f6'), emissiveIntensity: 0.35 });
    // 顶部细吊线
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 6), wireM);
    cord.position.y = 0.72; g.add(cord);
    // 金属装饰圆环
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 8, 24), wireM);
    g.add(ring);
    // 中心镜面迪斯科球
    const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), mirrorM);
    g.add(disco);
    // 悬垂蓝色与银色立体星星
    [[-0.24, -0.34, 0.06, starM], [0.22, -0.28, -0.04, starM], [0.02, -0.44, 0.08, mirrorM], [-0.12, 0.18, 0.05, starM]].forEach(([sx, sy, sz, mat]) => {
      const stMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), mat);
      stMesh.scale.set(1.1, 1.1, 0.35);
      stMesh.position.set(sx, sy, sz); g.add(stMesh);
    });
    const pt = new THREE.PointLight(0xfff9ee, 1.35, 10);
    pt.position.set(0, -0.1, 0.35); g.add(pt);
    return g;
  }

  function buildIndoorRoomDiorama(group, bp, wb) {
    const ind = bp.indoor || {};
    const wl = ind.wallLeft || { type: 'plain', color: '#e3dacb' };
    const wbCfg = ind.wallBack || { type: 'plain', color: '#e5dccd', hasCrownMolding: true, hasDownlights: true, wallLightEffect: 'warm_wash' };
    const fl = ind.floor || { material: 'tile', color: '#dfd6c8' };
    const rg = ind.rug || { shape: 'rect', color: '#efe7dc', x: -1.3, z: 1.5, w: 6.4, d: 5.2 };
    const items = Array.isArray(ind.items) ? ind.items : [];

    const W = 11.6, D = 9.8, H = 6.2;
    const xL = -W / 2, zB = -D / 2;

    const mShell = new THREE.MeshStandardMaterial({ map: makePlasterTex('#f2ebe0'), bumpMap: makeNoiseBumpTex(3, 'plaster'), bumpScale: 0.028, roughness: 0.78, envMapIntensity: 0.20 });
    const mFloor = new THREE.MeshStandardMaterial({
      map: fl.material === 'wood' ? makeWoodFloorTex(fl.color || '#d8c3a5') : makeTileFloorTex(fl.color || '#dfd6c8'),
      bumpMap: makeNoiseBumpTex(3, fl.material === 'wood' ? 'wood' : 'plaster'),
      bumpScale: fl.material === 'wood' ? 0.032 : 0.016,
      roughness: fl.material === 'wood' ? 0.44 : 0.30,
      metalness: fl.material === 'wood' ? 0.04 : 0.06,
      envMapIntensity: fl.material === 'wood' ? 0.30 : 0.42,
    });
    const mobileItem = items.find(i => i.type === 'hanging_mobile');
    const mobileNormX = mobileItem ? (mobileItem.x - xL) / W : 0.56;
    const mBackWall = new THREE.MeshStandardMaterial({
      map: makeIndoorBackWallTex(wbCfg.color || '#e5dccd', wbCfg.wallLightEffect || 'warm_wash', mobileNormX),
      bumpMap: makeNoiseBumpTex(3, 'plaster'), bumpScale: 0.024,
      roughness: 0.76, envMapIntensity: 0.18,
    });
    const mLeftWall = new THREE.MeshStandardMaterial({ map: makePlasterTex(wl.color || '#e3dacb'), bumpMap: makeNoiseBumpTex(3, 'plaster'), bumpScale: 0.026, roughness: 0.78, envMapIntensity: 0.18 });
    const mMolding = new THREE.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 0.58 });
    const mGlow = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
    const mMetal = new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.32, metalness: 0.72 });

    const box = (w, h, d, mat, x, y, z, shadow = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (shadow) { m.castShadow = true; m.receiveShadow = true; }
      group.add(m);
      return m;
    };

    // ===== 1. 洁净室内切面盒子底座 + 左墙 + 后墙（绝无草坪与室外杂物！） =====
    const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.52, D + 0.5), [mShell, mShell, mFloor, mShell, mShell, mShell]);
    slab.position.set(-0.12, -0.26, -0.12); slab.receiveShadow = true; group.add(slab);
    // 后墙外框 + 内饰面
    box(W + 0.5, H, 0.36, mShell, -0.12, H / 2, zB - 0.18, true);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mBackWall);
    backFace.position.set(0, H / 2, zB + 0.01); backFace.receiveShadow = true; group.add(backFace);
    // 左墙外框 + 内饰面
    box(0.36, H, D + 0.5, mShell, xL - 0.18, H / 2, -0.12, true);
    const leftFace = new THREE.Mesh(new THREE.PlaneGeometry(D, H), mLeftWall);
    leftFace.rotation.y = Math.PI / 2; leftFace.position.set(xL + 0.01, H / 2, 0); leftFace.receiveShadow = true; group.add(leftFace);

    // ===== 2. 阶梯式石膏线吊顶 + 嵌入式暖光筒灯 =====
    if (wbCfg.hasCrownMolding !== false) {
      box(W + 0.2, 0.38, 0.95, mMolding, 0, H - 0.19, zB + 0.48, false);
      box(W + 0.2, 0.14, 1.12, mMolding, 0, H - 0.42, zB + 0.54, false);
      box(0.95, 0.38, D + 0.2, mMolding, xL + 0.48, H - 0.19, 0, false);
      box(1.12, 0.14, D + 0.2, mMolding, xL + 0.54, H - 0.42, 0, false);
    }
    if (wbCfg.hasDownlights !== false) {
      [-3.4, 0.2, 3.6].forEach(lx => {
        const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 16), mGlow);
        bulb.position.set(lx, H - 0.50, zB + 0.65); group.add(bulb);
      });
    }

    // ===== 3. 左侧墙体材质（落地褶皱窗帘 / 暖光大窗 / 木饰墙） =====
    if (wl.type === 'curtain') {
      const curtMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(wl.curtainColor || '#d7cdbb'), roughness: 0.86 });
      const curtH = H - 0.52;
      const pleats = 24, stepZ = (D - 0.4) / pleats;
      for (let i = 0; i < pleats; i++) {
        const pz = zB + 0.25 + (i + 0.5) * stepZ;
        const wave = new THREE.Mesh(new THREE.CylinderGeometry(stepZ * 0.58, stepZ * 0.62, curtH, 10, 1, false, -Math.PI * 0.5, Math.PI), curtMat);
        wave.rotation.y = Math.PI / 2;
        wave.scale.set(0.65, 1, 1);
        wave.position.set(xL + 0.18 + (i % 2 === 0 ? 0.08 : -0.02), curtH / 2 + 0.02, pz);
        wave.castShadow = true; wave.receiveShadow = true;
        group.add(wave);
      }
    } else if (wl.type === 'window') {
      const wH = Math.min(3.8, H - 1.4);
      const winM = new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffe4b3, emissiveIntensity: 0.72, roughness: 0.2 });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(5.6, wH), winM);
      pane.rotation.y = Math.PI / 2; pane.position.set(xL + 0.04, 2.75, -0.4); group.add(pane);
      box(0.08, wH + 0.1, 0.08, mMetal, xL + 0.06, 2.75, -0.4, false);
      box(0.08, 0.08, 5.7, mMetal, xL + 0.06, 2.75, -0.4, false);
    }

    // ===== 4. 室内地毯（长方形/圆形柔绒地毯，零穿模） =====
    if (rg.shape && rg.shape !== 'none') {
      const rugMat = new THREE.MeshStandardMaterial({ map: makeFleeceRugTex(rg.color || '#efe7dc'), roughness: 0.94 });
      if (rg.shape === 'round') {
        const rMesh = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(rg.w || 5, 6.2) / 2, Math.min(rg.w || 5, 6.2) / 2, 0.05, 36), rugMat);
        rMesh.position.set(rg.x || 0, 0.03, rg.z || 1.1); rMesh.receiveShadow = true; group.add(rMesh);
      } else {
        const rw = Math.min(7.2, Math.max(3.2, rg.w || 6.2));
        const rd = Math.min(6.0, Math.max(3.0, rg.d || 5.2));
        const rMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.05, rd), rugMat);
        rMesh.position.set(Math.max(-2.2, Math.min(2.2, rg.x ?? -1.3)), 0.03, Math.max(-0.8, Math.min(2.2, rg.z ?? 1.5)));
        rMesh.receiveShadow = true; group.add(rMesh);
      }
    }

    // ===== 5. 先建主大件（沙发/大床），记录锚点，让毛毯/抱枕/玩偶/挂画精准贴合不浮空！ =====
    let sofaAnchor = null;
    let bedAnchor = null;

    items.filter(it => it.type === 'sofa' || it.type === 'bed').forEach(it => {
      if (it.type === 'sofa') {
        const seats = Math.max(2, Math.min(4, Math.round(it.seats || 4)));
        const sw = Math.min(8.4, Math.max(4.4, it.w || 7.6));
        const sx = Math.max(xL + sw / 2 + 1.15, Math.min(W / 2 - sw / 2 - 0.15, it.x ?? 0.9));
        const sz = zB + 1.52;
        const isLeather = it.material !== 'fabric';
        const mSofa = new THREE.MeshStandardMaterial({
          color: new THREE.Color(it.color || '#c89150'),
          roughness: isLeather ? 0.36 : 0.84,
          metalness: isLeather ? 0.05 : 0.0,
        });
        const gSofa = new THREE.Group();
        gSofa.position.set(sx, 0, sz);

        // 纤细深色金属沙发脚
        const legY = 0.14;
        [[-sw / 2 + 0.35, -0.85], [sw / 2 - 0.35, -0.85], [-sw / 2 + 0.35, 0.85], [sw / 2 - 0.35, 0.85]].forEach(([lx, lz]) => {
          const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.28, 8), mMetal);
          lg.position.set(lx, legY, lz); gSofa.add(lg);
        });
        // 底座框架
        const baseM = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.1, 0.34, 2.05), mSofa);
        baseM.position.set(0, 0.42, 0); baseM.castShadow = true; baseM.receiveShadow = true; gSofa.add(baseM);
        // 分体饱满座垫 + 分体靠背 + 倾斜头枕（高度还原现代真皮大沙发层次感！）
        const innerW = sw - 0.96, cw = innerW / seats;
        for (let i = 0; i < seats; i++) {
          const cx = -innerW / 2 + (i + 0.5) * cw;
          const seatC = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.06, 0.28, 1.56), mSofa);
          seatC.position.set(cx, 0.72, 0.22); seatC.castShadow = true; seatC.receiveShadow = true; gSofa.add(seatC);
          const backLow = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.07, 0.62, 0.44), mSofa);
          backLow.position.set(cx, 1.12, -0.68); backLow.rotation.x = -0.14; backLow.castShadow = true; gSofa.add(backLow);
          const headRest = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.08, 0.46, 0.34), mSofa);
          headRest.position.set(cx, 1.60, -0.82); headRest.rotation.x = -0.22; headRest.castShadow = true; gSofa.add(headRest);
        }
        // 左右宽大圆润扶手
        [-1, 1].forEach(side => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 2.02), mSofa);
          arm.position.set(side * (sw / 2 - 0.23), 0.72, 0.02); arm.castShadow = true; arm.receiveShadow = true; gSofa.add(arm);
          const armTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.0, 12), mSofa);
          armTop.rotation.x = Math.PI / 2; armTop.position.set(side * (sw / 2 - 0.23), 1.15, 0.02); gSofa.add(armTop);
        });
        group.add(gSofa);
        sofaAnchor = { x: sx, z: sz, w: sw, seatY: 0.87, backY: 1.82, backZ: sz - 0.98 };
      } else if (it.type === 'bed') {
        const bx = Math.max(-2.6, Math.min(2.6, it.x ?? -0.8)), bz = zB + 2.35;
        const mHead = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.headboardColor || '#b58250'), roughness: 0.55 });
        const mMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#faf4eb'), roughness: 0.85 });
        const mBlk = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.blanketColor || '#d4a38a'), roughness: 0.88 });
        box(3.8, 1.55, 0.22, mHead, bx, 0.82, zB + 0.16);
        box(3.7, 0.62, 4.1, mMat, bx, 0.34, bz);
        box(3.74, 0.24, 1.85, mBlk, bx, 0.58, bz + 1.05);
        [-0.9, 0.9].forEach(px => box(1.1, 0.28, 0.58, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), bx + px, 0.78, zB + 0.68));
        bedAnchor = { x: bx, z: bz, w: 3.7, seatY: 0.68 };
      }
    });

    // ===== 6. 再精确贴合软装、玩偶、格纹毯、气球、挂画、星光吊饰与其他所有家具！ =====
    let pillowIdx = 0;
    items.forEach(it => {
      if (it.type === 'sofa' || it.type === 'bed') return;

      if (it.type === 'throw_blanket' && (sofaAnchor || bedAnchor)) {
        const a = sofaAnchor || bedAnchor;
        const isRight = it.on !== 'sofa_left';
        const bx = a.x + (isRight ? a.w * 0.27 : -a.w * 0.27);
        const bw = Math.min(2.65, a.w * 0.36);
        const mPlaid = it.pattern === 'plaid'
          ? new THREE.MeshStandardMaterial({ map: makePlaidTex(it.color || '#7c2e30', it.patternColor || '#e4cfc0'), roughness: 0.92 })
          : new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#7c2e30'), roughness: 0.92 });
        // 顶部搭在沙发座垫上 + 前缘自然垂落到地面地毯
        const topSheet = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.09, 1.48), mPlaid);
        topSheet.position.set(bx, a.seatY + 0.05, a.z + 0.30); topSheet.castShadow = true; group.add(topSheet);
        const frontDrape = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.96, a.seatY + 0.02, 0.12), mPlaid);
        frontDrape.position.set(bx, a.seatY / 2 + 0.04, a.z + 1.08); frontDrape.rotation.x = -0.18; frontDrape.castShadow = true; group.add(frontDrape);
        const floorFold = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.94, 0.08, 0.82), mPlaid);
        floorFold.position.set(bx - 0.12, 0.07, a.z + 1.48); floorFold.rotation.y = 0.12; floorFold.receiveShadow = true; group.add(floorFold);
      } else if (it.type === 'pillow' && (sofaAnchor || bedAnchor)) {
        const a = sofaAnchor || bedAnchor;
        const pOff = it.pos === 'left' ? -a.w * 0.22 : (it.pos === 'right' ? a.w * 0.10 : (pillowIdx - 0.5) * 0.95);
        pillowIdx++;
        const mPil = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#faf5ee'), roughness: 0.9 });
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.24), mPil);
        pil.position.set(a.x + pOff, a.seatY + 0.31, a.z - 0.24);
        pil.rotation.x = -0.26; pil.rotation.y = (pillowIdx % 2 === 0 ? 0.18 : -0.14);
        pil.castShadow = true; group.add(pil);
        if (it.secondaryColor) {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.60, 0.26), new THREE.MeshStandardMaterial({ color: new THREE.Color(it.secondaryColor), roughness: 0.85 }));
          trim.position.set(a.x + pOff + 0.25, a.seatY + 0.31, a.z - 0.23); trim.rotation.copy(pil.rotation); group.add(trim);
        }
      } else if (it.type === 'plush_toy') {
        const a = sofaAnchor || bedAnchor;
        const pl = makeMiniPlushie(it.animal || 'sheep', it.color || '#ffffff', it.accentColor || '#222226');
        if (a && it.on !== 'floor') {
          let px = a.x, pz = a.z + 0.15, py = a.seatY;
          if (it.on === 'sofa_left') { px = a.x - a.w * 0.33; pz = a.z - 0.18; }
          else if (it.on === 'sofa_center') { px = a.x - a.w * 0.14; pz = a.z + 0.12; }
          else if (it.on === 'sofa_right' || it.on === 'blanket') { px = a.x + a.w * 0.26; pz = a.z + 0.98; py = 0.12; }
          pl.position.set(px, py, pz);
          pl.rotation.y = (it.on === 'sofa_left' ? 0.45 : -0.25);
        } else {
          pl.position.set(it.x ?? 0, 0, it.z ?? 1.2);
        }
        group.add(pl);
      } else if (it.type === 'wall_art') {
        const artW = 1.18, artH = 1.48;
        const frG = new THREE.Group();
        const frame = new THREE.Mesh(new THREE.BoxGeometry(artW + 0.12, artH + 0.12, 0.08), new THREE.MeshStandardMaterial({ color: new THREE.Color(it.frameColor || '#1f1f22'), roughness: 0.45 }));
        frame.castShadow = true; frG.add(frame);
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), new THREE.MeshStandardMaterial({ map: makeArtCanvasTex(it.motif || 'tree', it.bgColor || '#f8f5ef'), roughness: 0.4 }));
        pic.position.z = 0.045; frG.add(pic);
        const ax = sofaAnchor
          ? (it.pos === 'left' ? sofaAnchor.x - sofaAnchor.w * 0.25 : (it.pos === 'right' ? sofaAnchor.x + sofaAnchor.w * 0.25 : sofaAnchor.x))
          : (it.pos === 'left' ? -2.2 : (it.pos === 'right' ? 2.4 : 0));
        const ay = (it.restingOn === 'sofa_back' && sofaAnchor) ? (sofaAnchor.backY + 0.35) : 3.35;
        frG.position.set(ax, ay, zB + 0.09);
        if (it.restingOn === 'sofa_back') frG.rotation.x = -0.09;
        group.add(frG);
      } else if (it.type === 'balloon') {
        const bl = it.shape === 'round'
          ? new THREE.Mesh(new THREE.SphereGeometry(0.72, 20, 18), new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#d93a6a'), roughness: 0.18, metalness: 0.32 }))
          : makeHeartBalloonMesh(it.color || '#c7345a');
        const bx = sofaAnchor ? Math.max(xL + 0.95, sofaAnchor.x - sofaAnchor.w / 2 - 0.85) : (it.x ?? -4.1);
        const bz = sofaAnchor ? sofaAnchor.z + 0.25 : (it.z ?? -1.4);
        bl.position.set(bx, 0.78, bz);
        bl.rotation.set(0.18, 0.55, -0.34);
        group.add(bl);
      } else if (it.type === 'hanging_mobile') {
        const mob = makeStarMobile(it.accentColor || '#3b82f6');
        const mx = Math.max(-3.6, Math.min(3.8, it.x ?? 0.5));
        const mz = zB + 1.05;
        mob.position.set(mx, H - 1.75, mz);
        group.add(mob);
      } else if (it.type === 'coffee_table') {
        const mT = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#b88454'), roughness: 0.48 });
        if (it.shape === 'round') {
          const top = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.10, 24), mT); top.position.set(it.x ?? 0, 0.52, it.z ?? 1.0); top.castShadow = true; group.add(top);
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.48, 12), mT); leg.position.set(it.x ?? 0, 0.26, it.z ?? 1.0); group.add(leg);
        } else {
          box(2.1, 0.10, 1.15, mT, it.x ?? 0, 0.48, it.z ?? 1.1);
          box(1.9, 0.42, 0.95, mT, it.x ?? 0, 0.22, it.z ?? 1.1);
        }
      } else if (it.type === 'tv_console') {
        const mTv = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#c59262'), roughness: 0.52 });
        box(3.4, 0.68, 0.65, mTv, it.x ?? 0, 0.35, it.z ?? 3.4);
        if (it.hasTv !== false) box(2.5, 1.4, 0.09, mMetal, it.x ?? 0, 1.48, it.z ?? 3.4);
      } else if (it.type === 'potted_plant') {
        const px = it.x ?? 4.2, pz = it.z ?? -2.4;
        const h = it.size === 'small' ? 0.9 : 2.1;
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.46, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color(it.potColor || '#ece4d8'), roughness: 0.65 }));
        pot.position.set(px, 0.23, pz); pot.castShadow = true; group.add(pot);
        const tr = makeGardenTree(h, 'bonsai'); tr.position.set(px, 0.38, pz); group.add(tr);
      } else if (it.type === 'floor_lamp') {
        const lx = it.x ?? -4.1, lz = it.z ?? -3.2;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.6, 10), mMetal);
        pole.position.set(lx, 1.3, lz); group.add(pole);
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.48, 16), new THREE.MeshStandardMaterial({ color: 0xfff5e0, emissive: 0xffd28a, emissiveIntensity: 0.78 }));
        shade.position.set(lx, 2.68, lz); group.add(shade);
        const lp = new THREE.PointLight(0xffd28a, 1.4, 9); lp.position.set(lx, 2.5, lz); group.add(lp);
      } else if (it.type === 'desk') {
        const mD = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#c59262'), roughness: 0.48 });
        box(2.6, 0.10, 1.1, mD, it.x ?? 2.6, 1.05, it.z ?? -3.4);
        box(0.10, 1.05, 1.0, mD, (it.x ?? 2.6) - 1.15, 0.52, it.z ?? -3.4);
        box(0.10, 1.05, 1.0, mD, (it.x ?? 2.6) + 1.15, 0.52, it.z ?? -3.4);
      } else if (it.type === 'bookshelf' || it.type === 'wardrobe') {
        const mC = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#b88454'), roughness: 0.55 });
        box(2.1, 3.2, 0.65, mC, it.x ?? 3.8, 1.6, zB + 0.42);
      } else if (it.type === 'mirror') {
        const mF = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#c89b6e'), roughness: 0.45 });
        box(1.18, 2.65, 0.09, mF, it.x ?? 4.2, 1.35, zB + 0.14);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 2.48), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.06, metalness: 0.85 }));
        glass.position.set(it.x ?? 4.2, 1.35, zB + 0.20); group.add(glass);
      } else if (it.type === 'armchair') {
        const mA = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#e8dcd0'), roughness: 0.8 });
        box(1.25, 0.56, 1.15, mA, it.x ?? -3.0, 0.34, it.z ?? 1.6);
        box(1.25, 0.78, 0.24, mA, it.x ?? -3.0, 0.82, (it.z ?? 1.6) - 0.46);
      } else if (it.type === 'dining_table') {
        const mDt = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#f4efe6'), roughness: 0.5 });
        box(2.4, 0.10, 1.4, mDt, it.x ?? 2.0, 1.0, it.z ?? 0.8);
        box(0.14, 0.98, 0.14, mDt, (it.x ?? 2.0) - 0.95, 0.49, (it.z ?? 0.8) - 0.5);
        box(0.14, 0.98, 0.14, mDt, (it.x ?? 2.0) + 0.95, 0.49, (it.z ?? 0.8) - 0.5);
        box(0.14, 0.98, 0.14, mDt, (it.x ?? 2.0) - 0.95, 0.49, (it.z ?? 0.8) + 0.5);
        box(0.14, 0.98, 0.14, mDt, (it.x ?? 2.0) + 0.95, 0.49, (it.z ?? 0.8) + 0.5);
      } else if (it.type === 'fireplace') {
        box(2.4, 2.1, 0.75, new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.72 }), it.x ?? 0, 1.05, zB + 0.42);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.58, 8), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
        fire.position.set(it.x ?? 0, 0.42, zB + 0.65); group.add(fire);
      } else if (it.type === 'side_table') {
        const stM = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#c59262'), roughness: 0.5 });
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 18), stM); top.position.set(it.x ?? -3.8, 0.68, it.z ?? -2.4); group.add(top);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.66, 10), stM); leg.position.set(it.x ?? -3.8, 0.33, it.z ?? -2.4); group.add(leg);
      } else if (it.type === 'cat_tree') {
        const ctM = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#e5d5c3'), roughness: 0.85 });
        box(0.9, 0.12, 0.9, ctM, it.x ?? 3.8, 0.08, it.z ?? 1.2);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0xc2a27c, roughness: 0.9 }));
        post.position.set(it.x ?? 3.8, 0.82, it.z ?? 1.2); group.add(post);
        box(0.75, 0.12, 0.65, ctM, it.x ?? 3.8, 1.56, it.z ?? 1.2);
      }
    });

    // 温暖室内顶光 + 柔和侧洗墙光
    const mainWarm = new THREE.PointLight(0xffdfb0, 1.45, 22);
    mainWarm.position.set(0.4, H - 0.7, -0.4); group.add(mainWarm);
    const frontSoft = new THREE.PointLight(0xfff4e0, 0.72, 20);
    frontSoft.position.set(-1.5, 4.2, 4.5); group.add(frontSoft);
  }

  function rebuildRoomShell() {
    if (!gfx.roomGroup) return;
    while (gfx.roomGroup.children.length) gfx.roomGroup.remove(gfx.roomGroup.children[0]);
    gfx.waterMeshes = [];
    const room = getRoom(), bg = room.bg || {};
    const arch = bg.archType || 'courtyard_villa';
    const wb = bridge() ? bridge().getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };

    const bp = (arch === 'photo_blueprint' && bg.blueprint)
      ? bg.blueprint
      : makePresetBlueprint(arch, bg);
    if (bp.sceneKind === 'indoor_room') {
      buildIndoorRoomDiorama(gfx.roomGroup, bp, wb);
    } else {
      buildStudioBlueprintHouse(gfx.roomGroup, bp, wb);
    }
  }

  // ==================== 3D 选中脚下发光光圈 + 顶部金色 Z 轴升降拖拽手柄 + 地面垂直投影线 ====================
  function ensureSelectionRing() {
    if (gfx.selRing || !gfx.scene) return;
    const g = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.04, 36), new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    inner.rotation.x = -Math.PI / 2;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.048, 10, 40), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }));
    outer.rotation.x = Math.PI / 2;
    g.add(inner, outer); g.position.y = 0.14; g.visible = false;
    gfx.scene.add(g); gfx.selRing = g;

    // 3D 金色竖向双头升降手柄（在舞台上直接按住上下拖即可自由调节物品 Z 高度！）
    const hG = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 12), goldMat);
    shaft.userData.isLiftHandle = true;
    const coneUp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 14), goldMat);
    coneUp.position.y = 0.62; coneUp.userData.isLiftHandle = true;
    const coneDn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 14), goldMat);
    coneDn.rotation.x = Math.PI; coneDn.position.y = -0.62; coneDn.userData.isLiftHandle = true;
    // 扩大手机端触摸热区的透明碰撞球
    const hitOrb = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hitOrb.userData.isLiftHandle = true;
    hG.add(shaft, coneUp, coneDn, hitOrb);
    hG.userData.isLiftHandle = true;
    hG.visible = false;
    gfx.scene.add(hG); gfx.selLiftHandle = hG;

    // 悬浮时的地面落点虚线/铅垂柱 + 投影圆点，让用户一眼看清三维高度与投影落点
    const plumb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 1, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72 })
    );
    plumb.visible = false;
    gfx.scene.add(plumb); gfx.selPlumbLine = plumb;

    const gDot = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    gDot.rotation.x = -Math.PI / 2; gDot.position.y = 0.09; gDot.visible = false;
    gfx.scene.add(gDot); gfx.selGroundDot = gDot;
  }

  function updateSelectionRing() {
    if (!gfx.selRing) return;
    if (!editMode || !selectedId) {
      gfx.selRing.visible = false;
      if (gfx.selLiftHandle) gfx.selLiftHandle.visible = false;
      if (gfx.selPlumbLine) gfx.selPlumbLine.visible = false;
      if (gfx.selGroundDot) gfx.selGroundDot.visible = false;
      return;
    }
    const mesh = gfx.itemMeshes.get(selectedId);
    if (!mesh) {
      gfx.selRing.visible = false;
      if (gfx.selLiftHandle) gfx.selLiftHandle.visible = false;
      if (gfx.selPlumbLine) gfx.selPlumbLine.visible = false;
      if (gfx.selGroundDot) gfx.selGroundDot.visible = false;
      return;
    }
    const it = getRoom().items.find(x => x.id === selectedId);
    const curY = it ? (it.y || 0) : (mesh.position.y || 0);
    gfx.selRing.visible = true;
    gfx.selRing.position.set(mesh.position.x, curY + 0.14, mesh.position.z);

    // 根据物品实际包围盒高度把金色 Z 轴升降手柄放到头顶上方清晰位置
    let topH = 2.4;
    try {
      const bb = new THREE.Box3().setFromObject(mesh);
      if (isFinite(bb.max.y) && bb.max.y > curY + 0.3) topH = Math.min(4.8, Math.max(1.5, bb.max.y - curY + 0.85));
    } catch {}
    if (gfx.selLiftHandle) {
      gfx.selLiftHandle.visible = true;
      gfx.selLiftHandle.position.set(mesh.position.x, curY + topH, mesh.position.z);
    }
    // 当物品离地抬高（curY > 0.06）时显示金色铅垂线和地面投影环，空间位置感拉满！
    const showPlumb = curY > 0.06;
    if (gfx.selPlumbLine) {
      gfx.selPlumbLine.visible = showPlumb;
      if (showPlumb) {
        gfx.selPlumbLine.scale.set(1, curY, 1);
        gfx.selPlumbLine.position.set(mesh.position.x, curY / 2, mesh.position.z);
      }
    }
    if (gfx.selGroundDot) {
      gfx.selGroundDot.visible = showPlumb;
      if (showPlumb) gfx.selGroundDot.position.set(mesh.position.x, 0.09, mesh.position.z);
    }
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
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.88, 0.15), new THREE.MeshStandardMaterial({ map: setSrgb(new THREE.CanvasTexture(c)), roughness: 0.35 }));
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
      // 每个 3D 摆件脚下自动贴合一层柔和接触阴影（Contact AO），告别“悬浮感”！
      const ao = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 1.85),
        new THREE.MeshBasicMaterial({ map: makeContactShadowTex(), transparent: true, opacity: 0.72, depthWrite: false })
      );
      ao.rotation.x = -Math.PI / 2; ao.position.y = 0.03; ao.userData.isAo = true;
      obj.add(ao);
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
    const isIndoor = getRoom()?.bg?.archType === 'photo_blueprint' && getRoom()?.bg?.blueprint?.sceneKind === 'indoor_room';
    if (insideView) {
      gfx.target = isIndoor ? { x: 0.4, y: 1.9, z: -2.4 } : { x: -0.6, y: 2.2, z: -1.4 };
      gfx.radius = isIndoor ? 6.8 : 6.4; gfx.theta = 0.25; gfx.phi = 1.36;
    } else if (isIndoor) {
      gfx.target = { x: 0.1, y: 2.1, z: -0.3 }; gfx.radius = 18.6; gfx.theta = 0.56; gfx.phi = 1.07;
    } else {
      gfx.target = { x: 0, y: 2.1, z: 0.4 }; gfx.radius = 25.4; gfx.theta = 0.48; gfx.phi = 1.01;
    }
    updateCameraPosition();
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 进屋';
  }

  function initThreeEngine() {
    const host = $('homeFreeStage'); if (!host || gfx.ready || !window.THREE) return;
    const w = Math.max(280, host.clientWidth || 360), h = Math.max(280, host.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // 电影级 ACES 胶片色调映射与 sRGB 色彩空间
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = ''; host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 140);
    // 摄影棚真实环境反射贴图（让玻璃栏杆、泳池水面、金属拉丝与陶瓷呈现真实高光倒影）
    const envTex = makeStudioEnvMap(renderer);
    if (envTex) { scene.environment = envTex; gfx.envTex = envTex; }

    // 摄影棚三点柔光：暖象牙半球漫反射 + 柔和主日光 + 冷蓝背轮廓补光
    const hemiLight = new THREE.HemisphereLight(0xfffbf2, 0xd9c2a6, 0.92);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.15);
    keyLight.position.set(15, 26, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.035;
    keyLight.shadow.radius = 3;
    keyLight.shadow.camera.left = -16; keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16; keyLight.shadow.camera.bottom = -16;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdceeff, 0.38);
    rimLight.position.set(-14, 15, -12);
    scene.add(rimLight);

    const roomGroup = new THREE.Group(), itemGroup = new THREE.Group();
    scene.add(roomGroup); scene.add(itemGroup);

    gfx.renderer = renderer; gfx.scene = scene; gfx.camera = camera;
    gfx.roomGroup = roomGroup; gfx.itemGroup = itemGroup;
    gfx.hemiLight = hemiLight; gfx.keyLight = keyLight; gfx.rimLight = rimLight;
    gfx.clock = new THREE.Clock(); gfx.raycaster = new THREE.Raycaster();
    gfx.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    gfx.ready = true;

    ensureSelectionRing();
    updateCameraPosition();
    rebuildScene(true);
    applyLightingMood(getRoom()?.bg?.lightMood || 'day');
    bind3DGestures(renderer.domElement);

    if (window.ResizeObserver) new ResizeObserver(() => resize3D()).observe(host);
    window.addEventListener('resize', resize3D);

    // P2-7 省电优化：切离小家 Tab 或后台隐藏时零 GPU 空转渲染，省电不发烫！
    const animate = () => {
      gfx.animId = requestAnimationFrame(animate);
      const viewHomeActive = $('viewHome')?.classList.contains('active');
      if (document.hidden || !viewHomeActive) return;
      const t = gfx.clock.getElapsedTime();
      if (gfx.penguinMesh) gfx.penguinMesh.position.y = (getRoom().items.find(x => x.id === 'duo_penguin')?.y || 0) + Math.sin(t * 2.1) * 0.035;
      if (gfx.sheepMesh) {
        gfx.sheepMesh.position.y = (getRoom().items.find(x => x.id === 'duo_sheep')?.y || 0) + Math.sin(t * 1.9 + 1.2) * 0.03;
        gfx.sheepMesh.rotation.z = Math.sin(t * 1.2) * 0.024;
      }
      gfx.spinMeshes.forEach(m => { m.rotation.y += 0.008; m.rotation.x = Math.sin(t * 0.9) * 0.14; });
      gfx.waterMeshes.forEach(m => { if (m.material?.map) { m.material.map.offset.x = t * 0.04; m.material.map.offset.y = Math.sin(t * 0.5) * 0.02; } });
      if (gfx.selRing && gfx.selRing.visible) {
        const pulse = 1 + Math.sin(t * 5) * 0.08;
        gfx.selRing.scale.set(pulse, 1, pulse);
        gfx.selRing.rotation.y = t * 1.2;
      }
      if (gfx.selLiftHandle && gfx.selLiftHandle.visible) {
        gfx.selLiftHandle.rotation.y = t * 1.6;
      }
      renderer.render(scene, camera);
    };
    animate();
  }

  function resize3D() {
    const host = $('homeFreeStage');
    if (!gfx.ready || !host) return;
    const w = host.clientWidth, h = host.clientHeight;
    if (w < 60 || h < 60) return;
    gfx.camera.aspect = w / h; gfx.camera.updateProjectionMatrix();
    gfx.renderer.setSize(w, h);
  }

  function bind3DGestures(canvas) {
    const pointers = new Map();
    let mode = 'none', dragItemId = null, lastX = 0, lastY = 0, lastPinchDist = 0;
    let dragPreRooms = null, dragStartPos = null, dragItemName = '';

    const pointerToNdc = e => {
      const rect = canvas.getBoundingClientRect();
      return new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    };
    const pickItemAt = e => {
      gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
      const hits = gfx.raycaster.intersectObjects(gfx.itemGroup.children, true);
      for (const h of hits) {
        if (h.object?.userData?.isAo) continue;
        let cur = h.object;
        while (cur && !cur.userData.itemId) cur = cur.parent;
        if (cur) return cur.userData.itemId;
      }
      return null;
    };
    const hitLiftHandleAt = e => {
      if (!gfx.selLiftHandle || !gfx.selLiftHandle.visible || !selectedId) return false;
      gfx.raycaster.setFromCamera(pointerToNdc(e), gfx.camera);
      return gfx.raycaster.intersectObject(gfx.selLiftHandle, true).length > 0;
    };

    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y); mode = 'pinch'; return;
      }
      lastX = e.clientX; lastY = e.clientY;
      if (editMode && !document.querySelector('.free-home-card.grand-landscape')) {
        // 优先检测是否按住了头顶的金色 3D 升降手柄 → 直接进入上下 Z 轴高度拖拽！
        if (hitLiftHandleAt(e)) {
          const hitIt = getRoom().items.find(x => x.id === selectedId);
          if (hitIt) {
            dragPreRooms = cloneRoomsSnapshot();
            dragStartPos = { x: hitIt.x || 0, y: hitIt.y || 0, z: hitIt.z || 0 };
            dragItemName = hitIt.name || '摆件';
            dragItemId = selectedId; mode = 'drag_height';
            updateSelectionRing(); renderEditDock(); return;
          }
        }
        const hitId = pickItemAt(e);
        if (hitId) {
          const hitIt = getRoom().items.find(x => x.id === hitId);
          dragPreRooms = cloneRoomsSnapshot();
          dragStartPos = hitIt ? { x: hitIt.x || 0, y: hitIt.y || 0, z: hitIt.z || 0 } : null;
          dragItemName = hitIt?.name || '摆件';
          selectedId = hitId; dragItemId = hitId;
          mode = dragAxisMode === 'vertical' ? 'drag_height' : 'drag_item';
          updateSelectionRing(); renderEditDock(); return;
        }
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
      if (mode === 'drag_height' && dragItemId) {
        const room = getRoom(), it = room.items.find(x => x.id === dragItemId), mesh = gfx.itemMeshes.get(dragItemId);
        if (it && mesh) {
          const sens = Math.max(0.014, gfx.radius * 0.0014);
          it.y = Math.max(0, Math.min(MAX_ITEM_HEIGHT, +((it.y || 0) - rawDy * sens).toFixed(2)));
          mesh.position.y = it.y;
          updateSelectionRing();
          syncHeightDockUI(it);
        }
        return;
      }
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
      if ((mode === 'drag_item' || mode === 'drag_height') && dragItemId) {
        const curIt = getRoom().items.find(x => x.id === dragItemId);
        const moved = curIt && dragStartPos && (
          Math.abs((curIt.x || 0) - (dragStartPos.x || 0)) > 0.04 ||
          Math.abs((curIt.y || 0) - (dragStartPos.y || 0)) > 0.04 ||
          Math.abs((curIt.z || 0) - (dragStartPos.z || 0)) > 0.04
        );
        if (moved && dragPreRooms) pushUndo(`${mode === 'drag_height' ? '调高' : '移动'}「${dragItemName}」`, dragPreRooms);
        dragPreRooms = null; dragStartPos = null;
        if (moved) { syncHome(); renderEditDock(); }
      }
      if (pointers.size === 0) { mode = 'none'; dragItemId = null; }
    };
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('wheel', e => {
      e.preventDefault(); gfx.radius = Math.max(4.5, Math.min(40, gfx.radius + e.deltaY * 0.016)); updateCameraPosition();
    }, { passive: false });
  }

  // ==================== 📸 仅上传一张房子照片 → AI 视觉识别户型 + 高精度 3D 建筑精雕建模！ ====================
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

  async function buildReal3DHouseFromPhoto(file) {
    if (!file || isBuildingPhoto3D) return;
    isBuildingPhoto3D = true;
    try {
      setPhoto3DProgress('👁️ 1/2 AI 正在深度识别你的房子照片（户型、楼层、配色、庭院与家具）...', true);
      const imgInfo = await processPhotoSimple(file, 640, 0.85);
      const res = await fetch(PHOTO_TO_3D_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgInfo.dataUrl,
          mimeType: 'image/jpeg',
          colorHints: imgInfo.hints || {},
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok || !json.blueprint) {
        throw new Error(json.error || `云端视觉分析暂时繁忙 (${res.status})`);
      }

      setPhoto3DProgress('🏗️ 2/2 正在用高精度 3D 建筑引擎精雕建造并同步给 TA...', true);
      const bp = json.blueprint;
      pushUndo(`拍照建3D房「${bp.name || '新小屋'}」`);
      const room = getRoom();
      room.name = bp.name || room.name;
      room.bg.archType = 'photo_blueprint';
      room.bg.blueprint = bp;
      if (bp.palette?.wall) room.bg.wallColor = bp.palette.wall;
      if (bp.palette?.floor) room.bg.floorColor = bp.palette.floor;

      // 根据室内/室外自动把企鹅和小羊放到舒适空旷的位置（绝不和沙发/气球/泳池重叠）
      const isIndoor = bp.sceneKind === 'indoor_room';
      const frontZ = isIndoor ? 2.8 : (bp.features?.hasPool ? 6.4 : 5.5);
      room.items.forEach(it => {
        if (it.kind === 'duo_penguin') { it.x = isIndoor ? -1.5 : -1.25; it.y = 0; it.z = frontZ; }
        if (it.kind === 'duo_sheep') { it.x = isIndoor ? 0.6 : 1.25; it.y = 0; it.z = frontZ; }
      });

      const who = bridge() ? bridge().getMyName() : '企鹅';
      addLog(`📸 ${who} 上传照片定制了【${bp.name}】`);
      syncHome();
      rebuildScene(true);
      applyViewPreset(false);
      renderHome();
      bridge()?.hearts(16, ['📸', '🏡', '✨', '💕']);
      bridge()?.toast(`✨ 已按你的照片精雕建成【${bp.name}】并同步给 TA！`);
      setPhoto3DProgress(`✅ 已建成【${bp.name}】：${bp.summary || '可 360° 旋转并走进屋内查看'}`, false);
    } catch (err) {
      setPhoto3DProgress('', false);
      bridge()?.toast(`⚠️ 照片建 3D 房失败：${err?.message || '请稍后再试'}`);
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
      const room = getRoom(), who = bridge() ? bridge().getMyName() : '企鹅';
      const names = { standee: '3D照片立牌', wall_frame: '3D挂墙画框', cube: '3D旋转魔方', screen: '3D立体屏风' };
      const item = {
        id: uid('p3d_'), kind: 'photo3d', photoStyle, imgId, aspect: info.aspect,
        name: names[photoStyle] || '3D照片摆件',
        x: +(Math.random() * 5 - 2.5).toFixed(2), y: 0, z: +(3.6 + Math.random() * 2.5).toFixed(2), scale: 1, rotY: 0,
      };
      pushUndo(`放入「${item.name}」`);
      room.items.push(item);
      selectedId = item.id; editMode = true;
      addLog(`🖼️ ${who} 放入了【${item.name}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['🧊', '🖼️', '💕']);
      bridge()?.toast(`✨ 【${item.name}】已放进小屋并选中！可拖水平平面或上下 Z 轴高度`);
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
      const room = getRoom(), who = bridge() ? bridge().getMyName() : '企鹅';
      pushUndo(`AI造3D「${prompt.slice(0, 12)}」`);
      const aiItem = { id: uid('ai3d_'), kind: 'ai3d', name: prompt.slice(0, 16), parts: parts.slice(0, 18), x: +(Math.random() * 5 - 2.5).toFixed(2), y: 0, z: +(3.8 + Math.random() * 2.5).toFixed(2), scale: 1, rotY: 0 };
      room.items.push(aiItem);
      selectedId = aiItem.id; editMode = true;
      addLog(`✨ ${who} 捏出了软萌 3D【${prompt.slice(0, 14)}】`);
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.hearts(10, ['✨', '🌸', '💕']);
      bridge()?.toast(`✨ 超萌 3D【${prompt.slice(0, 14)}】已放进小屋并选中，支持 3 轴自由摆位！`);
    } catch (err) {
      refundHomeAiQuota(); bridge()?.toast('⚠️ 造物失败（已退还次数）：' + err.message);
    } finally { isGenerating = false; setAiBusyUI(false); }
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim(); if (!text) return;
    const room = getRoom(), who = bridge() ? bridge().getMyName() : '企鹅';
    pushUndo(`放入灯牌「${text.slice(0, 10)}」`);
    const sg = { id: uid('sg_'), kind: 'sign3d', name: text.slice(0, 14), text: text.slice(0, 16), textStyle: style, x: 0, y: 0, z: 6.2, scale: 1, rotY: 0 };
    room.items.push(sg);
    selectedId = sg.id; editMode = true;
    addLog(`✍️ ${who} 摆上了 3D 灯牌「${text.slice(0, 14)}」`);
    syncHome(); rebuildScene(true); renderHome();
  }

  function setAiBusyUI(busy, tip = '') {
    if ($('btnHomeAiMakeItem')) $('btnHomeAiMakeItem').disabled = busy;
    if ($('homeAiStatus')) { $('homeAiStatus').style.display = busy ? 'block' : 'none'; $('homeAiStatus').textContent = tip; }
  }

  function syncHeightDockUI(it) {
    const h = it ? +(it.y || 0) : 0;
    if ($('editDockZVal')) $('editDockZVal').textContent = `${h.toFixed(1)}m`;
    if ($('rng3dHeight')) $('rng3dHeight').value = String(h);
    if ($('btn3dFloor') && it) $('btn3dFloor').textContent = h > 1.5 ? '⬇1楼' : '⬆2楼';
  }

  function renderEditDock() {
    const dock = $('homeEditDock'); if (!dock) return;
    const isImm = !!document.querySelector('.free-home-card.grand-landscape, .free-home-card.grand-fullscreen');
    if (!editMode || isImm) { dock.style.display = 'none'; updateSelectionRing(); return; }
    dock.style.display = 'flex';
    const room = getRoom(), it = room.items.find(x => x.id === selectedId);
    if ($('editDockTitle')) {
      $('editDockTitle').textContent = it ? `🔵 ${it.name}` : '点中 3D 物品（可移平面/拖金箭调Z轴）';
    }
    const axBtn = $('btn3dAxisMode');
    if (axBtn) {
      axBtn.textContent = dragAxisMode === 'vertical' ? '↕Z高度' : '↔平面';
      axBtn.classList.toggle('z-mode', dragAxisMode === 'vertical');
    }
    ['btn3dFloor', 'btn3dSmaller', 'btn3dBigger', 'btn3dRot', 'btn3dDel', 'btn3dZDown', 'btn3dZUp', 'rng3dHeight'].forEach(id => {
      if ($(id)) $(id).disabled = !it;
    });
    syncHeightDockUI(it);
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
    $('btnAddNewRoom')?.addEventListener('click', async () => {
      const name = bridge()?.prompt
        ? await bridge().prompt('给新 3D 别墅起个名字（如：海景玻璃房、森林木屋）：', '海景玻璃房', { title: '🏰 新建 3D 小屋', placeholder: '输入新房间名字...', okText: '立即建造', maxLength: 16 })
        : null;
      if (!name || !name.trim()) return;
      const archGuess = name.includes('海') ? 'bay_sea' : (name.includes('木') || name.includes('阁') ? 'attic_cabin' : 'courtyard_villa');
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm3d_'), archGuess);
      pushUndo(`新建3D房「${nr.name}」`);
      st.rooms.push(nr); st.activeRoomId = nr.id; selectedId = null;
      addLog(`🚪 建造了新 3D 别墅【${nr.name}】`);
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
    });
  }

  function renderArchChips() {
    const host = $('archStyleChips'); if (!host) return;
    const cur = getRoom().bg?.archType || 'courtyard_villa';
    host.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.arch === cur));
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    // P2-7 懒加载 3D 别墅 WebGL 引擎：只有实际打开「🏠 小家」Tab 时才初始化，避免首页启动卡顿和额外显存占用
    const isHomeVisible = $('viewHome')?.classList.contains('active');
    if (isHomeVisible && !gfx.ready && window.THREE) initThreeEngine();
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '庭院双层梦想别墅';
    if ($('homeItemCount')) $('homeItemCount').textContent = ARCH_NAMES[room.bg?.archType] || '3D别墅';
    if ($('btnToggle3DEdit')) {
      $('btnToggle3DEdit').textContent = editMode ? '✓ 完成' : '✋ 移动';
      $('btnToggle3DEdit').classList.toggle('active-edit', editMode);
    }
    if ($('btnToggleInside')) $('btnToggleInside').textContent = insideView ? '🏰 全景' : '🚶 进屋';
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wallColor || '#fbf6ef';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floorColor || '#e2c7a4';
    if ($('btnDelRoom')) $('btnDelRoom').style.display = st.rooms.length > 1 ? 'inline-flex' : 'none';

    applyLightingMood(room.bg?.lightMood || 'day');
    renderRoomTabs(); renderArchChips(); renderEditDock(); renderAiQuotaBadge(); updateUndoButton();
    if (gfx.ready) setTimeout(resize3D, 40);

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
    $('btnUndo3D')?.addEventListener('click', undoLastAction);
    $('btnRedo3D')?.addEventListener('click', redoLastAction);
    $('btnReset3DView')?.addEventListener('click', () => applyViewPreset(false));

    $('lightMoodChips')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const mood = btn.dataset.mood || 'day';
      const room = getRoom();
      if ((room.bg.lightMood || 'day') === mood) return;
      pushUndo(`切换灯光「${LIGHT_MOODS[mood]?.label || mood}」`);
      room.bg.lightMood = mood;
      applyLightingMood(mood);
      syncHome();
      bridge()?.toast(`💡 已切换为【${LIGHT_MOODS[mood]?.label || mood}】`);
    }));

    $('quickFurnRow')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      addQuickFurniture(btn.dataset.furn);
    }));

    $('archStyleChips')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const room = getRoom();
      if (room.bg.archType === btn.dataset.arch && !room.bg.blueprint) return;
      pushUndo(`切换房型「${ARCH_NAMES[btn.dataset.arch] || btn.dataset.arch}」`);
      room.bg.archType = btn.dataset.arch;
      room.bg.blueprint = null;
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
      bridge()?.toast(`🏡 已切换为【${ARCH_NAMES[btn.dataset.arch]}】！`);
    }));

    const modifySel = (label, fn) => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      pushUndo(`${label}「${it.name}」`);
      fn(it, room); syncHome(); rebuildScene(true); renderEditDock();
    };
    $('btn3dAxisMode')?.addEventListener('click', () => {
      dragAxisMode = dragAxisMode === 'plane' ? 'vertical' : 'plane';
      renderEditDock();
      bridge()?.toast(dragAxisMode === 'vertical' ? '↕ 已切换为上下 Z 轴拖动：按住物品上下拖即可自由升降高度！' : '↔ 已切回水平平面拖动（也可直接拖物品头顶金色箭头调高度）');
    });
    $('btn3dZDown')?.addEventListener('click', () => modifySel('降低高度', it => {
      it.y = Math.max(0, +((it.y || 0) - 0.35).toFixed(2));
    }));
    $('btn3dZUp')?.addEventListener('click', () => modifySel('升高高度', it => {
      it.y = Math.min(MAX_ITEM_HEIGHT, +((it.y || 0) + 0.35).toFixed(2));
    }));
    let heightSliderPreRooms = null;
    $('rng3dHeight')?.addEventListener('pointerdown', () => {
      if (selectedId) heightSliderPreRooms = cloneRoomsSnapshot();
    });
    $('rng3dHeight')?.addEventListener('input', e => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId), mesh = gfx.itemMeshes.get(selectedId);
      if (!it || !mesh) return;
      if (!heightSliderPreRooms) heightSliderPreRooms = cloneRoomsSnapshot();
      it.y = Math.max(0, Math.min(MAX_ITEM_HEIGHT, +Number(e.target.value).toFixed(2)));
      mesh.position.y = it.y;
      syncHeightDockUI(it);
      updateSelectionRing();
    });
    $('rng3dHeight')?.addEventListener('change', () => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) { heightSliderPreRooms = null; return; }
      if (heightSliderPreRooms) {
        pushUndo(`调高「${it.name}」`, heightSliderPreRooms);
        heightSliderPreRooms = null;
      }
      syncHome(); renderEditDock();
    });
    $('btn3dFloor')?.addEventListener('click', () => modifySel('换楼层', it => {
      if ((it.y || 0) > 1.5) { it.y = 0; it.z = Math.max(3.5, it.z || 4.8); }
      else { it.y = 3.4; it.x = Math.max(-4.5, Math.min(4.5, it.x || 0)); it.z = Math.max(-4.5, Math.min(2.2, it.z || -1.2)); }
    }));
    $('btn3dSmaller')?.addEventListener('click', () => modifySel('缩小', it => { it.scale = Math.max(0.45, +((it.scale || 1) - 0.15).toFixed(2)); }));
    $('btn3dBigger')?.addEventListener('click', () => modifySel('放大', it => { it.scale = Math.min(2.4, +((it.scale || 1) + 0.15).toFixed(2)); }));
    $('btn3dRot')?.addEventListener('click', () => modifySel('旋转', it => { it.rotY = +(((it.rotY || 0) + Math.PI / 4) % (Math.PI * 2)).toFixed(2); }));
    $('btn3dDel')?.addEventListener('click', () => { modifySel('删除', (it, room) => { room.items = room.items.filter(x => x.id !== it.id); selectedId = null; }); renderHome(); });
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

    $('btnRenameHome')?.addEventListener('click', async () => {
      const room = getRoom();
      const next = bridge()?.prompt
        ? await bridge().prompt('给这个 3D 别墅起个新名字：', room.name, { title: '✏️ 重命名小屋', okText: '保存名称', maxLength: 16 })
        : null;
      if (next && next.trim() && next.trim() !== room.name) {
        pushUndo('重命名小屋');
        room.name = next.trim().slice(0, 16);
        syncHome(); renderHome();
      }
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
      const nextWall = $('inpWallColor')?.value || '#fbf6ef';
      const nextFloor = $('inpFloorColor')?.value || '#e2c7a4';
      if (nextWall === room.bg.wallColor && nextFloor === room.bg.floorColor) return;
      pushUndo('调整墙面/地板配色');
      room.bg.wallColor = nextWall;
      room.bg.floorColor = nextFloor;
      if (room.bg.blueprint?.palette) {
        room.bg.blueprint.palette.wall = room.bg.wallColor;
        room.bg.blueprint.palette.floor = room.bg.floorColor;
      }
      if (room.bg.blueprint?.indoor) {
        room.bg.blueprint.indoor.wallLeft = room.bg.wallColor;
        room.bg.blueprint.indoor.wallBack = room.bg.wallColor;
        room.bg.blueprint.indoor.floor = room.bg.floorColor;
      }
      syncHome(); rebuildScene(true);
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);

    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      pushUndo('恢复默认别墅');
      room.bg = { archType: 'courtyard_villa', wallColor: '#fbf6ef', floorColor: '#e2c7a4', ambientTint: '#ffdfb0', showWindow: true, blueprint: null };
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
      bridge()?.toast('🏡 已恢复电影级庭院双层 3D 别墅');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      pushUndo('召回企鹅小羊');
      const isIndoor = room.bg?.archType === 'photo_blueprint' && room.bg?.blueprint?.sceneKind === 'indoor_room';
      const fz = isIndoor ? 2.8 : 5.5;
      const p = room.items.find(x => x.kind === 'duo_penguin');
      if (p) { p.x = isIndoor ? -1.5 : -1.15; p.y = 0; p.z = fz; p.rotY = 0.25; }
      else room.items.push({ id: 'duo_penguin', kind: 'duo_penguin', name: '企鹅', x: isIndoor ? -1.5 : -1.15, y: 0, z: fz, scale: 0.96, rotY: 0.25 });
      const s = room.items.find(x => x.kind === 'duo_sheep');
      if (s) { s.x = isIndoor ? 0.6 : 1.15; s.y = 0; s.z = fz; s.rotY = -0.25; }
      else room.items.push({ id: 'duo_sheep', kind: 'duo_sheep', name: '小羊', x: isIndoor ? 0.6 : 1.15, y: 0, z: fz, scale: 0.96, rotY: -0.25 });
      syncHome(); rebuildScene(true); renderHome();
      bridge()?.toast('🐧🐑 企鹅和小羊已经回到前院/客厅啦！');
    });
    $('btnDelRoom')?.addEventListener('click', async () => {
      if (st.rooms.length <= 1) return;
      const room = getRoom();
      const ok = bridge()?.confirm
        ? await bridge().confirm(`确定要删除 3D 房子「${room.name}」吗？\n（删除后可随时点「↩️ 撤回」恢复）`, { title: '🗑️ 删除房间', okText: '确认删除', danger: true })
        : false;
      if (!ok) return;
      pushUndo(`删除房间「${room.name}」`);
      st.rooms = st.rooms.filter(r => r.id !== room.id); st.activeRoomId = st.rooms[0].id;
      selectedId = null; syncHome(); rebuildScene(true); renderHome();
    });
  }

  window.BunnyHome = {
    init: initHome,
    render: renderHome,
    undo: undoLastAction,
    redo: redoLastAction,
    getUndoCount: () => undoStack.length,
    getRedoCount: () => redoStack.length,
    setLightMood: mood => {
      const room = getRoom();
      pushUndo(`切换灯光「${LIGHT_MOODS[mood]?.label || mood}」`);
      room.bg.lightMood = mood;
      applyLightingMood(mood);
      syncHome();
    },
    addQuickFurniture,
    refreshGrowth: () => rebuildScene(true),
    createAiItem,
    createAiScene: prompt => {
      const p = String(prompt || '');
      const room = getRoom();
      const arch = /海|泳池|玻璃|海景|沙滩/.test(p) ? 'bay_sea' : (/木|阁楼|森林|雪|山|壁炉/.test(p) ? 'attic_cabin' : (/复式|现代|loft|极简/i.test(p) ? 'loft_duplex' : 'courtyard_villa'));
      pushUndo(`AI切换场景「${p.slice(0, 10) || ARCH_NAMES[arch]}」`);
      room.bg.archType = arch;
      room.bg.blueprint = null;
      syncHome(); rebuildScene(true); applyViewPreset(false); renderHome();
    },
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => `3D 别墅「${getRoom().name}」（${ARCH_NAMES[getRoom().bg?.archType] || '庭院别墅'}）`,
    // 仅供自动化测试查看相机角度与状态
    _debugSetCam: (theta, phi, radius) => { gfx.theta = theta; gfx.phi = phi; gfx.radius = radius; updateCameraPosition(); },
    _debugApplyBlueprint: bp => {
      const room = getRoom();
      pushUndo(`拍照建3D房「${bp.name || '新小屋'}」`);
      room.name = bp.name || room.name;
      room.bg.archType = 'photo_blueprint';
      room.bg.blueprint = bp;
      rebuildScene(true); applyViewPreset(false); renderHome();
    },
  };
})();

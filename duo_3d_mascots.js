(() => {
  'use strict';

  // ==================== 🐧🐑 治愈Q萌软糯风 3D 企鹅 & 3D 小羊工厂（参考图2画风 + 成长升级系统） ====================
  // 成长等级：从小奶团一步步长大，并解锁小皇冠、天使小光环、梦幻翅膀！
  const GROWTH_LEVELS = [
    { lv: 1, name: '小奶团',   need: 0,   scale: 0.68, badge: '🍼 Lv.1 小奶团' },
    { lv: 2, name: '软萌幼崽', need: 15,  scale: 0.80, badge: '🌱 Lv.2 软萌幼崽' },
    { lv: 3, name: '元气宝宝', need: 40,  scale: 0.92, badge: '🌸 Lv.3 元气宝宝' },
    { lv: 4, name: '闪耀星辰', need: 80,  scale: 1.04, badge: '👑 Lv.4 闪耀星辰' },
    { lv: 5, name: '永恒守护', need: 140, scale: 1.16, badge: '✨ Lv.5 永恒守护' },
  ];

  function getGrowthInfo(totalHearts = 0) {
    const pts = Math.max(0, Number(totalHearts) || 0);
    let cur = GROWTH_LEVELS[0];
    for (const lv of GROWTH_LEVELS) if (pts >= lv.need) cur = lv;
    const next = GROWTH_LEVELS.find(x => x.lv === cur.lv + 1) || null;
    return { cur, next, pts };
  }

  // 生成彩虹渐变小心心发卡纹理（图2标志性萌点！）
  function makeRainbowHeartMat() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, '#7dd3fc'); g.addColorStop(0.5, '#c4b5fd'); g.addColorStop(1, '#f9a8d4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 0.28, metalness: 0.08 });
  }

  // 高光亮晶晶豆豆眼（带大白点高光，图2水汪汪无辜大眼效果）
  function addSparkleEye(parent, x, y, z) {
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b1d24, roughness: 0.12, metalness: 0.1 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), eyeMat);
    eye.scale.set(0.92, 1.15, 0.72);
    eye.position.set(x, y, z);
    parent.add(eye);
    const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), glintMat);
    g1.position.set(x - 0.02, y + 0.035, z + 0.052); parent.add(g1);
    const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glintMat);
    g2.position.set(x + 0.022, y - 0.025, z + 0.052); parent.add(g2);
  }

  // 成长配饰（Lv.4 戴金色小皇冠，Lv.5 增加梦幻漂浮星光光环）
  function addGrowthAccessories(group, lv, topY) {
    if (lv >= 4) {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.55, emissive: 0x78350f, emissiveIntensity: 0.2 });
      const crown = new THREE.Group();
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.14, 16), goldMat);
      crown.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 8), goldMat);
        spike.position.set(Math.cos(a) * 0.18, 0.13, Math.sin(a) * 0.18);
        crown.add(spike);
      }
      crown.position.set(0, topY + 0.12, 0.06);
      group.add(crown);
    }
    if (lv >= 5) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.032, 12, 32),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, topY + 0.42, 0.02);
      halo.userData.isHalo = true;
      group.add(halo);
    }
  }

  // ==================== 🐑 图 2 同款超软糯治愈 3D 小羊 ====================
  function buildChibi3DSheep(growthLv = 1) {
    const g = new THREE.Group();
    const matCloud = new THREE.MeshStandardMaterial({ color: 0xfffdfb, roughness: 0.82 });
    const matFace = new THREE.MeshStandardMaterial({ color: 0xfff5ee, roughness: 0.62 });
    const matBlush = new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.7, transparent: true, opacity: 0.78 });
    const matMouth = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 });
    const matHeartClip = makeRainbowHeartMat();

    // 圆滚滚软萌小短身 + 小脚丫（图2 Q版二头身比例）
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 18), matCloud);
    body.scale.set(1.06, 0.96, 0.92); body.position.set(0, 0.56, 0); body.castShadow = true; g.add(body);
    [[-0.22, 0.14, 0.06], [0.22, 0.14, 0.06]].forEach(([x, y, z]) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), matCloud);
      foot.scale.set(1.0, 0.85, 1.15); foot.position.set(x, y, z); foot.castShadow = true; g.add(foot);
    });

    // 两只圆润软萌小短手在胸前合掌卖萌（图2招牌动作！）
    [-1, 1].forEach(s => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), matCloud);
      paw.scale.set(0.85, 1.25, 0.85);
      paw.position.set(s * 0.15, 0.68, 0.44);
      paw.rotation.z = -s * 0.22;
      paw.castShadow = true;
      g.add(paw);
    });

    // 超大蓬松云朵大头 + 垂垂大毛绒耳朵（图2可爱比例）
    const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.60, 24, 20), matFace);
    headBase.scale.set(1.12, 0.96, 0.95); headBase.position.set(0, 1.32, 0.04); headBase.castShadow = true; g.add(headBase);

    // 环绕头顶与两侧的蓬松羊毛云朵球
    const puffs = [
      [0, 1.84, 0.02, 0.34], [-0.36, 1.76, 0.0, 0.30], [0.36, 1.76, 0.0, 0.30],
      [-0.64, 1.26, 0.0, 0.34], [0.64, 1.26, 0.0, 0.34],
      [-0.78, 1.10, 0.04, 0.25], [0.78, 1.10, 0.04, 0.25],
      [0, 1.46, -0.40, 0.44], [-0.42, 1.42, -0.34, 0.34], [0.42, 1.42, -0.34, 0.34],
    ];
    puffs.forEach(([x, y, z, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), matCloud);
      p.position.set(x, y, z); p.castShadow = true; g.add(p);
    });

    // 头顶左上角：图2同款「彩虹渐变小心心发卡」
    const clip = new THREE.Group();
    const hL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matHeartClip);
    const hR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matHeartClip);
    const hB = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.22, 12), matHeartClip);
    hL.position.set(-0.07, 0.05, 0); hR.position.set(0.07, 0.05, 0);
    hB.rotation.z = Math.PI; hB.position.set(0, -0.08, 0);
    clip.add(hL, hR, hB);
    clip.position.set(-0.46, 1.86, 0.26);
    clip.rotation.z = 0.35;
    g.add(clip);

    // 亮晶晶大眼 + 粉嫩腮红 + 开心小嘴
    addSparkleEye(g, -0.20, 1.32, 0.56);
    addSparkleEye(g, 0.20, 1.32, 0.56);
    [-0.36, 0.36].forEach(x => {
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), matBlush);
      bl.scale.set(1.3, 0.72, 0.35); bl.position.set(x, 1.18, 0.52); g.add(bl);
    });
    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), matMouth);
    smile.scale.set(1.0, 0.78, 0.5); smile.position.set(0, 1.17, 0.58); g.add(smile);

    addGrowthAccessories(g, growthLv, 2.08);
    return g;
  }

  // ==================== 🐧 同画风超软糯治愈 3D 企鹅 ====================
  function buildChibi3DPenguin(growthLv = 1) {
    const g = new THREE.Group();
    const matBlue = new THREE.MeshStandardMaterial({ color: 0x4b74a8, roughness: 0.42 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xfffefb, roughness: 0.55 });
    const matOrange = new THREE.MeshStandardMaterial({ color: 0xfba34c, roughness: 0.38 });
    const matBlush = new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.7, transparent: true, opacity: 0.8 });
    const matBow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32 });

    // 圆润 Q 萌大头企鹅身材
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 20), matBlue);
    body.scale.set(1.04, 1.08, 0.94); body.position.set(0, 0.68, 0); body.castShadow = true; g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 18), matWhite);
    belly.scale.set(0.96, 1.0, 0.65); belly.position.set(0, 0.64, 0.28); g.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 20), matBlue);
    head.scale.set(1.08, 0.96, 0.98); head.position.set(0, 1.44, 0); head.castShadow = true; g.add(head);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.47, 20, 18), matWhite);
    face.scale.set(1.06, 0.86, 0.65); face.position.set(0, 1.38, 0.24); g.add(face);

    // 呆毛两根小绒毛
    [-0.06, 0.06].forEach((x, idx) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 10), matBlue);
      tuft.position.set(x, 2.02, 0.02); tuft.rotation.z = idx === 0 ? 0.28 : -0.28; g.add(tuft);
    });

    addSparkleEye(g, -0.20, 1.44, 0.54);
    addSparkleEye(g, 0.20, 1.44, 0.54);
    [-0.36, 0.36].forEach(x => {
      const bl = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), matBlush);
      bl.scale.set(1.25, 0.68, 0.35); bl.position.set(x, 1.30, 0.50); g.add(bl);
    });

    const beak = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), matOrange);
    beak.scale.set(1.25, 0.72, 1.15); beak.position.set(0, 1.31, 0.57); g.add(beak);

    [-1, 1].forEach(s => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), matBlue);
      wing.scale.set(0.65, 1.75, 0.88); wing.position.set(s * 0.58, 0.78, 0.06); wing.rotation.z = s * 0.36; wing.castShadow = true; g.add(wing);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), matOrange);
      foot.scale.set(1.05, 0.45, 1.35); foot.position.set(s * 0.23, 0.08, 0.14); foot.castShadow = true; g.add(foot);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), matBow);
      bow.scale.set(1.3, 0.85, 0.55); bow.position.set(s * 0.09, 1.02, 0.50); g.add(bow);
    });

    addGrowthAccessories(g, growthLv, 2.02);
    return g;
  }

  // ==================== 首页迷你 3D 双角色舞台（支持呼吸、点一下开心蹦跳、随成长等级变大！） ====================
  const miniStages = new Map(); // hostId -> { renderer, scene, camera, mesh, kind, lv, hopVel, hopY, sig }

  function mountMini3D(hostId, kind, growthLv, growthScale) {
    const host = document.getElementById(hostId);
    if (!host || !window.THREE) return false;
    const sig = `m3d_${kind}_${growthLv}_${growthScale}`;
    const existing = miniStages.get(hostId);
    if (existing && existing.sig === sig && host.contains(existing.renderer.domElement)) {
      return true;
    }

    if (existing) {
      try { existing.renderer.dispose(); } catch {}
      miniStages.delete(hostId);
    }

    const size = 114;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    host.dataset.avatarKey = sig;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 1.45, 5.2);
    camera.lookAt(0, 1.02, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xffd6e7, 1.15));
    const key = new THREE.DirectionalLight(0xfff8f0, 0.72);
    key.position.set(2.5, 4.5, 4);
    scene.add(key);

    const pivot = new THREE.Group();
    const charMesh = kind === 'sheep' ? buildChibi3DSheep(growthLv) : buildChibi3DPenguin(growthLv);
    // 按成长等级从小奶团逐步长大！
    charMesh.scale.set(growthScale, growthScale, growthScale);
    pivot.add(charMesh);
    scene.add(pivot);

    const entry = { renderer, scene, camera, pivot, charMesh, kind, lv: growthLv, sig, hopT: 0, spinT: 0 };
    miniStages.set(hostId, entry);

    // 点一下 3D 萌宠开心蹦跳转一圈！
    renderer.domElement.style.cursor = 'pointer';
    renderer.domElement.addEventListener('click', () => {
      entry.hopT = 1.0;
      entry.spinT = 1.0;
    });

    ensureMiniLoop();
    return true;
  }

  let miniLoopRunning = false;
  function ensureMiniLoop() {
    if (miniLoopRunning) return;
    miniLoopRunning = true;
    const clock = new THREE.Clock();
    const tick = () => {
      requestAnimationFrame(tick);
      // P2-7 省电优化：页面隐藏或切离「💕 我们」首页时暂停首页 3D 头像渲染，避免 GPU 空转耗电
      const coupleActive = document.getElementById('viewCouple')?.classList.contains('active');
      if (document.hidden || !coupleActive) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();
      miniStages.forEach((st, hostId) => {
        const host = document.getElementById(hostId);
        if (!host || !host.contains(st.renderer.domElement)) return;
        let hopY = 0;
        if (st.hopT > 0) {
          st.hopT = Math.max(0, st.hopT - dt * 2.2);
          hopY = Math.sin(st.hopT * Math.PI) * 0.45;
        }
        if (st.spinT > 0) {
          st.spinT = Math.max(0, st.spinT - dt * 1.8);
          st.pivot.rotation.y = (1 - st.spinT) * Math.PI * 2;
        } else {
          st.pivot.rotation.y = Math.sin(t * 1.3 + (st.kind === 'sheep' ? 1.4 : 0)) * 0.24;
        }
        st.pivot.position.y = Math.sin(t * 2.2 + (st.kind === 'sheep' ? 1.0 : 0)) * 0.055 + hopY;
        st.renderer.render(st.scene, st.camera);
      });
    };
    tick();
  }

  function bounceAllMinis() {
    miniStages.forEach(st => { st.hopT = 1.0; st.spinT = 1.0; });
  }

  window.Bunny3DMascot = {
    GROWTH_LEVELS,
    getGrowthInfo,
    buildChibi3DSheep,
    buildChibi3DPenguin,
    mountMini3D,
    bounceAllMinis,
  };
})();

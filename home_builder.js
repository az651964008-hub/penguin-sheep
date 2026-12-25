(() => {
  'use strict';

  // ==================== 🏠 企鹅与小羊 · 自由造梦小屋（零心动币 / 零固定商城 / 全开放想象） ====================
  const LS_HOME = 'penguin_sheep_freehome_v5';
  const LS_HOME_AI_QUOTA = 'penguin_sheep_home_ai_quota_v1';
  const HOME_AI_DAILY_LIMIT = 10;

  const PENGUIN_SVG = `<svg viewBox="0 0 80 90" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="32" cy="80" rx="9" ry="5" fill="#fb923c" stroke="#ea580c" stroke-width="1.8"/>
    <ellipse cx="48" cy="80" rx="9" ry="5" fill="#fb923c" stroke="#ea580c" stroke-width="1.8"/>
    <ellipse cx="14" cy="54" rx="7" ry="17" transform="rotate(16 14 54)" fill="#3b5b8a" stroke="#1e3a5f" stroke-width="2"/>
    <ellipse cx="66" cy="54" rx="7" ry="17" transform="rotate(-16 66 54)" fill="#3b5b8a" stroke="#1e3a5f" stroke-width="2"/>
    <ellipse cx="40" cy="48" rx="26" ry="32" fill="#3b5b8a" stroke="#1e3a5f" stroke-width="2.2"/>
    <ellipse cx="40" cy="54" rx="18" ry="23" fill="#ffffff"/>
    <circle cx="32" cy="36" r="3.4" fill="#1e293b"/><circle cx="48" cy="36" r="3.4" fill="#1e293b"/>
    <circle cx="31" cy="35" r="1.1" fill="#fff"/><circle cx="47" cy="35" r="1.1" fill="#fff"/>
    <ellipse cx="25" cy="42" rx="4.5" ry="2.5" fill="#fda4af" opacity="0.7"/>
    <ellipse cx="55" cy="42" rx="4.5" ry="2.5" fill="#fda4af" opacity="0.7"/>
    <path d="M35 42 Q40 38 45 42 Q40 49 35 42 Z" fill="#fb923c" stroke="#ea580c" stroke-width="1.4"/>
    <path d="M40 56 L33 52 L33 60 Z M40 56 L47 52 L47 60 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.2"/>
  </svg>`;

  const SHEEP_SVG = `<svg viewBox="0 0 80 90" xmlns="http://www.w3.org/2000/svg">
    <rect x="28" y="72" width="7" height="11" rx="3.5" fill="#d6a58d" stroke="#a67761" stroke-width="1.8"/>
    <rect x="45" y="72" width="7" height="11" rx="3.5" fill="#d6a58d" stroke="#a67761" stroke-width="1.8"/>
    <g fill="#fffdf9" stroke="#d8a2b9" stroke-width="2">
      <circle cx="24" cy="58" r="13"/><circle cx="56" cy="58" r="13"/>
      <circle cx="32" cy="68" r="12"/><circle cx="48" cy="68" r="12"/>
      <circle cx="40" cy="56" r="17"/>
    </g>
    <ellipse cx="16" cy="37" rx="9" ry="5" transform="rotate(-20 16 37)" fill="#ffe4d6" stroke="#c98c7a" stroke-width="1.8"/>
    <ellipse cx="64" cy="37" rx="9" ry="5" transform="rotate(20 64 37)" fill="#ffe4d6" stroke="#c98c7a" stroke-width="1.8"/>
    <ellipse cx="40" cy="42" rx="21" ry="18" fill="#fff2e8" stroke="#c98c7a" stroke-width="2"/>
    <g fill="#ffffff" stroke="#d8a2b9" stroke-width="1.8">
      <circle cx="28" cy="25" r="8"/><circle cx="38" cy="22" r="9"/><circle cx="49" cy="24" r="8"/>
    </g>
    <path d="M51 19 Q58 13 62 19 Q58 25 51 19 Z M51 19 Q44 13 40 19 Q44 25 51 19 Z" fill="#ff6b9d" stroke="#db2777" stroke-width="1.2"/>
    <circle cx="32" cy="40" r="3" fill="#4a3742"/><circle cx="48" cy="40" r="3" fill="#4a3742"/>
    <ellipse cx="26" cy="45" rx="4.2" ry="2.4" fill="#ff8fb8" opacity="0.65"/>
    <ellipse cx="54" cy="45" rx="4.2" ry="2.4" fill="#ff8fb8" opacity="0.65"/>
    <path d="M36 47 Q38 50 40 47 Q42 50 44 47" fill="none" stroke="#855a67" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;

  function makeDefaultRoom(name = '我们的小屋', id = 'rm_main') {
    return {
      id,
      name,
      bg: { type: 'default', wall: '#fff6f0', floor: '#f2decb', showWindow: true, svg: '', photo: '' },
      items: [
        { id: 'it_penguin', kind: 'duo_penguin', name: '小企鹅', x: 38, y: 74, scale: 1, rot: 0, z: 2, note: '拖我到屋里任何角落，或者用下面工具自由创造我们的小家吧 🐧', by: '系统' },
        { id: 'it_sheep', kind: 'duo_sheep', name: '小绵羊', x: 62, y: 74, scale: 1, rot: 0, z: 2, note: '点击任意摆件都能写下我们的共同心愿哦 🐑💕', by: '系统' },
      ],
      updatedAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(LS_HOME);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rooms) && parsed.rooms.length) return parsed;
      }
    } catch {}
    return {
      activeRoomId: 'rm_main',
      rooms: [makeDefaultRoom('我们的自由小屋', 'rm_main')],
      logs: [{ id: 'lg_init', text: '✨ 欢迎来到完全自由的造梦小屋！万物可拖、可画、可拍照、可 AI 无限造物~', ts: Date.now() }],
      updatedAt: Date.now(),
    };
  }

  let st = loadState();
  let selectedId = null;
  let activeTool = 'ai'; // ai | text | photo | scene
  let isGenerating = false;

  // 涂鸦画板内部状态
  const doodle = {
    drawing: false,
    color: '#db2777',
    size: 6,
    eraser: false,
    strokes: [], // Array of ImageData for undo
  };

  const $ = id => document.getElementById(id);
  const save = () => {
    st.updatedAt = Date.now();
    try { localStorage.setItem(LS_HOME, JSON.stringify(st)); } catch {}
  };
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const bridge = () => window.BunnyBridge || null;
  const uid = (p = 'it_') => p + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function loadAiQuota() {
    const today = todayStr();
    try {
      const q = JSON.parse(localStorage.getItem(LS_HOME_AI_QUOTA) || '{}');
      if (q && q.date === today) return { date: today, count: Number(q.count) || 0 };
    } catch {}
    return { date: today, count: 0 };
  }
  function saveAiQuota(q) {
    try { localStorage.setItem(LS_HOME_AI_QUOTA, JSON.stringify(q)); } catch {}
  }
  function getHomeAiRemaining() {
    const q = loadAiQuota();
    return Math.max(0, HOME_AI_DAILY_LIMIT - q.count);
  }
  function consumeHomeAiQuota() {
    const q = loadAiQuota();
    if (q.count >= HOME_AI_DAILY_LIMIT) return false;
    q.count++;
    saveAiQuota(q);
    renderAiQuotaBadge();
    return true;
  }
  function refundHomeAiQuota() {
    const q = loadAiQuota();
    if (q.count > 0) { q.count--; saveAiQuota(q); }
    renderAiQuotaBadge();
  }
  function renderAiQuotaBadge() {
    const rem = getHomeAiRemaining();
    if ($('homeAiQuotaBadge')) $('homeAiQuotaBadge').textContent = `今日剩余 ${rem}/${HOME_AI_DAILY_LIMIT} 次`;
    if ($('btnHomeAiTab')) $('btnHomeAiTab').textContent = `✨ AI造物(${rem})`;
  }

  function getRoom() {
    return st.rooms.find(r => r.id === st.activeRoomId) || st.rooms[0];
  }

  function addLog(text) {
    st.logs.unshift({ id: uid('lg_'), text, ts: Date.now() });
    st.logs = st.logs.slice(0, 20);
  }

  function syncHome() {
    const r = getRoom();
    if (r) r.updatedAt = Date.now();
    save();
    if (bridge()) bridge().publish('home_free_sync', { snapshot: st });
  }

  // ==================== 安全清洗 AI 生成的 SVG ====================
  function sanitizeSvg(raw, fallbackViewBox = '0 0 120 120') {
    if (!raw) return '';
    const m = raw.match(/<svg[\s\S]*?<\/svg>/i);
    if (!m) return '';
    let svg = m[0];
    // 剔除任何潜在脚本、事件处理器与外部嵌入标签
    svg = svg
      .replace(/<\s*(script|foreignObject|iframe|object|embed|link|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|foreignObject|iframe|object|embed|link)[^>]*\/?>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/xlink:href\s*=\s*["']https?:[^"']*["']/gi, '')
      .replace(/href\s*=\s*["']https?:[^"']*["']/gi, '');
    if (!/viewBox=/i.test(svg)) {
      svg = svg.replace(/<svg/i, `<svg viewBox="${fallbackViewBox}"`);
    }
    return svg;
  }

  // ==================== 宏伟双层挑高落地窗梦想小屋底图（480x360 宽景大画幅） ====================
  function buildDefaultRoomBgSvg(bg) {
    const wall = bg.wall || '#fff7f2';
    const floor = bg.floor || '#ebd5be';
    const b = bridge();
    const wb = b ? b.getWeatherBrief() : { isDay: 1, isRain: false, sunsetHigh: false };
    const isNight = wb.isDay === 0;
    const isRain = !!wb.isRain;

    let skyTop = '#38bdf8', skyMid = '#93c5fd', skyBot = '#fef3c7';
    let skyDeco = '<circle cx="332" cy="76" r="18" fill="#fef08a"/><circle cx="332" cy="76" r="32" fill="#fde047" opacity="0.22"/><path d="M126 98 Q144 82 168 88 Q182 76 202 90 Q218 92 214 104 L126 104 Z" fill="#fff" opacity="0.72"/>';
    let mountainCol = '#93c5fd', seaCol = '#60a5fa', lightTint = 'rgba(254,240,138,0.22)';

    if (isNight) {
      skyTop = '#0f172a'; skyMid = '#1e1b4b'; skyBot = '#4c1d95';
      skyDeco = '<circle cx="338" cy="74" r="14" fill="#fef9c3"/><circle cx="132" cy="64" r="1.8" fill="#fff"/><circle cx="174" cy="48" r="2.2" fill="#fde047"/><circle cx="216" cy="76" r="1.5" fill="#fff"/><circle cx="268" cy="54" r="1.9" fill="#fff"/><circle cx="302" cy="96" r="1.4" fill="#fff"/><circle cx="152" cy="112" r="1.5" fill="#c4b5fd"/>';
      mountainCol = '#312e81'; seaCol = '#1e3a8a'; lightTint = 'rgba(196,181,253,0.16)';
    } else if (wb.sunsetHigh) {
      skyTop = '#e11d48'; skyMid = '#fb7185'; skyBot = '#fde68a';
      skyDeco = '<circle cx="240" cy="156" r="28" fill="#fef08a" opacity="0.92"/><ellipse cx="164" cy="94" rx="44" ry="9" fill="#fda4af" opacity="0.55"/><ellipse cx="316" cy="108" rx="48" ry="10" fill="#fed7aa" opacity="0.55"/>';
      mountainCol = '#9d174d'; seaCol = '#f43f5e'; lightTint = 'rgba(251,146,60,0.24)';
    } else if (isRain) {
      skyTop = '#475569'; skyMid = '#94a3b8'; skyBot = '#cbd5e1';
      skyDeco = '<path d="M135 72 L127 98 M178 60 L170 86 M226 84 L218 110 M276 66 L268 92 M328 78 L320 104" stroke="#bae6fd" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>';
      mountainCol = '#64748b'; seaCol = '#94a3b8'; lightTint = 'rgba(186,230,253,0.16)';
    }

    const windowMarkup = bg.showWindow !== false ? `
      <!-- 宏伟挑高拱形落地全景窗 -->
      <path d="M96 226 L96 92 A144 68 0 0 1 384 92 L384 226 Z" fill="url(#grandSky)" stroke="#ffffff" stroke-width="6"/>
      ${skyDeco}
      <!-- 远山与海平面景观 -->
      <path d="M99 194 Q158 148 228 182 Q298 142 381 188 L381 223 L99 223 Z" fill="${mountainCol}" opacity="0.45"/>
      <rect x="99" y="196" width="282" height="27" fill="${seaCol}" opacity="0.42"/>
      <!-- 宏伟落地窗格线条 -->
      <line x1="192" y1="30" x2="192" y2="226" stroke="rgba(255,255,255,0.72)" stroke-width="3.5"/>
      <line x1="288" y1="30" x2="288" y2="226" stroke="rgba(255,255,255,0.72)" stroke-width="3.5"/>
      <line x1="96" y1="126" x2="384" y2="126" stroke="rgba(255,255,255,0.62)" stroke-width="3"/>
      <line x1="96" y1="184" x2="384" y2="184" stroke="rgba(255,255,255,0.55)" stroke-width="2.5"/>
      <!-- 地板阳光/星光倒影 -->
      <polygon points="104,228 376,228 424,360 56,360" fill="${lightTint}"/>
    ` : '';

    return `
      <svg class="free-bg-svg" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grandSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${skyTop}"/><stop offset="56%" stop-color="${skyMid}"/><stop offset="100%" stop-color="${skyBot}"/>
          </linearGradient>
          <linearGradient id="grandWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${esc(wall)}"/><stop offset="100%" stop-color="${esc(wall)}" stop-opacity="0.92"/>
          </linearGradient>
          <radialGradient id="chandelierGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.65"/><stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <!-- 挑高建筑墙面 + 左右立柱透视 -->
        <rect x="0" y="0" width="480" height="232" fill="url(#grandWallGrad)"/>
        <polygon points="0,0 52,22 52,232 0,256" fill="rgba(148,116,96,0.09)"/>
        <polygon points="480,0 428,22 428,232 480,256" fill="rgba(148,116,96,0.09)"/>
        <!-- 屋顶木梁 -->
        <rect x="0" y="0" width="480" height="14" fill="rgba(180,138,108,0.22)"/>

        <!-- 宽阔木地板 + 踢脚线 + 透视拼接纹 -->
        <rect x="0" y="232" width="480" height="128" fill="${esc(floor)}"/>
        <rect x="0" y="226" width="480" height="8" fill="#ffffff" opacity="0.82"/>
        <line x1="0" y1="234" x2="480" y2="234" stroke="rgba(120,88,64,0.25)" stroke-width="2"/>
        <g stroke="rgba(120,88,64,0.12)" stroke-width="1.4">
          <line x1="120" y1="234" x2="40" y2="360"/><line x1="200" y1="234" x2="164" y2="360"/>
          <line x1="280" y1="234" x2="316" y2="360"/><line x1="360" y1="234" x2="440" y2="360"/>
          <line x1="0" y1="274" x2="480" y2="274"/><line x1="0" y1="316" x2="480" y2="316"/>
        </g>

        ${windowMarkup}

        <!-- 顶部暖光水晶吊灯 -->
        <circle cx="240" cy="48" r="42" fill="url(#chandelierGlow)"/>
        <line x1="240" y1="0" x2="240" y2="36" stroke="#b48a6c" stroke-width="2.2"/>
        <path d="M222 40 Q240 28 258 40 Z" fill="#fef3c7" stroke="#d97706" stroke-width="1.6"/>
        <circle cx="240" cy="44" r="5" fill="#fde047"/>
      </svg>
    `;
  }

  // ==================== 调用 DeepSeek 实时生成摆件 / 场景 ====================
  async function callDeepSeekSvg(systemPrompt, userPrompt) {
    const cfg = window.BunnyAI?.getApiConfig ? window.BunnyAI.getApiConfig() : { apiKey: '', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat', proxyUrl: 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat' };
    const payload = {
      model: cfg.model || 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 1800,
    };

    let res;
    if (cfg.apiKey) {
      const endpoint = (cfg.baseUrl || 'https://api.deepseek.com').replace(/\/+$/, '') + '/chat/completions';
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.apiKey },
        body: JSON.stringify(payload),
      });
    } else {
      res = await fetch(cfg.proxyUrl || 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error?.message || json?.error || `AI 暂不可用 (${res.status})`);
    return json?.choices?.[0]?.message?.content || '';
  }

  async function createAiItem(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) {
      bridge()?.toast(`✨ 小屋 AI 造物今日 ${HOME_AI_DAILY_LIMIT} 次额度已用完，明天 0 点自动刷新（涂鸦/照片/文字不限次哦~）`);
      return;
    }
    isGenerating = true;
    setAiBusyUI(true, `✨ 正在凭空造出「${prompt}」...`);

    const sys = [
      '你是治愈系扁平矢量插画师。用户会给你一个想放进情侣小屋里的物品描述。',
      '请直接输出一段精美的透明背景独立 SVG 代码，不要输出任何解释或 Markdown 之外的废话。',
      '严格要求：',
      '1. 根节点为 <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">，不要加背景矩形。',
      '2. 造型可爱圆润、配色柔和高级、轮廓清晰、细节丰富（使用 path/circle/ellipse/rect/polygon/linearGradient，最多 28 个图元）。',
      '3. 禁止 <script>、事件属性、外链图片或 <foreignObject>。',
    ].join('\n');

    try {
      const raw = await callDeepSeekSvg(sys, `画出这个放进情侣小屋的摆件：${prompt}`);
      const svg = sanitizeSvg(raw, '0 0 120 120');
      if (!svg) throw new Error('AI 未返回有效图形，请换个描述再试一次');

      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      const item = {
        id: uid('ai_'),
        kind: 'ai_svg',
        name: prompt.slice(0, 18),
        svg,
        x: 30 + Math.round(Math.random() * 40),
        y: 35 + Math.round(Math.random() * 35),
        scale: 1,
        rot: 0,
        z: getMaxZ(room) + 1,
        note: `由 ${who} 发挥想象创造的「${prompt}」✨`,
        by: who,
      };
      room.items.push(item);
      selectedId = item.id;
      addLog(`✨ ${who} 用想象力在「${room.name}」造出了【${item.name}】`);
      syncHome();
      renderHome();
      if (bridge()) {
        bridge().hearts(10, ['✨', '🎨', '🏠', '💕']);
        bridge().toast(`✨ 「${item.name}」已掉进小屋，快拖到喜欢的位置吧！`);
      }
    } catch (err) {
      refundHomeAiQuota();
      if (bridge()) bridge().toast('⚠️ AI 造物失败（已退还本次额度）：' + err.message);
    } finally {
      isGenerating = false;
      setAiBusyUI(false);
    }
  }

  async function createAiScene(promptText) {
    const prompt = String(promptText || '').trim();
    if (!prompt || isGenerating) return;
    if (!consumeHomeAiQuota()) {
      bridge()?.toast(`🌌 小屋 AI 造物/换场景今日共限 ${HOME_AI_DAILY_LIMIT} 次，明天 0 点自动刷新~`);
      return;
    }
    isGenerating = true;
    setAiBusyUI(true, `🌌 正在重塑房间场景「${prompt}」...`);

    const sys = [
      '你是治愈系2.5D室内场景插画师。用户会描述一个情侣梦想小屋的场景氛围（如雨夜阁楼、雪山玻璃房、海边木屋、宇宙舱）。',
      '请直接输出一段填满画布的 SVG 背景代码，不要任何多余文字。',
      '严格要求：',
      '1. 根节点 <svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">。',
      '2. 画出有层次感的墙面、地板/甲板、窗户/风景与柔和光影，中间留出足够空间方便用户自由摆放家具和人物。',
      '3. 配色温馨治愈，图元数量控制在 35 个以内，严禁 <script>、事件属性或外链。',
    ].join('\n');

    try {
      const raw = await callDeepSeekSvg(sys, `画出这个梦想小屋的室内背景场景：${prompt}`);
      const svg = sanitizeSvg(raw, '0 0 360 240');
      if (!svg) throw new Error('场景生成未返回有效图形，请重试');

      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      room.bg = { ...room.bg, type: 'ai_svg', svg, sceneDesc: prompt.slice(0, 24) };
      addLog(`🌌 ${who} 把「${room.name}」变成了【${prompt.slice(0, 20)}】`);
      syncHome();
      renderHome();
      if (bridge()) {
        bridge().hearts(12, ['🌌', '🏠', '✨', '💕']);
        bridge().toast(`🌌 场景已切换为「${prompt.slice(0, 16)}」并同步给 TA！`);
      }
    } catch (err) {
      refundHomeAiQuota();
      if (bridge()) bridge().toast('⚠️ 场景生成失败（已退还本次额度）：' + err.message);
    } finally {
      isGenerating = false;
      setAiBusyUI(false);
    }
  }

  function setAiBusyUI(busy, tip = '') {
    const btn1 = $('btnHomeAiMakeItem'), btn2 = $('btnHomeAiMakeScene'), status = $('homeAiStatus');
    if (btn1) btn1.disabled = busy;
    if (btn2) btn2.disabled = busy;
    if (status) {
      status.style.display = busy ? 'block' : 'none';
      status.textContent = tip;
    }
  }

  // ==================== 添加文字牌 / Emoji / 照片 / 涂鸦 ====================
  function getMaxZ(room) {
    return room.items.reduce((m, it) => Math.max(m, it.z || 1), 1);
  }

  function addTextOrEmojiItem(rawText, style = 'neon') {
    const text = String(rawText || '').trim();
    if (!text) return;
    const room = getRoom();
    const who = bridge() ? bridge().getMyName() : '小企鹅';
    const isPureEmoji = style === 'emoji';
    const item = {
      id: uid('tx_'),
      kind: isPureEmoji ? 'emoji' : 'text',
      name: text.slice(0, 16),
      text: text.slice(0, 28),
      textStyle: style,
      x: 50,
      y: 36,
      scale: 1,
      rot: 0,
      z: getMaxZ(room) + 1,
      note: '',
      by: who,
    };
    room.items.push(item);
    selectedId = item.id;
    addLog(`✍️ ${who} 在「${room.name}」贴上了「${item.name}」`);
    syncHome();
    renderHome();
    if (bridge()) bridge().toast(`✨ 已贴进小屋，可以自由拖动和旋转！`);
  }

  function compressImage(file, maxEdge = 320, quality = 0.78) {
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
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  async function addPhotoItem(file, frame = 'polaroid') {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 300, 0.76);
      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      const item = {
        id: uid('ph_'),
        kind: 'photo',
        name: '我们的相框',
        dataUrl,
        frame,
        x: 50,
        y: 44,
        scale: 1,
        rot: (Math.random() * 10 - 5) | 0,
        z: getMaxZ(room) + 1,
        note: '挂在我们小屋里的珍贵照片 💕',
        by: who,
      };
      room.items.push(item);
      selectedId = item.id;
      addLog(`🖼️ ${who} 往「${room.name}」挂上了一张照片摆件`);
      syncHome();
      renderHome();
      if (bridge()) { bridge().hearts(8, ['🖼️', '💕']); bridge().toast('🖼️ 照片已放进小屋，拖动即可摆放！'); }
    } catch {
      if (bridge()) bridge().toast('照片读取失败，请重试');
    }
  }

  async function setPhotoBackground(file) {
    if (!file) return;
    try {
      const photo = await compressImage(file, 720, 0.72);
      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      room.bg = { ...room.bg, type: 'photo', photo };
      addLog(`🌄 ${who} 用一张真实照片装修了「${room.name}」的背景`);
      syncHome();
      renderHome();
      if (bridge()) bridge().toast('🌄 已把这张照片设为房间背景并同步给 TA！');
    } catch {
      if (bridge()) bridge().toast('背景图读取失败');
    }
  }

  // ==================== 随手涂鸦贴纸画板 ====================
  function openDoodleDrawer() {
    $('homeDoodleDrawer')?.classList.add('open');
    const c = $('doodleCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    doodle.strokes = [];
    doodle.eraser = false;
    $('btnDoodleEraser')?.classList.remove('active');
  }

  function initDoodleCanvas() {
    const c = $('doodleCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    let lastPt = null;

    const getPos = e => {
      const rect = c.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (c.width / rect.width),
        y: (e.clientY - rect.top) * (c.height / rect.height),
      };
    };

    c.addEventListener('pointerdown', e => {
      e.preventDefault();
      c.setPointerCapture(e.pointerId);
      doodle.strokes.push(ctx.getImageData(0, 0, c.width, c.height));
      if (doodle.strokes.length > 20) doodle.strokes.shift();
      doodle.drawing = true;
      lastPt = getPos(e);
      ctx.save();
      ctx.globalCompositeOperation = doodle.eraser ? 'destination-out' : 'source-over';
      ctx.fillStyle = doodle.color;
      ctx.beginPath();
      ctx.arc(lastPt.x, lastPt.y, doodle.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    c.addEventListener('pointermove', e => {
      if (!doodle.drawing) return;
      e.preventDefault();
      const pt = getPos(e);
      ctx.save();
      ctx.globalCompositeOperation = doodle.eraser ? 'destination-out' : 'source-over';
      ctx.strokeStyle = doodle.color;
      ctx.lineWidth = doodle.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      lastPt = pt;
    });

    const endDraw = () => { doodle.drawing = false; lastPt = null; };
    c.addEventListener('pointerup', endDraw);
    c.addEventListener('pointercancel', endDraw);

    $('doodleColors')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      $('doodleColors').querySelectorAll('button').forEach(x => x.classList.remove('active'));
      btn.classList.add('active');
      doodle.color = btn.dataset.col;
      doodle.eraser = false;
      $('btnDoodleEraser')?.classList.remove('active');
    }));

    $('doodleSize')?.addEventListener('input', e => { doodle.size = Number(e.target.value) || 6; });
    $('btnDoodleEraser')?.addEventListener('click', () => {
      doodle.eraser = !doodle.eraser;
      $('btnDoodleEraser').classList.toggle('active', doodle.eraser);
    });
    $('btnDoodleUndo')?.addEventListener('click', () => {
      if (doodle.strokes.length) ctx.putImageData(doodle.strokes.pop(), 0, 0);
    });
    $('btnDoodleClear')?.addEventListener('click', () => {
      doodle.strokes.push(ctx.getImageData(0, 0, c.width, c.height));
      ctx.clearRect(0, 0, c.width, c.height);
    });
    $('btnCloseDoodle')?.addEventListener('click', () => $('homeDoodleDrawer')?.classList.remove('open'));
    $('homeDoodleDrawer')?.addEventListener('click', e => { if (e.target === $('homeDoodleDrawer')) $('homeDoodleDrawer').classList.remove('open'); });

    $('btnSaveDoodle')?.addEventListener('click', () => {
      // 裁剪透明边缘，生成紧凑透明贴纸 PNG
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3] > 10) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX) { if (bridge()) bridge().toast('画板还是空的，先随手画一笔吧 🎨'); return; }
      const pad = 8;
      const sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
      const sw = Math.min(c.width - sx, maxX - minX + pad * 2);
      const sh = Math.min(c.height - sy, maxY - minY + pad * 2);
      const scale = Math.min(1, 240 / Math.max(sw, sh));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(sw * scale));
      out.height = Math.max(1, Math.round(sh * scale));
      out.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, out.width, out.height);
      const dataUrl = out.toDataURL('image/png');

      const room = getRoom();
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      const title = ($('inpDoodleName')?.value || '').trim() || '手绘贴纸';
      if ($('inpDoodleName')) $('inpDoodleName').value = '';
      const item = {
        id: uid('dd_'),
        kind: 'doodle',
        name: title.slice(0, 16),
        dataUrl,
        x: 50,
        y: 52,
        scale: 1,
        rot: 0,
        z: getMaxZ(room) + 1,
        note: `${who} 亲手画给我们的「${title}」🎨`,
        by: who,
      };
      room.items.push(item);
      selectedId = item.id;
      addLog(`🎨 ${who} 亲手画了【${item.name}】贴进「${room.name}」`);
      syncHome();
      $('homeDoodleDrawer')?.classList.remove('open');
      renderHome();
      if (bridge()) { bridge().hearts(10, ['🎨', '✨', '💕']); bridge().toast('🎨 手绘贴纸已贴进小屋！'); }
    });
  }

  // ==================== 渲染整个自由小屋画布 & 交互 ====================
  function renderItemContent(it) {
    if (it.kind === 'duo_penguin') return `<div class="fi-svg">${PENGUIN_SVG}</div>`;
    if (it.kind === 'duo_sheep') return `<div class="fi-svg">${SHEEP_SVG}</div>`;
    if (it.kind === 'ai_svg') return `<div class="fi-svg">${it.svg || ''}</div>`;
    if (it.kind === 'doodle') return `<img class="fi-doodle" src="${it.dataUrl}" alt="${esc(it.name)}" draggable="false"/>`;
    if (it.kind === 'photo') {
      const cls = it.frame === 'round' ? 'round' : (it.frame === 'none' ? 'plain' : 'polaroid');
      return `<div class="fi-photo ${cls}"><img src="${it.dataUrl}" alt="${esc(it.name)}" draggable="false"/></div>`;
    }
    if (it.kind === 'emoji') return `<div class="fi-emoji">${esc(it.text)}</div>`;
    return `<div class="fi-sign ${esc(it.textStyle || 'neon')}">${esc(it.text)}</div>`;
  }

  function renderRoomTabs() {
    const host = $('homeRoomTabs');
    if (!host) return;
    const active = getRoom();
    host.innerHTML = st.rooms.map(r => `
      <button type="button" class="room-tab-chip ${r.id === active.id ? 'active' : ''}" data-rid="${r.id}">${esc(r.name)}</button>
    `).join('') + `<button type="button" class="room-tab-chip add" id="btnAddNewRoom">＋ 新房间</button>`;

    host.querySelectorAll('[data-rid]').forEach(btn => btn.addEventListener('click', () => {
      st.activeRoomId = btn.dataset.rid;
      selectedId = null;
      save();
      renderHome();
    }));

    $('btnAddNewRoom')?.addEventListener('click', () => {
      const name = prompt('给新房间起个名字（如：海边露台、秘密树屋、星空书房）：', '秘密露台');
      if (!name || !name.trim()) return;
      const nr = makeDefaultRoom(name.trim().slice(0, 14), uid('rm_'));
      st.rooms.push(nr);
      st.activeRoomId = nr.id;
      selectedId = null;
      const who = bridge() ? bridge().getMyName() : '小企鹅';
      addLog(`🚪 ${who} 开辟了新空间【${nr.name}】`);
      syncHome();
      renderHome();
    });
  }

  function renderStage() {
    const stage = $('homeFreeStage');
    if (!stage) return;
    const room = getRoom();

    let bgHtml = '';
    if (room.bg?.type === 'photo' && room.bg.photo) {
      bgHtml = `<img class="free-bg-photo" src="${room.bg.photo}" alt="房间背景" draggable="false"/>`;
    } else if (room.bg?.type === 'ai_svg' && room.bg.svg) {
      bgHtml = `<div class="free-bg-ai">${room.bg.svg}</div>`;
    } else {
      bgHtml = buildDefaultRoomBgSvg(room.bg || {});
    }

    const sorted = [...room.items].sort((a, b) => (a.z || 1) - (b.z || 1));
    const itemsHtml = sorted.map(it => `
      <div class="free-item ${it.id === selectedId ? 'selected' : ''}" data-iid="${it.id}"
           style="left:${it.x}%;top:${it.y}%;z-index:${it.z || 1};transform:translate(-50%,-50%) scale(${it.scale || 1}) rotate(${it.rot || 0}deg);">
        ${renderItemContent(it)}
        ${it.note ? '<span class="fi-note-dot" title="有共同心愿">💌</span>' : ''}
      </div>
    `).join('');

    stage.innerHTML = `<div class="free-bg-layer">${bgHtml}</div><div class="free-items-layer">${itemsHtml}</div>`;

    // 点击空白处取消选中
    stage.querySelector('.free-bg-layer').addEventListener('pointerdown', () => {
      if (selectedId) {
        selectedId = null;
        renderInspector();
        stage.querySelectorAll('.free-item').forEach(el => el.classList.remove('selected'));
      }
    });

    // 为所有物品绑定统一指针拖拽（PC 鼠标 + 手机手指均丝滑支持）
    stage.querySelectorAll('.free-item').forEach(el => {
      const iid = el.dataset.iid;
      el.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        el.setPointerCapture(e.pointerId);
        selectedId = iid;
        stage.querySelectorAll('.free-item').forEach(n => n.classList.toggle('selected', n.dataset.iid === iid));
        renderInspector();

        const item = room.items.find(x => x.id === iid);
        if (!item) return;
        const rect = stage.getBoundingClientRect();
        const isRotLandscape = !!document.querySelector('.free-home-card.grand-landscape');
        const startX = e.clientX, startY = e.clientY;
        const origX = item.x, origY = item.y;
        let moved = false;

        const onMove = ev => {
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
          let pctDx, pctDy;
          if (isRotLandscape) {
            // 竖屏手机顺时针旋转 90° 进入横屏时：视觉右=+Y(除以rect.height), 视觉下=-X(除以rect.width)
            pctDx = (dy / Math.max(1, rect.height)) * 100;
            pctDy = (-dx / Math.max(1, rect.width)) * 100;
          } else {
            pctDx = (dx / Math.max(1, rect.width)) * 100;
            pctDy = (dy / Math.max(1, rect.height)) * 100;
          }
          item.x = Math.max(4, Math.min(96, +(origX + pctDx).toFixed(1)));
          item.y = Math.max(6, Math.min(94, +(origY + pctDy).toFixed(1)));
          el.style.left = item.x + '%';
          el.style.top = item.y + '%';
        };

        const onUp = () => {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);
          if (moved) {
            syncHome();
          } else if (item.note && bridge()) {
            bridge().toast(`💌 ${item.name}：${item.note}`);
          }
        };

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      });
    });
  }

  function renderInspector() {
    const box = $('homeInspector');
    if (!box) return;
    // 横屏/全屏沉浸模式下不弹出属性面板，防止遮挡大房子画面
    if (document.querySelector('.free-home-card.grand-landscape, .free-home-card.grand-fullscreen')) {
      box.style.display = 'none';
      return;
    }
    const room = getRoom();
    const item = room.items.find(x => x.id === selectedId);
    if (!item) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    if ($('inspItemName')) $('inspItemName').textContent = `${item.name || '小摆件'}${item.by ? ' · ' + item.by : ''}`;
    if ($('inspScale')) $('inspScale').value = Math.round((item.scale || 1) * 100);
    if ($('inspRot')) $('inspRot').value = Math.round(item.rot || 0);
    if ($('inpItemNote')) $('inpItemNote').value = item.note || '';
    if ($('btnInspPhotoFrame')) $('btnInspPhotoFrame').style.display = item.kind === 'photo' ? 'inline-flex' : 'none';
  }

  function renderSceneControls() {
    const room = getRoom();
    if ($('inpWallColor')) $('inpWallColor').value = room.bg?.wall || '#fff6f0';
    if ($('inpFloorColor')) $('inpFloorColor').value = room.bg?.floor || '#f2decb';
    if ($('chkShowWeatherWin')) $('chkShowWeatherWin').checked = room.bg?.showWindow !== false;
    if ($('btnDelRoom')) $('btnDelRoom').style.display = st.rooms.length > 1 ? 'inline-flex' : 'none';
  }

  function renderHome() {
    if (!$('homeFreeStage')) return;
    const room = getRoom();
    if ($('homeTitleText')) $('homeTitleText').textContent = room.name || '我们的自由小屋';
    if ($('homeItemCount')) $('homeItemCount').textContent = `${room.items.length} 件灵感`;
    renderRoomTabs();
    renderStage();
    renderInspector();
    renderSceneControls();
    renderAiQuotaBadge();

    const logHost = $('homeLogList');
    if (logHost) {
      logHost.innerHTML = st.logs.slice(0, 6).map(l =>
        `<div class="poke-item"><span>${esc(l.text)}</span><time>${new Date(l.ts).toTimeString().slice(0, 5)}</time></div>`
      ).join('');
    }
  }

  // ==================== 跨设备实时同步合并 ====================
  function applyRemoteEvent(evt, fromPartner) {
    if (!evt || evt.type !== 'home_free_sync' || !evt.payload?.snapshot) return false;
    const remote = evt.payload.snapshot;
    if (!Array.isArray(remote.rooms) || !remote.rooms.length) return true;

    // 按房间 ID 合并：较新 updatedAt 的房间覆盖旧的，新增的房间自动并入
    const localMap = new Map(st.rooms.map(r => [r.id, r]));
    remote.rooms.forEach(rr => {
      const lr = localMap.get(rr.id);
      if (!lr || (rr.updatedAt || 0) >= (lr.updatedAt || 0)) {
        localMap.set(rr.id, rr);
      }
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
    renderHome();
    if (fromPartner && bridge()) bridge().toast('🏠 TA 刚刚一起装扮了我们的自由小屋！');
    return true;
  }

  // ==================== 事件初始化 ====================
  function initHome() {
    renderHome();
    initDoodleCanvas();

    // 沉浸全屏 & 手机一键横屏大视界
    $('btnHomeFullscreen')?.addEventListener('click', () => {
      const card = document.querySelector('.free-home-card');
      if (!card) return;
      const isAlreadyOpen = card.classList.contains('grand-fullscreen') || card.classList.contains('grand-landscape');
      if (isAlreadyOpen) {
        card.classList.remove('grand-fullscreen', 'grand-landscape');
        document.body.classList.remove('home-immersive-lock');
        $('btnHomeFullscreen').textContent = '📱 横屏大视界';
        renderInspector();
        try { if (document.fullscreenElement) document.exitFullscreen(); } catch {}
      } else {
        selectedId = null;
        const isPortraitPhone = window.innerHeight > window.innerWidth;
        if (isPortraitPhone) card.classList.add('grand-landscape');
        else card.classList.add('grand-fullscreen');
        document.body.classList.add('home-immersive-lock');
        $('btnHomeFullscreen').textContent = '↙ 退出横屏';
        renderInspector();
        document.querySelectorAll('.free-item').forEach(n => n.classList.remove('selected'));
        if (bridge()) bridge().toast(isPortraitPhone ? '📱 已进入沉浸横屏，可直接拖拽欣赏~' : '⛶ 已进入宽景全屏大视界！');
      }
    });

    // 重命名当前房间
    $('btnRenameHome')?.addEventListener('click', () => {
      const room = getRoom();
      const next = prompt('给这个房间起个新名字：', room.name);
      if (next && next.trim()) {
        room.name = next.trim().slice(0, 16);
        syncHome();
        renderHome();
      }
    });

    // 创作工具 Tab 切换（AI造物 / 涂鸦 / 文字贴纸 / 照片 / 空间背景）
    $('homeToolTabs')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      if (tool === 'doodle') {
        openDoodleDrawer();
        return;
      }
      activeTool = tool;
      $('homeToolTabs').querySelectorAll('button').forEach(x => x.classList.toggle('active', x.dataset.tool === tool));
      document.querySelectorAll('.home-tool-pane').forEach(p => p.classList.toggle('active', p.id === 'pane_' + tool));
    }));

    // ✨ AI 造物 & AI 换场景
    $('btnHomeAiMakeItem')?.addEventListener('click', () => {
      const v = $('inpHomeAiPrompt')?.value.trim();
      if (!v) { bridge()?.toast('先写下你想放进小屋的任何东西，例如：发光水母台灯、戴墨镜的柯基~'); return; }
      createAiItem(v);
    });
    $('btnHomeAiMakeScene')?.addEventListener('click', () => {
      const v = $('inpHomeAiPrompt')?.value.trim();
      if (!v) { bridge()?.toast('写下你想去的梦想房间，例如：雨夜温暖阁楼、海边木屋、雪山玻璃房~'); return; }
      createAiScene(v);
    });
    $('inpHomeAiPrompt')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') $('btnHomeAiMakeItem')?.click();
    });
    $('homeAiIdeas')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      if ($('inpHomeAiPrompt')) $('inpHomeAiPrompt').value = btn.dataset.idea;
      if (btn.dataset.mode === 'scene') createAiScene(btn.dataset.idea);
      else createAiItem(btn.dataset.idea);
    }));

    // ✍️ 文字牌 & 任意 Emoji
    $('btnAddHomeText')?.addEventListener('click', () => {
      const t = $('inpHomeText')?.value.trim();
      if (!t) { bridge()?.toast('写一句文字或敲个 Emoji 再贴进去吧~'); return; }
      addTextOrEmojiItem(t, $('selHomeTextStyle')?.value || 'neon');
      $('inpHomeText').value = '';
    });
    $('inpHomeText')?.addEventListener('keydown', e => { if (e.key === 'Enter') $('btnAddHomeText')?.click(); });

    // 📷 照片做成摆件 / 设为房间背景
    $('inpHomePhotoItem')?.addEventListener('change', e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) addPhotoItem(f, $('selPhotoFrame')?.value || 'polaroid');
    });
    $('inpHomeBgPhoto')?.addEventListener('change', e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) setPhotoBackground(f);
    });

    // 🎨 自由换墙面/地板颜色 & 恢复默认房间底图 & 删房间
    const updateColors = () => {
      const room = getRoom();
      room.bg = {
        ...room.bg,
        type: 'default',
        wall: $('inpWallColor')?.value || '#fff6f0',
        floor: $('inpFloorColor')?.value || '#f2decb',
        showWindow: !!$('chkShowWeatherWin')?.checked,
      };
      syncHome();
      renderStage();
    };
    $('inpWallColor')?.addEventListener('change', updateColors);
    $('inpFloorColor')?.addEventListener('change', updateColors);
    $('chkShowWeatherWin')?.addEventListener('change', updateColors);
    $('btnResetRoomBg')?.addEventListener('click', () => {
      const room = getRoom();
      room.bg = { type: 'default', wall: '#fff6f0', floor: '#f2decb', showWindow: true, svg: '', photo: '' };
      syncHome();
      renderHome();
      bridge()?.toast('已恢复默认实时天气窗房间');
    });
    $('btnAddDuoBack')?.addEventListener('click', () => {
      const room = getRoom();
      if (!room.items.some(x => x.kind === 'duo_penguin')) {
        room.items.push({ id: uid('p_'), kind: 'duo_penguin', name: '小企鹅', x: 38, y: 74, scale: 1, rot: 0, z: getMaxZ(room) + 1, note: '我回来啦 🐧', by: '系统' });
      }
      if (!room.items.some(x => x.kind === 'duo_sheep')) {
        room.items.push({ id: uid('s_'), kind: 'duo_sheep', name: '小绵羊', x: 62, y: 74, scale: 1, rot: 0, z: getMaxZ(room) + 1, note: '我也回来啦 🐑', by: '系统' });
      }
      syncHome();
      renderHome();
    });
    $('btnDelRoom')?.addEventListener('click', () => {
      if (st.rooms.length <= 1) return;
      const room = getRoom();
      if (!confirm(`确定删除房间「${room.name}」吗？`)) return;
      st.rooms = st.rooms.filter(r => r.id !== room.id);
      st.activeRoomId = st.rooms[0].id;
      selectedId = null;
      syncHome();
      renderHome();
    });

    // 🛠️ 选中物品属性编辑栏（缩放 / 旋转 / 图层 / 心愿备注 / 切换相框 / 删除）
    const applyTransformLive = () => {
      const room = getRoom();
      const it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      it.scale = Number($('inspScale')?.value || 100) / 100;
      it.rot = Number($('inspRot')?.value || 0);
      const el = document.querySelector(`.free-item[data-iid="${selectedId}"]`);
      if (el) el.style.transform = `translate(-50%,-50%) scale(${it.scale}) rotate(${it.rot}deg)`;
    };
    $('inspScale')?.addEventListener('input', applyTransformLive);
    $('inspScale')?.addEventListener('change', () => syncHome());
    $('inspRot')?.addEventListener('input', applyTransformLive);
    $('inspRot')?.addEventListener('change', () => syncHome());

    $('btnInspFront')?.addEventListener('click', () => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      it.z = getMaxZ(room) + 1;
      syncHome(); renderStage();
    });
    $('btnInspBack')?.addEventListener('click', () => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      const minZ = room.items.reduce((m, x) => Math.min(m, x.z || 1), 1);
      it.z = Math.max(1, minZ - 1);
      if (it.z === 1) room.items.forEach(x => { if (x.id !== it.id) x.z = (x.z || 1) + 1; });
      syncHome(); renderStage();
    });
    $('btnInspPhotoFrame')?.addEventListener('click', () => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it || it.kind !== 'photo') return;
      const order = ['polaroid', 'round', 'none'];
      it.frame = order[(order.indexOf(it.frame || 'polaroid') + 1) % order.length];
      syncHome(); renderStage();
    });
    $('btnSaveItemNote')?.addEventListener('click', () => {
      const room = getRoom(), it = room.items.find(x => x.id === selectedId);
      if (!it) return;
      it.note = ($('inpItemNote')?.value || '').trim().slice(0, 80);
      syncHome(); renderStage();
      bridge()?.toast('💌 已把这句心愿藏进这个小物件里！');
    });
    $('btnInspDelete')?.addEventListener('click', () => {
      const room = getRoom();
      room.items = room.items.filter(x => x.id !== selectedId);
      selectedId = null;
      syncHome(); renderHome();
    });
  }

  window.BunnyHome = {
    init: initHome,
    render: renderHome,
    createAiItem,
    createAiScene,
    addTextOrEmojiItem,
    applyRemoteEvent,
    exportSnapshot: () => st,
    getSummary: () => {
      const room = getRoom();
      const names = room.items.map(i => i.name).filter(Boolean).slice(0, 10).join('、');
      return `当前在房间「${room.name}」（共${st.rooms.length}个自建房间），里面由两人自由摆放了${room.items.length}件东西：${names || '空房间'}`;
    },
  };
})();

(() => {
  'use strict';

  const HOT_CITIES = [
    { name: '深圳市', region: '广东 · 海滨', lat: 22.5431, lon: 114.0579 },
    { name: '三亚市', region: '海南 · 潮汐', lat: 18.2528, lon: 109.5119 },
    { name: '青岛市', region: '山东 · 赶海', lat: 36.0671, lon: 120.3826 },
    { name: '厦门市', region: '福建 · 落日', lat: 24.4798, lon: 118.0894 },
    { name: '黄山',   region: '安徽 · 云海', lat: 30.1333, lon: 118.1667 },
    { name: '峨眉山', region: '四川 · 云海', lat: 29.5200, lon: 103.3333 },
    { name: '泰山',   region: '山东 · 日出', lat: 36.2560, lon: 117.1076 },
    { name: '大理',   region: '云南 · 晚霞', lat: 25.6065, lon: 100.2676 },
    { name: '杭州市', region: '浙江',       lat: 30.2741, lon: 120.1551 },
    { name: '上海市', region: '上海',       lat: 31.2304, lon: 121.4737 },
    { name: '北京市', region: '北京',       lat: 39.9042, lon: 116.4074 },
    { name: '成都市', region: '四川',       lat: 30.5728, lon: 104.0668 },
  ];

  const WMO = {
    0:  { text: '晴空万里',   icon: '☀️', night: '🌙', theme: 'clear' },
    1:  { text: '大部晴朗',   icon: '🌤️', night: '🌙', theme: 'clear' },
    2:  { text: '多云',       icon: '⛅', night: '☁️', theme: 'cloudy' },
    3:  { text: '阴天',       icon: '☁️', night: '☁️', theme: 'cloudy' },
    45: { text: '有雾',       icon: '🌫️', night: '🌫️', theme: 'cloudy' },
    48: { text: '冻雾',       icon: '🌫️', night: '🌫️', theme: 'cloudy' },
    51: { text: '小毛毛雨',   icon: '🌦️', night: '🌧️', theme: 'rain' },
    53: { text: '毛毛雨',     icon: '🌦️', night: '🌧️', theme: 'rain' },
    55: { text: '浓毛毛雨',   icon: '🌧️', night: '🌧️', theme: 'rain' },
    61: { text: '小雨',       icon: '🌧️', night: '🌧️', theme: 'rain' },
    63: { text: '中雨',       icon: '🌧️', night: '🌧️', theme: 'rain' },
    65: { text: '大雨',       icon: '⛈️', night: '⛈️', theme: 'rain' },
    71: { text: '小雪',       icon: '🌨️', night: '🌨️', theme: 'snow' },
    73: { text: '中雪',       icon: '❄️', night: '❄️', theme: 'snow' },
    75: { text: '大雪',       icon: '❄️', night: '❄️', theme: 'snow' },
    80: { text: '阵雨',       icon: '🌦️', night: '🌧️', theme: 'rain' },
    81: { text: '强阵雨',     icon: '🌧️', night: '🌧️', theme: 'rain' },
    82: { text: '暴雨',       icon: '⛈️', night: '⛈️', theme: 'storm' },
    85: { text: '阵雪',       icon: '🌨️', night: '🌨️', theme: 'snow' },
    95: { text: '雷阵雨',     icon: '⛈️', night: '⛈️', theme: 'storm' },
    96: { text: '雷雨小冰雹', icon: '⛈️', night: '⛈️', theme: 'storm' },
    99: { text: '强雷暴冰雹', icon: '⛈️', night: '⛈️', theme: 'storm' },
  };

  const getWmo = (code, isDay = 1) => {
    const it = WMO[code] || { text: '多云', icon: '⛅', night: '☁️', theme: 'cloudy' };
    return { text: it.text, icon: isDay ? it.icon : it.night, theme: it.theme };
  };

  function degToDir(deg) {
    const dirs = ['北风','东北偏北','东北风','东北偏东','东风','东南偏东','东南风','东南偏南','南风','西南偏南','西南风','西南偏西','西风','西北偏西','西北风','西北偏北'];
    return dirs[Math.round(((deg % 360) / 22.5)) % 16];
  }

  function kmhToBeaufort(kmh) {
    const ms = kmh / 3.6;
    const limits = [0.2, 1.5, 3.3, 5.4, 7.9, 10.7, 13.8, 17.1, 20.7, 24.4, 28.4, 32.6];
    let lv = 0;
    for (let i = 0; i < limits.length; i++) if (ms > limits[i]) lv = i + 1;
    return lv;
  }

  function getAqiMeta(aqi) {
    if (aqi == null || isNaN(aqi)) return { level: '未知', color: '#94a3b8', advice: '暂无空气质量监测数据' };
    if (aqi <= 50)  return { level: '优',     color: '#22c55e', advice: '空气香甜清新，很适合出去散步约会~' };
    if (aqi <= 100) return { level: '良',     color: '#eab308', advice: '空气质量良好，放心外出活动' };
    if (aqi <= 150) return { level: '轻度污染', color: '#f97316', advice: '敏感人群减少长时间剧烈运动' };
    if (aqi <= 200) return { level: '中度污染', color: '#ef4444', advice: '出门记得戴上口罩哦' };
    return { level: '重度污染', color: '#a855f7', advice: '空气污染较重，尽量待在室内' };
  }

  function getUvMeta(uv) {
    if (uv < 3)  return { level: '弱',   tip: '温柔阳光，可放心外出' };
    if (uv < 6)  return { level: '中等', tip: '涂点防晒霜保护皮肤' };
    if (uv < 8)  return { level: '强',   tip: '中午记得戴帽子打伞' };
    if (uv < 11) return { level: '很强', tip: '做好全方位物理和化学防晒' };
    return { level: '极强', tip: '避免正午直晒' };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371, r = d => d * Math.PI / 180;
    const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getMoonPhase(date = new Date()) {
    const known = Date.UTC(2000, 0, 6, 18, 14, 0), syn = 29.53058867;
    const phase = (((date.getTime() - known) / 86400000) % syn + syn) % syn / syn;
    const illum = Math.round((1 - Math.cos(phase * 2 * Math.PI)) / 2 * 100);
    if (phase < 0.04 || phase > 0.96) return { phase, illum, name: '新月', icon: '🌑', tideType: '天文大潮' };
    if (phase < 0.21) return { phase, illum, name: '娥眉月', icon: '🌒', tideType: '中潮' };
    if (phase < 0.29) return { phase, illum, name: '上弦月', icon: '🌓', tideType: '小潮期' };
    if (phase < 0.46) return { phase, illum, name: '盈凸月', icon: '🌔', tideType: '渐大潮' };
    if (phase < 0.54) return { phase, illum, name: '满月', icon: '🌕', tideType: '天文大潮' };
    if (phase < 0.71) return { phase, illum, name: '亏凸月', icon: '🌖', tideType: '渐小潮' };
    if (phase < 0.79) return { phase, illum, name: '下弦月', icon: '🌗', tideType: '小潮期' };
    return { phase, illum, name: '残月', icon: '🌘', tideType: '渐大潮' };
  }

  function estimateSolarAltitude(latDeg, isoLocalTime) {
    const dt = new Date(isoLocalTime);
    const dayOfYear = Math.floor((dt - new Date(dt.getFullYear(), 0, 0)) / 86400000);
    const decl = 23.44 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
    const hourAngle = (dt.getHours() + dt.getMinutes() / 60 - 12) * 15;
    const r = d => d * Math.PI / 180;
    const sinAlt = Math.sin(r(latDeg)) * Math.sin(r(decl)) + Math.cos(r(latDeg)) * Math.cos(r(decl)) * Math.cos(r(hourAngle));
    return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180 / Math.PI;
  }

  // ==================== 🐧 男生企鹅 & 🐑 女生小羊 动态换装 SVG ====================
  function renderCharacterSvg(kind = 'penguin', weatherTheme = 'clear', isDay = 1) {
    let weatherProp = '';
    if (weatherTheme === 'rain' || weatherTheme === 'storm') {
      weatherProp = `
        <path d="M100 56 Q128 28 152 56 Z" fill="${kind === 'penguin' ? '#38bdf8' : '#ff85b3'}" stroke="${kind === 'penguin' ? '#0284c7' : '#db2777'}" stroke-width="2.4"/>
        <path d="M126 56 L126 112 Q126 118 120 118" fill="none" stroke="#64748b" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M22 36 L18 46 M36 24 L32 34 M146 22 L142 32" stroke="#60a5fa" stroke-width="2.4" stroke-linecap="round"/>
      `;
    } else if (weatherTheme === 'snow') {
      weatherProp = `
        <path d="M52 104 Q80 114 108 104 Q110 114 104 118 Q80 124 56 118 Z" fill="#f43f5e" stroke="#be123c" stroke-width="2"/>
        <path d="M90 111 L98 134 L86 134 Z" fill="#fb7185" stroke="#be123c" stroke-width="1.6"/>
        <text x="16" y="40" font-size="16">❄️</text><text x="128" y="36" font-size="14">❄️</text>
      `;
    } else if (weatherTheme === 'clear' && isDay) {
      weatherProp = `<circle cx="136" cy="26" r="13" fill="#fde047" stroke="#fb923c" stroke-width="2"/>`;
    } else if (weatherTheme === 'clear' && !isDay) {
      weatherProp = `<text x="124" y="32" font-size="20">🌙</text><text x="18" y="36" font-size="14">✨</text>`;
    } else {
      weatherProp = `<path d="M112 34 Q116 24 126 26 Q133 19 142 27 Q150 28 148 37 Q146 42 138 42 L116 42 Z" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>`;
    }

    if (kind === 'penguin') {
      const shades = (weatherTheme === 'clear' && isDay)
        ? `<rect x="57" y="64" width="19" height="11" rx="5" fill="#0f172a"/><rect x="84" y="64" width="19" height="11" rx="5" fill="#0f172a"/><line x1="76" y1="69" x2="84" y2="69" stroke="#0f172a" stroke-width="2.4"/>`
        : `<circle cx="66" cy="70" r="4.5" fill="#1e293b"/><circle cx="94" cy="70" r="4.5" fill="#1e293b"/><circle cx="64.5" cy="68.5" r="1.5" fill="#fff"/><circle cx="92.5" cy="68.5" r="1.5" fill="#fff"/>`;

      return `
        <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="64" cy="144" rx="13" ry="7" fill="#fb923c" stroke="#ea580c" stroke-width="2"/>
          <ellipse cx="96" cy="144" rx="13" ry="7" fill="#fb923c" stroke="#ea580c" stroke-width="2"/>
          <ellipse cx="36" cy="100" rx="11" ry="26" transform="rotate(18 36 100)" fill="#3b5b8a" stroke="#243b5e" stroke-width="2.4"/>
          <ellipse cx="124" cy="100" rx="11" ry="26" transform="rotate(-18 124 100)" fill="#3b5b8a" stroke="#243b5e" stroke-width="2.4"/>
          <ellipse cx="80" cy="92" rx="44" ry="52" fill="#3b5b8a" stroke="#243b5e" stroke-width="2.6"/>
          <path d="M50 76 C50 56 64 52 72 60 C76 64 84 64 88 60 C96 52 110 56 110 76 C114 92 116 112 108 126 C100 138 60 138 52 126 C44 112 46 92 50 76 Z" fill="#ffffff"/>
          <ellipse cx="55" cy="79" rx="7" ry="4" fill="#fda4af" opacity="0.6"/>
          <ellipse cx="105" cy="79" rx="7" ry="4" fill="#fda4af" opacity="0.6"/>
          ${shades}
          <path d="M72 78 Q80 73 88 78 Q80 88 72 78 Z" fill="#fb923c" stroke="#ea580c" stroke-width="1.8"/>
          <path d="M80 99 L69 93 L69 105 Z M80 99 L91 93 L91 105 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.6"/>
          <circle cx="80" cy="99" r="3.5" fill="#bae6fd" stroke="#0284c7" stroke-width="1.4"/>
          ${weatherProp}
        </svg>
      `;
    }

    const sheepEyes = (weatherTheme === 'clear' && isDay)
      ? `<rect x="58" y="75" width="18" height="10" rx="5" fill="#4a3742"/><rect x="84" y="75" width="18" height="10" rx="5" fill="#4a3742"/><line x1="76" y1="80" x2="84" y2="80" stroke="#4a3742" stroke-width="2.2"/>`
      : `<circle cx="67" cy="80" r="4.2" fill="#4a3742"/><circle cx="93" cy="80" r="4.2" fill="#4a3742"/><circle cx="65.6" cy="78.5" r="1.4" fill="#fff"/><circle cx="91.6" cy="78.5" r="1.4" fill="#fff"/>`;

    return `
      <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
        <rect x="60" y="132" width="11" height="16" rx="5" fill="#d6a58d" stroke="#a67761" stroke-width="2"/>
        <rect x="89" y="132" width="11" height="16" rx="5" fill="#d6a58d" stroke="#a67761" stroke-width="2"/>
        <g fill="#fffdf9" stroke="#d8a2b9" stroke-width="2.4">
          <circle cx="52" cy="112" r="20"/><circle cx="108" cy="112" r="20"/>
          <circle cx="66" cy="126" r="20"/><circle cx="94" cy="126" r="20"/>
          <circle cx="80" cy="112" r="26"/>
        </g>
        <ellipse cx="40" cy="74" rx="14" ry="8" transform="rotate(-22 40 74)" fill="#ffe4d6" stroke="#c98c7a" stroke-width="2.2"/>
        <ellipse cx="40" cy="74" rx="8" ry="4" transform="rotate(-22 40 74)" fill="#ff9ec4"/>
        <ellipse cx="120" cy="74" rx="14" ry="8" transform="rotate(22 120 74)" fill="#ffe4d6" stroke="#c98c7a" stroke-width="2.2"/>
        <ellipse cx="120" cy="74" rx="8" ry="4" transform="rotate(22 120 74)" fill="#ff9ec4"/>
        <ellipse cx="80" cy="83" rx="34" ry="29" fill="#fff2e8" stroke="#c98c7a" stroke-width="2.4"/>
        <g fill="#ffffff" stroke="#d8a2b9" stroke-width="2.2">
          <circle cx="58" cy="56" r="13"/><circle cx="73" cy="50" r="15"/>
          <circle cx="90" cy="51" r="14"/><circle cx="103" cy="58" r="12"/>
        </g>
        <path d="M98 46 Q108 37 115 46 Q108 54 98 46 Z M98 46 Q88 37 81 46 Q88 54 98 46 Z" fill="#ff6b9d" stroke="#db2777" stroke-width="1.6"/>
        <circle cx="98" cy="46" r="3.4" fill="#fff0f6"/>
        <ellipse cx="56" cy="88" rx="7" ry="4" fill="#ff8fb8" opacity="0.55"/>
        <ellipse cx="104" cy="88" rx="7" ry="4" fill="#ff8fb8" opacity="0.55"/>
        ${sheepEyes}
        <path d="M77 87 L83 87 L80 90 Z" fill="#ff7aa8"/>
        <path d="M74 93 Q77 97 80 93 Q83 97 86 93" fill="none" stroke="#855a67" stroke-width="2.1" stroke-linecap="round"/>
        ${weatherProp}
      </svg>
    `;
  }

  // ==================== 状态与存储 ====================
  const LS = {
    CITY: 'ps_city_v3',
    SAVED: 'ps_saved_v3',
    COUPLE: 'ps_couple_cfg_v3',
    PARTNER_CITY: 'ps_partner_city_v3',
    FEED: 'ps_couple_feed_v3',
    GROWTH: 'ps_growth_v13',
  };
  const HEART_DAILY_LIMIT = 10;

  function loadJson(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } }
  function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  const defaultLoveDate = new Date(Date.now() - 99 * 86400000).toISOString().slice(0, 10);

  const state = {
    city: loadJson(LS.CITY, HOT_CITIES[0]),
    partnerCity: loadJson(LS.PARTNER_CITY, HOT_CITIES[8]),
    savedCities: loadJson(LS.SAVED, HOT_CITIES.slice(0, 5)),
    cityPickTarget: 'mine',

    weather: null,
    aqi: null,
    marine: null,
    wonders: null,
    partnerWeather: null,
    partnerSunsetScore: null,
    partnerFull: null, // { weather, aqi, marine } 看小羊视角完整数据

    couple: (() => {
      const c = loadJson(LS.COUPLE, {
        roomCode: '',
        role: 'A',
        myName: '企鹅',
        partnerName: '小羊',
        loveDate: defaultLoveDate,
        syncMode: 'cloud',
      });
      if (c.myName === '\u5c0f\u4f01\u9e45') c.myName = '企鹅';
      if (c.myName === '\u5c0f\u7ef5\u7f8a') c.myName = '小羊';
      if (c.partnerName === '\u5c0f\u4f01\u9e45') c.partnerName = '企鹅';
      if (c.partnerName === '\u5c0f\u7ef5\u7f8a') c.partnerName = '小羊';
      return c;
    })(),
    feed: loadJson(LS.FEED, { pokes: [], notes: [], wishes: [], seenIds: [] }),
    growth: loadJson(LS.GROWTH, { totalHearts: 0, todayDate: new Date().toISOString().slice(0, 10), todayCount: 0 }),

    hourlyMode: 'temp',
    activeTab: 'viewCouple',
    weatherSubTab: 'panelWeatherDetail',
    perspective: 'mine', // mine | partner | both
    partnerPresence: { tab: null, ts: 0 },
    mascotTapIdx: 0,

    sync: { status: 'idle', topic: '', es: null, pollTimer: null },
  };

  const TAB_LABEL = {
    viewCouple: '💕 我们的主页',
    viewHome: '🏠 共同小家',
    viewAi: '🤖 懂我们的AI',
    viewMemories: '📸 照片回忆',
    viewWeather: '🌈 天气奇观',
  };

  const $ = id => document.getElementById(id);
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // ==================== 🪟 P1-1 App 内统一毛玻璃弹窗（彻底取代原生 prompt/confirm/alert） ====================
  let modalResolver = null;
  function openAppModal({ title = '提示', msg = '', mode = 'alert', defaultValue = '', placeholder = '', okText = '确定', cancelText = '取消', danger = false, maxLength = 80, readOnly = false } = {}) {
    return new Promise(resolve => {
      const bd = $('appModalBackdrop');
      if (!bd) { resolve(mode === 'prompt' ? null : false); return; }
      if (modalResolver) { const prev = modalResolver; modalResolver = null; prev(mode === 'prompt' ? null : false); }
      $('appModalTitle').textContent = title;
      $('appModalMsg').textContent = msg;
      $('appModalMsg').style.display = msg ? 'block' : 'none';
      const inpWrap = $('appModalInputWrap'), inp = $('appModalInput');
      const isPrompt = mode === 'prompt';
      inpWrap.style.display = isPrompt ? 'block' : 'none';
      if (isPrompt) {
        inp.value = defaultValue || '';
        inp.placeholder = placeholder || '';
        inp.maxLength = maxLength || 200;
        inp.readOnly = !!readOnly;
      }
      const btnOk = $('btnAppModalOk'), btnCancel = $('btnAppModalCancel');
      btnOk.textContent = okText;
      btnOk.classList.toggle('danger-confirm', !!danger);
      btnCancel.textContent = cancelText;
      btnCancel.style.display = mode === 'alert' ? 'none' : 'inline-block';

      const finish = val => {
        bd.classList.remove('open');
        modalResolver = null;
        resolve(val);
      };
      modalResolver = finish;
      btnOk.onclick = () => {
        if (isPrompt) finish(inp.value);
        else finish(true);
      };
      btnCancel.onclick = () => finish(isPrompt ? null : false);
      $('btnAppModalClose').onclick = () => finish(isPrompt ? null : false);
      bd.onclick = e => { if (e.target === bd) finish(isPrompt ? null : false); };
      inp.onkeydown = e => {
        if (e.key === 'Enter') { e.preventDefault(); btnOk.click(); }
        if (e.key === 'Escape') { e.preventDefault(); btnCancel.click(); }
      };
      bd.classList.add('open');
      if (isPrompt) setTimeout(() => { inp.focus(); inp.select(); }, 60);
    });
  }
  const appConfirm = (msg, opts = {}) => openAppModal({ title: opts.title || '请确认', msg, mode: 'confirm', okText: opts.okText || '确定', cancelText: opts.cancelText || '取消', danger: !!opts.danger });
  const appPrompt = (msg, defaultValue = '', opts = {}) => openAppModal({ title: opts.title || '请输入', msg, mode: 'prompt', defaultValue, placeholder: opts.placeholder || '', okText: opts.okText || '确定', cancelText: opts.cancelText || '取消', maxLength: opts.maxLength || 200, readOnly: !!opts.readOnly });
  const appAlert = (msg, opts = {}) => openAppModal({ title: opts.title || '温馨提示', msg, mode: 'alert', okText: opts.okText || '我知道了' });

  function spawnHearts(count = 8, emojis = ['💕', '🐧', '🐑', '✨', '💗']) {
    const layer = $('heartsLayer');
    if (!layer) return;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'float-heart';
      span.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      span.style.left = (15 + Math.random() * 70) + '%';
      span.style.animationDelay = (i * 0.08) + 's';
      span.style.fontSize = (18 + Math.random() * 14) + 'px';
      layer.appendChild(span);
      setTimeout(() => span.remove(), 2500);
    }
  }

  const fmtTimeShort = ts => {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const escapeHtml = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  // ==================== 气象 + 海洋 + AQI 拉取 ====================
  async function fetchCityBundle(city) {
    const lat = city.lat.toFixed(4), lon = city.lon.toFixed(4);
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
      `&minutely_15=precipitation,rain` +
      `&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,pressure_msl,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,wind_speed_10m,wind_direction_10m,uv_index,is_day,temperature_925hPa,temperature_850hPa` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
      `&forecast_days=15&timezone=auto`;
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`;
    const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&hourly=wave_height,wave_period,sea_surface_temperature,sea_level_height_msl&forecast_days=2&timezone=auto`;

    const [weather, aqi, marine] = await Promise.all([
      fetch(forecastUrl).then(r => { if (!r.ok) throw new Error('天气接口异常'); return r.json(); }),
      fetch(aqiUrl).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(marineUrl).then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    return { weather, aqi, marine };
  }

  async function fetchPartnerWeather() {
    try {
      const lat = state.partnerCity.lat.toFixed(4), lon = state.partnerCity.lon.toFixed(4);
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m` +
        `&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high,relative_humidity_2m,visibility,precipitation` +
        `&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=2&timezone=auto`;
      const data = await fetch(url).then(r => r.json());
      state.partnerWeather = data;
      const s0 = computeGlowScore(data, 0, 'sunset');
      state.partnerSunsetScore = s0 ? s0.score : null;
      renderCoupleView();
    } catch {}
  }

  async function fetchPartnerFull() {
    try {
      state.partnerFull = await fetchCityBundle(state.partnerCity);
      if (state.perspective === 'partner') renderWeatherByPerspective();
    } catch {}
  }

  // ==================== 五大奇观算法 ====================
  function findHourIndex(times, iso) {
    if (!iso || !times) return 0;
    const i = times.findIndex(t => t.slice(0, 13) === iso.slice(0, 13));
    return i >= 0 ? i : 0;
  }

  function computeGlowScore(w, dayIdx = 0, type = 'sunset') {
    const h = w.hourly, iso = type === 'sunrise' ? w.daily.sunrise[dayIdx] : w.daily.sunset[dayIdx];
    if (!iso) return null;
    const idx = findHourIndex(h.time, iso);
    const hi = Number(h.cloud_cover_high[idx] ?? 0), mid = Number(h.cloud_cover_mid[idx] ?? 0), lo = Number(h.cloud_cover_low[idx] ?? 0);
    const hum = Number(h.relative_humidity_2m[idx] ?? 60), vis = Number(h.visibility ? (h.visibility[idx] ?? 15000) : 15000), rain = Number(h.precipitation[idx] ?? 0);
    const canvas = hi * 0.65 + mid * 0.55;
    let cs = canvas < 8 ? 24 : (canvas <= 30 ? 30 + (canvas - 8) * 1.9 : (canvas <= 75 ? 72 + (1 - Math.abs(canvas - 52) / 25) * 26 : Math.max(35, 92 - (canvas - 75) * 1.4)));
    const score = Math.round(Math.max(5, Math.min(99, cs - (lo > 35 ? (lo - 35) * 0.85 : 0) - (rain > 1.5 ? 32 : (rain > 0.2 ? 12 : 0)) + (vis >= 20000 ? 8 : (vis < 6000 ? -12 : 2)) - (hum > 88 ? (hum - 88) * 1.1 : 0))));
    const grade = score >= 80 ? '绝美火烧云' : (score >= 62 ? '高概率彩霞' : (score >= 42 ? '微霞可期' : '较难出霞'));
    return { score, grade, time: iso.slice(11, 16), hi: Math.round(hi), mid: Math.round(mid), lo: Math.round(lo) };
  }

  function computeCloudSea(w) {
    const h = w.hourly, dayIdx = Number((w.current.time || '12').slice(11, 13)) >= 9 ? 1 : 0;
    const sr = w.daily.sunrise[dayIdx] || w.daily.sunrise[0], idx = findHourIndex(h.time, sr);
    const lo = Number(h.cloud_cover_low[idx] ?? 0), hi = Number(h.cloud_cover_high[idx] ?? 0);
    const hum = Number(h.relative_humidity_2m[idx] ?? 60), wind = Number(h.wind_speed_10m[idx] ?? 10);
    const t2m = Number(h.temperature_2m[idx] ?? 15);
    const t925 = Number(h.temperature_925hPa ? h.temperature_925hPa[idx] : t2m - 4);
    const t850 = Number(h.temperature_850hPa ? h.temperature_850hPa[idx] : t2m - 8);
    const lapse = t925 - t850, hasInversion = lapse < 2.8;
    let prob = 12 + (lo >= 25 && lo <= 92 ? 32 : (lo > 10 ? 14 : 0)) + (hum >= 85 ? 24 : (hum >= 72 ? 13 : 0)) + (wind <= 12 ? 16 : (wind <= 20 ? 7 : -12)) + (hasInversion ? 18 : 0) + (hi < 40 ? 6 : 0);
    prob = Math.round(Math.max(5, Math.min(98, prob)));
    const level = prob >= 75 ? '极易出现壮观云海' : (prob >= 52 ? '较易见到云海/晨雾' : (prob >= 30 ? '山谷局部轻雾' : '云海概率偏低'));
    return { prob, level, lo: Math.round(lo), hum: Math.round(hum), wind: wind.toFixed(1), hasInversion, lapse: lapse.toFixed(1), bestTime: `${dayIdx === 0 ? '今日日出' : '明日日出'} ${sr.slice(11, 16)} 前后` };
  }

  function computeRainbow(w, lat) {
    const h = w.hourly, nowStr = (w.current.time || '').slice(0, 13);
    let start = Math.max(0, h.time.findIndex(t => t.slice(0, 13) >= nowStr));
    let bestProb = 5, bestHour = null, bestAlt = 0, bestPop = 0, bestCloud = 0;
    for (let i = 0; i < Math.min(24, h.time.length - start); i++) {
      const idx = start + i, alt = estimateSolarAltitude(lat, h.time[idx]);
      if (alt < 2 || alt > 43) continue;
      const pop = Number(h.precipitation_probability[idx] ?? 0), rain = Number(h.precipitation[idx] ?? 0), cloud = Number(h.cloud_cover[idx] ?? 0);
      let p = 6 + (alt >= 8 && alt <= 32 ? 20 : 10) + (rain >= 0.1 && rain <= 4.5 ? 38 : (pop >= 30 && pop <= 85 ? 28 : (pop >= 15 ? 12 : 0))) + (cloud >= 25 && cloud <= 80 ? 28 : (cloud > 80 && cloud < 95 ? 10 : (cloud >= 95 ? -16 : 0)));
      p = Math.round(Math.max(5, Math.min(96, p)));
      if (p > bestProb) { bestProb = p; bestHour = h.time[idx]; bestAlt = Math.round(alt); bestPop = pop; bestCloud = Math.round(cloud); }
    }
    const level = bestProb >= 70 ? '高概率邂逅彩虹' : (bestProb >= 45 ? '雨后放晴有望出虹' : (bestProb >= 25 ? '偶发小概率彩虹' : '暂无明显彩虹条件'));
    return { prob: bestProb, level, bestTime: bestHour ? `${bestHour.slice(5, 10)} ${bestHour.slice(11, 16)}（仰角 ${bestAlt}°）` : '未来24h无明显窗口', bestPop, bestCloud };
  }

  function computeTide(marine) {
    const moon = getMoonPhase(new Date());
    const hasSea = marine && marine.hourly && marine.hourly.sea_level_height_msl && marine.hourly.sea_level_height_msl.some(v => v !== null && !isNaN(v));
    if (!hasSea) return { available: false, moon, summary: `当前为内陆观测点（${moon.icon}${moon.name} · ${moon.tideType}），切至深圳/三亚/青岛/厦门即可查看实时 48h 潮汐曲线！` };
    const times = marine.hourly.time, heights = marine.hourly.sea_level_height_msl.map(v => v == null ? 0 : Number(v));
    const waves = marine.hourly.wave_height || [], ssts = marine.hourly.sea_surface_temperature || [];
    let nowIdx = Math.max(0, times.findIndex(t => Date.parse(t) >= Date.now() - 30 * 60000));
    const extrema = [];
    for (let i = Math.max(1, nowIdx); i <= Math.min(heights.length - 2, nowIdx + 26); i++) {
      if (heights[i] >= heights[i - 1] && heights[i] > heights[i + 1]) extrema.push({ type: 'high', time: times[i].slice(11, 16), val: heights[i] });
      else if (heights[i] <= heights[i - 1] && heights[i] < heights[i + 1]) extrema.push({ type: 'low', time: times[i].slice(11, 16), val: heights[i] });
    }
    const nowH = heights[nowIdx], rising = (heights[nowIdx + 1] ?? nowH) >= nowH;
    const waveNow = waves[nowIdx] != null ? Number(waves[nowIdx]).toFixed(2) : '--', sstNow = ssts[nowIdx] != null ? Number(ssts[nowIdx]).toFixed(1) : '--';
    const nextLow = extrema.find(e => e.type === 'low');
    const summary = nextLow
      ? `当前${rising ? '涨潮' : '退潮'}中（${nowH >= 0 ? '+' : ''}${nowH.toFixed(2)}m）。下次低潮 ${nextLow.time}（${nextLow.val.toFixed(2)}m），低潮前后最适合赶海~`
      : `当前${rising ? '涨潮' : '退潮'}中，浪高 ${waveNow}m，海水温度 ${sstNow}°C。`;
    return { available: true, moon, times, heights, nowIdx, nowH, rising, waveNow, sstNow, extrema: extrema.slice(0, 4), summary };
  }

  function computeStargazing(w) {
    const h = w.hourly, moon = getMoonPhase(new Date()), idxs = [];
    for (let i = 0; i < Math.min(36, h.time.length); i++) {
      const hr = Number(h.time[i].slice(11, 13));
      if (hr >= 21 || hr <= 4) idxs.push(i);
      if (idxs.length >= 7) break;
    }
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const cloud = avg(idxs.map(i => Number(h.cloud_cover[i] ?? 50))), visKm = avg(idxs.map(i => Number(h.visibility[i] ?? 12000))) / 1000, hum = avg(idxs.map(i => Number(h.relative_humidity_2m[i] ?? 65)));
    let score = Math.round(Math.max(5, Math.min(99, 100 - cloud * 0.85 + (visKm >= 18 ? 8 : (visKm < 8 ? -14 : 0)) - (hum > 85 ? 10 : 0) - (moon.illum / 100) * 18)));
    const level = score >= 78 ? '绝佳星空 / 银河可见' : (score >= 55 ? '较适合观星赏月' : (score >= 35 ? '云缝可见亮星' : '云层偏厚不宜观星'));
    return { score, level, cloud: Math.round(cloud), visKm: visKm.toFixed(1), moon };
  }

  // ==================== 渲染奇观（返回 wonders 对象） ====================
  function renderWonders(w, marine, city) {
    const sunrise0 = computeGlowScore(w, 0, 'sunrise'), sunset0 = computeGlowScore(w, 0, 'sunset'), sunset1 = computeGlowScore(w, 1, 'sunset'), sunset2 = computeGlowScore(w, 2, 'sunset');
    const cloudSea = computeCloudSea(w), rainbow = computeRainbow(w, city.lat), tide = computeTide(marine), star = computeStargazing(w);
    const wonders = { sunrise0, sunset0, sunset1, sunset2, cloudSea, rainbow, tide, star };

    $('miniSunsetScore').textContent = sunset0 ? `${sunset0.score}分` : '--';
    $('miniSunsetTag').textContent = sunset0 ? sunset0.grade.slice(0, 4) : '--';
    $('miniCloudSeaScore').textContent = `${cloudSea.prob}%`;
    $('miniCloudSeaTag').textContent = cloudSea.prob >= 55 ? '较易出现' : '偏低';
    $('miniRainbowScore').textContent = `${rainbow.prob}%`;
    $('miniRainbowTag').textContent = rainbow.prob >= 45 ? '有望出虹' : '偶发';
    $('miniTideScore').textContent = tide.available ? `${tide.nowH >= 0 ? '+' : ''}${tide.nowH.toFixed(1)}m` : tide.moon.icon;
    $('miniTideTag').textContent = tide.available ? (tide.rising ? '涨潮中' : '退潮中') : '内陆';

    $('wonderCitySubtitle').textContent = `${city.name} · 基于分层云量、高空逆温与实测海平面数据建模`;
    if (sunrise0 && sunset0) {
      $('sunriseWindow').textContent = sunrise0.time; $('sunriseScore').textContent = sunrise0.score; $('sunriseGrade').textContent = sunrise0.grade;
      $('sunriseClouds').textContent = `高云 ${sunrise0.hi}% · 中云 ${sunrise0.mid}% · 低云 ${sunrise0.lo}%`;
      $('sunsetWindow').textContent = sunset0.time; $('sunsetScore').textContent = sunset0.score; $('sunsetGrade').textContent = sunset0.grade;
      $('sunsetClouds').textContent = `高云 ${sunset0.hi}% · 中云 ${sunset0.mid}% · 低云 ${sunset0.lo}%`;
      const best = Math.max(sunrise0.score, sunset0.score);
      $('sunsetBadge').textContent = best >= 75 ? '🔥 推荐守候' : (best >= 55 ? '✨ 值得一看' : '☁️ 随缘');
      $('sunsetExplain').textContent = sunset0.score >= 70
        ? `🐧🐑 今晚 ${sunset0.time} 前后高空卷云/中云比例绝佳（高${sunset0.hi}%/中${sunset0.mid}%），有很高机会染出漫天火烧云！`
        : `🐧🐑 今晚高/中/低云量为 ${sunset0.hi}%/${sunset0.mid}%/${sunset0.lo}%，${sunset0.lo > 55 ? '低云偏厚易遮挡光线' : '预计为温柔的淡金橘色落日余晖'}。`;
      $('sunset3Day').innerHTML = [{ l: '今天', d: sunset0 }, { l: '明天', d: sunset1 }, { l: '后天', d: sunset2 }].map(it => it.d ? `
        <div class="w3-item"><div class="w3-day">${it.l}晚霞</div><div class="w3-val">${it.d.score} 分</div><div class="w3-sub">${it.d.grade} · ${it.d.time}</div></div>
      ` : '').join('');
    }

    $('tideMoonVal').textContent = `${tide.moon.icon} ${tide.moon.name}`;
    if (tide.available) {
      $('tideBadge').textContent = tide.rising ? '🌊 涨潮中' : '🏖️ 退潮赶海';
      $('tideNowVal').textContent = `${tide.nowH >= 0 ? '+' : ''}${tide.nowH.toFixed(2)} m`;
      $('tideWaveVal').textContent = `${tide.waveNow}m / ${tide.sstNow}°C`;
      $('tideExtrema').innerHTML = tide.extrema.map(e => `<span class="tide-chip ${e.type === 'low' ? 'low' : ''}">${e.type === 'high' ? '⬆️ 满潮' : '⬇️ 低潮'} ${e.time} (${e.val >= 0 ? '+' : ''}${e.val.toFixed(2)}m)</span>`).join('');
      $('tideExplain').textContent = tide.summary;
      drawTideCanvas(tide);
    } else {
      $('tideBadge').textContent = '内陆观测点'; $('tideNowVal').textContent = '内陆无潮'; $('tideWaveVal').textContent = '--';
      $('tideExtrema').innerHTML = '<span class="tide-chip low">💡 切三亚/深圳/青岛/厦门看海边潮汐</span>';
      $('tideExplain').textContent = tide.summary;
      drawTideEmpty();
    }

    $('cloudSeaScore').textContent = cloudSea.prob; $('cloudSeaRing').style.setProperty('--pct', `${cloudSea.prob}%`);
    $('cloudSeaBadge').textContent = cloudSea.prob >= 65 ? '☁️ 推荐上山' : '观察中';
    $('cloudSeaLevel').textContent = cloudSea.level;
    $('cloudSeaFactors').textContent = `低云 ${cloudSea.lo}% · 湿度 ${cloudSea.hum}% · 风速 ${cloudSea.wind}km/h · 高空温差 ${cloudSea.lapse}°C${cloudSea.hasInversion ? '(有逆温✨)' : ''}`;
    $('cloudSeaBestTime').textContent = `最佳窗口：${cloudSea.bestTime}`;
    $('cloudSeaExplain').textContent = cloudSea.prob >= 60 ? '低空水汽充足且微风稳定，海拔 800m+ 山顶极易见到翻涌云海！' : '当前低空水汽或稳定度一般，可切换黄山/峨眉山/泰山追踪名山云海。';

    $('rainbowScore').textContent = rainbow.prob; $('rainbowRing').style.setProperty('--pct', `${rainbow.prob}%`);
    $('rainbowBadge').textContent = rainbow.prob >= 50 ? '🌈 留意天空' : '概率较低';
    $('rainbowLevel').textContent = rainbow.level;
    $('rainbowFactors').textContent = `最佳时段降水概率 ${rainbow.bestPop}% · 云量 ${rainbow.bestCloud}%`;
    $('rainbowBestTime').textContent = `寻虹窗口：${rainbow.bestTime}`;
    $('rainbowExplain').textContent = rainbow.prob >= 45 ? '太阳仰角低于 42° 且阵雨后有云隙透光，背对太阳仰望有望邂逅彩虹！' : '未来 24h 降雨与低太阳角重合度偏低，阵雨放晴时留意哦。';

    $('starScore').textContent = star.score; $('starRing').style.setProperty('--pct', `${star.score}%`);
    $('starBadge').textContent = star.score >= 70 ? '✨ 银河推荐' : '一般';
    $('starLevel').textContent = star.level;
    $('starFactors').textContent = `夜间云量 ${star.cloud}% · 能见度 ${star.visKm}km · ${star.moon.icon}${star.moon.name}(${star.moon.illum}%)`;
    $('starExplain').textContent = star.score >= 70 ? '今晚天空通透且云量极低，很适合和 TA 一起数星星~' : '今晚云量或月光稍有干扰，适合看月亮与亮星。';

    return wonders;
  }

  function drawTideCanvas(tide) {
    const c = $('tideCanvas'); if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = c.parentElement.clientWidth || 320, h = 148;
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    const start = Math.max(0, tide.nowIdx - 2), ys = tide.heights.slice(start, start + 30), ts = tide.times.slice(start, start + 30);
    const pad = { l: 34, r: 12, t: 20, b: 24 }, pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    const minY = Math.min(...ys) - 0.25, maxY = Math.max(...ys) + 0.25, span = Math.max(0.5, maxY - minY);
    ctx.strokeStyle = 'rgba(14,116,144,0.12)'; ctx.font = '10px sans-serif'; ctx.fillStyle = '#64748b';
    for (let i = 0; i <= 3; i++) {
      const y = pad.t + (ph / 3) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText((maxY - (span / 3) * i).toFixed(1) + 'm', 2, y + 3);
    }
    const pts = ys.map((v, i) => ({ x: pad.l + (i / (ys.length - 1)) * pw, y: pad.t + ph * (1 - (v - minY) / span) }));
    const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
    grad.addColorStop(0, 'rgba(56,189,248,0.45)'); grad.addColorStop(1, 'rgba(56,189,248,0.04)');
    ctx.beginPath(); ctx.moveTo(pts[0].x, h - pad.b); pts.forEach(p => ctx.lineTo(p.x, p.y)); ctx.lineTo(pts[pts.length - 1].x, h - pad.b); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.4; ctx.stroke();
    const rel = tide.nowIdx - start;
    if (rel >= 0 && rel < pts.length) {
      const cp = pts[rel];
      ctx.setLineDash([3, 3]); ctx.strokeStyle = '#f472b6'; ctx.beginPath(); ctx.moveTo(cp.x, pad.t); ctx.lineTo(cp.x, h - pad.b); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(cp.x, cp.y, 5, 0, Math.PI * 2); ctx.fillStyle = '#f472b6'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    for (let i = 0; i < ts.length; i += 6) ctx.fillText(ts[i].slice(11, 16), Math.min(pad.l + (i / (ts.length - 1)) * pw - 10, w - 34), h - 6);
  }

  function drawTideEmpty() {
    const c = $('tideCanvas'); if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = c.parentElement.clientWidth || 320, h = 82;
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#94a3b8'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🏖️ 切换海滨城市（深圳/三亚/青岛/厦门）即可显示实时潮汐波形', w / 2, h / 2 + 4);
  }

  function renderAll(bundle) {
    const b = bundle || { w: state.weather, aqi: state.aqi, marine: state.marine, city: state.city };
    const w = b.w; if (!w || !w.current) return;
    $('cityName').textContent = b.city.name;
    $('cityRegion').textContent = b.city.region || '';

    const cur = w.current, wmo = getWmo(cur.weather_code, cur.is_day);
    document.body.className = wmo.theme === 'clear' ? (cur.is_day ? 'theme-clear-day' : 'theme-clear-night') : `theme-${wmo.theme}`;

    const myKind = state.couple.role === 'B' ? 'sheep' : 'penguin';
    if ($('mascotSvgHost')) $('mascotSvgHost').innerHTML = renderCharacterSvg(myKind, wmo.theme, cur.is_day);

    $('curTemp').textContent = Math.round(cur.temperature_2m);
    $('curIcon').textContent = wmo.icon;
    $('curWeatherText').textContent = wmo.text;
    $('curHiLo').textContent = `${Math.round(w.daily.temperature_2m_max[0])}° / ${Math.round(w.daily.temperature_2m_min[0])}°`;
    $('updateTime').textContent = `实况 ${(cur.time || '').slice(11, 16)}`;
    $('qsFeels').textContent = `${Math.round(cur.apparent_temperature)}°`;
    $('qsHum').textContent = `${Math.round(cur.relative_humidity_2m)}%`;
    $('qsWind').textContent = `${kmhToBeaufort(cur.wind_speed_10m)}级`;
    $('qsPress').textContent = `${Math.round(cur.pressure_msl)} hPa`;

    const wonders = renderWonders(w, b.marine, b.city);
    if (b.city === state.city) state.wonders = wonders;

    renderNowcast(w, wonders);
    renderHourly(w);
    renderDaily(w);
    renderAqi(b.aqi);
    renderMetrics(w);
    renderLifeIndices(w, wonders);
    renderCoupleView();
  }

  function renderNowcast(w, wonders) {
    let vals = [];
    if (w.minutely_15 && w.minutely_15.time && w.minutely_15.precipitation) {
      const i0 = Math.max(0, w.minutely_15.time.findIndex(t => Date.parse(t) >= (Date.parse(w.current.time) || Date.now()) - 10 * 60000));
      vals = w.minutely_15.precipitation.slice(i0, i0 + 9).map(v => Number(v) || 0);
    }
    if (vals.length < 9) vals = new Array(9).fill(Number(w.current.precipitation) || 0);
    const pts = [];
    for (let i = 0; i < vals.length - 1; i++) for (let k = 0; k < 3; k++) pts.push(vals[i] + (vals[i + 1] - vals[i]) * (k / 3));
    pts.push(vals[vals.length - 1]);
    const maxMm = Math.max(...pts), firstRain = pts.findIndex(v => v >= 0.05);
    let summary = '未来 2 小时不会下雨，天气平稳，放心出门~', badge = '晴稳无雨';
    if (maxMm >= 0.05) {
      if (firstRain === 0) {
        const stop = pts.findIndex((v, i) => i > 0 && v < 0.05);
        summary = stop > 0 ? `正在下雨（峰值 ${maxMm.toFixed(1)}mm），约 ${stop * 5} 分钟后渐停` : '正在持续降雨，出门记得带伞 ☔';
        badge = '正在降雨';
      } else {
        summary = `预计约 ${firstRain * 5} 分钟后开始下雨，请提前备伞 ☔`;
        badge = '即将有雨';
      }
    }
    $('nowcastSummary').textContent = summary;
    $('nowcastStatus').textContent = badge;
    const ss = wonders && wonders.sunset0 ? wonders.sunset0.score : null;
    $('heroSummary').textContent = `${state.couple.role === 'B' ? '🐑' : '🐧'} ${summary}${ss >= 68 ? ` 今晚晚霞 ${ss} 分，快约 TA 一起看火烧云 🌇！` : ''}`;

    const c = $('nowcastCanvas'); if (!c) return;
    const dpr = window.devicePixelRatio || 1, width = c.parentElement.clientWidth || 320, height = 94;
    c.width = width * dpr; c.height = height * dpr; c.style.height = height + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, width, height);
    const padTop = 14, padBot = 8, padX = 4, pw = width - 8, ph = height - 22, maxY = Math.max(1.5, maxMm * 1.25);
    const coords = pts.map((v, i) => ({ x: padX + (i / (pts.length - 1)) * pw, y: padTop + ph * (1 - v / maxY) }));
    const grad = ctx.createLinearGradient(0, padTop, 0, height - padBot);
    grad.addColorStop(0, 'rgba(59,130,246,0.45)'); grad.addColorStop(1, 'rgba(59,130,246,0.04)');
    ctx.beginPath(); ctx.moveTo(coords[0].x, height - padBot); coords.forEach(p => ctx.lineTo(p.x, p.y)); ctx.lineTo(coords[coords.length - 1].x, height - padBot); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); coords.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 2.2; ctx.stroke();
  }

  function renderHourly(w) {
    const h = w.hourly, start = Math.max(0, h.time.findIndex(t => t.slice(0, 13) >= (w.current.time || '').slice(0, 13)));
    const count = Math.min(48, h.time.length - start), colW = 60, totalW = count * colW;
    const svg = $('hourlySvg'); svg.setAttribute('width', totalW); svg.setAttribute('viewBox', `0 0 ${totalW} 52`);
    const mode = state.hourlyMode, vals = []; let html = '';
    for (let i = 0; i < count; i++) {
      const idx = start + i, wmo = getWmo(h.weather_code[idx], h.is_day[idx]), pop = h.precipitation_probability[idx] || 0;
      const temp = Math.round(h.temperature_2m[idx]), rain = Number(h.precipitation[idx] || 0), wind = Math.round(h.wind_speed_10m[idx] || 0);
      let pri = `${temp}°`, sub = pop >= 15 ? `💧${pop}%` : '', nv = temp;
      if (mode === 'rain') { pri = `${rain.toFixed(1)}mm`; sub = `${pop}%`; nv = rain; }
      else if (mode === 'wind') { pri = `${kmhToBeaufort(wind)}级`; sub = `${wind}km/h`; nv = wind; }
      vals.push(nv);
      html += `<div class="hour-col ${i === 0 ? 'now' : ''}"><div class="hour-time">${i === 0 ? '现在' : h.time[idx].slice(11, 16)}</div><div class="hour-icon">${wmo.icon}</div><div class="hour-val">${pri}</div><div class="hour-pop">${sub}</div></div>`;
    }
    $('hourlyList').innerHTML = html;
    const minV = Math.min(...vals), span = Math.max(1, Math.max(...vals) - minV);
    const pts = vals.map((v, i) => [i * colW + colW / 2, 42 - ((v - minV) / span) * 28]);
    const color = mode === 'temp' ? '#3b82f6' : (mode === 'rain' ? '#0ea5e9' : '#f472b6');
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) d += ` Q ${(pts[i - 1][0] + pts[i][0]) / 2} ${pts[i - 1][1]}, ${pts[i][0]} ${pts[i][1]}`;
    svg.innerHTML = `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/>` + pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 0 ? 4 : 2.5}" fill="${color}" stroke="#fff" stroke-width="1.5"/>`).join('');
  }

  function renderDaily(w) {
    const d = w.daily, minA = Math.min(...d.temperature_2m_min), span = Math.max(1, Math.max(...d.temperature_2m_max) - minA);
    $('dailyRangeText').textContent = `${Math.round(minA)}° ~ ${Math.round(Math.max(...d.temperature_2m_max))}°`;
    const wks = ['周日','周一','周二','周三','周四','周五','周六'];
    $('dailyList').innerHTML = d.time.map((t, i) => {
      const dt = new Date(t + 'T00:00:00'), wmo = getWmo(d.weather_code[i], 1), pop = d.precipitation_probability_max[i] || 0;
      const l = ((d.temperature_2m_min[i] - minA) / span) * 100, wd = Math.max(8, ((d.temperature_2m_max[i] - d.temperature_2m_min[i]) / span) * 100);
      return `<div class="day-row"><div class="day-name">${i === 0 ? '今天' : (i === 1 ? '明天' : wks[dt.getDay()])}<span class="day-date">${dt.getMonth() + 1}/${dt.getDate()}</span></div><div class="day-icon">${wmo.icon}</div><div class="day-pop">${pop >= 10 ? `💧${pop}%` : ''}</div><div class="day-lo">${Math.round(d.temperature_2m_min[i])}°</div><div class="temp-track"><div class="temp-bar" style="left:${l.toFixed(1)}%;width:${wd.toFixed(1)}%"></div></div><div class="day-hi">${Math.round(d.temperature_2m_max[i])}°</div></div>`;
    }).join('');
  }

  function renderAqi(aqiData) {
    const cur = aqiData && aqiData.current, score = cur ? Math.round(cur.us_aqi) : null, meta = getAqiMeta(score);
    $('heroAqiDot').style.background = meta.color; $('heroAqiText').textContent = score != null ? `AQI ${score} ${meta.level}` : 'AQI --';
    $('aqiScore').textContent = score ?? '--'; $('aqiScore').style.color = meta.color;
    $('aqiLevelBadge').textContent = meta.level; $('aqiAdvice').textContent = meta.advice;
    $('aqiPointer').style.left = (score != null ? Math.min(98, Math.max(2, (score / 250) * 100)) : 5) + '%';
    const f = v => (v != null && !isNaN(v)) ? Number(v).toFixed(1) : '--';
    $('polPm25').textContent = f(cur?.pm2_5); $('polPm10').textContent = f(cur?.pm10); $('polO3').textContent = f(cur?.ozone);
    $('polNo2').textContent = f(cur?.nitrogen_dioxide); $('polSo2').textContent = f(cur?.sulphur_dioxide); $('polCo').textContent = f(cur?.carbon_monoxide);
  }

  function renderMetrics(w) {
    const cur = w.current, d = w.daily, h = w.hourly;
    const hIdx = Math.max(0, h.time.findIndex(t => t.slice(0, 13) >= (cur.time || '').slice(0, 13)));
    const sr = d.sunrise[0] || '', ss = d.sunset[0] || '';
    $('sunriseTime').textContent = sr.slice(11, 16) || '--:--'; $('sunsetTime').textContent = ss.slice(11, 16) || '--:--';
    if (sr && ss) {
      const p = Math.min(1, Math.max(0, (Date.parse(cur.time) - Date.parse(sr)) / Math.max(1, Date.parse(ss) - Date.parse(sr))));
      $('sunDot').setAttribute('cx', ((1 - p) ** 2 * 16 + 2 * (1 - p) * p * 90 + p ** 2 * 164).toFixed(1));
      $('sunDot').setAttribute('cy', ((1 - p) ** 2 * 70 + 2 * (1 - p) * p * 4 + p ** 2 * 70).toFixed(1));
      $('sunProgressPath').setAttribute('stroke-dasharray', `${(190 * p).toFixed(1)} 190`);
    }
    const wd = cur.wind_direction_10m || 0, wk = cur.wind_speed_10m || 0;
    $('compassArrow').style.transform = `rotate(${wd}deg)`; $('compassVal').textContent = `${kmhToBeaufort(wk)}级`;
    $('windDetail').textContent = `${degToDir(wd)} ${wk.toFixed(1)}km/h · 阵风${(cur.wind_gusts_10m || 0).toFixed(1)}`;
    const uv = Number(h.uv_index[hIdx] || 0), uvm = getUvMeta(uv);
    $('uvVal').textContent = uv.toFixed(1); $('uvLevel').textContent = `${uvm.level}（峰值 ${Number(d.uv_index_max[0] || 0).toFixed(1)}）`; $('uvTip').textContent = uvm.tip;
    $('visVal').textContent = `${((h.visibility[hIdx] || 10000) / 1000).toFixed(1)} km`;
    $('dewVal').textContent = `露点 ${Math.round(h.dew_point_2m[hIdx] || 0)}°C`;
    $('cloudVal').textContent = `总云量 ${Math.round(cur.cloud_cover)}%`;
  }

  function renderLifeIndices(w, wonders) {
    const t = w.current.temperature_2m, pop = w.daily.precipitation_probability_max[0] || 0, uvm = w.daily.uv_index_max[0] || 0;
    const cloth = t >= 28 ? ['轻薄短袖','透气棉麻防暑'] : (t >= 22 ? ['长袖/薄衫','舒适宜人'] : (t >= 15 ? ['卫衣/针织','微凉叠穿'] : (t >= 8 ? ['毛衣/大衣','注意防风保暖'] : ['羽绒服','裹紧防寒'])));
    $('lifeGrid').innerHTML = [
      { ico: '🧥', title: '穿衣建议', val: cloth[0], desc: cloth[1] },
      { ico: '☂️', title: '带伞提醒', val: pop >= 50 ? '必带雨伞' : (pop >= 25 ? '建议备伞' : '晴好无忧'), desc: `今日降水概率 ${pop}%` },
      { ico: '📸', title: '约会出片', val: (wonders?.sunset0?.score >= 65) ? '绝佳晚霞' : '日常打卡', desc: '去「🌈奇观」看黄金窗' },
      { ico: '🧴', title: '防晒指数', val: uvm >= 6 ? '加强防晒' : '适度防晒', desc: `紫外线峰值 ${uvm.toFixed(1)}` },
    ].map(it => `<div class="life-item"><div class="life-ico">${it.ico}</div><div><div class="life-title">${it.title}</div><div class="life-val">${it.val}</div><div class="life-desc">${it.desc}</div></div></div>`).join('');
  }

  function setAvatarStable(hostEl, key, html) {
    if (!hostEl) return;
    if (hostEl.dataset.avatarKey === key) return;
    hostEl.dataset.avatarKey = key;
    hostEl.innerHTML = html;
  }

  function getHeartTodayRemaining() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.growth.todayDate !== today) {
      state.growth.todayDate = today;
      state.growth.todayCount = 0;
      saveJson(LS.GROWTH, state.growth);
    }
    return Math.max(0, HEART_DAILY_LIMIT - (state.growth.todayCount || 0));
  }

  function getGrowthStatus() {
    if (window.Bunny3DMascot) return window.Bunny3DMascot.getGrowthInfo(state.growth.totalHearts || 0);
    return { cur: { lv: 1, name: '小奶团', scale: 0.72, badge: '🍼 Lv.1 小奶团' }, next: { need: 15, name: '软萌幼崽' }, pts: state.growth.totalHearts || 0 };
  }

  // ==================== 💕 首页：企鹅 🐧 & 小羊 🐑 3D 双人成长舞台 ====================
  function renderCoupleView() {
    const c = state.couple;
    const dayMode = c.dayMode || 'meet'; // 支持「认识第X天 / 在一起第X天」一键切换
    const baseDate = dayMode === 'meet' ? (c.meetDate || c.loveDate || defaultLoveDate) : (c.loveDate || defaultLoveDate);
    const days = Math.max(1, Math.floor((Date.now() - Date.parse(baseDate)) / 86400000) + 1);
    $('loveDaysPill').textContent = dayMode === 'meet' ? `🌱 认识第 ${days} 天 ⇄` : `💕 在一起第 ${days} 天 ⇄`;
    $('coupleMyName').textContent = c.myName || (c.role === 'B' ? '小羊' : '企鹅');
    $('couplePartnerName').textContent = c.partnerName || (c.role === 'B' ? '企鹅' : '小羊');
    $('dwMyRoleIco').textContent = c.role === 'B' ? '🐑' : '🐧';
    $('dwPtRoleIco').textContent = c.role === 'B' ? '🐧' : '🐑';

    // #5 受邀进入的小羊隐藏「⚙️ 配对」与同步设置按钮，仅创建房间的企鹅可见
    const hideSetup = !!c.isInvited;
    if ($('btnOpenCoupleSetup')) $('btnOpenCoupleSetup').style.display = hideSetup ? 'none' : '';
    if ($('btnSyncBadge')) $('btnSyncBadge').style.display = hideSetup ? 'none' : '';

    // #6 成长进度与今日爱心剩余次数
    const gInfo = getGrowthStatus();
    const hRem = getHeartTodayRemaining();
    if ($('growthBadgeText')) {
      $('growthBadgeText').textContent = gInfo.next
        ? `${gInfo.cur.badge} · 差${Math.max(1, gInfo.next.need - gInfo.pts)}❤️长大 · 今日${hRem}/${HEART_DAILY_LIMIT}`
        : `${gInfo.cur.badge} · 已满级 ✨ · 今日${hRem}/${HEART_DAILY_LIMIT}`;
    }

    const myWmo = state.weather ? getWmo(state.weather.current.weather_code, state.weather.current.is_day) : { theme: 'clear', text: '--', icon: '☀️' };
    const ptWmo = state.partnerWeather ? getWmo(state.partnerWeather.current.weather_code, state.partnerWeather.current.is_day) : { theme: 'cloudy', text: '加载中', icon: '⛅' };

    const myKind = c.role === 'B' ? 'sheep' : 'penguin';
    const ptKind = c.role === 'B' ? 'penguin' : 'sheep';
    const myDay = state.weather ? state.weather.current.is_day : 1;
    const ptDay = state.partnerWeather ? state.partnerWeather.current.is_day : 1;
    const usingPhoto = window.BunnyPlus?.isUsingPhotoAvatar?.() || false;

    // 优先使用图 2 同款超萌 3D 立体企鹅 & 3D 小羊（随爱心成长等级一步步长大！）
    if (!usingPhoto || !window.BunnyPlus?.hasPhotoAvatar?.(c.role)) {
      if (!window.Bunny3DMascot?.mountMini3D('coupleMyAvatar', myKind, gInfo.cur.lv, gInfo.cur.scale)) {
        setAvatarStable($('coupleMyAvatar'), `svg_${myKind}_${myWmo.theme}_${myDay}`, renderCharacterSvg(myKind, myWmo.theme, myDay));
      }
    }
    const ptRole = c.role === 'B' ? 'A' : 'B';
    if (!usingPhoto || !window.BunnyPlus?.hasPhotoAvatar?.(ptRole)) {
      if (!window.Bunny3DMascot?.mountMini3D('couplePartnerAvatar', ptKind, gInfo.cur.lv, gInfo.cur.scale)) {
        setAvatarStable($('couplePartnerAvatar'), `svg_${ptKind}_${ptWmo.theme}_${ptDay}`, renderCharacterSvg(ptKind, ptWmo.theme, ptDay));
      }
    }

    const dist = Math.round(haversineKm(state.city.lat, state.city.lon, state.partnerCity.lat, state.partnerCity.lon));
    $('coupleDistance').textContent = dist < 5 ? '同城相伴 💕' : `相距 ${dist} km`;

    const myTemp = state.weather ? Math.round(state.weather.current.temperature_2m) : null;
    const ptTemp = state.partnerWeather ? Math.round(state.partnerWeather.current.temperature_2m) : null;
    if (myTemp != null && ptTemp != null) {
      const diff = ptTemp - myTemp;
      $('coupleTempDiff').textContent = diff === 0 ? '同温同暖' : (diff > 0 ? `TA 热 ${diff}°` : `TA 冷 ${Math.abs(diff)}°`);
    }

    $('dwMyCity').textContent = state.city.name; $('dwMyIcon').textContent = myWmo.icon; $('dwMyTemp').textContent = myTemp != null ? `${myTemp}°` : '--°';
    $('dwMyDesc').textContent = myWmo.text;
    $('dwMySub').textContent = state.weather ? `湿度 ${Math.round(state.weather.current.relative_humidity_2m)}% · 晚霞 ${state.wonders?.sunset0?.score ?? '--'}分` : '--';

    $('dwPartnerCity').textContent = state.partnerCity.name; $('dwPartnerIcon').textContent = ptWmo.icon; $('dwPartnerTemp').textContent = ptTemp != null ? `${ptTemp}°` : '--°';
    $('dwPartnerDesc').textContent = ptWmo.text;
    $('dwPartnerSub').textContent = state.partnerWeather ? `湿度 ${Math.round(state.partnerWeather.current.relative_humidity_2m)}% · 晚霞 ${state.partnerSunsetScore ?? '--'}分` : '同步中...';

    // 天气Tab里的双城对比卡片同步填充
    if ($('dcMyCity')) {
      $('dcMyRoleIco').textContent = c.role === 'B' ? '🐑' : '🐧';
      $('dcPtRoleIco').textContent = c.role === 'B' ? '🐧' : '🐑';
      $('dcMyCity').textContent = state.city.name; $('dcMyIcon').textContent = myWmo.icon; $('dcMyTemp').textContent = myTemp != null ? `${myTemp}°` : '--°'; $('dcMyDesc').textContent = myWmo.text;
      $('dcMySub').textContent = state.weather ? `湿度 ${Math.round(state.weather.current.relative_humidity_2m)}% · 晚霞 ${state.wonders?.sunset0?.score ?? '--'}分` : '--';
      $('dcPartnerCity').textContent = state.partnerCity.name; $('dcPartnerIcon').textContent = ptWmo.icon; $('dcPartnerTemp').textContent = ptTemp != null ? `${ptTemp}°` : '--°'; $('dcPartnerDesc').textContent = ptWmo.text;
      $('dcPartnerSub').textContent = state.partnerWeather ? `湿度 ${Math.round(state.partnerWeather.current.relative_humidity_2m)}% · 晚霞 ${state.partnerSunsetScore ?? '--'}分` : '同步中...';
    }

    let tip = `💌 ${c.partnerName}在${state.partnerCity.name}，目前 ${ptWmo.text} ${ptTemp ?? '--'}°。`;
    if (state.partnerWeather) {
      const ptPop = state.partnerWeather.daily.precipitation_probability_max[0] || 0;
      if (ptWmo.theme === 'rain' || ptWmo.theme === 'storm' || ptPop >= 55) tip = `☔ ${c.partnerName}在${state.partnerCity.name}今日降雨概率 ${ptPop}%，快拍拍 TA 记得带伞~`;
      else if (myTemp != null && ptTemp != null && ptTemp <= myTemp - 5) tip = `🧥 ${state.partnerCity.name}比你这边冷 ${myTemp - ptTemp}°C，快叮嘱 ${c.partnerName} 多穿外套！`;
      else if (state.partnerSunsetScore >= 70) tip = `🌇 ${c.partnerName}那边今晚晚霞 ${state.partnerSunsetScore} 分！快约 TA 拍一张天空寄给你~`;
      else if (dist < 10) tip = `💕 企鹅和小羊在同一座城市，今天一起去散步看落日吧~`;
    }
    $('coupleCareTip').textContent = tip;
    if ($('dcCareTip')) $('dcCareTip').textContent = tip;

    const dot = $('syncDot'), syncEl = $('coupleSyncStatus');
    const ptTag = c.role === 'B' ? '🐧企鹅' : '🐑小羊';
    const partnerJoined = !!(c.roomCode && state.sync.partnerSeenTs > 0);
    // 对方尚未加入时置灰变暗，加入后立刻点亮彩色——一眼看清，删掉杂乱同步文字条
    $('partnerHeroSide')?.classList.toggle('partner-offline', !partnerJoined);
    $('partnerWeatherBox')?.classList.toggle('partner-offline', !partnerJoined);
    if ($('partnerOfflineTag')) {
      $('partnerOfflineTag').style.display = partnerJoined ? 'none' : 'inline-block';
      $('partnerOfflineTag').textContent = c.roomCode ? `等待 ${ptTag}` : '未配对';
    }

    if (!c.roomCode) {
      dot.className = 'sync-dot';
      if (syncEl) { syncEl.style.display = 'block'; syncEl.textContent = '点右上角「⚙️ 配对」开始双人同步'; }
    } else if (state.sync.status === 'online') {
      dot.className = 'sync-dot online';
      if (syncEl) syncEl.style.display = 'none';
    } else {
      dot.className = 'sync-dot connecting';
      if (syncEl) syncEl.style.display = 'none';
    }

    $('pokeFeed').innerHTML = state.feed.pokes.slice(0, 6).map(p => `
      <div class="poke-item" data-pkid="${p.id}">
        <span><b>${escapeHtml(p.fromName)}</b>：${escapeHtml(p.text)}</span>
        <span class="poke-right"><time>${fmtTimeShort(p.ts)}</time><button type="button" class="note-del-btn" data-del-poke="${p.id}" title="删除">✕</button></span>
      </div>
    `).join('') || '<div class="wish-empty-hint">点上面任意按钮给 TA 发个贴贴吧 💕</div>';
    $('pokeFeed').querySelectorAll('[data-del-poke]').forEach(btn => btn.addEventListener('click', () => {
      publishCoupleEvent('poke_del', { id: btn.dataset.delPoke });
    }));

    $('notesWall').innerHTML = state.feed.notes.slice(0, 15).map(n => `
      <div class="note-card ${n.role !== state.couple.role ? 'from-partner' : ''}" data-nid="${n.id}">
        <div class="note-meta">
          <span>${n.role === 'B' ? '🐑' : '🐧'} ${escapeHtml(n.fromName)}</span>
          <span style="display:inline-flex;align-items:center;gap:6px">${fmtTimeShort(n.ts)} <button type="button" class="note-del-btn" data-del-note="${n.id}" title="删除便利贴">✕</button></span>
        </div>
        <div>${escapeHtml(n.text)}</div>
      </div>
    `).join('') || '<div class="wish-empty-hint">便利贴墙空空的，给 TA 留一句暖心小纸条吧~</div>';
    $('notesWall').querySelectorAll('[data-del-note]').forEach(btn => btn.addEventListener('click', () => {
      publishCoupleEvent('note_del', { id: btn.dataset.delNote });
      showToast('🗑️ 已删除这条便利贴');
    }));

    const wList = state.feed.wishes;
    $('wishCountBadge').textContent = `${wList.length} 项`;
    $('wishEmptyHint').style.display = wList.length ? 'none' : 'block';
    $('wishList').innerHTML = wList.map(item => `
      <div class="wish-item ${item.done ? 'done' : ''}" data-wid="${item.id}">
        <button type="button" class="wish-check" data-action="toggle">${item.done ? '✓' : ''}</button>
        <div class="wish-body"><div class="wish-title">${escapeHtml(item.title)}</div><div class="wish-meta">${escapeHtml(item.meta)} · ${escapeHtml(item.by)}</div></div>
        <button type="button" class="wish-del" data-action="del">✕</button>
      </div>
    `).join('');
    $('wishList').querySelectorAll('.wish-item').forEach(node => {
      node.querySelector('[data-action="toggle"]').addEventListener('click', () => {
        const t = state.feed.wishes.find(x => x.id === node.dataset.wid);
        if (t) { publishCoupleEvent('wish_toggle', { id: t.id, done: !t.done }); if (!t.done) spawnHearts(8); }
      });
      node.querySelector('[data-action="del"]').addEventListener('click', () => publishCoupleEvent('wish_del', { id: node.dataset.wid }));
    });

    renderPresenceBar();

    if (window.BunnyPlus) {
      window.BunnyPlus.renderAvatars();
      window.BunnyPlus.renderWxStatuses();
      window.BunnyPlus.renderPeriod();
    }
  }

  // ==================== 实时同屏感知 ====================
  function myPresenceAgreed() {
    const snap = window.BunnyPlus?.exportSnapshot ? window.BunnyPlus.exportSnapshot() : null;
    return snap?.consent?.[state.couple.role]?.presence !== false;
  }
  function renderPresenceBar() {
    const bar = $('presenceBar'), txt = $('presenceText');
    if (!bar) return;
    const bothAgreed = window.BunnyPlus?.isMutualAgreed ? window.BunnyPlus.isMutualAgreed('presence') : false;
    const fresh = (Date.now() - (state.partnerPresence.ts || 0)) < 40 * 1000;
    const tab = state.partnerPresence.tab;
    if (bothAgreed && fresh && tab) {
      bar.style.display = 'block';
      bar.classList.add('online');
      txt.textContent = `${state.couple.partnerName} 正在逛「${TAB_LABEL[tab] || '小屋'}」`;
    } else {
      bar.style.display = 'none';
    }
  }
  function sendPresence() {
    if (!state.couple.roomCode || !myPresenceAgreed()) return;
    publishCoupleEvent('presence', { tab: state.activeTab, ts: Date.now() });
  }

  // ==================== 双人跨网同步调度（EMQX 实时推送 + KVDB 分角色持久化） ====================
  const makeEventId = () => Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

  function buildFullSnapshot() {
    return {
      profile: { name: state.couple.myName, loveDate: state.couple.loveDate, meetDate: state.couple.meetDate || state.couple.loveDate, dayMode: state.couple.dayMode || 'meet', totalHearts: state.growth.totalHearts || 0, city: state.city },
      plus: window.BunnyPlus ? window.BunnyPlus.exportSnapshot() : null,
      home: window.BunnyHome ? window.BunnyHome.exportSnapshot() : null,
      aiMemory: window.BunnyAI ? window.BunnyAI.exportSharedMemory() : '',
      photoManifest: window.BunnyPlus?.exportPhotoManifest ? window.BunnyPlus.exportPhotoManifest() : [],
      musicManifest: window.BunnyAudio?.exportManifest ? window.BunnyAudio.exportManifest() : [],
    };
  }

  async function publishCoupleEvent(type, payload) {
    const evt = { id: makeEventId(), type, role: state.couple.role, fromName: state.couple.myName, ts: Date.now(), payload };
    applyCoupleEvent(evt, false);
    if (!state.couple.roomCode) return;
    if (window.BunnySync) window.BunnySync.publish(evt);
  }

  function applyCoupleEvent(evt, isRemote = true) {
    if (!evt || !evt.id) return;
    const isManifest = evt.type === 'bgm_manifest_sync' || evt.type === 'photo_manifest_sync';
    if (!isManifest && state.feed.seenIds.includes(evt.id)) return;
    if (!isManifest) {
      state.feed.seenIds.push(evt.id);
      if (state.feed.seenIds.length > 220) state.feed.seenIds = state.feed.seenIds.slice(-160);
    }
    const fromPartner = evt.role && evt.role !== state.couple.role;

    if (evt.type === 'profile' && fromPartner) {
      const p = evt.payload || {};
      if (p.name) state.couple.partnerName = p.name;
      if (p.loveDate) state.couple.loveDate = p.loveDate;
      if (p.meetDate) state.couple.meetDate = p.meetDate;
      if (p.dayMode) state.couple.dayMode = p.dayMode;
      if (typeof p.totalHearts === 'number' && p.totalHearts > (state.growth.totalHearts || 0)) {
        state.growth.totalHearts = p.totalHearts; saveJson(LS.GROWTH, state.growth);
        window.BunnyHome?.refreshGrowth?.();
      }
      if (p.city && p.city.lat) {
        const ch = Math.abs(p.city.lat - state.partnerCity.lat) > 0.02 || Math.abs(p.city.lon - state.partnerCity.lon) > 0.02;
        state.partnerCity = p.city; saveJson(LS.PARTNER_CITY, p.city);
        if (ch) { fetchPartnerWeather(); fetchPartnerFull(); }
      }
      saveJson(LS.COUPLE, state.couple);
    } else if (evt.type === 'presence' && fromPartner) {
      state.partnerPresence = { tab: evt.payload.tab, ts: evt.ts || Date.now() };
      renderPresenceBar();
    } else if (evt.type === 'poke') {
      const delP = state.feed.deletedPokes || [];
      if (!delP.includes(evt.id) && !state.feed.pokes.some(x => x.id === evt.id)) {
        state.feed.pokes.unshift({ id: evt.id, role: evt.role, fromName: evt.fromName || 'TA', text: evt.payload.text, ts: evt.ts });
        state.feed.pokes = state.feed.pokes.slice(0, 20);
        if (isRemote && fromPartner) {
          spawnHearts(12); showToast(`💌 ${evt.fromName}：${evt.payload.text}`);
          if (state.activeTab !== 'viewCouple') $('coupleUnreadDot').classList.add('show');
        }
      }
    } else if (evt.type === 'poke_del' && evt.payload?.id) {
      if (!Array.isArray(state.feed.deletedPokes)) state.feed.deletedPokes = [];
      if (!state.feed.deletedPokes.includes(evt.payload.id)) state.feed.deletedPokes.push(evt.payload.id);
      state.feed.deletedPokes = state.feed.deletedPokes.slice(-150);
      state.feed.pokes = state.feed.pokes.filter(x => x.id !== evt.payload.id);
    } else if (evt.type === 'poke_clear') {
      if (!Array.isArray(state.feed.deletedPokes)) state.feed.deletedPokes = [];
      state.feed.pokes.forEach(x => { if (!state.feed.deletedPokes.includes(x.id)) state.feed.deletedPokes.push(x.id); });
      state.feed.deletedPokes = state.feed.deletedPokes.slice(-200);
      state.feed.pokes = [];
    } else if (evt.type === 'heart_grow' && fromPartner) {
      const remotePts = Number(evt.payload?.totalHearts || 0);
      if (remotePts > (state.growth.totalHearts || 0)) {
        const oldLv = getGrowthStatus().cur.lv;
        state.growth.totalHearts = remotePts;
        saveJson(LS.GROWTH, state.growth);
        const newInfo = getGrowthStatus();
        window.Bunny3DMascot?.bounceAllMinis?.();
        window.BunnyHome?.refreshGrowth?.();
        if (newInfo.cur.lv > oldLv) {
          spawnHearts(20, ['👑', '✨', '🐧', '🐑', '💕']);
          showToast(`🎉 升级啦！企鹅和小羊长成了【${newInfo.cur.badge}】！`);
        }
      }
    } else if (evt.type === 'note') {
      const delSet = state.feed.deletedNotes || [];
      if (!delSet.includes(evt.id) && !state.feed.notes.some(n => n.id === evt.id)) {
        state.feed.notes.unshift({ id: evt.id, role: evt.role, fromName: evt.fromName || 'TA', text: evt.payload.text, ts: evt.ts });
        state.feed.notes = state.feed.notes.slice(0, 30);
        if (isRemote && fromPartner) {
          showToast(`📝 ${evt.fromName} 贴了新便利贴`);
          if (state.activeTab !== 'viewCouple') $('coupleUnreadDot').classList.add('show');
        }
      }
    } else if (evt.type === 'note_del' && evt.payload?.id) {
      if (!Array.isArray(state.feed.deletedNotes)) state.feed.deletedNotes = [];
      if (!state.feed.deletedNotes.includes(evt.payload.id)) state.feed.deletedNotes.push(evt.payload.id);
      state.feed.deletedNotes = state.feed.deletedNotes.slice(-120);
      state.feed.notes = state.feed.notes.filter(n => n.id !== evt.payload.id);
    } else if (evt.type === 'wish_add') {
      if (!state.feed.wishes.some(w => w.id === evt.payload.id)) state.feed.wishes.unshift(evt.payload);
      if (isRemote && fromPartner) { spawnHearts(8, ['🌈','🌇','💕']); showToast(`🌟 ${evt.fromName} 约你：${evt.payload.title}`); }
    } else if (evt.type === 'wish_toggle') {
      const t = state.feed.wishes.find(w => w.id === evt.payload.id); if (t) t.done = !!evt.payload.done;
    } else if (evt.type === 'wish_del') {
      state.feed.wishes = state.feed.wishes.filter(w => w.id !== evt.payload.id);
    } else {
      if (window.BunnyPlus) window.BunnyPlus.applyRemoteEvent(evt, fromPartner);
      if (window.BunnyAudio && fromPartner) window.BunnyAudio.applyRemoteEvent(evt);
      if (window.BunnyAI && fromPartner) window.BunnyAI.applyRemoteEvent(evt);
      if (window.BunnyHome && fromPartner) window.BunnyHome.applyRemoteEvent(evt, fromPartner);
    }

    saveJson(LS.FEED, state.feed);
    renderCoupleView();
  }

  function stopCoupleSync() {
    if (window.BunnySync) window.BunnySync.stop();
    state.sync.status = 'idle';
    state.sync.realtime = false;
    state.sync.partnerSeenTs = 0;
  }

  async function startCoupleSync() {
    stopCoupleSync();
    const code = (state.couple.roomCode || '').trim();
    if (!code) { renderCoupleView(); return; }
    state.sync.status = 'connecting';
    renderCoupleView();

    if (window.BunnySync) {
      window.BunnySync.start({
        roomCode: code,
        role: state.couple.role,
        getSnapshot: buildFullSnapshot,
        onEvent: (ev, isRemote) => applyCoupleEvent(ev, isRemote),
        onKicked: reason => {
          state.couple.roomCode = '';
          state.feed = { pokes: [], notes: [], wishes: [], seenIds: [] };
          state.sync.status = 'idle';
          state.sync.partnerSeenTs = 0;
          saveJson(LS.COUPLE, state.couple);
          saveJson(LS.FEED, state.feed);
          renderCoupleView();
          appAlert(`${reason || '房主已踢出并重置小屋暗号'}。\n\n本机旧房间连接已自动断开，请向对方索取最新邀请链接重新进入。`, { title: '🚫 房间已重置' });
        },
        onStatus: s => {
          state.sync.status = s.online ? 'online' : 'connecting';
          state.sync.realtime = !!s.realtime;
          state.sync.partnerSeenTs = s.partnerSeenTs || 0;
          renderCoupleView();
          renderSyncTelemetry();
        },
      });
      // 连入房间后自动把之前本机已选好的本地照片和歌曲也补同步到云端
      setTimeout(() => {
        window.BunnyPlus?.syncPendingPhotos?.();
        window.BunnyAudio?.syncPendingLocalTracks?.();
      }, 1200);
    }
  }

  function broadcastMyProfile() {
    if (!state.couple.roomCode) return;
    publishCoupleEvent('profile', { name: state.couple.myName, loveDate: state.couple.loveDate, city: state.city });
    if (window.BunnySync) window.BunnySync.flushNow();
  }

  function checkInviteParams() {
    const p = new URLSearchParams(location.search);
    const room = p.get('room'); if (!room) return;
    state.couple.roomCode = room;
    if (p.get('role') === 'A' || p.get('role') === 'B') state.couple.role = p.get('role');
    if (p.get('my')) state.couple.myName = p.get('my');
    if (p.get('partner')) state.couple.partnerName = p.get('partner');
    if (p.get('love')) state.couple.loveDate = p.get('love');
    if (p.get('meet')) state.couple.meetDate = p.get('meet');
    if (p.get('invited') === '1' || p.get('role') === 'B') state.couple.isInvited = true;
    saveJson(LS.COUPLE, state.couple);
    try { history.replaceState({}, '', location.pathname); } catch {}
    showToast(`💕 已自动连入企鹅与小羊小屋「${room}」`);
  }

  // ==================== 城市选择 & 导航切换 & 事件 ====================
  function openCityDrawer(target = 'mine') {
    state.cityPickTarget = target;
    $('cityDrawerTitle').textContent = target === 'partner' ? '🐑 选择 TA 的所在城市' : '🐧 选择我的所在城市';
    $('cityDrawer').classList.add('open');
    $('savedCityList').innerHTML = state.savedCities.map((c, i) => `<div class="saved-item" data-idx="${i}"><div><strong>${c.name}</strong><div class="sr-sub">${c.region || ''}</div></div>${state.savedCities.length > 1 ? `<button type="button" class="del-city-btn" data-del="${i}">移除</button>` : ''}</div>`).join('');
    $('savedCityList').querySelectorAll('.saved-item').forEach(n => n.addEventListener('click', e => {
      if (e.target.dataset.del !== undefined) { e.stopPropagation(); state.savedCities.splice(Number(e.target.dataset.del), 1); saveJson(LS.SAVED, state.savedCities); openCityDrawer(target); return; }
      applyPickedCity(state.savedCities[Number(n.dataset.idx)]); $('cityDrawer').classList.remove('open');
    }));
    $('hotChips').innerHTML = HOT_CITIES.map((c, i) => `<button type="button" class="hot-chip" data-hot="${i}">${c.name}</button>`).join('');
    $('hotChips').querySelectorAll('.hot-chip').forEach(b => b.addEventListener('click', () => { applyPickedCity(HOT_CITIES[Number(b.dataset.hot)]); $('cityDrawer').classList.remove('open'); }));
  }

  async function doCitySearch() {
    const q = $('citySearchInput').value.trim(); if (!q) return;
    $('searchResults').innerHTML = '<div class="sr-sub">正在搜索全球城市...</div>';
    try {
      const list = (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=zh&format=json`).then(r => r.json())).results || [];
      $('searchResults').innerHTML = list.length ? list.map((it, i) => `<div class="sr-item" data-s="${i}"><div><strong>${it.name}</strong><div class="sr-sub">${[it.admin1, it.country].filter(Boolean).join(' · ')}</div></div><span style="color:#2563eb;font-size:12px;font-weight:700">选择 ›</span></div>`).join('') : '<div class="sr-sub">未找到匹配城市</div>';
      $('searchResults').querySelectorAll('.sr-item').forEach(n => n.addEventListener('click', () => {
        const it = list[Number(n.dataset.s)];
        applyPickedCity({ name: it.name, region: it.admin1 || it.country || '', lat: it.latitude, lon: it.longitude });
        $('searchResults').innerHTML = ''; $('citySearchInput').value = ''; $('cityDrawer').classList.remove('open');
      }));
    } catch { $('searchResults').innerHTML = '<div class="sr-sub">搜索失败</div>'; }
  }

  async function applyPickedCity(city) {
    if (state.cityPickTarget === 'partner') {
      state.partnerCity = city; saveJson(LS.PARTNER_CITY, city);
      await fetchPartnerWeather(); fetchPartnerFull();
      showToast(`已更新 ${state.couple.partnerName} 的城市为 ${city.name}`);
      return;
    }
    state.city = city; saveJson(LS.CITY, city);
    if (!state.savedCities.some(c => Math.abs(c.lat - city.lat) < 0.05 && Math.abs(c.lon - city.lon) < 0.05)) {
      state.savedCities.unshift(city); if (state.savedCities.length > 10) state.savedCities.pop(); saveJson(LS.SAVED, state.savedCities);
    }
    await refreshData(); broadcastMyProfile();
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === tabId));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    window.BunnyAudio?.setActiveTab?.(tabId);
    if (tabId === 'viewCouple') { $('coupleUnreadDot').classList.remove('show'); renderCoupleView(); }
    else if (tabId === 'viewHome') { if (window.BunnyHome) window.BunnyHome.render(); }
    else if (tabId === 'viewAi') { if (window.BunnyAI) window.BunnyAI.render(); }
    else if (tabId === 'viewMemories') { if (window.BunnyPlus) window.BunnyPlus.renderAll(); }
    else if (tabId === 'viewWeather') {
      renderWeatherByPerspective();
      setTimeout(() => { if (state.wonders?.tide?.available) drawTideCanvas(state.wonders.tide); }, 60);
    }
    sendPresence();
  }

  function renderWeatherByPerspective() {
    const bothCard = $('dualCompareCard');
    if (state.perspective === 'both') {
      if (bothCard) bothCard.style.display = 'block';
      renderAll();
    } else {
      if (bothCard) bothCard.style.display = 'none';
      if (state.perspective === 'partner' && state.partnerFull) {
        renderAll({ w: state.partnerFull.weather, aqi: state.partnerFull.aqi, marine: state.partnerFull.marine, city: state.partnerCity });
      } else if (state.perspective === 'partner') {
        showToast('正在同步 TA 的完整天气...');
        fetchPartnerFull();
        renderAll();
      } else {
        renderAll();
      }
    }
  }

  function setPerspective(p) {
    state.perspective = p;
    document.querySelectorAll('#wonderPerspectiveSeg button').forEach(b => b.classList.toggle('active', b.dataset.p === p));
    renderWeatherByPerspective();
  }

  async function refreshData() {
    $('btnRefresh').classList.add('spinning');
    try {
      const b = await fetchCityBundle(state.city);
      state.weather = b.weather; state.aqi = b.aqi; state.marine = b.marine;
      if (state.perspective !== 'partner') renderAll();
    } catch { showToast('天气刷新失败，请检查网络'); }
    finally { $('btnRefresh').classList.remove('spinning'); }
  }

  function bindEvents() {
    $('btnCities').addEventListener('click', () => openCityDrawer('mine'));
    $('btnLocationTitle').addEventListener('click', () => openCityDrawer('mine'));
    $('btnChangePartnerCity').addEventListener('click', () => openCityDrawer('partner'));
    $('btnJumpWeather').addEventListener('click', () => switchTab('viewWeather'));
    $('btnCloseDrawer').addEventListener('click', () => $('cityDrawer').classList.remove('open'));
    $('cityDrawer').addEventListener('click', e => { if (e.target === $('cityDrawer')) $('cityDrawer').classList.remove('open'); });
    $('btnCitySearch').addEventListener('click', doCitySearch);
    $('citySearchInput').addEventListener('keydown', e => { if (e.key === 'Enter') doCitySearch(); });
    $('btnRefresh').addEventListener('click', () => { refreshData(); fetchPartnerWeather(); window.BunnySync?.flushNow(); window.BunnySync?.pullNow(); showToast('已刷新双城天气与情侣同步'); });
    $('btnSyncBadge').addEventListener('click', openCoupleSetup);
    $('btnOpenWonders').addEventListener('click', () => { setWeatherSubTab('panelWonders'); switchTab('viewWeather'); });

    $('btnLocate').addEventListener('click', () => {
      if (!navigator.geolocation) { showToast('浏览器不支持定位'); return; }
      showToast('正在获取当前位置...');
      navigator.geolocation.getCurrentPosition(pos => { state.cityPickTarget = 'mine'; applyPickedCity({ name: '当前位置', region: `${pos.coords.latitude.toFixed(2)}°N`, lat: pos.coords.latitude, lon: pos.coords.longitude }); }, () => showToast('定位未授权'), { timeout: 8000 });
    });

    $('mascotBtn').addEventListener('click', () => {
      spawnHearts(6, ['🐧', '🐑', '✨', '💗']);
      const w = state.wonders;
      const lines = [
        `今晚晚霞评分 ${w?.sunset0?.score ?? '--'} 分，记得抬头看天空 🌇`,
        `${state.couple.partnerName}在${state.partnerCity.name}，去首页给 TA 发个贴贴吧 💕`,
        `明日日出云海概率 ${w?.cloudSea?.prob ?? '--'}%，今夜观星 ${w?.star?.score ?? '--'} 分 ✨`,
      ];
      $('heroSummary').textContent = (state.couple.role === 'B' ? '🐑 ' : '🐧 ') + lines[state.mascotTapIdx++ % lines.length];
    });

    $('wonderMiniGrid').querySelectorAll('.w-mini').forEach(el => el.addEventListener('click', () => {
      setWeatherSubTab('panelWonders');
      switchTab('viewWeather');
      setTimeout(() => $(el.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 90);
    }));

    document.querySelectorAll('.invite-wonder-btn').forEach(btn => btn.addEventListener('click', () => {
      const k = btn.dataset.wonder, w = state.wonders, city = state.city.name;
      const map = {
        sunset: [`🌇 一起看 ${city} 晚霞（${w?.sunset0?.score ?? '--'}分）`, `今日 ${w?.sunset0?.time ?? ''}`],
        tide: [`🌊 一起去 ${city} 海边赶海踏浪`, w?.tide?.extrema?.[0] ? `潮汐 ${w.tide.extrema[0].time}` : '海边约会'],
        cloudsea: [`☁️ 一起看 ${city} 云海日出（${w?.cloudSea?.prob ?? '--'}%）`, w?.cloudSea?.bestTime || '日出前后'],
        rainbow: [`🌈 一起等 ${city} 彩虹（${w?.rainbow?.prob ?? '--'}%）`, w?.rainbow?.bestTime || '雨后放晴'],
        star: [`🌌 今晚一起看 ${city} 星空（${w?.star?.score ?? '--'}分）`, '22:00 - 04:00'],
      };
      const [title, meta] = map[k] || ['✨ 一起看自然奇观', '今天'];
      publishCoupleEvent('wish_add', { id: makeEventId(), title, meta, by: state.couple.myName, done: false });
      spawnHearts(10, ['🌈','🌇','💕','🐧','🐑']);
      showToast(`💌 已加入共同愿望单并通知 ${state.couple.partnerName}！`);
    }));

    $('loveDaysPill')?.addEventListener('click', () => {
      state.couple.dayMode = (state.couple.dayMode || 'meet') === 'meet' ? 'love' : 'meet';
      saveJson(LS.COUPLE, state.couple);
      renderCoupleView();
      broadcastMyProfile();
      showToast(state.couple.dayMode === 'meet' ? '🌱 已切换为「认识天数」' : '💕 已切换为「在一起天数」');
    });

    $('btnOpenCoupleSetup').addEventListener('click', openCoupleSetup);
    $('btnCloseCoupleSetup').addEventListener('click', () => $('coupleSetupDrawer').classList.remove('open'));
    $('coupleSetupDrawer').addEventListener('click', e => { if (e.target === $('coupleSetupDrawer')) $('coupleSetupDrawer').classList.remove('open'); });
    $('btnGenRoom').addEventListener('click', () => { $('inpRoomCode').value = 'ps-' + Math.floor(100000 + Math.random() * 900000); });
    $('roleSwitch').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      $('roleSwitch').querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active');
      if (b.dataset.role === 'A' && (!$('inpMyName').value || $('inpMyName').value === '小羊')) { $('inpMyName').value = '企鹅'; $('inpPartnerName').value = '小羊'; }
      if (b.dataset.role === 'B' && (!$('inpMyName').value || $('inpMyName').value === '企鹅')) { $('inpMyName').value = '小羊'; $('inpPartnerName').value = '企鹅'; }
    }));
    $('btnSaveCoupleSetup').addEventListener('click', () => {
      state.couple.roomCode = $('inpRoomCode').value.trim();
      state.couple.role = $('roleSwitch').querySelector('button.active')?.dataset.role || 'A';
      state.couple.myName = $('inpMyName').value.trim() || (state.couple.role === 'B' ? '小羊' : '企鹅');
      state.couple.partnerName = $('inpPartnerName').value.trim() || (state.couple.role === 'B' ? '企鹅' : '小羊');
      state.couple.loveDate = $('inpLoveDate').value || defaultLoveDate;
      state.couple.meetDate = $('inpMeetDate')?.value || state.couple.loveDate;
      saveJson(LS.COUPLE, state.couple);
      $('coupleSetupDrawer').classList.remove('open');
      renderAll(); startCoupleSync();
      showToast(state.couple.roomCode ? `💕 已连入小屋「${state.couple.roomCode}」` : '已保存配置');
    });

    $('btnCopyInvite').addEventListener('click', async () => {
      const code = $('inpRoomCode').value.trim() || ('ps-' + Math.floor(100000 + Math.random() * 900000));
      $('inpRoomCode').value = code;
      const myR = $('roleSwitch').querySelector('button.active').dataset.role, ptR = myR === 'A' ? 'B' : 'A';
      const myN = $('inpMyName').value.trim() || (myR === 'B' ? '小羊' : '企鹅');
      const ptN = $('inpPartnerName').value.trim() || (myR === 'B' ? '企鹅' : '小羊');
      // 顺手先保存自己这边的房间配置，确保自己也在房间里
      state.couple.roomCode = code; state.couple.role = myR; state.couple.myName = myN; state.couple.partnerName = ptN;
      state.couple.loveDate = $('inpLoveDate').value || defaultLoveDate;
      state.couple.meetDate = $('inpMeetDate')?.value || state.couple.loveDate;
      saveJson(LS.COUPLE, state.couple);
      startCoupleSync();
      const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(code)}&role=${ptR}&my=${encodeURIComponent(ptN)}&partner=${encodeURIComponent(myN)}&love=${encodeURIComponent(state.couple.loveDate)}&meet=${encodeURIComponent(state.couple.meetDate || state.couple.loveDate)}&invited=1`;
      try { await navigator.clipboard.writeText(url); showToast('🔗 邀请链接已复制！微信发给 TA，点开即自动变身另一半并互通 💕'); }
      catch { await appPrompt('长按复制下方专属邀请链接发给 TA：', url, { title: '🔗 复制邀请链接', okText: '关闭', maxLength: 600, readOnly: true }); }
    });

    $('btnKickAndReinvite')?.addEventListener('click', async () => {
      const ok = await appConfirm('确定要踢出当前旧房间里的所有其他设备，并更换新暗号重新邀请 TA 吗？\n\n• 陌生/旧设备将被立即断开并清空旧聊天\n• 你自己手机上的照片、小屋、记忆都会完整保留并迁入新房间', { title: '🚫 踢出并换锁重邀', okText: '确认换锁', danger: true });
      if (!ok) return;
      if (window.BunnySync && state.couple.roomCode) {
        showToast('🚫 正在踢出旧房间并销毁旧通道...');
        await window.BunnySync.kickOldRoom();
      }
      const newCode = 'ps-' + Math.floor(100000 + Math.random() * 900000);
      $('inpRoomCode').value = newCode;
      const myR = $('roleSwitch').querySelector('button.active')?.dataset.role || state.couple.role || 'A';
      const ptR = myR === 'A' ? 'B' : 'A';
      const myN = $('inpMyName').value.trim() || (myR === 'B' ? '小羊' : '企鹅');
      const ptN = $('inpPartnerName').value.trim() || (myR === 'B' ? '企鹅' : '小羊');
      state.couple.roomCode = newCode;
      state.couple.role = myR;
      state.couple.myName = myN;
      state.couple.partnerName = ptN;
      state.couple.loveDate = $('inpLoveDate').value || defaultLoveDate;
      state.sync.partnerSeenTs = 0;
      saveJson(LS.COUPLE, state.couple);
      $('coupleSetupDrawer').classList.remove('open');
      renderCoupleView();
      await startCoupleSync();
      const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(newCode)}&role=${ptR}&my=${encodeURIComponent(ptN)}&partner=${encodeURIComponent(myN)}&love=${encodeURIComponent(state.couple.loveDate)}&meet=${encodeURIComponent(state.couple.meetDate || state.couple.loveDate)}&invited=1`;
      try {
        await navigator.clipboard.writeText(url);
        showToast(`✅ 已踢出旧房间并换锁「${newCode}」，新邀请链接已复制，快发给 TA！`);
      } catch {
        await appPrompt(`已换锁为 ${newCode}，长按复制下方新邀请链接发给 TA：`, url, { title: '🔗 新房间邀请链接', okText: '关闭', maxLength: 600, readOnly: true });
      }
    });

    $('btnManualSyncNow')?.addEventListener('click', async () => {
      if (!state.couple.roomCode) { showToast('请先填写并保存情侣暗号再同步哦~'); return; }
      showToast('🔄 正在执行双端强同步...');
      try {
        await window.BunnySync?.flushNow?.();
        await window.BunnySync?.pullNow?.();
        renderSyncTelemetry();
        showToast('✅ 已完成双向云端同步');
      } catch { showToast('⚠️ 网络波动，已加入自动重发队列'); }
    });

    // #6 每日限 10 次爱心贴贴，累计升级让 3D 企鹅和小羊一步步长大！
    $('btnHeartPulse').addEventListener('click', () => {
      const rem = getHeartTodayRemaining();
      if (rem <= 0) {
        showToast(`💗 今天 ${HEART_DAILY_LIMIT} 次爱心贴贴已送满啦，明天再来一起喂大企鹅和小羊吧~`);
        return;
      }
      const oldLv = getGrowthStatus().cur.lv;
      state.growth.todayCount = (state.growth.todayCount || 0) + 1;
      state.growth.totalHearts = (state.growth.totalHearts || 0) + 1;
      saveJson(LS.GROWTH, state.growth);
      const newInfo = getGrowthStatus();

      spawnHearts(newInfo.cur.lv > oldLv ? 22 : 12);
      window.Bunny3DMascot?.bounceAllMinis?.();
      publishCoupleEvent('heart_grow', { totalHearts: state.growth.totalHearts });
      publishCoupleEvent('poke', { text: `送出了一颗成长爱心 💗（${newInfo.cur.badge}）` });
      if (newInfo.cur.lv > oldLv) {
        window.BunnyHome?.refreshGrowth?.();
        showToast(`🎉 升级长大啦！企鹅和小羊进化成了【${newInfo.cur.badge}】！`);
      } else {
        showToast(`💗 成长值 +1（今日剩余 ${getHeartTodayRemaining()}/${HEART_DAILY_LIMIT} 次）`);
      }
      renderCoupleView();
    });

    $('btnClearPokes')?.addEventListener('click', () => {
      if (!state.feed.pokes.length) return;
      publishCoupleEvent('poke_clear', {});
      showToast('🧹 已清空动态记录');
    });
    $('pokeGrid').querySelectorAll('.poke-btn').forEach(b => b.addEventListener('click', () => { spawnHearts(8); publishCoupleEvent('poke', { text: b.dataset.poke }); showToast(`💌 已发给 ${state.couple.partnerName}`); }));
    const sendCustomPoke = () => {
      const inp = $('inpCustomPoke');
      const txt = (inp?.value || '').trim();
      if (!txt) { showToast('写一句想拍拍 TA 的话吧~'); return; }
      inp.value = '';
      spawnHearts(9, ['💌', '🐧', '🐑', '💕']);
      publishCoupleEvent('poke', { text: txt });
      showToast(`💌 已拍拍 ${state.couple.partnerName}：${txt.slice(0, 14)}`);
    };
    $('btnSendCustomPoke')?.addEventListener('click', sendCustomPoke);
    $('inpCustomPoke')?.addEventListener('keydown', e => { if (e.key === 'Enter') sendCustomPoke(); });
    const sendNote = () => { const t = $('noteInput').value.trim(); if (!t) return; $('noteInput').value = ''; publishCoupleEvent('note', { text: t }); spawnHearts(6, ['📝','💕']); showToast('📝 便利贴已同步给 TA'); };
    $('btnSendNote').addEventListener('click', sendNote);
    $('noteInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendNote(); });

    $('btnForceUpdate')?.addEventListener('click', async () => {
      showToast('🔄 正在拉取最新版代码...');
      try {
        if ('caches' in window) {
          const ks = await caches.keys();
          await Promise.all(ks.map(k => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(r => r.unregister()));
        }
      } catch {}
      location.href = location.origin + location.pathname + '?v=' + Date.now();
    });

    document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('hourlyModeSeg').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      $('hourlyModeSeg').querySelectorAll('button').forEach(x => x.classList.remove('active')); b.classList.add('active');
      state.hourlyMode = b.dataset.mode;
      const bundle = state.perspective === 'partner' && state.partnerFull ? state.partnerFull : null;
      if (bundle) renderHourly(bundle.weather); else if (state.weather) renderHourly(state.weather);
    }));

    $('weatherSubTabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => setWeatherSubTab(b.dataset.sub)));

    // 双向透视切换（看企鹅 / 看小羊 / 双城对比）
    $('wonderPerspectiveSeg').querySelectorAll('button').forEach(b => b.addEventListener('click', () => setPerspective(b.dataset.p)));

    // 共享约定改变后刷新同屏感知
    if (window.BunnyPlus) {
      // 复用 Bridge 回调：约定改变时由 couple_plus 触发 onConsentChanged
    }
  }

  function setWeatherSubTab(sub) {
    state.weatherSubTab = sub;
    $('weatherSubTabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));
    document.querySelectorAll('#viewWeather .subtab-panel').forEach(p => p.classList.toggle('active', p.id === sub));
    if (sub === 'panelWonders' && state.wonders?.tide?.available) setTimeout(() => drawTideCanvas(state.wonders.tide), 40);
  }

  function renderSyncTelemetry() {
    const info = window.BunnySync?.getDiagnostics ? window.BunnySync.getDiagnostics() : null;
    if (!$('stMqttState')) return;
    if (!state.couple.roomCode) {
      $('stMqttState').textContent = '未配对';
      $('stCloudState').textContent = '本地模式';
      $('stLastSync').textContent = '尚未同步';
      $('stQueueLen').textContent = '0 条';
      return;
    }
    $('stMqttState').textContent = info?.mqttOnline ? `✅ 在线 (${info.brokerLabel || 'EMQX'})` : '⏳ 自动重连中';
    $('stCloudState').textContent = info?.kvOnline ? '✅ 云槽位正常' : (info?.lastError ? '⚠️ 网络重试中' : '⏳ 连接中');
    $('stLastSync').textContent = info?.lastSyncTs ? fmtTimeShort(info.lastSyncTs) : '等待首次同步';
    $('stQueueLen').textContent = `${info?.pendingCount || 0} 条`;
  }

  function openCoupleSetup() {
    const c = state.couple;
    $('inpRoomCode').value = c.roomCode || '';
    $('inpMyName').value = c.myName || (c.role === 'B' ? '小羊' : '企鹅');
    $('inpPartnerName').value = c.partnerName || (c.role === 'B' ? '企鹅' : '小羊');
    $('inpLoveDate').value = c.loveDate || defaultLoveDate;
    if ($('inpMeetDate')) $('inpMeetDate').value = c.meetDate || c.loveDate || defaultLoveDate;
    $('roleSwitch').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.role === c.role));
    renderSyncTelemetry();
    $('coupleSetupDrawer').classList.add('open');
  }

  // ==================== 跨模块统一桥接（供音乐、状态、AI、小家调用） ====================
  window.BunnyBridge = {
    publish: (type, payload) => publishCoupleEvent(type, payload),
    toast: msg => showToast(msg),
    hearts: (n, emojis) => spawnHearts(n, emojis),
    confirm: (msg, opts) => appConfirm(msg, opts),
    prompt: (msg, def, opts) => appPrompt(msg, def, opts),
    alert: (msg, opts) => appAlert(msg, opts),
    getActiveTab: () => state.activeTab,
    getRole: () => state.couple.role,
    getGrowthInfo: () => getGrowthStatus(),
    getMyName: () => state.couple.myName || (state.couple.role === 'B' ? '小羊' : '企鹅'),
    getPartnerName: () => state.couple.partnerName || (state.couple.role === 'B' ? '企鹅' : '小羊'),
    rerenderCouple: () => renderCoupleView(),
    switchTab: id => switchTab(id),
    onConsentChanged: () => { renderPresenceBar(); if (window.BunnyPlus) window.BunnyPlus.renderConsentUI(); },
    shareNowPlaying: title => publishCoupleEvent('poke', { text: `正在首页播放《${title}》🎵` }),
    getWeatherBrief: () => {
      const cur = state.weather?.current, wmo = cur ? getWmo(cur.weather_code, cur.is_day) : { text: '晴', icon: '☀️', theme: 'clear' };
      const sunsetHigh = (state.wonders?.sunset0?.score || 0) >= 62;
      return { city: state.city.name, temp: cur ? Math.round(cur.temperature_2m) : '--', text: wmo.text, icon: wmo.icon, isDay: cur ? cur.is_day : 1, isRain: wmo.theme === 'rain' || wmo.theme === 'storm', sunsetHigh };
    },
    getAiContext: () => {
      const cur = state.weather?.current, ptCur = state.partnerWeather?.current;
      const myW = cur ? `${getWmo(cur.weather_code, cur.is_day).text} ${Math.round(cur.temperature_2m)}°C（体感${Math.round(cur.apparent_temperature)}°C，湿度${Math.round(cur.relative_humidity_2m)}%）` : '加载中';
      const ptW = ptCur ? `${getWmo(ptCur.weather_code, ptCur.is_day).text} ${Math.round(ptCur.temperature_2m)}°C` : '加载中';
      const plus = window.BunnyPlus?.getAiSummary ? window.BunnyPlus.getAiSummary() : {};
      const homeSummary = window.BunnyHome?.getSummary ? window.BunnyHome.getSummary() : '未建设';
      return {
        myRole: state.couple.role,
        myName: state.couple.myName,
        partnerName: state.couple.partnerName,
        loveDays: Math.max(1, Math.floor((Date.now() - Date.parse(state.couple.loveDate || defaultLoveDate)) / 86400000) + 1),
        distanceKm: Math.round(haversineKm(state.city.lat, state.city.lon, state.partnerCity.lat, state.partnerCity.lon)),
        myCity: state.city.name,
        myWeather: myW,
        mySunset: state.wonders?.sunset0?.score ?? '--',
        myRainbow: state.wonders?.rainbow?.prob ?? '--',
        partnerCity: state.partnerCity.name,
        partnerWeather: ptW,
        partnerSunset: state.partnerSunsetScore ?? '--',
        myWxStatus: plus.myWxStatus,
        partnerWxStatus: plus.partnerWxStatus,
        periodPhase: plus.periodPhase,
        annivBrief: plus.annivBrief,
        photoCount: plus.photoCount,
        homeSummary,
        recentNotes: state.feed.notes.slice(0, 4).map(n => `${n.fromName}:${n.text}`).join(' | '),
      };
    },
  };

  async function init() {
    checkInviteParams();
    bindEvents();
    if (window.BunnyAudio) window.BunnyAudio.init();
    if (window.BunnyPlus) window.BunnyPlus.init();
    if (window.BunnyAI) window.BunnyAI.init();
    if (window.BunnyHome) window.BunnyHome.init();
    if ('serviceWorker' in navigator) {
      let swReloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!swReloading) { swReloading = true; location.reload(); }
      });
      navigator.serviceWorker.register('sw.js?v=20').then(reg => reg.update()).catch(() => {});
    }
    await Promise.all([refreshData(), fetchPartnerWeather()]);
    startCoupleSync();
    setInterval(sendPresence, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        window.BunnySync?.pullNow();
        sendPresence();
      }
    });
  }

  init();
})();

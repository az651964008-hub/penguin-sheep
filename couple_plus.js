(() => {
  'use strict';

  const LS_PLUS = 'penguin_sheep_plus_v4';
  const PHOTO_DB = 'penguin_sheep_photos_v4';
  const PHOTO_STORE = 'photos';
  const PAGE_SIZE = 6;

  const DEFAULT_FOODS = ['潮汕牛肉火锅', '烤肉自助', '寿司日料', '酸菜鱼', '螺蛳粉/米粉', '意面披萨', '椰子鸡', '在家一起做饭'];
  const WHEEL_COLORS = ['#93c5fd', '#f9a8d4', '#fde047', '#86efac', '#c4b5fd', '#fdba74', '#fbcfe8', '#a5f3fc'];
  const SYMPTOMS = ['🩸 经期中', '😣 小腹微痛', '🥱 容易犯困', '🍫 想吃甜食', '🥺 需要抱抱', '😊 状态不错'];

  const WX_STATUS_GROUPS = [
    { group: '💖 心情想法', items: [{ ico: '😊', label: '美滋滋' }, { ico: '💗', label: '想你了' }, { ico: '🫧', label: '发呆中' }, { ico: '😮‍💨', label: '有点疲惫' }, { ico: '🥺', label: '求抱抱' }, { ico: '😤', label: '小emo' }] },
    { group: '💼 工作学习', items: [{ ico: '🔥', label: '忙碌搬砖' }, { ico: '💻', label: '开会中' }, { ico: '🐟', label: '偷偷摸鱼' }, { ico: '📚', label: '专心学习' }, { ico: '🚀', label: '马上收工' }] },
    { group: '🍜 日常活动', items: [{ ico: '🍜', label: '干饭中' }, { ico: '🧋', label: '喝奶茶' }, { ico: '🚇', label: '在路上' }, { ico: '🏃', label: '运动打卡' }, { ico: '🎧', label: '听歌放空' }] },
    { group: '🌙 休息充电', items: [{ ico: '🥱', label: '困困的' }, { ico: '🛌', label: '已躺平' }, { ico: '🎮', label: '打游戏中' }, { ico: '🌙', label: '晚安好梦' }] },
  ];

  function loadPlus() {
    try { const r = localStorage.getItem(LS_PLUS); if (r) return JSON.parse(r); } catch {}
    return {
      period: { lastStart: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10), cycleDays: 28, durationDays: 5, symptoms: [], updatedAt: 0 },
      wxStatus: {
        A: { ico: '😊', label: '美滋滋', note: '', ts: 0, likes: 0 },
        B: { ico: '💗', label: '想你了', note: '', ts: 0, likes: 0 },
      },
      anniversaries: [
        { id: 'ann_love', title: '💕 我们在一起', date: new Date(Date.now() - 99 * 86400000).toISOString().slice(0, 10), mode: 'since' },
        { id: 'ann_meet', title: '✈️ 下次见面约会', date: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), mode: 'countdown' },
      ],
      avatars: { usePhoto: false, A: '', B: '' },
      foods: [...DEFAULT_FOODS],
      lastFoodResult: '',
      pendingFoodVote: null, // { id, food, by, role, status: 'pending'|'accepted'|'reroll' }
      consent: {
        A: { weather: true, presence: true, fun: true },
        B: { weather: true, presence: true, fun: true },
      },
      goodnight: { date: '', A: 0, B: 0 },
    };
  }

  let data = loadPlus();
  if (!data.consent) data.consent = { A: { weather: true, presence: true, fun: true }, B: { weather: true, presence: true, fun: true } };
  if (!data.goodnight) data.goodnight = { date: '', A: 0, B: 0 };

  // 大容量照片记忆（IndexedDB 持久化 + 分页渲染 + 按年月时间轴分组 + 明信片导出 + 自动翻页相框）
  let photos = []; // { id, thumb, full, caption, tag, city, weather, by, role, date, ts }
  let deletedPhotoIds = [];
  try { deletedPhotoIds = JSON.parse(localStorage.getItem('ps_deleted_photos_v1') || '[]'); } catch {}
  const saveDeletedPhotos = () => { try { localStorage.setItem('ps_deleted_photos_v1', JSON.stringify(deletedPhotoIds.slice(-200))); } catch {} };
  const fetchingPhotoIds = new Set();
  let photoPage = 1;
  let photoFilter = '全部';
  let photoMonthFilter = 'all';
  let autoFlipTimer = null;
  let slideshowIdx = 0;
  let slideshowTimer = null;

  let selectedDraftStatus = { ico: '😊', label: '美滋滋' };
  let wheelAngle = 0;
  let spinning = false;

  const $ = id => document.getElementById(id);
  const save = () => { try { localStorage.setItem(LS_PLUS, JSON.stringify(data)); } catch {} };
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const bridge = () => window.BunnyBridge || null;
  const emit = (type, payload) => { save(); if (bridge()) bridge().publish(type, payload); };

  // ==================== IndexedDB 大容量照片记忆库 ====================
  function openPhotoDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(PHOTO_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadPhotosFromDb() {
    try {
      const db = await openPhotoDb();
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const req = tx.objectStore(PHOTO_STORE).getAll();
      photos = await new Promise((res, rej) => { req.onsuccess = () => res(req.result || []); req.onerror = () => rej(req.error); });
      photos.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    } catch { photos = []; }
    renderPhotos();
  }

  async function putPhotoToDb(item) {
    try {
      const db = await openPhotoDb();
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).put(item);
    } catch {}
  }

  async function deletePhotoFromDb(id) {
    try {
      const db = await openPhotoDb();
      const tx = db.transaction(PHOTO_STORE, 'readwrite');
      tx.objectStore(PHOTO_STORE).delete(id);
    } catch {}
  }

  function exportPhotoManifest() {
    return photos.slice(0, 120).map(p => ({ id: p.id, ts: p.ts || 0 }));
  }

  async function syncMissingPhotosFromManifest(manifestList) {
    if (!Array.isArray(manifestList) || !window.BunnySync?.getJsonBlob) return;
    let added = 0;
    for (const meta of manifestList) {
      if (!meta || !meta.id) continue;
      if (deletedPhotoIds.includes(meta.id)) continue;
      if (photos.some(x => x.id === meta.id) || fetchingPhotoIds.has(meta.id)) continue;
      fetchingPhotoIds.add(meta.id);
      try {
        const remotePhoto = await window.BunnySync.getJsonBlob('ph_' + meta.id);
        if (remotePhoto && remotePhoto.id && !photos.some(x => x.id === remotePhoto.id)) {
          photos.push(remotePhoto);
          await putPhotoToDb(remotePhoto);
          added++;
        }
      } catch {} finally {
        fetchingPhotoIds.delete(meta.id);
      }
    }
    if (added > 0) {
      photos.sort((a, b) => (b.ts || 0) - (a.ts || 0));
      renderPhotos();
      bridge()?.toast(`📸 已自动同步 TA 上传的 ${added} 张新照片记忆！`);
    }
  }

  async function uploadLocalPhotosToCloud() {
    if (!window.BunnySync?.isConnected?.()) return;
    for (const p of photos.slice(0, 40)) {
      if (!p.cloudSynced) {
        const ok = await window.BunnySync.putJsonBlob('ph_' + p.id, p);
        if (ok) { p.cloudSynced = true; await putPhotoToDb(p); }
      }
    }
    emit('photo_manifest_sync', { list: exportPhotoManifest() });
  }

  function compressImageFile(file, maxEdge = 960, quality = 0.76, square = false) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        let w = maxEdge, h = maxEdge;
        if (!square) {
          const ratio = Math.min(1, maxEdge / Math.max(img.width, img.height));
          w = Math.max(1, Math.round(img.width * ratio));
          h = Math.max(1, Math.round(img.height * ratio));
        }
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (square) {
          const side = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, w, h);
        } else {
          ctx.drawImage(img, 0, 0, w, h);
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  }

  function getPhotoMonthKey(p) {
    if (p?.date && /^\d{4}-\d{2}/.test(p.date)) return p.date.slice(0, 7);
    const d = new Date(p?.ts || Date.now());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  function fmtMonthLabel(ym) {
    const [y, m] = String(ym || '').split('-');
    return y && m ? `${y}年${Number(m)}月` : ym;
  }

  function refreshPhotoMonthOptions() {
    const sel = $('selPhotoMonth');
    if (!sel) return;
    const months = Array.from(new Set(photos.map(getPhotoMonthKey))).sort().reverse();
    if (photoMonthFilter !== 'all' && !months.includes(photoMonthFilter)) photoMonthFilter = 'all';
    sel.innerHTML = '<option value="all">📅 全部月份</option>' + months.map(m => `<option value="${m}">${fmtMonthLabel(m)}</option>`).join('');
    sel.value = photoMonthFilter;
  }

  function getFilteredPhotos() {
    return photos.filter(p => {
      if (photoFilter !== '全部' && (p.tag || '日常') !== photoFilter) return false;
      if (photoMonthFilter !== 'all' && getPhotoMonthKey(p) !== photoMonthFilter) return false;
      return true;
    });
  }

  function renderPhotos() {
    refreshPhotoMonthOptions();
    const host = $('photoGallery');
    if (!host) return;
    const list = getFilteredPhotos();
    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (photoPage > totalPages) photoPage = totalPages;
    if (photoPage < 1) photoPage = 1;

    if ($('photoCountBadge')) $('photoCountBadge').textContent = `共 ${photos.length} 张记忆`;
    if ($('photoPageInfo')) $('photoPageInfo').textContent = `第 ${photoPage} / ${totalPages} 页`;

    if (!list.length) {
      host.innerHTML = '<div class="wish-empty-hint" style="grid-column:1/-1">还没有共同照片记忆哦，拍下晚霞、合照或约会瞬间存进 IndexedDB 大相册（可存数百张不卡顿）📸</div>';
      return;
    }

    const slice = list.slice((photoPage - 1) * PAGE_SIZE, photoPage * PAGE_SIZE);
    let lastYm = '', html = '';
    slice.forEach(p => {
      const ym = getPhotoMonthKey(p);
      if (ym !== lastYm) {
        lastYm = ym;
        html += `<div class="photo-month-divider">📅 ${fmtMonthLabel(ym)}</div>`;
      }
      html += `
      <div class="postcard-item" data-pid="${p.id}">
        <div class="pc-img-wrap" data-act="view">
          <img src="${p.thumb || p.full}" alt="照片记忆" loading="lazy" />
          <span class="pc-tag">${esc(p.tag || '日常')}</span>
          <span class="pc-stamp">${esc(p.city)} · ${esc(p.weather)}</span>
          <button type="button" class="pc-del" data-act="del" title="删除">✕</button>
        </div>
        <div class="pc-foot">
          <div class="pc-caption">${esc(p.caption || '我们的珍贵瞬间 💕')}</div>
          <div class="pc-meta"><span>${p.role === 'B' ? '🐑' : '🐧'} ${esc(p.by)}</span><span>${esc(p.date)}</span></div>
        </div>
      </div>`;
    });
    host.innerHTML = html;

    host.querySelectorAll('.postcard-item').forEach(node => {
      const pid = node.dataset.pid;
      node.querySelector('[data-act="del"]').addEventListener('click', e => {
        e.stopPropagation();
        photos = photos.filter(x => x.id !== pid);
        if (!deletedPhotoIds.includes(pid)) { deletedPhotoIds.push(pid); saveDeletedPhotos(); }
        deletePhotoFromDb(pid);
        renderPhotos();
        emit('photo_del', { id: pid });
        emit('photo_manifest_sync', { list: exportPhotoManifest() });
      });
      node.querySelector('[data-act="view"]').addEventListener('click', () => {
        const idx = list.findIndex(x => x.id === pid);
        openPhotoLightbox(idx >= 0 ? idx : 0, false);
      });
    });
  }

  function toggleListAutoFlip() {
    const btn = $('btnToggleAutoFlip');
    if (autoFlipTimer) {
      clearInterval(autoFlipTimer);
      autoFlipTimer = null;
      if (btn) btn.textContent = '📖 开启自动翻页';
      if (bridge()) bridge().toast('已关闭相册自动翻页');
    } else {
      const totalPages = Math.max(1, Math.ceil(getFilteredPhotos().length / PAGE_SIZE));
      if (totalPages <= 1 && getFilteredPhotos().length <= 1) {
        if (bridge()) bridge().toast('照片超过 1 页（6 张）时翻页效果更明显哦，先点「🖼️ 相框播放」全屏看吧~');
      }
      autoFlipTimer = setInterval(() => {
        const tp = Math.max(1, Math.ceil(getFilteredPhotos().length / PAGE_SIZE));
        if (tp > 1) {
          photoPage = (photoPage % tp) + 1;
          renderPhotos();
        }
      }, 5000);
      if (btn) btn.textContent = '⏸ 自动翻页中(5s)';
      if (bridge()) bridge().toast('📖 已开启每 5 秒自动翻页，防止长列表卡顿~');
    }
  }

  // 全屏电子恋爱相框（自动翻页 + 配合音乐盒）
  function openPhotoLightbox(startIdx = 0, autoPlaySlides = false) {
    const list = getFilteredPhotos();
    if (!list.length) { if (bridge()) bridge().toast('相册还是空的，先上传几张共同照片吧 📸'); return; }
    slideshowIdx = Math.max(0, Math.min(list.length - 1, startIdx));
    renderLightboxFrame();
    $('photoLightbox')?.classList.add('open');
    stopSlideshowTimer();
    if (autoPlaySlides) startSlideshowTimer();
  }

  function renderLightboxFrame() {
    const list = getFilteredPhotos();
    const p = list[slideshowIdx];
    if (!p) return;
    if ($('lbImg')) $('lbImg').src = p.full || p.thumb;
    if ($('lbCaption')) $('lbCaption').textContent = p.caption || '我们的共同回忆 💕';
    if ($('lbMeta')) $('lbMeta').textContent = `${p.role === 'B' ? '🐑' : '🐧'} ${p.by} · ${p.date} · ${p.city} ${p.weather} (${slideshowIdx + 1}/${list.length})`;
  }

  function stopSlideshowTimer() {
    if (slideshowTimer) { clearInterval(slideshowTimer); slideshowTimer = null; }
    if ($('btnLbAutoPlay')) $('btnLbAutoPlay').textContent = '▶ 自动翻页相框';
  }

  function startSlideshowTimer() {
    stopSlideshowTimer();
    slideshowTimer = setInterval(() => {
      const list = getFilteredPhotos();
      if (!list.length) { stopSlideshowTimer(); return; }
      slideshowIdx = (slideshowIdx + 1) % list.length;
      renderLightboxFrame();
    }, 4000);
    if ($('btnLbAutoPlay')) $('btnLbAutoPlay').textContent = '⏸ 停止自动翻页';
  }

  // P2-6 一键生成精美拍立得情侣明信片图并保存
  async function exportCurrentPhotoPostcard() {
    const list = getFilteredPhotos();
    const p = list[slideshowIdx];
    if (!p) return;
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = p.full || p.thumb;
      });
      const W = 960, H = 1180;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      // 柔和渐变相纸底
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#f0f7ff'); bg.addColorStop(0.5, '#ffffff'); bg.addColorStop(1, '#fff0f7');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // 白色拍立得主体卡
      ctx.save();
      ctx.shadowColor = 'rgba(100,116,180,0.18)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(54, 54, W - 108, H - 108);
      ctx.restore();

      // 照片区域（居中裁切填充）
      const px = 86, py = 86, pw = W - 172, ph = 780;
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      const sc = Math.max(pw / img.width, ph / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.drawImage(img, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      ctx.restore();

      // 右上角邮戳徽章
      ctx.save();
      ctx.strokeStyle = 'rgba(219, 39, 119, 0.72)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(W - 146, 152, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fill();
      ctx.fillStyle = '#db2777'; ctx.textAlign = 'center';
      ctx.font = 'bold 18px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText('企鹅 × 小羊', W - 146, 146);
      ctx.font = '14px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(p.date || '', W - 146, 168);
      ctx.restore();

      // 底部手写感心情与双城邮戳信息
      ctx.fillStyle = '#1e293b'; ctx.textAlign = 'left';
      ctx.font = 'bold 34px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(String(p.caption || '我们的珍贵瞬间 💕').slice(0, 26), 92, 944);

      ctx.fillStyle = '#64748b';
      ctx.font = '24px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`${p.role === 'B' ? '🐑' : '🐧'} ${p.by || ''} · ${p.city || ''} ${p.weather || ''}`, 92, 1000);

      ctx.fillStyle = '#db2777';
      ctx.font = 'bold 21px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(`🏷️ ${p.tag || '日常'}   |   企鹅与小羊 · 双城情侣小屋 纪念明信片`, 92, 1068);

      const url = c.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `penguin_sheep_postcard_${p.date || Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      bridge()?.hearts(10, ['💌', '📸', '✨']);
      bridge()?.toast('💌 已生成并保存情侣纪念明信片！');
    } catch {
      bridge()?.toast('⚠️ 生成明信片失败，请重试');
    }
  }

  // ==================== 🌙 P2-5 今晚双人晚安打卡（两人各点一次拼成完整满月） ====================
  function getTodayLocalKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function ensureTodayGoodnight() {
    const today = getTodayLocalKey();
    if (!data.goodnight || data.goodnight.date !== today) {
      data.goodnight = { date: today, A: 0, B: 0 };
    }
    return data.goodnight;
  }
  function renderGoodnightCard() {
    const card = $('goodnightCard');
    if (!card) return;
    const gn = ensureTodayGoodnight();
    const myRole = bridge() ? bridge().getRole() : 'A';
    const ptRole = myRole === 'A' ? 'B' : 'A';
    const myDone = !!gn[myRole], ptDone = !!gn[ptRole];
    const bothDone = myDone && ptDone;
    const ptName = bridge()?.getPartnerName ? bridge().getPartnerName() : (ptRole === 'B' ? '小羊' : '企鹅');

    card.classList.toggle('full-moon', bothDone);
    if ($('gnMoonBadge')) $('gnMoonBadge').textContent = bothDone ? '🌕' : (myDone ? '🌗' : (ptDone ? '🌓' : '🌘'));
    if ($('gnTitle')) {
      $('gnTitle').textContent = bothDone
        ? '🌕 今晚双城满月已点亮！'
        : (myDone ? `🌗 你已晚安打卡，等 ${ptName} 拼另一半` : (ptDone ? `🌓 ${ptName} 已道晚安，快去拼满月！` : '今晚晚安打卡 · 一起拼月亮'));
    }
    if ($('gnSub')) {
      $('gnSub').textContent = bothDone
        ? '企鹅与小羊今晚都互道晚安啦，梦里见 ✨💕'
        : (myDone ? '已通知 TA 一起早点休息，盖好被子哦 🌙' : (ptDone ? 'TA 正在等你点亮今晚的另一半月亮 💗' : '企鹅与小羊今晚都点一下，点亮双城满月 ✨'));
    }
    const btn = $('btnGoodnightCheckin');
    if (btn) {
      btn.classList.toggle('checked', myDone);
      btn.textContent = bothDone ? '🌕 满月啦' : (myDone ? '✅ 已道晚安' : '🌙 晚安打卡');
    }
  }
  function triggerGoodnightCheckin() {
    const gn = ensureTodayGoodnight();
    const myRole = bridge() ? bridge().getRole() : 'A';
    const ptRole = myRole === 'A' ? 'B' : 'A';
    if (gn[myRole]) {
      bridge()?.toast(gn[ptRole] ? '🌕 今晚你们已经拼成满月啦，安心好梦 💕' : '🌙 你今晚已经打过卡啦，等 TA 一起来拼满月~');
      return;
    }
    gn[myRole] = Date.now();
    save();
    renderGoodnightCard();
    emit('goodnight_checkin', { date: gn.date, role: myRole, ts: gn[myRole] });
    const both = !!(gn.A && gn.B);
    bridge()?.hearts(both ? 20 : 10, both ? ['🌕', '✨', '💕', '🐧', '🐑'] : ['🌙', '✨', '💕']);
    bridge()?.toast(both ? '🌕 哇！你们拼出了今晚的完整双城满月，晚安好梦 💕' : '🌙 晚安打卡成功！等 TA 打卡一起点亮满月~');
  }

  // ==================== 彼此共享约定（双方同意才能互看） ====================
  function isMutualAgreed(key) {
    return !!(data.consent.A?.[key] && data.consent.B?.[key]);
  }

  function renderConsentUI() {
    const myRole = bridge() ? bridge().getRole() : 'A';
    const ptRole = myRole === 'A' ? 'B' : 'A';
    const myC = data.consent[myRole] || { weather: true, presence: true, fun: true };
    const ptC = data.consent[ptRole] || { weather: true, presence: true, fun: true };

    if ($('chkConsentWeather')) $('chkConsentWeather').checked = !!myC.weather;
    if ($('chkConsentPresence')) $('chkConsentPresence').checked = !!myC.presence;
    if ($('chkConsentFun')) $('chkConsentFun').checked = !!myC.fun;

    if ($('consentStatusText')) {
      const items = [
        `天气透视:${myC.weather && ptC.weather ? '✅双方已同意' : '⏳待双方勾选'}`,
        `同屏感知:${myC.presence && ptC.presence ? '✅双方已同意' : '⏳待双方勾选'}`,
        `趣玩共玩:${myC.fun && ptC.fun ? '✅双方已同意' : '⏳待双方勾选'}`,
      ];
      $('consentStatusText').textContent = items.join(' · ');
    }
  }

  // ==================== 微信同款状态（24h 有效 + 互赞） ====================
  function isStatusValid(stObj) {
    return !!(stObj && stObj.ts && (Date.now() - stObj.ts) < 24 * 3600 * 1000);
  }

  function renderWxStatuses() {
    const myRole = bridge() ? bridge().getRole() : 'A';
    const ptRole = myRole === 'A' ? 'B' : 'A';
    const mySt = data.wxStatus[myRole], ptSt = data.wxStatus[ptRole];
    const myValid = isStatusValid(mySt), ptValid = isStatusValid(ptSt);
    if (mySt && mySt.likes > 1) mySt.likes = 1;
    if (ptSt && ptSt.likes > 1) ptSt.likes = 1;
    const myLiked = myValid && mySt.likes > 0;
    const ptLiked = ptValid && ptSt.likes > 0;
    if ($('myWxStatusBadge')) $('myWxStatusBadge').textContent = myValid ? `${mySt.ico} ${mySt.label}${myLiked ? ' ❤️' : ''}` : '✨ 设个状态';
    if ($('myWxStatusNote')) $('myWxStatusNote').textContent = myValid && mySt.note ? `“${mySt.note}”` : '';
    if ($('partnerWxStatusBadge')) $('partnerWxStatusBadge').textContent = ptValid ? `${ptSt.ico} ${ptSt.label}` : '☁️ 等TA设状态';
    if ($('partnerWxStatusNote')) $('partnerWxStatusNote').textContent = ptValid && ptSt.note ? `“${ptSt.note}”` : '';
    if ($('partnerLikeCount')) $('partnerLikeCount').textContent = ptLiked ? '❤️' : '🤍';
    $('btnLikePartnerStatus')?.classList.toggle('liked', ptLiked);
  }

  function setMyWxStatusProgrammatic(ico, label, note = '') {
    const role = bridge() ? bridge().getRole() : 'A';
    const stObj = { ico: ico || '✨', label: label || '美滋滋', note: String(note || '').slice(0, 36), ts: Date.now(), likes: 0 };
    data.wxStatus[role] = stObj;
    save();
    renderWxStatuses();
    emit('wx_status_set', { role, ...stObj });
  }

  function openWxStatusDrawer() {
    const myRole = bridge() ? bridge().getRole() : 'A';
    const cur = data.wxStatus[myRole] || { ico: '😊', label: '美滋滋', note: '' };
    selectedDraftStatus = { ico: cur.ico, label: cur.label };
    if ($('inpWxStatusNote')) $('inpWxStatusNote').value = cur.note || '';
    const host = $('wxStatusGroups');
    if (host) {
      host.innerHTML = WX_STATUS_GROUPS.map(g => `
        <div class="wxg-block">
          <div class="wxg-title">${g.group}</div>
          <div class="wxg-grid">
            ${g.items.map(it => `<button type="button" class="wxg-chip ${it.label === selectedDraftStatus.label ? 'active' : ''}" data-ico="${it.ico}" data-label="${it.label}">${it.ico} ${it.label}</button>`).join('')}
          </div>
        </div>
      `).join('');
      host.querySelectorAll('.wxg-chip').forEach(btn => btn.addEventListener('click', () => {
        host.querySelectorAll('.wxg-chip').forEach(x => x.classList.remove('active'));
        btn.classList.add('active');
        selectedDraftStatus = { ico: btn.dataset.ico, label: btn.dataset.label };
      }));
    }
    $('wxStatusDrawer')?.classList.add('open');
  }

  // ==================== 隐蔽私密生理期抽屉 ====================
  function calcPeriodInfo() {
    const p = data.period;
    const cycle = Math.max(20, Math.min(45, Number(p.cycleDays) || 28));
    const dur = Math.max(2, Math.min(10, Number(p.durationDays) || 5));
    const startMs = Date.parse((p.lastStart || new Date().toISOString().slice(0, 10)) + 'T00:00:00');
    const todayMs = Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00');
    const dayInCycle = (((Math.floor((todayMs - startMs) / 86400000)) % cycle) + cycle) % cycle + 1;
    const daysToNext = cycle - dayInCycle + 1;
    const ovulDay = Math.max(dur + 2, cycle - 14);
    let phase = `周期第 ${dayInCycle} 天`, badge = `距下次 ${daysToNext} 天`, care = '今天状态平稳，记得多喝温水~';
    if (dayInCycle <= dur) { phase = `经期第 ${dayInCycle} 天`; badge = '🩸 经期特护'; care = '经期注意保暖少吃冰饮，企鹅快递红糖姜茶 🤗'; }
    else if (daysToNext <= 3) { phase = `预计 ${daysToNext} 天后到来`; badge = '⚠️ 临近提醒'; care = `还有 ${daysToNext} 天预计进入经期，提前备好暖宝宝和甜食 💕`; }
    else if (Math.abs(dayInCycle - ovulDay) <= 2) { phase = '排卵窗口期'; badge = '🌸 排卵期'; care = '保持好心情和规律作息~'; }
    const nextD = new Date(todayMs + daysToNext * 86400000);
    const nextStr = `${nextD.getMonth() + 1}月${nextD.getDate()}日`;
    return { cycle, dur, dayInCycle, daysToNext, ovulDay, phase, badge, care, nextStr };
  }

  function renderPeriod() {
    const info = calcPeriodInfo();
    $('btnOpenSecretPeriod')?.classList.toggle('glow', info.dayInCycle <= info.dur || info.daysToNext <= 2);
    if (!$('periodPhaseTitle')) return;
    $('periodBadge').textContent = info.badge;
    $('periodPhaseTitle').textContent = info.phase;
    $('periodSubInfo').textContent = `预计下次：${info.nextStr} · 周期 ${info.cycle}天 / 经期 ${info.dur}天`;
    $('periodCareBox').textContent = '🐑 ' + info.care;
    $('inpPeriodStart').value = data.period.lastStart || '';
    $('inpCycleDays').value = info.cycle;
    $('inpDurationDays').value = info.dur;
    $('periodBarFill').style.width = Math.min(100, Math.max(3, (info.dayInCycle / info.cycle) * 100)).toFixed(1) + '%';
    $('periodBarPeriodZone').style.width = ((info.dur / info.cycle) * 100).toFixed(1) + '%';
    $('periodBarOvulZone').style.left = Math.max(0, (info.ovulDay - 2) / info.cycle * 100).toFixed(1) + '%';
    $('periodBarOvulZone').style.width = (5 / info.cycle * 100).toFixed(1) + '%';

    const symHost = $('periodSymptoms');
    symHost.innerHTML = SYMPTOMS.map(s => `<button type="button" class="mood-chip ${data.period.symptoms.includes(s) ? 'active' : ''}" data-sym="${esc(s)}">${esc(s)}</button>`).join('');
    symHost.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const s = btn.dataset.sym;
      if (data.period.symptoms.includes(s)) data.period.symptoms = data.period.symptoms.filter(x => x !== s);
      else data.period.symptoms.push(s);
      data.period.updatedAt = Date.now();
      renderPeriod();
      emit('period_update', data.period);
    }));
  }

  // ==================== 多纪念日 ====================
  function calcAnnivDelta(item) {
    const todayMs = Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00');
    const targetMs = Date.parse((item.date || '') + 'T00:00:00');
    if (isNaN(targetMs)) return { label: '--', isToday: false };
    if (item.mode === 'since') {
      const days = Math.max(1, Math.floor((todayMs - targetMs) / 86400000) + 1);
      return { label: `已 ${days} 天`, isToday: days % 100 === 0 || days % 365 === 0 };
    }
    let d = Math.round((targetMs - todayMs) / 86400000);
    if (d < 0 && item.repeatYearly) {
      const dt = new Date(targetMs);
      dt.setFullYear(new Date().getFullYear());
      if (dt.getTime() < todayMs) dt.setFullYear(dt.getFullYear() + 1);
      d = Math.round((dt.getTime() - todayMs) / 86400000);
    }
    if (d === 0) return { label: '🎉 就是今天！', isToday: true };
    return d > 0 ? { label: `还有 ${d} 天`, isToday: false } : { label: `已过 ${Math.abs(d)} 天`, isToday: false };
  }

  function addAnnivProgrammatic(title, date, mode = 'countdown') {
    if (!title || !date) return false;
    data.anniversaries.unshift({
      id: 'ann_' + Date.now().toString(36),
      title: String(title).slice(0, 20),
      date,
      mode: mode === 'since' ? 'since' : 'countdown',
      repeatYearly: mode === 'yearly',
    });
    renderAnniversaries();
    emit('anniv_sync', { list: data.anniversaries });
    return true;
  }

  function renderAnniversaries() {
    const host = $('annivList'); if (!host) return;
    $('annivCountBadge').textContent = `${data.anniversaries.length} 个日子`;
    host.innerHTML = data.anniversaries.map(it => {
      const res = calcAnnivDelta(it);
      return `
        <div class="anniv-item ${res.isToday ? 'highlight' : ''}">
          <div class="anniv-left"><strong>${esc(it.title)}</strong><span>${esc(it.date)} · ${it.mode === 'since' ? '累计纪念' : (it.repeatYearly ? '每年循环' : '倒计时')}</span></div>
          <div class="anniv-right"><span class="anniv-badge">${res.label}</span><button type="button" class="wish-del" data-del="${it.id}">✕</button></div>
        </div>
      `;
    }).join('');
    host.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => {
      data.anniversaries = data.anniversaries.filter(x => x.id !== btn.dataset.del);
      renderAnniversaries();
      emit('anniv_sync', { list: data.anniversaries });
    }));
  }

  // ==================== 头像固定展示 3D 企鹅与小羊（已取消换头像功能） ====================
  function renderAvatarDecorations() {
    if (data.avatars) data.avatars.usePhoto = false;
  }

  // ==================== 今天吃什么（支持双人拍板投票） ====================
  function drawFoodWheel() {
    const c = $('foodWheelCanvas'); if (!c) return;
    const dpr = window.devicePixelRatio || 1, size = 246;
    c.width = size * dpr; c.height = size * dpr; c.style.width = size + 'px'; c.style.height = size + 'px';
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, size, size);
    const foods = data.foods.length ? data.foods : DEFAULT_FOODS;
    const cx = size / 2, cy = size / 2, r = size / 2 - 8, slice = (Math.PI * 2) / foods.length;

    ctx.save(); ctx.translate(cx, cy); ctx.rotate(wheelAngle);
    foods.forEach((name, i) => {
      const a0 = i * slice, a1 = a0 + slice;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a0, a1); ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.rotate(a0 + slice / 2); ctx.textAlign = 'right';
      ctx.fillStyle = '#334155'; ctx.font = 'bold 12px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(name.length > 6 ? name.slice(0, 6) + '…' : name, r - 12, 4);
      ctx.restore();
    });
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🐧', cx, cy + 6);
    ctx.beginPath(); ctx.moveTo(cx - 10, 2); ctx.lineTo(cx + 10, 2); ctx.lineTo(cx, 20); ctx.closePath();
    ctx.fillStyle = '#ff3b7f'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }

  function renderFoodVoteCard() {
    const host = $('foodVoteBox'); if (!host) return;
    const v = data.pendingFoodVote;
    if (!v || !isMutualAgreed('fun')) { host.style.display = 'none'; return; }
    host.style.display = 'block';
    const myRole = bridge() ? bridge().getRole() : 'A';
    if (v.status === 'accepted') {
      host.innerHTML = `<div class="vote-banner done">🎉 双方拍板达成一致：下一顿就吃【${esc(v.food)}】！</div>`;
    } else if (v.role !== myRole) {
      host.innerHTML = `
        <div class="vote-banner">
          <div>💌 <b>${esc(v.by)}</b> 抽中了【${esc(v.food)}】，等你拍板：</div>
          <div class="vote-btns">
            <button type="button" class="v-ok" id="btnVoteAccept">✅ 就吃这个！</button>
            <button type="button" class="v-no" id="btnVoteReroll">🔄 再抽一次</button>
          </div>
        </div>
      `;
      $('btnVoteAccept')?.addEventListener('click', () => {
        data.pendingFoodVote.status = 'accepted';
        save(); renderFoodVoteCard();
        emit('food_vote_reply', { id: v.id, food: v.food, status: 'accepted' });
        if (bridge()) { bridge().hearts(14, ['🍽️', '✅', '💕']); bridge().toast(`🎉 拍板成功！就吃【${v.food}】！`); }
      });
      $('btnVoteReroll')?.addEventListener('click', () => {
        data.pendingFoodVote = null; save(); renderFoodVoteCard();
        spinFoodWheel();
      });
    } else {
      host.innerHTML = `<div class="vote-banner">⏳ 已抽中【${esc(v.food)}】，已同步发给 TA 等待拍板中...</div>`;
    }
  }

  function renderFoodChips() {
    const host = $('foodChipsHost'); if (!host) return;
    host.innerHTML = data.foods.map((f, i) => `<span class="food-tag">${esc(f)} <button type="button" data-fdel="${i}">×</button></span>`).join('');
    host.querySelectorAll('[data-fdel]').forEach(btn => btn.addEventListener('click', () => {
      if (data.foods.length <= 2) return;
      data.foods.splice(Number(btn.dataset.fdel), 1);
      renderFoodChips(); drawFoodWheel();
      emit('food_sync', { foods: data.foods });
    }));
    if ($('foodResultText') && data.lastFoodResult) $('foodResultText').textContent = data.lastFoodResult;
    renderFoodVoteCard();
  }

  function addFoodProgrammatic(name) {
    const v = String(name || '').trim();
    if (!v || data.foods.length >= 12) return false;
    if (!data.foods.includes(v)) data.foods.push(v);
    renderFoodChips(); drawFoodWheel();
    emit('food_sync', { foods: data.foods });
    return true;
  }

  function spinFoodWheel() {
    if (spinning || !data.foods.length) return null;
    spinning = true;
    const foods = data.foods;
    const targetDelta = (5 + Math.random() * 4) * Math.PI * 2;
    const startAngle = wheelAngle, startTime = performance.now(), duration = 3000;
    const endAngle = startAngle + targetDelta;
    const norm = (((-Math.PI / 2 - endAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const picked = foods[Math.floor(norm / ((Math.PI * 2) / foods.length)) % foods.length];

    function tick(now) {
      const t = Math.min(1, (now - startTime) / duration);
      wheelAngle = startAngle + targetDelta * (1 - Math.pow(1 - t, 4));
      drawFoodWheel();
      if (t < 1) requestAnimationFrame(tick);
      else {
        spinning = false;
        data.lastFoodResult = `🎉 幸运转盘抽中了：【${picked}】！`;
        const b = bridge();
        data.pendingFoodVote = {
          id: 'fv_' + Date.now().toString(36),
          food: picked,
          by: b ? b.getMyName() : '企鹅',
          role: b ? b.getRole() : 'A',
          status: 'pending',
        };
        if ($('foodResultText')) $('foodResultText').textContent = data.lastFoodResult;
        save(); renderFoodVoteCard();
        emit('food_vote_propose', data.pendingFoodVote);
        if (b) {
          b.hearts(14, ['🍽️', '🐧', '🐑', '💕']);
          b.publish('poke', { text: `转动美食转盘抽中了【${picked}】，快进「📸 回忆」拍板吧 🍽️` });
          b.toast(data.lastFoodResult);
        }
      }
    }
    requestAnimationFrame(tick);
    return picked;
  }

  // ==================== 远程同步接收 ====================
  function applyRemoteEvent(evt, fromPartner) {
    if (!evt || !evt.type) return false;
    const p = evt.payload || {};
    let handled = true;

    if (evt.type === 'wx_status_set' && p.role) {
      data.wxStatus[p.role] = { ico: p.ico, label: p.label, note: p.note || '', ts: p.ts || Date.now(), likes: 0 };
      renderWxStatuses();
      if (fromPartner && bridge()) bridge().toast(`✨ TA 更新了状态：${p.ico} ${p.label}${p.note ? ' · ' + p.note : ''}`);
    } else if (evt.type === 'wx_status_like' && p.targetRole) {
      if (data.wxStatus[p.targetRole]) {
        const nextLiked = p.liked !== false ? 1 : 0;
        data.wxStatus[p.targetRole].likes = nextLiked;
        renderWxStatuses();
        if (fromPartner && bridge()) {
          if (nextLiked) { bridge().hearts(10, ['❤️', '🐧', '🐑']); bridge().toast('❤️ TA 给你的状态点了个赞！'); }
        }
      }
    } else if (evt.type === 'consent_update' && p.role && p.prefs) {
      data.consent[p.role] = p.prefs;
      renderConsentUI();
      renderFoodVoteCard();
      if (bridge()) bridge().onConsentChanged?.();
    } else if (evt.type === 'period_update') {
      if ((p.updatedAt || 0) >= (data.period.updatedAt || 0)) { data.period = { ...data.period, ...p }; renderPeriod(); }
    } else if (evt.type === 'anniv_sync' && Array.isArray(p.list)) {
      data.anniversaries = p.list; renderAnniversaries();
    } else if (evt.type === 'avatar_update' && p.role && p.img) {
      data.avatars[p.role] = p.img; data.avatars.usePhoto = true; renderAvatarDecorations();
    } else if (evt.type === 'food_sync' && Array.isArray(p.foods)) {
      data.foods = p.foods; renderFoodChips(); drawFoodWheel();
    } else if (evt.type === 'food_vote_propose' && p.id) {
      data.pendingFoodVote = p;
      data.lastFoodResult = `💌 ${p.by} 抽中了【${p.food}】，等你拍板！`;
      renderFoodChips();
      if (fromPartner && bridge()) bridge().toast(`🍽️ ${p.by} 抽中了【${p.food}】，快去「📸 回忆」拍板吧！`);
    } else if (evt.type === 'food_vote_reply' && p.id) {
      if (data.pendingFoodVote && data.pendingFoodVote.id === p.id) data.pendingFoodVote.status = p.status;
      renderFoodVoteCard();
      if (fromPartner && p.status === 'accepted' && bridge()) { bridge().hearts(14, ['🍽️', '🎉', '💕']); bridge().toast(`🎉 TA 拍板同意吃【${p.food}】啦！`); }
    } else if (evt.type === 'photo_add' && p.id) {
      if (!deletedPhotoIds.includes(p.id) && !photos.some(x => x.id === p.id)) {
        if (p.full || p.thumb) {
          photos.unshift(p);
          photos.sort((a, b) => (b.ts || 0) - (a.ts || 0));
          putPhotoToDb(p);
          renderPhotos();
          if (fromPartner && bridge()) bridge().toast(`📸 ${p.by} 上传了新的共同照片记忆！`);
        } else {
          syncMissingPhotosFromManifest([{ id: p.id, ts: p.ts || Date.now() }]);
        }
      }
    } else if (evt.type === 'photo_manifest_sync' && Array.isArray(p.list)) {
      syncMissingPhotosFromManifest(p.list);
    } else if (evt.type === 'photo_del' && p.id) {
      photos = photos.filter(x => x.id !== p.id);
      if (!deletedPhotoIds.includes(p.id)) { deletedPhotoIds.push(p.id); saveDeletedPhotos(); }
      deletePhotoFromDb(p.id);
      renderPhotos();
    } else if (evt.type === 'goodnight_checkin' && p.date && p.role) {
      const gn = ensureTodayGoodnight();
      if (p.date === gn.date) {
        gn[p.role] = Math.max(gn[p.role] || 0, p.ts || Date.now());
        renderGoodnightCard();
        if (fromPartner && bridge()) {
          const both = !!(gn.A && gn.B);
          bridge().hearts(both ? 18 : 10, both ? ['🌕', '✨', '💕'] : ['🌙', '✨']);
          bridge().toast(both ? '🌕 TA 也道晚安啦！今晚双城满月已点亮 💕' : `🌙 ${evt.fromName || 'TA'} 刚刚晚安打卡了，快来拼满月！`);
        }
      }
    } else if (evt.type === 'plus_snapshot' && fromPartner) {
      if (p.goodnight && p.goodnight.date === getTodayLocalKey()) {
        const gn = ensureTodayGoodnight();
        const ptR = bridge() && bridge().getRole() === 'A' ? 'B' : 'A';
        if (p.goodnight[ptR]) gn[ptR] = Math.max(gn[ptR] || 0, p.goodnight[ptR]);
      }
      if (p.period && (p.period.updatedAt || 0) > (data.period.updatedAt || 0)) data.period = p.period;
      if (Array.isArray(p.anniversaries) && p.anniversaries.length > data.anniversaries.length) data.anniversaries = p.anniversaries;
      if (p.consent) {
        const ptR = bridge() && bridge().getRole() === 'A' ? 'B' : 'A';
        if (p.consent[ptR]) data.consent[ptR] = p.consent[ptR];
      }
      if (p.wxStatus) {
        const ptR = bridge() && bridge().getRole() === 'A' ? 'B' : 'A';
        const remSt = p.wxStatus[ptR];
        if (remSt && (remSt.ts || 0) > 0 && (remSt.ts || 0) >= (data.wxStatus[ptR]?.ts || 0)) {
          data.wxStatus[ptR] = remSt;
        }
      }
      if (p.avatars) {
        const ptR = bridge() && bridge().getRole() === 'A' ? 'B' : 'A';
        if (p.avatars[ptR]) {
          data.avatars[ptR] = p.avatars[ptR];
          if (p.avatars.usePhoto) data.avatars.usePhoto = true;
        }
      }
      renderAllPlus();
    } else {
      handled = false;
    }

    if (handled) save();
    return handled;
  }

  function renderAllPlus() {
    renderWxStatuses();
    renderGoodnightCard();
    renderConsentUI();
    renderPeriod();
    renderAnniversaries();
    renderAvatarDecorations();
    renderFoodChips();
    drawFoodWheel();
    renderPhotos();
  }

  function initPlus() {
    loadPhotosFromDb();
    renderAllPlus();

    // 微信状态弹窗 & 今晚晚安打卡
    $('btnOpenMyStatus')?.addEventListener('click', openWxStatusDrawer);
    $('btnQuickSetStatus')?.addEventListener('click', openWxStatusDrawer);
    $('btnGoodnightCheckin')?.addEventListener('click', triggerGoodnightCheckin);
    $('btnCloseWxStatus')?.addEventListener('click', () => $('wxStatusDrawer')?.classList.remove('open'));
    $('wxStatusDrawer')?.addEventListener('click', e => { if (e.target === $('wxStatusDrawer')) $('wxStatusDrawer').classList.remove('open'); });
    $('btnSaveWxStatus')?.addEventListener('click', () => {
      setMyWxStatusProgrammatic(selectedDraftStatus.ico, selectedDraftStatus.label, $('inpWxStatusNote')?.value || '');
      $('wxStatusDrawer')?.classList.remove('open');
      if (bridge()) { bridge().hearts(8, [selectedDraftStatus.ico, '✨', '💕']); bridge().toast(`✨ 状态已更新为「${selectedDraftStatus.ico} ${selectedDraftStatus.label}」`); }
    });
    $('btnLikePartnerStatus')?.addEventListener('click', () => {
      const ptRole = bridge() && bridge().getRole() === 'A' ? 'B' : 'A';
      const ptSt = data.wxStatus[ptRole];
      if (!isStatusValid(ptSt)) {
        if (bridge()) bridge().toast('☁️ 等 TA 设好今日状态再给 TA 点赞哦～');
        return;
      }
      const nextLiked = ptSt.likes > 0 ? 0 : 1;
      ptSt.likes = nextLiked;
      save();
      renderWxStatuses();
      emit('wx_status_like', { targetRole: ptRole, liked: !!nextLiked, statusTs: ptSt.ts });
      if (bridge()) {
        if (nextLiked) { bridge().hearts(10, ['❤️', '💗', '🐧']); bridge().toast('❤️ 已给 TA 的状态点赞！（再点可取消）'); }
        else bridge().toast('🤍 已取消这条状态的点赞');
      }
    });

    // 共享彼此约定弹窗
    const saveConsent = () => {
      const role = bridge() ? bridge().getRole() : 'A';
      data.consent[role] = {
        weather: !!$('chkConsentWeather')?.checked,
        presence: !!$('chkConsentPresence')?.checked,
        fun: !!$('chkConsentFun')?.checked,
      };
      renderConsentUI();
      renderFoodVoteCard();
      emit('consent_update', { role, prefs: data.consent[role] });
      if (bridge()) bridge().onConsentChanged?.();
    };
    ['chkConsentWeather', 'chkConsentPresence', 'chkConsentFun'].forEach(id => $(id)?.addEventListener('change', saveConsent));

    // 隐蔽私密手账
    const openSec = () => { renderPeriod(); $('secretPeriodDrawer')?.classList.add('open'); };
    const closeSec = () => $('secretPeriodDrawer')?.classList.remove('open');
    $('btnOpenSecretPeriod')?.addEventListener('click', openSec);
    $('btnFooterSecretPeriod')?.addEventListener('click', openSec);
    $('btnCloseSecretPeriod')?.addEventListener('click', closeSec);
    $('secretPeriodDrawer')?.addEventListener('click', e => { if (e.target === $('secretPeriodDrawer')) closeSec(); });
    $('btnSavePeriod')?.addEventListener('click', () => {
      data.period.lastStart = $('inpPeriodStart').value || data.period.lastStart;
      data.period.cycleDays = Math.max(20, Math.min(45, Number($('inpCycleDays').value) || 28));
      data.period.durationDays = Math.max(2, Math.min(10, Number($('inpDurationDays').value) || 5));
      data.period.updatedAt = Date.now();
      renderPeriod(); emit('period_update', data.period);
      if (bridge()) bridge().toast('🌸 私密手账已更新并同步');
    });
    $('btnPeriodCarePoke')?.addEventListener('click', () => {
      if (bridge()) { bridge().hearts(12, ['🫖', '🤗', '💕', '🐑']); bridge().publish('poke', { text: '递上一杯热乎乎的红糖姜茶，抱紧小羊 🫖🤗' }); bridge().toast('🫖 已送出暖心关怀！'); }
      closeSec();
    });

    // 纪念日
    $('btnAddAnniv')?.addEventListener('click', () => {
      if (addAnnivProgrammatic($('inpAnnivTitle').value.trim(), $('inpAnnivDate').value, $('selAnnivMode').value)) {
        $('inpAnnivTitle').value = '';
        if (bridge()) bridge().toast('📅 纪念日已同步给 TA');
      } else if (bridge()) bridge().toast('请填写名称和日期哦~');
    });

    // 已取消换头像功能，首页始终保持 3D 企鹅与小羊形象
    if (data.avatars?.usePhoto) { data.avatars.usePhoto = false; save(); }

    // 吃什么转盘
    $('btnSpinFood')?.addEventListener('click', spinFoodWheel);
    const onAddFood = () => { if (addFoodProgrammatic($('inpNewFood')?.value)) $('inpNewFood').value = ''; };
    $('btnAddFood')?.addEventListener('click', onAddFood);
    $('inpNewFood')?.addEventListener('keydown', e => { if (e.key === 'Enter') onAddFood(); });

    // 共同照片记忆（支持多选上传 + 分类筛选 + 分页 + 自动翻页 + 全屏相框）
    $('inpPhotoFiles')?.addEventListener('change', async e => {
      const files = Array.from(e.target.files || []); e.target.value = '';
      if (!files.length) return;
      const caption = ($('inpPhotoCaption')?.value || '').trim();
      const tag = $('selPhotoTag')?.value || '日常';
      if ($('inpPhotoCaption')) $('inpPhotoCaption').value = '';
      const b = bridge();
      const brief = b ? b.getWeatherBrief() : { city: '我的城市', text: '晴', temp: '--', icon: '☀️' };
      let okCount = 0;

      for (const file of files.slice(0, 10)) {
        try {
          const [full, thumb] = await Promise.all([
            compressImageFile(file, 960, 0.74, false),
            compressImageFile(file, 360, 0.64, false),
          ]);
          const item = {
            id: 'ph_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
            full, thumb, tag,
            caption: caption || '记录这一刻的我们 💕',
            city: brief.city,
            weather: `${brief.icon || ''} ${brief.temp}° ${brief.text}`,
            by: b ? b.getMyName() : '企鹅',
            role: b ? b.getRole() : 'A',
            date: new Date().toISOString().slice(0, 10),
            ts: Date.now(),
          };
          photos.unshift(item);
          await putPhotoToDb(item);
          const syncImg = await compressImageFile(file, 720, 0.68, false);
          const cloudPhoto = { ...item, full: syncImg, cloudSynced: true };
          if (window.BunnySync?.isConnected?.()) {
            const ok = await window.BunnySync.putJsonBlob('ph_' + item.id, cloudPhoto);
            if (ok) { item.cloudSynced = true; await putPhotoToDb(item); }
          }
          // 发送轻量通知（具体大图存在独立 KVDB key 中，彻底不卡 180KB 房间上限）
          emit('photo_add', { id: item.id, by: item.by, ts: item.ts });
          okCount++;
        } catch {}
      }
      if (okCount) {
        photoPage = 1;
        renderPhotos();
        emit('photo_manifest_sync', { list: exportPhotoManifest() });
        if (b) { b.hearts(10, ['📸', '💕', '✨']); b.toast(`📸 已珍藏 ${okCount} 张照片记忆并云同步给 TA！`); }
      }
    });

    $('photoFilterBar')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      $('photoFilterBar').querySelectorAll('button').forEach(x => x.classList.remove('active'));
      btn.classList.add('active');
      photoFilter = btn.dataset.tag;
      photoPage = 1;
      renderPhotos();
    }));
    $('selPhotoMonth')?.addEventListener('change', e => {
      photoMonthFilter = e.target.value || 'all';
      photoPage = 1;
      renderPhotos();
    });

    $('btnPhotoPrev')?.addEventListener('click', () => { if (photoPage > 1) { photoPage--; renderPhotos(); } });
    $('btnPhotoNext')?.addEventListener('click', () => {
      const tp = Math.max(1, Math.ceil(getFilteredPhotos().length / PAGE_SIZE));
      if (photoPage < tp) { photoPage++; renderPhotos(); }
    });
    $('btnToggleAutoFlip')?.addEventListener('click', toggleListAutoFlip);
    $('btnOpenPhotoFrame')?.addEventListener('click', () => openPhotoLightbox(0, true));

    // 全屏电子相框控制 + 一键导出情侣明信片
    $('btnCloseLightbox')?.addEventListener('click', () => { stopSlideshowTimer(); $('photoLightbox')?.classList.remove('open'); });
    $('btnLbPrev')?.addEventListener('click', () => { const n = getFilteredPhotos().length; if (n) { slideshowIdx = (slideshowIdx - 1 + n) % n; renderLightboxFrame(); } });
    $('btnLbNext')?.addEventListener('click', () => { const n = getFilteredPhotos().length; if (n) { slideshowIdx = (slideshowIdx + 1) % n; renderLightboxFrame(); } });
    $('btnLbAutoPlay')?.addEventListener('click', () => { if (slideshowTimer) stopSlideshowTimer(); else startSlideshowTimer(); });
    $('btnLbSavePostcard')?.addEventListener('click', exportCurrentPhotoPostcard);
  }

  function getAiSummary() {
    const myRole = bridge() ? bridge().getRole() : 'A', ptRole = myRole === 'A' ? 'B' : 'A';
    const fmtSt = s => isStatusValid(s) ? `${s.ico}${s.label}${s.note ? '(' + s.note + ')' : ''}` : '暂未设置';
    const pInfo = calcPeriodInfo();
    return {
      myWxStatus: fmtSt(data.wxStatus[myRole]),
      partnerWxStatus: fmtSt(data.wxStatus[ptRole]),
      periodPhase: `${pInfo.phase}（${pInfo.badge}）`,
      annivBrief: data.anniversaries.slice(0, 3).map(a => `${a.title}:${calcAnnivDelta(a).label}`).join('；') || '暂无',
      photoCount: photos.length,
    };
  }

  window.BunnyPlus = {
    init: initPlus,
    renderAll: renderAllPlus,
    renderAvatars: renderAvatarDecorations,
    renderPeriod,
    renderWxStatuses,
    renderConsentUI,
    isMutualAgreed,
    setMyWxStatus: setMyWxStatusProgrammatic,
    addAnniv: addAnnivProgrammatic,
    addFood: addFoodProgrammatic,
    spinFood: spinFoodWheel,
    openPhotoFrame: () => openPhotoLightbox(0, true),
    applyRemoteEvent,
    isUsingPhotoAvatar: () => !!data.avatars.usePhoto,
    hasPhotoAvatar: r => !!(data.avatars && data.avatars[r]),
    exportPhotoManifest,
    syncPendingPhotos: uploadLocalPhotosToCloud,
    exportSnapshot: () => ({ period: data.period, anniversaries: data.anniversaries, wxStatus: data.wxStatus, consent: data.consent, avatars: { usePhoto: data.avatars.usePhoto, A: data.avatars.A, B: data.avatars.B } }),
    getAiSummary,
  };
})();

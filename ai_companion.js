(() => {
  'use strict';

  // ==================== 🤖 懂我们的 AI V4（共同记忆 + 企鹅/小羊各自私密军师 + 小羊每日限10条 + 直接操作网页） ====================
  const LS_AI = 'penguin_sheep_ai_v4';
  const SHEEP_DAILY_LIMIT = 10;
  const DEFAULT_AI_PROXY = 'https://penguin-sheep-2423.netlify.app/.netlify/functions/ai-chat';

  function loadAi() {
    try { const r = localStorage.getItem(LS_AI); if (r) return JSON.parse(r); } catch {}
    return {
      apiKey: '',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-chat',
      activeSpace: 'shared', // 'shared' | 'private'
      sharedMemory: [
        '- 男生：企鹅 🐧（稳重又宠人，细节控）',
        '- 女生：小羊 🐑（温柔可爱，喜欢晚霞、大海和被细心记挂）',
        '- 共同约定：互相分享天气、一起装饰我们的小家、珍藏每一张照片记忆',
      ].join('\n'),
      // 个人私密记忆按角色隔离存放本地，不自动发给对方
      privateMemory: { A: '', B: '' },
      sharedMessages: [
        {
          id: 'ai_init_s',
          role: 'assistant',
          fromName: '🤖 懂我们的AI',
          text: '嗨~ 这里是你们的【💕 共同记忆空间】，双人都能看到这里的对话与共同档案。\n你可以直接让我帮你操作网页哦！比如对我说：\n• 「帮我把状态改成忙碌搬砖，备注八点下班」\n• 「给TA贴个便利贴说晚上记得盖被子」\n• 「把寿喜烧加进转盘并帮我们抽一个」\n• 「给小家买一盏晚霞落地灯」',
          ts: Date.now(),
        },
      ],
      privateMessages: {
        A: [{ id: 'ai_init_a', role: 'assistant', fromName: '🐧 企鹅秘密军师', text: '这里是【🐧 企鹅专属秘密军师】！这里的对话与个人记忆仅你本地可见，不会自动暴露给小羊。\n适合悄悄记礼物灵感、筹备惊喜、练哄人话术；想分享时点「✨ 同步到共同记忆」即可~', ts: Date.now() }],
        B: [{ id: 'ai_init_b', role: 'assistant', fromName: '🐑 小羊秘密军师', text: '欢迎来到【🐑 小羊专属秘密军师】！仅你本地可见，每天有 10 条专属悄悄话额度~\n想倾诉小情绪、记下给企鹅的惊喜灵感，或者直接让我帮你操作网页功能都可以！', ts: Date.now() }],
      },
      // 小羊秘密军师每日配额统计 { date: 'YYYY-MM-DD', count: 0 }
      sheepQuota: { date: new Date().toISOString().slice(0, 10), count: 0 },
    };
  }

  let st = loadAi();
  if (!st.privateMemory) st.privateMemory = { A: '', B: '' };
  if (!st.privateMessages) st.privateMessages = { A: [], B: [] };
  if (!st.sheepQuota) st.sheepQuota = { date: new Date().toISOString().slice(0, 10), count: 0 };
  // 自动清理早期遗留的 Key 报错气泡，防止大模型顺着旧报错上下文误以为还没连通！
  const isPollutedMsg = m => m && (m.isError || /API\s*Key|sk-xxx|还没填|尚未填入|调用失败/i.test(String(m.text || '')));
  if (Array.isArray(st.sharedMessages)) st.sharedMessages = st.sharedMessages.filter(m => !isPollutedMsg(m));
  ['A', 'B'].forEach(r => { if (Array.isArray(st.privateMessages[r])) st.privateMessages[r] = st.privateMessages[r].filter(m => !isPollutedMsg(m)); });
  // 统一默认走内置云端通道，清除可能遗留的无效本机 apiKey
  st.apiKey = '';
  let isSending = false;

  const $ = id => document.getElementById(id);
  const save = () => { try { localStorage.setItem(LS_AI, JSON.stringify(st)); } catch {} };
  const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const getRole = () => (window.BunnyBridge ? window.BunnyBridge.getRole() : 'A');

  function getSheepRemaining() {
    const today = todayStr();
    if (st.sheepQuota.date !== today) {
      st.sheepQuota = { date: today, count: 0 };
      save();
    }
    return Math.max(0, SHEEP_DAILY_LIMIT - (st.sheepQuota.count || 0));
  }

  function getActiveMessages() {
    if (st.activeSpace === 'shared') return st.sharedMessages;
    const r = getRole();
    if (!st.privateMessages[r]) st.privateMessages[r] = [];
    return st.privateMessages[r];
  }

  function buildSystemPrompt() {
    const b = window.BunnyBridge;
    const ctx = b && b.getAiContext ? b.getAiContext() : {};
    const role = getRole();
    const isPrivate = st.activeSpace === 'private';

    const actionSpec = [
      '【网页操控能力（重要！）】',
      '当用户明确要求你“帮我改状态/发便利贴/拍一拍/加菜/抽吃什么/加纪念日/控制音乐/买家具/记住某件事/切页面”时，你可以在回复末尾附加一个或多个指令块，格式严格如下（一行一个 JSON，包裹在 <<<ACTION>>> 与 <<<END>>> 之间）：',
      '<<<ACTION>>>{"cmd":"set_status","ico":"🔥","label":"忙碌搬砖","note":"八点下班"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"send_note","text":"晚上记得早点睡哦"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"send_poke","text":"想你啦抱抱 💕"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"add_food","name":"寿喜烧"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"spin_food"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"add_anniv","title":"一起看海","date":"2026-12-31","mode":"countdown"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"music_ctrl","action":"play|pause|next"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"home_ai_item","prompt":"发光的蓝水母台灯"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"home_ai_scene","prompt":"雨夜温暖阁楼"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"home_add_text","text":"企鹅小羊放映厅","style":"neon"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"open_tab","tab":"viewCouple|viewHome|viewAi|viewMemories|viewWeather"}<<<END>>>',
      '<<<ACTION>>>{"cmd":"add_memory","scope":"shared|private","text":"要记住的简短事实"}<<<END>>>',
      '注意：只有在用户确实让你操作网页或记住信息时才输出 <<<ACTION>>>，普通闲聊不要乱发指令！',
    ].join('\n');

    return [
      isPrivate
        ? (role === 'B'
          ? '你是「🐑 小羊专属秘密军师」，只对女生小羊可见，温柔贴心、懂女孩子心思，帮她倾听、出主意或偷偷给企鹅准备小惊喜。'
          : '你是「🐧 企鹅专属秘密军师」，只对男生企鹅可见，高情商、懂浪漫不油腻，帮他哄小羊、记礼物灵感、策划惊喜。')
        : '你是「企鹅与小羊双城小屋」的共同 AI 恋爱管家（双方都能看到这里的对话），风格温暖可爱、真诚高情商、不油腻。',
      '',
      '【实时双城现场】',
      `- 当前与你对话的是：${role === 'B' ? '女生小羊🐑' : '男生企鹅🐧'}（${ctx.myName || ''}），伴侣：${ctx.partnerName || ''}`,
      `- 在一起第 ${ctx.loveDays || 1} 天 · 相距 ${ctx.distanceKm ?? '--'} km`,
      `- 我的城市天气：${ctx.myCity || '--'} ${ctx.myWeather || '--'}（晚霞${ctx.mySunset ?? '--'}分 / 彩虹${ctx.myRainbow ?? '--'}%）`,
      `- TA 的城市天气：${ctx.partnerCity || '--'} ${ctx.partnerWeather || '--'}（晚霞${ctx.partnerSunset ?? '--'}分）`,
      `- 我的微信状态：${ctx.myWxStatus || '--'}；TA 的微信状态：${ctx.partnerWxStatus || '--'}`,
      `- 共同小家现状：${ctx.homeSummary || '--'} · 共同照片记忆数：${ctx.photoCount ?? 0}张`,
      `- 重要纪念日：${ctx.annivBrief || '暂无'}`,
      `- 私密关怀参考：${ctx.periodPhase || '平稳'}`,
      '',
      '【💕 共同记忆本（双方可见）】',
      st.sharedMemory || '暂无',
      isPrivate ? `\n【🔒 仅${role === 'B' ? '小羊' : '企鹅'}可见的个人秘密记忆】\n${st.privateMemory[role] || '暂无'}` : '',
      '',
      actionSpec,
    ].join('\n');
  }

  // 解析并直接执行 AI 返回的 <<<ACTION>>> 指令，让 AI 真正操控网页功能
  function parseAndExecuteActions(rawReply) {
    const executed = [];
    const regex = /<<<ACTION>>>([\s\S]*?)<<<END>>>/g;
    let match;
    const b = window.BunnyBridge;

    while ((match = regex.exec(rawReply)) !== null) {
      try {
        const act = JSON.parse(match[1].trim());
        if (!act || !act.cmd) continue;

        if (act.cmd === 'set_status' && window.BunnyPlus) {
          window.BunnyPlus.setMyWxStatus(act.ico || '✨', act.label || '美滋滋', act.note || '');
          executed.push(`已更新微信状态为「${act.ico || '✨'} ${act.label}」`);
        } else if (act.cmd === 'send_note' && act.text && b) {
          b.publish('note', { text: String(act.text).slice(0, 80) });
          executed.push(`已贴上便利贴「${String(act.text).slice(0, 18)}」`);
        } else if (act.cmd === 'send_poke' && act.text && b) {
          b.publish('poke', { text: String(act.text).slice(0, 60) });
          b.hearts(10);
          executed.push('已给 TA 发送拍一拍');
        } else if (act.cmd === 'add_food' && act.name && window.BunnyPlus) {
          if (window.BunnyPlus.addFood(act.name)) executed.push(`已往转盘加入【${act.name}】`);
        } else if (act.cmd === 'spin_food' && window.BunnyPlus) {
          if (b) b.switchTab('viewMemories');
          const picked = window.BunnyPlus.spinFood();
          if (picked) executed.push(`已启动美食转盘（抽中：${picked}）`);
        } else if (act.cmd === 'add_anniv' && act.title && act.date && window.BunnyPlus) {
          if (window.BunnyPlus.addAnniv(act.title, act.date, act.mode || 'countdown')) {
            executed.push(`已添加纪念日「${act.title}」(${act.date})`);
          }
        } else if (act.cmd === 'music_ctrl' && window.BunnyAudio) {
          if (act.action === 'pause') { window.BunnyAudio.pause(); executed.push('已暂停首页音乐'); }
          else if (act.action === 'next') { window.BunnyAudio.next(); executed.push('已切换下一首歌'); }
          else { window.BunnyAudio.togglePlay(); executed.push('已切换音乐播放状态'); }
        } else if (act.cmd === 'home_ai_item' && act.prompt && window.BunnyHome) {
          if (b) b.switchTab('viewHome');
          window.BunnyHome.createAiItem(act.prompt);
          executed.push(`正在为小屋 AI 造物「${act.prompt}」`);
        } else if (act.cmd === 'home_ai_scene' && act.prompt && window.BunnyHome) {
          if (b) b.switchTab('viewHome');
          window.BunnyHome.createAiScene(act.prompt);
          executed.push(`正在将小屋场景重构为「${act.prompt}」`);
        } else if (act.cmd === 'home_add_text' && act.text && window.BunnyHome) {
          window.BunnyHome.addTextOrEmojiItem(act.text, act.style || 'neon');
          executed.push(`已往小屋贴上「${String(act.text).slice(0, 14)}」`);
        } else if (act.cmd === 'open_tab' && act.tab && b) {
          b.switchTab(act.tab);
          executed.push(`已为你切换页面`);
        } else if (act.cmd === 'add_memory' && act.text) {
          const line = `- ${todayStr()}：${String(act.text).slice(0, 120)}`;
          if (act.scope === 'private' && st.activeSpace === 'private') {
            const r = getRole();
            st.privateMemory[r] = (st.privateMemory[r] ? st.privateMemory[r] + '\n' : '') + line;
            executed.push('已写入你的秘密个人记忆');
          } else {
            st.sharedMemory = (st.sharedMemory ? st.sharedMemory + '\n' : '') + line;
            if (b) b.publish('ai_shared_memory_sync', { memory: st.sharedMemory });
            executed.push('已写入双方共同记忆本');
          }
          save();
        }
      } catch {}
    }

    const cleanText = rawReply.replace(regex, '').trim();
    return { cleanText, executed };
  }

  function renderSpaceTabs() {
    const role = getRole();
    const isSheep = role === 'B';
    const privBtn = $('btnSpacePrivate');
    if (privBtn) {
      if (isSheep) {
        const rem = getSheepRemaining();
        privBtn.textContent = `🐑 小羊军师(${rem})`;
      } else {
        privBtn.textContent = '🐧 企鹅军师';
      }
      privBtn.classList.toggle('active', st.activeSpace === 'private');
    }
    if ($('btnSpaceShared')) $('btnSpaceShared').classList.toggle('active', st.activeSpace === 'shared');

    const bannerTitle = $('aiSpaceBannerTitle');
    const sub = $('aiStatusSub');
    if (bannerTitle) {
      bannerTitle.textContent = st.activeSpace === 'shared'
        ? '💕 懂我们的小管家'
        : (isSheep ? `🐑 小羊的悄悄话军师（今日剩余 ${getSheepRemaining()}/${SHEEP_DAILY_LIMIT}）` : '🐧 企鹅的悄悄话军师');
    }
    if (sub) {
      sub.textContent = st.activeSpace === 'shared'
        ? '记住你们的小日常，陪你们聊天、写情话、装扮小屋 ✨'
        : '只属于你的小秘密，想分享时再同步到共同记忆~';
    }

    // 仅在秘密军师模式下展示“把个人记忆同步到共同记忆”的快捷按钮
    if ($('btnSyncPrivToSharedBar')) {
      $('btnSyncPrivToSharedBar').style.display = st.activeSpace === 'private' ? 'flex' : 'none';
    }
  }

  function renderChat() {
    renderSpaceTabs();
    const box = $('aiChatBox');
    if (!box) return;
    const msgs = getActiveMessages();
    const role = getRole();

    box.innerHTML = msgs.map((m, idx) => {
      const isUser = m.role === 'user';
      const avatar = isUser ? (m.senderRole === 'B' ? '🐑' : (m.senderRole === 'A' ? '🐧' : (role === 'B' ? '🐑' : '🐧'))) : '🤖';
      const actionsHtml = (m.executed && m.executed.length)
        ? `<div class="ai-exec-tags">${m.executed.map(x => `<span>⚡ ${esc(x)}</span>`).join('')}</div>` : '';
      const textHtml = esc(m.text).replace(/\n/g, '<br/>') + (m.streaming ? '<span class="ai-typing-cursor"></span>' : '');
      return `
        <div class="ai-msg ${isUser ? 'user' : 'bot'}" data-mid="${esc(m.id)}">
          <div class="ai-avatar">${avatar}</div>
          <div class="ai-bubble">
            ${!isUser || st.activeSpace === 'shared' ? `<div class="ai-sender">${esc(m.fromName || (isUser ? '我' : 'AI'))}</div>` : ''}
            <div class="ai-text">${textHtml}</div>
            ${actionsHtml}
            ${!isUser && !m.pending && !m.streaming && idx > 0 ? `<div class="ai-bubble-acts">
              <button type="button" data-act="copy" data-idx="${idx}">📋 复制去微信</button>
              <button type="button" data-act="to_note" data-idx="${idx}">📝 贴便利贴</button>
              <button type="button" data-act="to_poke" data-idx="${idx}">💌 拍给TA</button>
              <button type="button" data-act="memo_shared" data-idx="${idx}">💕 记入共同</button>
              ${st.activeSpace === 'private' ? `<button type="button" data-act="memo_priv" data-idx="${idx}">🔒 个人记忆</button>` : ''}
            </div>` : ''}
          </div>
        </div>
      `;
    }).join('');
    box.scrollTop = box.scrollHeight;

    box.querySelectorAll('[data-act="copy"]').forEach(btn => btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(msgs[Number(btn.dataset.idx)]?.text || ''); } catch {}
      window.BunnyBridge?.toast('📋 已复制，去微信直接粘贴发给 TA 吧~');
    }));
    box.querySelectorAll('[data-act="to_note"]').forEach(btn => btn.addEventListener('click', () => {
      const txt = (msgs[Number(btn.dataset.idx)]?.text || '').replace(/\s+/g, ' ').trim().slice(0, 78);
      if (!txt) return;
      window.BunnyBridge?.publish('note', { text: txt });
      window.BunnyBridge?.hearts(6, ['📝', '💕']);
      window.BunnyBridge?.toast('📝 已一键贴上首页暖心便利贴墙！');
    }));
    box.querySelectorAll('[data-act="to_poke"]').forEach(btn => btn.addEventListener('click', () => {
      const txt = (msgs[Number(btn.dataset.idx)]?.text || '').replace(/\s+/g, ' ').trim().slice(0, 56);
      if (!txt) return;
      window.BunnyBridge?.publish('poke', { text: txt });
      window.BunnyBridge?.hearts(8, ['💌', '🐧', '🐑']);
      window.BunnyBridge?.toast('💌 已一键作为拍一拍发给 TA！');
    }));
    box.querySelectorAll('[data-act="memo_shared"]').forEach(btn => btn.addEventListener('click', () => {
      const txt = (msgs[Number(btn.dataset.idx)]?.text || '').slice(0, 120); if (!txt) return;
      st.sharedMemory = (st.sharedMemory ? st.sharedMemory + '\n' : '') + `- ${todayStr()}：${txt}`;
      save();
      window.BunnyBridge?.publish('ai_shared_memory_sync', { memory: st.sharedMemory });
      window.BunnyBridge?.toast('💕 已同步进双方共同记忆本！');
    }));
    box.querySelectorAll('[data-act="memo_priv"]').forEach(btn => btn.addEventListener('click', () => {
      const txt = (msgs[Number(btn.dataset.idx)]?.text || '').slice(0, 120); if (!txt) return;
      const r = getRole();
      st.privateMemory[r] = (st.privateMemory[r] ? st.privateMemory[r] + '\n' : '') + `- ${todayStr()}：${txt}`;
      save();
      window.BunnyBridge?.toast('🔒 已存入仅你可见的个人记忆本');
    }));
  }

  async function sendToAi(promptText) {
    const text = (promptText || '').trim();
    if (!text || isSending) return;

    const role = getRole();
    const usedSheepQuota = (st.activeSpace === 'private' && role === 'B');
    // 🐑 小羊秘密军师每日限 10 条拦截
    if (usedSheepQuota) {
      const rem = getSheepRemaining();
      if (rem <= 0) {
        window.BunnyBridge?.toast('🐑 小羊秘密军师今天 10 条额度已用完啦，明天 0 点自动恢复（共同空间依然不限哦 💕）');
        return;
      }
      st.sheepQuota.count++;
      save();
    }

    isSending = true;
    const msgs = getActiveMessages();
    const myName = window.BunnyBridge ? window.BunnyBridge.getMyName() : (role === 'B' ? '小羊' : '企鹅');
    const userMsg = { id: 'um_' + Date.now().toString(36), role: 'user', senderRole: role, fromName: myName, text, ts: Date.now() };
    msgs.push(userMsg);
    if (st.activeSpace === 'shared') window.BunnyBridge?.publish('ai_shared_msg', userMsg);

    const pendingId = 'am_' + Date.now().toString(36);
    msgs.push({ id: pendingId, role: 'assistant', fromName: st.activeSpace === 'shared' ? '🤖 共同管家' : '🔒 秘密军师', text: '🤖 正在思考并准备帮你执行...', ts: Date.now(), pending: true });
    if ($('aiInput')) $('aiInput').value = '';
    renderChat();

    const history = msgs
      .filter(m => !m.pending && !m.isError && !isPollutedMsg(m))
      .slice(-10)
      .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
    const bodyPayload = {
      model: st.model || 'deepseek-chat',
      messages: [{ role: 'system', content: buildSystemPrompt() }, ...history],
      temperature: 0.78,
      max_tokens: 720,
    };

    try {
      let replyRaw = '';
      if (st.apiKey && st.apiKey.trim()) {
        const endpoint = (st.baseUrl || 'https://api.deepseek.com').replace(/\/+$/, '') + '/chat/completions';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + st.apiKey.trim() },
          body: JSON.stringify(bodyPayload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || `HTTP ${res.status}`);
        replyRaw = json?.choices?.[0]?.message?.content?.trim() || '（未返回内容）';
      } else {
        // 默认走专属加密云代理（已内置 DeepSeek API，免填 Key，网络波动自动重试 1 次）
        let res, json;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            res = await fetch(DEFAULT_AI_PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bodyPayload) });
            json = await res.json().catch(() => ({}));
            if (res.ok) break;
          } catch (e) {
            if (attempt === 1) throw e;
          }
          await new Promise(r => setTimeout(r, 800));
        }
        if (!res || !res.ok) throw new Error(json?.error?.message || json?.error || `云端 AI 暂不可用 (${res ? res.status : '网络异常'})`);
        replyRaw = json?.choices?.[0]?.message?.content?.trim() || '（未返回内容）';
      }

      const { cleanText, executed } = parseAndExecuteActions(replyRaw);
      const finalText = cleanText || '已帮你操作完成啦 ✨';
      const botMsg = {
        id: pendingId,
        role: 'assistant',
        fromName: st.activeSpace === 'shared' ? '🤖 共同管家' : (role === 'B' ? '🐑 小羊秘密军师' : '🐧 企鹅秘密军师'),
        text: '',
        executed,
        streaming: true,
        ts: Date.now(),
      };
      msgs[msgs.length - 1] = botMsg;
      renderChat();

      // 流畅逐字打字机输出（大段文字自动提速，总耗时控制在 ~1.1s 内不拖沓）
      const step = Math.max(2, Math.ceil(finalText.length / 42));
      for (let i = step; i < finalText.length; i += step) {
        botMsg.text = finalText.slice(0, i);
        const node = document.querySelector(`.ai-msg[data-mid="${pendingId}"] .ai-text`);
        if (node) {
          node.innerHTML = esc(botMsg.text).replace(/\n/g, '<br/>') + '<span class="ai-typing-cursor"></span>';
          const box = $('aiChatBox'); if (box) box.scrollTop = box.scrollHeight;
        }
        await new Promise(r => setTimeout(r, 22));
      }
      botMsg.text = finalText;
      delete botMsg.streaming;
      if (st.activeSpace === 'shared') window.BunnyBridge?.publish('ai_shared_msg', botMsg);
      if (executed.length) window.BunnyBridge?.toast('⚡ AI 已自动完成：' + executed[0]);
    } catch (err) {
      if (usedSheepQuota && st.sheepQuota.count > 0) { st.sheepQuota.count--; save(); }
      msgs[msgs.length - 1] = {
        id: pendingId, role: 'assistant', fromName: '🤖 小管家', isError: true,
        text: `网络开小差啦，稍后再发一句试试吧~${usedSheepQuota ? '（本次次数已自动退还）' : ''}`, ts: Date.now(),
      };
    } finally {
      isSending = false;
      if (msgs.length > 36) msgs.splice(0, msgs.length - 36);
      save();
      renderChat();
    }
  }

  function applyRemoteEvent(evt) {
    if (!evt || !evt.type) return false;
    if (evt.type === 'ai_shared_memory_sync' && typeof evt.payload?.memory === 'string') {
      st.sharedMemory = evt.payload.memory;
      save();
      if ($('inpAiSharedMemory')) $('inpAiSharedMemory').value = st.sharedMemory;
      return true;
    }
    if (evt.type === 'ai_shared_msg' && evt.payload?.id) {
      if (!st.sharedMessages.some(m => m.id === evt.payload.id)) {
        st.sharedMessages.push(evt.payload);
        st.sharedMessages = st.sharedMessages.slice(-36);
        save();
        if (st.activeSpace === 'shared') renderChat();
      }
      return true;
    }
    return false;
  }

  function openAiConfig() {
    const role = getRole();
    if ($('inpAiSharedMemory')) $('inpAiSharedMemory').value = st.sharedMemory || '';
    if ($('inpAiPrivateMemory')) $('inpAiPrivateMemory').value = st.privateMemory[role] || '';
    if ($('lblPrivateMemTitle')) $('lblPrivateMemTitle').textContent = role === 'B' ? '🔒 小羊的个人小秘密（仅自己可见）' : '🔒 企鹅的个人小秘密（仅自己可见）';
    $('aiConfigDrawer')?.classList.add('open');
  }

  function syncPrivateToSharedMemory() {
    const role = getRole();
    const priv = (st.privateMemory[role] || '').trim();
    if (!priv) { window.BunnyBridge?.toast('你的个人秘密记忆目前是空的哦~'); return; }
    const header = `\n--- 由${role === 'B' ? '小羊🐑' : '企鹅🐧'}于 ${todayStr()} 同步 ---\n`;
    st.sharedMemory = (st.sharedMemory ? st.sharedMemory + header : '') + priv;
    save();
    window.BunnyBridge?.publish('ai_shared_memory_sync', { memory: st.sharedMemory });
    if ($('inpAiSharedMemory')) $('inpAiSharedMemory').value = st.sharedMemory;
    window.BunnyBridge?.toast('✨ 已将你的个人记忆同步汇入【💕 共同记忆本】！');
  }

  function initAi() {
    renderChat();

    $('btnSpaceShared')?.addEventListener('click', () => { st.activeSpace = 'shared'; save(); renderChat(); });
    $('btnSpacePrivate')?.addEventListener('click', () => { st.activeSpace = 'private'; save(); renderChat(); });
    $('btnSyncPrivToShared')?.addEventListener('click', syncPrivateToSharedMemory);
    $('btnSyncPrivModal')?.addEventListener('click', syncPrivateToSharedMemory);

    $('btnOpenAiConfig')?.addEventListener('click', openAiConfig);
    $('btnCloseAiConfig')?.addEventListener('click', () => $('aiConfigDrawer')?.classList.remove('open'));
    $('aiConfigDrawer')?.addEventListener('click', e => { if (e.target === $('aiConfigDrawer')) $('aiConfigDrawer').classList.remove('open'); });

    $('btnSaveAiConfig')?.addEventListener('click', () => {
      const role = getRole();
      st.sharedMemory = ($('inpAiSharedMemory')?.value || '').trim();
      st.privateMemory[role] = ($('inpAiPrivateMemory')?.value || '').trim();
      save();
      $('aiConfigDrawer')?.classList.remove('open');
      renderChat();
      window.BunnyBridge?.publish('ai_shared_memory_sync', { memory: st.sharedMemory });
      window.BunnyBridge?.toast('📖 恋爱记忆本已保存！（共同记忆已同步给 TA）');
    });

    $('btnClearAiChat')?.addEventListener('click', () => {
      if (st.activeSpace === 'shared') {
        st.sharedMessages = [{ id: 'clr_' + Date.now(), role: 'assistant', fromName: '🤖 共同管家', text: '共同空间对话已清空，共同记忆本依然完整保留~', ts: Date.now() }];
      } else {
        const r = getRole();
        st.privateMessages[r] = [{ id: 'clr_' + Date.now(), role: 'assistant', fromName: '🔒 秘密军师', text: '秘密军师对话已清空，个人记忆本完好保留~', ts: Date.now() }];
      }
      save();
      $('aiConfigDrawer')?.classList.remove('open');
      renderChat();
    });

    $('btnAiSend')?.addEventListener('click', () => sendToAi($('aiInput')?.value));
    $('aiInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') sendToAi($('aiInput').value); });
    $('btnToggleAiQuick')?.addEventListener('click', () => {
      $('aiQuickBar')?.classList.toggle('open');
    });
    $('aiQuickBar')?.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      $('aiQuickBar')?.classList.remove('open');
      sendToAi(btn.dataset.prompt);
    }));
  }

  window.BunnyAI = {
    init: initAi,
    render: renderChat,
    applyRemoteEvent,
    exportSharedMemory: () => st.sharedMemory,
    getApiConfig: () => ({ apiKey: (st.apiKey || '').trim(), baseUrl: (st.baseUrl || 'https://api.deepseek.com').trim(), model: (st.model || 'deepseek-chat').trim(), proxyUrl: DEFAULT_AI_PROXY }),
    openConfig: openAiConfig,
  };
})();

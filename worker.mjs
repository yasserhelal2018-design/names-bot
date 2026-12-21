// clean-names.mjs — turns raw Arabic chat messages into a clean list of child names,
// one per line, ready to paste. Zero dependencies. Node 18+.
// Usage: node clean-names.mjs input.txt        (one message per line)
//        node clean-names.mjs result.json     (Telegram Desktop export)

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;

function normalize(s) {
  return s
    .replace(TASHKEEL, '')
    .replace(EMOJI, ' ')
    .replace(/[\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
    .replace(/[\u200f\u200e\u061c]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const AR_STOP = `اسم اسمه اسمها الاسم اسمى اسمي بنتي ابني ابنتي ولدي طفلي الطفل الطفله الطفلة
هو هي انا معاكم معاكو حضرتك من في علي على عن و او ده دي دا دة ديه كل سنه سنة سنين سنوات شهر شهور
اول تانيه تالته كي جي بري بريفي ابتدائي اعدادي حضانه بيبي مولود صغير صغيره الكبير توام عنده عندها
ربنا يخليك يخليكي يخليه يخليها يحفظه يحفظها يكرمك يكرمكم يبارك فيك فيكي فيكم
شكرا جزاك جزاكم الله خير خيرا المجهود مجهود مجهودكم تعبك تمام تم حاضر ماشي انشاء ان شاء تسلم تسلمي تسلموا
اهلين اهلا مرحبا مرحبتين سلام عليكم السلام ورحمه بركاته صباح مساء النور الخير نور بخير اخبارك اخباركم ازيك ازيكم
ايه ايش فين ازاي ممكن لو سمحت سمحتم عايزه عايز عايزين اكتب اكتبي اكتبوا سجل سجلي سجلوا ضيف ضيفي ضيفوا
معايا معاك اضافه اضافة اعرف اضيف اضيفه احط احطها اعمل ماما بابا اخويا اخوها اختها اختي
بنت ولد اولاد بنات عيل عيال ولاد طفل حبيبي حبيبتي الاطفال اطفالكم
لينك اللينك الرابط رابط الجروب جروب قناه القناه القناة شير share اعلان الاعلان لايك subscribe اوكي اوك
التانيه التاني الثاني التالته التالت الثالث الاخيره الاخير السلام عليكم ورحمة الله وبركاته`;

const STOP = new Set(AR_STOP.split(/\s+/).filter(Boolean).map(normalize));
const CONJ = new Set(['و', 'او', '&', 'and'].map(normalize));

const NAMES = `مريم حبيبه عمر عمرو ياسين نوره نورا نور سلمي جودي عمار ملك زياد ريتال فاطمه لين جني هبه
محمد احمد علي حسن حسين ابراهيم يوسف ادم نوح ادريس عيسي موسي
ساره هنا هناء هند دعاء داليا دينا رنا رانيا ريهام شيماء ايمان امنيه اسراء ايات ايه مروه مها منه مني ندي نرمين نهي هاجر هاله وفاء ولاء يارا يسري ياسمين
سعاد سماح سمر سميه سناء شروق شهد صفاء ضحي عبير علا علياء غاده فرح اميره انجي بسمه بشري بسنت تقي جومانه جميله حنان خديجه
رحمه رضوي رغد رقميه رقيه روميساء زينب زينه سهي سهر سيدرا شذي شريفه صفيه عائشه عزه عفاف فاتن فدوي فردوس فريده قمر كريمه لطيفه
ليلي مارينا مازن مالك مسك مشيره مصطفي معاذ مهدي ميار ميرنا ميس ناديه نبيله نجوي نسرين نعمه نوال هدير همسه هيام ورده يسرا
اكرم امجد امير انس ايمن اياد باسم بلال بدر بشار تامر جاسم جبريل جهاد حمزه خالد خليل رامي راشد رافت رضا رمزي رمضان سامي سعد سعيد سليم سيف شادي شريف صابر طارق طه عادل عامر
عبدالله عبدالرحمن عبدالرحيم عثمان عدنان عصام عقيل علاء عنتر فارس فادي فتحي فراس فهد كريم كمال لؤي مجدي محسن محمود مراد مروان معتز مهند مينا نادر نبيل نورالدين هاني هشام وائل وليد ياسر يحيي يونس
تالا جوري جوليا حلا دانا دانيه رزان ريتاج ريم رهف روان روبي روند رولا زمزم زهراء زهره سجي سديم سما سيرين شام صفا ضي لانا لبنى لجين لمار لميس لينا ماريا ميرا ميرال نجد هلا هيا وعد جنه جود حنين رتاج ريما كادي كنزي لارا ليان مروة وجدان وداد يمني
هيا شهد جنى جودي نور نوره`;

const NAME_SET = new Set(NAMES.split(/\s+/).filter(Boolean).map(normalize));

// Latin spellings -> Arabic key, so "Mariam" and "مريم" count as the same child.
const ALIAS = {
  mariam: 'مريم', maryam: 'مريم', mariem: 'مريم', miryam: 'مريم',
  mohamed: 'محمد', mohammed: 'محمد', muhammad: 'محمد', mohamad: 'محمد',
  omar: 'عمر', ammar: 'عمار', yassin: 'ياسين', yasen: 'ياسين', yassen: 'ياسين', yassin2: 'ياسين',
  habiba: 'حبيبه', habibah: 'حبيبه', salma: 'سلمى', judy: 'جودي', joudy: 'جودي', jody: 'جودي',
  malak: 'ملك', ziad: 'زياد', zeyad: 'زياد', retal: 'ريتال', rital: 'ريتال',
  fatma: 'فاطمه', fatema: 'فاطمه', fatima: 'فاطمه', leen: 'لين', lin: 'لين',
  gana: 'جنى', jana: 'جنى', janaa: 'جنى', heba: 'هبه', hiba: 'هبه',
  nour: 'نور', noor: 'نور', noura: 'نوره', nora: 'نوره',
  youssef: 'يوسف', yousef: 'يوسف', yusuf: 'يوسف', adam: 'ادم', layla: 'ليلي', lila: 'ليلي',
  hana: 'هنا', yara: 'يارا', yasmin: 'ياسمين', jasmine: 'ياسمين', maria: 'ماريا',
};

const SEP = /[\n\r،,؛;.!?؟:()\[\]{}"'«»|\\\/+&*_~\-–—]+/;

const isLatin = t => /^[a-z][a-z'’-]{1,19}$/.test(t);
const looksLikeName = t => t.length >= 2 && t.length <= 20 && /^[\u0621-\u064Aa-z]+$/.test(t);
const QUESTION = /[?؟]|\b(فين|ازاي|ايه|ممكن|امتي|ليه|كام)\b/;

function tokensOf(raw) {
  const clean = raw
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/@\w+/g, ' ')
    .replace(/#\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\d{4,}/g, ' ');
  return clean
    .split(SEP)
    .flatMap(chunk => chunk.split(/\s+/))
    .map(w => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, ''))
    .filter(Boolean)
    .map(w => ({ raw: w, norm: normalize(w) }))
    .filter(t => t.norm.length > 0)
    .flatMap((t, i, arr) => {
      const rest = t.norm.slice(1);
      const prev = arr[i - 1];
      const prevIsName = prev && !STOP.has(prev.norm) && !CONJ.has(prev.norm) && looksLikeName(prev.norm);
      // "مريم وعمر" -> split, but only inside a list of names (so "ورحمة" stays whole)
      if (/^\u0648[\u0621-\u064A]{3,}$/.test(t.norm) && NAME_SET.has(rest) && prevIsName) {
        return [{ raw: 'و', norm: 'و' }, { raw: t.raw.replace(/^\u0648/, ''), norm: rest }];
      }
      // "وبنتي" -> "و" + "بنتي" when the rest is a known stopword
      if (/^\u0648[\u0621-\u064A]{2,}$/.test(t.norm) && STOP.has(rest)) {
        return [{ raw: 'و', norm: 'و' }, { raw: t.raw.replace(/^\u0648/, ''), norm: rest }];
      }
      return [t];
    });
}

const REL = new Set(['بنتي', 'ابني', 'ابنتي', 'ولدي', 'طفلي', 'حبيبي', 'حبيبتي'].map(normalize));
const MARK = new Set(['اسم', 'اسمه', 'اسمها', 'الاسم'].map(normalize));

function extract(rawLine) {
  const line = (rawLine || '').trim();
  if (!line) return { names: [], review: false, skip: true };
  const norm = normalize(line);
  if (!norm) return { names: [], review: false, skip: true };

  const toks = tokensOf(line);
  if (!toks.length) return { names: [], review: false, skip: true };

  const question = QUESTION.test(norm);
  // an instruction to the audience, not a name ("اكتبوا اسم الطفل هنا")
  if (/^(اكتب|اكتبي|اكتبوا|اكتبولنا|سجل|سجلي|سجلوا|ضيف|ضيفي|ضيفوا|ابعث|ابعتي|ابعثوا)/.test(norm)) {
    return { names: [], review: false, skip: true };
  }
  const AMBIG = new Set(['هنا', 'منه', 'مني', 'هو', 'هي']);

  // Where does the name start? after "بنتي/ابني" or "اسمها", else anywhere.
  let start = 0;
  const relIdx = toks.findIndex(t => REL.has(t.norm));
  const markIdx = toks.findIndex(t => MARK.has(t.norm));
  if (relIdx >= 0) start = relIdx + 1;
  else if (markIdx >= 0) start = markIdx + 1;
  const myNameIdx = toks.findIndex(t => t.norm === normalize('اسمي'));

  const groups = [];
  let cur = [];
  for (let i = start; i < toks.length; i++) {
    const t = toks[i];
    if (myNameIdx >= 0 && i === myNameIdx + 1) continue;         // her own name
    if (CONJ.has(t.norm)) { if (cur.length) { groups.push(cur); cur = []; } continue; }
    if (STOP.has(t.norm) && !(t.raw === '\u0639\u0644\u064A')) { if (cur.length) { groups.push(cur); cur = []; } continue; }
    if (!looksLikeName(t.norm)) { if (cur.length) { groups.push(cur); cur = []; } continue; }
    cur.push(t);
  }
  if (cur.length) groups.push(cur);

  const names = [];
  let review = false;
  const tokCount = toks.length;
  for (const g of groups) {
    if (g.length === 1) {
      if (AMBIG.has(g[0].norm) && tokCount > 2) { review = true; continue; }
      names.push(g[0]); continue;
    }
    if (g.every(t => NAME_SET.has(t.norm))) {                      // full name: "محمد احمد علي"
      names.push({ raw: g.map(t => t.raw).join(' '), norm: g.map(t => t.norm).join(' ') });
    } else if (g.some(t => NAME_SET.has(t.norm))) {
      g.filter(t => NAME_SET.has(t.norm)).forEach(t => names.push(t));
      review = true;
    } else {
      review = true;
    }
  }

  const out = names
    .filter(t => t && (looksLikeName(t.norm) || /^[\u0621-\u064Aa-z]+( [\u0621-\u064Aa-z]+)+$/.test(t.norm)))
    .map(t => ({ display: t.raw.replace(/[^\u0621-\u064Aa-zA-Z' ]/g, '').replace(/\s+/g, ' ').trim(), key: t.norm }))
    .filter(t => t.display);

  if (out.length) return { names: out, review, skip: false };
  if (question) return { names: [], review: false, skip: true };
  if (norm.split(' ').length >= 6) return { names: [], review: true, skip: false };
  if (toks.every(t => STOP.has(t.norm) || CONJ.has(t.norm))) return { names: [], review: false, skip: true };
  return { names: [], review: true, skip: false };
}

function edit1(a, b) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

function build(messages) {
  const byKey = new Map();
  const order = [];
  const review = [];
  let skipped = 0, read = 0, merged = 0;

  for (const msg of messages) {
    const text = typeof msg === 'string' ? msg : (msg && msg.text) || '';
    if (!text.trim()) continue;
    read++;
    const r = extract(text);
    if (r.skip) { skipped++; continue; }
    if (r.review) review.push(text.trim());
    for (const n of r.names) {
      let key = n.key.replace(/([\u0621-\u064A])\1{1,}/g, '$1');
      if (ALIAS[key]) key = ALIAS[key];
      if (byKey.has(key)) { byKey.get(key).count++; merged++; continue; }
      const twin = [...byKey.keys()].find(k => k.length > 2 && key.length > 2 &&
        ((key === k + 'ه') || (k === key + 'ه')));
      if (twin) { byKey.get(twin).count++; merged++; continue; }
      byKey.set(key, { display: n.display, count: 1 });
      order.push(key);
    }
  }

  const possible = [];
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      const a = order[i], b = order[j];
      const sameScript = isLatin(a) === isLatin(b);
      if (sameScript && edit1(a, b)) possible.push([byKey.get(a).display, byKey.get(b).display]);
    }
  }

  const names = order.map(k => byKey.get(k).display);
  return { names, text: names.join('\n'), count: names.length, review, possible, skipped, read, merged };
}

function fromExport(json) {
  const arr = Array.isArray(json) ? json : (json && json.messages) || [];
  return arr
    .filter(m => m && (m.type === 'message' || m.type === undefined))
    .map(m => {
      let text = '';
      if (typeof m.text === 'string') text = m.text;
      else if (Array.isArray(m.text)) text = m.text.map(p => (typeof p === 'string' ? p : (p && p.text) || '')).join('');
      return { text };
    })
    .filter(m => m.text && m.text.trim());
}// ---------------------------------------------------------------- worker part
// Cloudflare Worker: collects child names from a Telegram group and hands the
// list to the group's admins in a private message.
// Cron trigger: every minute (* * * * *). State lives in Workers KV (binding NAMES).
// Env: BOT_TOKEN (secret), NAMES (KV namespace).

const T = {
  empty: 'لسه مفيش أسماء. خلي الأمهات يكتبوا اسم الطفل في الجروب، اسم واحد في كل رسالة.',
  start: 'أنا بجمع أسماء الأطفال من الجروب بهدوء.\nلما تحتاجي اللستة اكتبي /names',
  denied: 'مش مسموح.',
  otherGroup: 'البوت ده مربوط بجروب تاني.',
  resetOk: 'اتمسحت اللستة. هبدأ أجمع من جديد.',
  sentDm: 'بعتلك اللستة في الخاص ✅',
  needStart: 'افتحي محادثة البوت في الخاص ودوسي Start مرة واحدة، وبعدين اكتبي /names تاني.',
  dmFailed: 'مش قادر أبعتلك اللستة في الخاص. افتحي محادثة البوت ودوسي Start وجربي تاني.',
  privacy: '⚠️ البوت مش شايف رسايل الجروب، شايف الأوامر بس.\nافتحي @BotFather → /setprivacy → اختاري البوت → Disable، وبعدين شليه من الجروب وضيفيه تاني.',
};

const NAMES_CMDS = new Set(['/names', '/list', '/اسماء', '/الاسماء', '/اللستة', '/لستة']);
const RESET_CMDS = new Set(['/reset', '/مسح', '/امسح']);

async function tg(env, method, payload) {
  const isForm = payload instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'content-type': 'application/json' },
    body: isForm ? payload : JSON.stringify(payload || {}),
  });
  let j;
  try { j = await res.json(); } catch { throw new Error(`${method}: HTTP ${res.status}, response was not JSON`); }
  if (!j.ok) {
    const e = new Error(`${method}: ${j.error_code} ${j.description}`);
    e.code = j.error_code;
    throw e;
  }
  return j.result;
}

async function send(env, chatId, text, replyTo) {
  const payload = { chat_id: chatId, text, link_preview_options: { is_disabled: true } };
  if (replyTo) payload.reply_parameters = { message_id: replyTo, allow_sending_without_reply: true };
  return tg(env, 'sendMessage', payload);
}

async function sendTextFile(env, chatId, text, replyTo) {
  const fd = new FormData();
  fd.append('chat_id', String(chatId));
  fd.append('caption', 'اللستة كاملة في الملف ده');
  if (replyTo) fd.append('reply_parameters', JSON.stringify({ message_id: replyTo, allow_sending_without_reply: true }));
  fd.append('document', new Blob([text], { type: 'text/plain; charset=utf-8' }), 'names.txt');
  return tg(env, 'sendDocument', fd);
}

const nameKey = (chatId, n) => {
  let key = n.key.replace(/([\u0621-\u064A])\1{1,}/g, '$1');
  if (ALIAS[key]) key = ALIAS[key];
  return `name:${chatId}:${key}`;
};

async function addNames(env, chatId, text) {
  const r = extract(text);
  if (r.skip) return 0;
  let added = 0;
  for (const n of r.names) {
    const k = nameKey(chatId, n);
    if (await env.NAMES.get(k)) continue;
    await env.NAMES.put(k, '1', { metadata: { d: n.display } });
    added++;
  }
  return added;
}

async function listNames(env, chatId) {
  const out = [];
  let cursor;
  for (;;) {
    const page = await env.NAMES.list({ prefix: `name:${chatId}:`, limit: 1000, cursor });
    for (const k of page.keys) out.push((k.metadata && k.metadata.d) || k.name.split(':').slice(2).join(':'));
    if (page.list_complete) break;
    cursor = page.cursor;
  }
  return out;
}

async function resetNames(env, chatId) {
  let cursor, removed = 0;
  for (;;) {
    const page = await env.NAMES.list({ prefix: `name:${chatId}:`, limit: 1000, cursor });
    for (const k of page.keys) { await env.NAMES.delete(k.name); removed++; }
    if (page.list_complete) break;
    cursor = page.cursor;
  }
  return removed;
}

async function deliverList(env, listChatId, sendChatId, ctx, replyTo) {
  const names = await listNames(env, listChatId);
  if (!names.length) { await send(env, sendChatId, T.empty, replyTo); return; }
  const body = names.join('\n');
  if (body.length > 3800) await sendTextFile(env, sendChatId, body, replyTo);
  else await send(env, sendChatId, body, replyTo);
  await send(env, sendChatId, `${names.length} اسم`);
  if (ctx.canReadAll === false) await send(env, sendChatId, T.privacy);
}

async function isGroupAdmin(env, chatId, userId) {
  try {
    const m = await tg(env, 'getChatMember', { chat_id: chatId, user_id: userId });
    return !!m && (m.status === 'creator' || m.status === 'administrator');
  } catch { return false; }
}

async function handleUpdate(env, u, ctx, st) {
  const msg = u.message || u.channel_post;
  if (!msg || !msg.chat) return;
  const chat = msg.chat;
  const fromId = msg.from ? msg.from.id : null;
  if (msg.from && msg.from.is_bot) return;
  if (ctx.botId && fromId === ctx.botId) return;

  const text = (msg.text || msg.caption || '').trim();
  if (!text) return;

  const isGroup = chat.type === 'group' || chat.type === 'supergroup';
  if (isGroup) {
    if (!st.group) { st.group = String(chat.id); st.changed = true; }
    if (st.group !== String(chat.id)) { await send(env, chat.id, T.otherGroup, msg.message_id); return; }
  }

  const first = text.split(/\s+/)[0].toLowerCase().replace(/@[\w_]+$/, '');
  const isPrivate = chat.type === 'private';
  const ownerOk = async () => (fromId && st.group ? isGroupAdmin(env, st.group, fromId) : false);

  if (NAMES_CMDS.has(first)) {
    if (!isPrivate) {
      const admin = fromId ? await isGroupAdmin(env, chat.id, fromId) : false;
      if (!admin) return;
      try {
        await deliverList(env, chat.id, fromId, ctx);
        await send(env, chat.id, T.sentDm, msg.message_id);
      } catch (e) {
        if (e.code === 403) await send(env, chat.id, T.needStart, msg.message_id);
        else { console.error('private message failed:', e.message); await send(env, chat.id, T.dmFailed, msg.message_id); }
      }
      return;
    }
    if (!(await ownerOk())) { await send(env, chat.id, T.denied); return; }
    await deliverList(env, st.group || chat.id, chat.id, ctx, msg.message_id);
    return;
  }

  if (RESET_CMDS.has(first)) {
    const allowed = isGroup
      ? (fromId ? await isGroupAdmin(env, chat.id, fromId) : false)
      : await ownerOk();
    if (!allowed) return;
    await resetNames(env, isGroup ? chat.id : st.group);
    await send(env, chat.id, T.resetOk, msg.message_id);
    return;
  }

  if (first === '/start' || first === '/help') {
    if (isPrivate && st.group && !(await ownerOk())) { await send(env, chat.id, T.denied); return; }
    await send(env, chat.id, T.start, msg.message_id);
    return;
  }

  if (first === '/status') {
    if (isPrivate && st.group && !(await ownerOk())) { await send(env, chat.id, T.denied); return; }
    const target = isGroup ? String(chat.id) : st.group;
    const names = target ? await listNames(env, target) : [];
    const lines = [
      `${names.length} اسم`,
      target ? 'الجروب مربوط: نعم' : 'الجروب مربوط: لسه',
      `بيشوف كل الرسايل: ${ctx.canReadAll === false ? 'لأ (لازم تقفلي privacy mode)' : 'نعم'}`,
    ];
    await send(env, chat.id, lines.join('\n'), msg.message_id);
    return;
  }

  if (isGroup) await addNames(env, chat.id, text);
}

async function run(env) {
  const me = await tg(env, 'getMe');
  const ctx = { botId: me.id, canReadAll: me.can_read_all_group_messages };
  const st = { group: (await env.NAMES.get('state:group')) || null, changed: false };
  const offset = Number((await env.NAMES.get('state:offset')) || 0);

  const updates = await tg(env, 'getUpdates', {
    offset: offset || undefined,
    timeout: 0,
    allowed_updates: ['message', 'channel_post'],
  });

  let handled = 0;
  if (Array.isArray(updates) && updates.length) {
    for (const u of updates) {
      try { await handleUpdate(env, u, ctx, st); }
      catch (e) { console.error('update', u.update_id, 'failed:', e.message); }
      handled++;
    }
    await env.NAMES.put('state:offset', String(updates[updates.length - 1].update_id + 1));
  }
  if (st.changed && st.group) await env.NAMES.put('state:group', st.group);
  return { handled, canReadAll: me.can_read_all_group_messages };
}

export default {
  async scheduled(controller, env, ctx) {
    try { await run(env); }
    catch (e) { console.error('FATAL:', e.message); throw e; }
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (!env.BOT_TOKEN) return new Response('BOT_TOKEN is not set yet.\n');
    try {
      if (url.searchParams.get('run') === '1') {
        const r = await run(env);
        return new Response(JSON.stringify(r) + '\n', { headers: { 'content-type': 'application/json' } });
      }
      const me = await tg(env, 'getMe');
      const group = await env.NAMES.get('state:group');
      const names = group ? await listNames(env, group) : [];
      return new Response(
        `bot @${me.username}\n` +
        `privacy mode: ${me.can_read_all_group_messages ? 'off (sees every group message)' : 'ON (commands only - fix this)'}\n` +
        `group: ${group || 'not connected yet'}\n` +
        `names collected: ${names.length}\n`,
        { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    } catch (e) {
      return new Response(`error: ${e.message}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
  },
};

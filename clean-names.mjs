// clean-names.mjs — turns raw Arabic chat messages into a clean list of child names,
// one per line, ready to paste. Zero dependencies. Node 18+.
// Usage: node clean-names.mjs input.txt        (one message per line)
//        node clean-names.mjs result.json     (Telegram Desktop export)

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu;

export function normalize(s) {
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
export const ALIAS = {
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

export function extract(rawLine) {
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

export function build(messages) {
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

export function fromExport(json) {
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
}

if (process.argv[1] && process.argv[1].endsWith('clean-names.mjs')) {
  const fs = await import('node:fs');
  const file = process.argv[2];
  if (!file) { console.error('usage: node clean-names.mjs <file.txt|result.json>'); process.exit(1); }
  const raw = fs.readFileSync(file, 'utf8');
  const messages = file.endsWith('.json') ? fromExport(JSON.parse(raw)) : raw.split('\n');
  const out = build(messages);
  console.log('--- NAMES (' + out.count + ') ---');
  console.log(out.text);
  console.log('\n--- SUMMARY ---');
  console.log('messages read: ' + out.read + ' | greetings/chatter skipped: ' + out.skipped +
              ' | duplicate writes merged: ' + out.merged + ' | names ready: ' + out.count);
  if (out.review.length) { console.log('\n--- NEEDS A LOOK (' + out.review.length + ') ---'); out.review.forEach(r => console.log('  - ' + r)); }
  if (out.possible.length) { console.log('\n--- MAYBE THE SAME CHILD (' + out.possible.length + ') ---'); out.possible.forEach(p => console.log('  - ' + p.join('  /  '))); }
}

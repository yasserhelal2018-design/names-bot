// bot.mjs — Telegram bot that collects child names from a parents' group.
// Zero dependencies. Node 18+.
//
// Environment:
//   BOT_TOKEN            token from @BotFather (required)
//   RUN_SECONDS          how long this process polls before exiting (default 280)
//   TELEGRAM_API_BASE    API host, for tests (default https://api.telegram.org)
//   STATE_FILE           encrypted state (default data/state.enc)
//   META_FILE            non-sensitive status file (default data/meta.json)
//
// The state file is encrypted with a key derived from the token, so the repo
// can stay public without the children's names being readable.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { extract, ALIAS } from './clean-names.mjs';

const TOKEN = (process.env.BOT_TOKEN || '').trim();
const API_BASE = (process.env.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/+$/, '');
const STATE_FILE = process.env.STATE_FILE || 'data/state.enc';
const META_FILE = process.env.META_FILE || 'data/meta.json';
const RUN_SECONDS = Number(process.env.RUN_SECONDS || 280);
const POLL_TIMEOUT = Number(process.env.POLL_TIMEOUT || 50);
const API = `${API_BASE}/bot${TOKEN}`;

if (!TOKEN) {
  console.error('BOT_TOKEN is missing. Add the repository secret BOT_TOKEN with the token from @BotFather.');
  process.exit(1);
}

// ---------------------------------------------------------------- state

const KEY = crypto.createHash('sha256').update('namesbot1|' + (process.env.STATE_KEY || TOKEN)).digest();

const emptyState = () => ({ v: 1, offset: 0, groupId: null, ownerId: null, items: [], skipped: 0, lastMsgAt: null });

function loadState() {
  let raw = '';
  try { raw = fs.readFileSync(STATE_FILE, 'utf8').trim(); } catch { return emptyState(); }
  if (!raw) return emptyState();
  try {
    const b = Buffer.from(raw, 'base64');
    const iv = b.subarray(0, 12), tag = b.subarray(12, 28), ct = b.subarray(28);
    const d = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
    d.setAuthTag(tag);
    const st = JSON.parse(Buffer.concat([d.update(ct), d.final()]).toString('utf8'));
    if (!Array.isArray(st.items)) st.items = [];
    return st;
  } catch (e) {
    throw new Error(`state file ${STATE_FILE} cannot be decrypted (${e.message}). ` +
      'That happens when BOT_TOKEN was changed. Delete the state file to start a fresh list.');
  }
}

function saveState(st) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(st), 'utf8'), c.final()]);
  const blob = Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, blob + '\n');
  fs.mkdirSync(path.dirname(META_FILE), { recursive: true });
  fs.writeFileSync(META_FILE, JSON.stringify({
    updatedAt: new Date().toISOString(),
    names: st.items.length,
    skipped: st.skipped,
    groupId: st.groupId,
    lastMessageAt: st.lastMsgAt,
    offset: st.offset,
  }, null, 1) + '\n');
}

// ---------------------------------------------------------------- telegram

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(method, payload) {
  const isForm = payload instanceof FormData;
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'content-type': 'application/json' },
    body: isForm ? payload : JSON.stringify(payload || {}),
    signal: AbortSignal.timeout((POLL_TIMEOUT + 30) * 1000),
  });
  let j;
  try { j = await res.json(); } catch { throw new Error(`${method}: HTTP ${res.status}, response was not JSON`); }
  if (!j.ok) {
    const e = new Error(`${method}: ${j.error_code} ${j.description}`);
    e.code = j.error_code;
    e.description = j.description;
    throw e;
  }
  return j.result;
}

async function send(chatId, text, replyTo) {
  const payload = { chat_id: chatId, text, link_preview_options: { is_disabled: true } };
  if (replyTo) payload.reply_parameters = { message_id: replyTo, allow_sending_without_reply: true };
  return api('sendMessage', payload);
}

async function sendTextFile(chatId, text, replyTo) {
  const fd = new FormData();
  fd.append('chat_id', String(chatId));
  fd.append('caption', 'اللستة كاملة في الملف ده');
  if (replyTo) fd.append('reply_parameters', JSON.stringify({ message_id: replyTo, allow_sending_without_reply: true }));
  fd.append('document', new Blob([text], { type: 'text/plain; charset=utf-8' }), 'names.txt');
  return api('sendDocument', fd);
}

// ---------------------------------------------------------------- names

function addMessage(st, text) {
  const r = extract(text);
  if (r.skip) { st.skipped++; return 0; }
  let added = 0;
  for (const n of r.names) {
    let key = n.key.replace(/([\u0621-\u064A])\1{1,}/g, '$1');
    if (ALIAS[key]) key = ALIAS[key];
    let hit = st.items.find(it => it.key === key);
    if (!hit) {
      hit = st.items.find(it => it.key.length > 2 && key.length > 2 &&
        (key === it.key + 'ه' || it.key === key + 'ه'));
    }
    if (hit) { hit.count++; continue; }
    st.items.push({ key, display: n.display, count: 1 });
    added++;
  }
  return added;
}

const listText = st => st.items.map(it => it.display).join('\n');

// The list goes to a private chat only. A bot can only open a DM with someone
// who pressed Start on it at least once (Telegram refuses with 403 otherwise).
async function deliverList(st, chatId, ctx, replyTo) {
  const body = listText(st);
  if (!body) { await send(chatId, T.empty, replyTo); return; }
  if (body.length > 3800) await sendTextFile(chatId, body, replyTo);
  else await send(chatId, body, replyTo);
  await send(chatId, `${st.items.length} اسم`);
  if (ctx.canReadAll === false) await send(chatId, T.privacy);
}

// ---------------------------------------------------------------- messages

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

const adminCache = new Map();
async function isGroupAdmin(chatId, userId) {
  const k = `${chatId}:${userId}`;
  if (adminCache.has(k)) return adminCache.get(k);
  let ok = false;
  try {
    const m = await api('getChatMember', { chat_id: chatId, user_id: userId });
    ok = m && (m.status === 'creator' || m.status === 'administrator');
  } catch { ok = false; }
  adminCache.set(k, ok);
  return ok;
}

// Returns the messages to send for one update.
async function handleUpdate(st, u, ctx) {
  const msg = u.message || u.channel_post;
  if (!msg || !msg.chat) return [];
  const chat = msg.chat;
  const fromId = msg.from ? msg.from.id : null;
  if (msg.from && msg.from.is_bot) return [];
  if (ctx.botId && fromId === ctx.botId) return [];

  const text = (msg.text || msg.caption || '').trim();
  if (!text) return [];

  const isGroup = chat.type === 'group' || chat.type === 'supergroup';
  if (isGroup) {
    if (st.groupId === null) st.groupId = chat.id;
    if (st.groupId !== chat.id) return [{ chatId: chat.id, text: T.otherGroup, replyTo: msg.message_id }];
  }

  const first = text.split(/\s+/)[0].toLowerCase().replace(/@[\w_]+$/, '');
  const isPrivate = chat.type === 'private';

  // who is allowed to drive the bot from a private chat: the group owner/admin
  let ownerOk = false;
  if (isPrivate) {
    if (st.ownerId && st.ownerId === fromId) ownerOk = true;
    else if (!st.ownerId && fromId) {
      if (st.groupId === null || await isGroupAdmin(st.groupId, fromId)) {
        st.ownerId = fromId;
        ownerOk = true;
      }
    }
  }

  if (NAMES_CMDS.has(first)) {
    if (!isPrivate) {
      // in the group: admins only, and the list itself goes to their private chat
      const admin = fromId ? await isGroupAdmin(chat.id, fromId) : false;
      if (!admin) return [];
      try {
        await deliverList(st, fromId, ctx);
        return [{ chatId: chat.id, text: T.sentDm, replyTo: msg.message_id }];
      } catch (e) {
        if (e.code === 403) return [{ chatId: chat.id, text: T.needStart, replyTo: msg.message_id }];
        console.error('private message failed:', e.message);
        return [{ chatId: chat.id, text: T.dmFailed, replyTo: msg.message_id }];
      }
    }
    if (!ownerOk) return [{ chatId: chat.id, text: T.denied }];
    await deliverList(st, chat.id, ctx, msg.message_id);
    return [];
  }

  if (RESET_CMDS.has(first)) {
    const allowed = isPrivate ? ownerOk : (fromId ? await isGroupAdmin(chat.id, fromId) : false);
    if (!allowed) return [];
    st.items = [];
    st.skipped = 0;
    st.lastMsgAt = null;
    saveState(st);                       // nothing left on disk or in the repo
    return [{ chatId: chat.id, text: T.resetOk, replyTo: msg.message_id }];
  }

  if (first === '/start' || first === '/help') {
    if (isPrivate && !ownerOk) return [{ chatId: chat.id, text: T.denied }];
    return [{ chatId: chat.id, text: T.start, replyTo: msg.message_id }];
  }

  if (first === '/status') {
    if (isPrivate && !ownerOk) return [{ chatId: chat.id, text: T.denied }];
    const lines = [
      `${st.items.length} اسم`,
      st.groupId ? `الجروب مربوط: نعم` : 'الجروب مربوط: لسه',
      `بيشوف كل الرسايل: ${ctx.canReadAll === false ? 'لأ (لازم تقفلي privacy mode)' : 'نعم'}`,
      st.lastMsgAt ? `آخر رسالة: ${st.lastMsgAt}` : 'مفيش رسايل لسه',
    ];
    return [{ chatId: chat.id, text: lines.join('\n'), replyTo: msg.message_id }];
  }

  // an ordinary message in the group: collect it, stay quiet
  if (isGroup) {
    st.lastMsgAt = new Date(msg.date ? msg.date * 1000 : Date.now())
      .toLocaleString('en-GB', { timeZone: 'Africa/Cairo', hour12: false,
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    addMessage(st, text);
  }
  return [];
}

// ---------------------------------------------------------------- main loop

async function main() {
  const me = await api('getMe');
  const ctx = { botId: me.id, canReadAll: me.can_read_all_group_messages };
  console.log(`bot @${me.username} ok; privacy mode ${me.can_read_all_group_messages ? 'OFF (sees all group messages)' : 'ON (commands only)'}`);
  if (me.can_read_all_group_messages === false) {
    console.log('WARNING: privacy mode is ON. The bot will only see commands, not names. Turn it off in @BotFather (/setprivacy).');
  }

  const st = loadState();
  if (st.groupId) console.log(`collecting from group ${st.groupId}`);
  const deadline = Date.now() + RUN_SECONDS * 1000;
  let handled = 0, collected = 0;

  while (Date.now() < deadline) {
    let updates;
    try {
      updates = await api('getUpdates', {
        offset: st.offset || undefined,
        timeout: POLL_TIMEOUT,
        allowed_updates: ['message', 'channel_post'],
      });
    } catch (e) {
      if (e.code === 409) {
        console.error('409 Conflict: another process is polling this bot (a webhook is set, or a second copy is running). retrying in 10s');
        await sleep(10000);
        continue;
      }
      if (e.code === 401) throw new Error('401 Unauthorized: BOT_TOKEN is wrong or was revoked. Get a fresh token from @BotFather and update the repository secret.');
      console.error('poll failed:', e.message);
      await sleep(5000);
      continue;
    }
    if (!Array.isArray(updates) || updates.length === 0) continue;

    const before = st.items.length;
    const outbox = [];
    for (const u of updates) {
      st.offset = u.update_id + 1;
      handled++;
      try {
        outbox.push(...await handleUpdate(st, u, ctx));
      } catch (e) {
        console.error('update', u.update_id, 'failed:', e.message);
      }
    }
    collected += st.items.length - before;

    for (const m of outbox) {
      try {
        if (m.document) await sendTextFile(m.chatId, m.document, m.replyTo);
        else await send(m.chatId, m.text, m.replyTo);
      } catch (e) {
        console.error('send failed:', e.message);
      }
    }
    saveState(st);
  }

  saveState(st);
  console.log(`run finished: ${handled} updates, ${collected} new names, ${st.items.length} names total`);
}

main().catch(e => {
  console.error('FATAL:', e.message);
  process.exit(1);
});

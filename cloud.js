// Rust & Roads — вход с Google / Facebook и общ запис в облака (Firebase).
// Записът на устройството (localStorage) остава както си е; облакът е копие.
// Докато FIREBASE_CONFIG е null, бутонът за вход не се показва и нищо не се променя.

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAGis1-X0WerFAQ44JVgBbNO8jq6AN5QL8',
  authDomain: 'rust-and-roads-2f20c.firebaseapp.com',
  projectId: 'rust-and-roads-2f20c',
  storageBucket: 'rust-and-roads-2f20c.firebasestorage.app',
  messagingSenderId: '102848299040',
  appId: '1:102848299040:web:2be74239f3fd255019bc45'
};
// Сложи true, когато входът с Facebook е настроен във Firebase.
const FACEBOOK = false;

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const META_KEY = 'rust_roads_cloud_v1';
const RR = window.RR;
let meta = readMeta();

if (RR && FIREBASE_CONFIG) start();

function start() {
  const root = document.getElementById('hustle');
  const btn = root.querySelector('#hacc');
  let fb = null, user = null, busy = false, timer = null, waiting = null, boardAck = '', boardFlight = null;

  btn.hidden = false;
  btn.onclick = () => { if (!RR.busy()) (user ? showAccount() : showLogin()); };
  window.RRcloud = { changed: () => { if (user) { clearTimeout(timer); timer = setTimeout(push, 1000); } }, board: () => showBoard('all') };
  label();
  if (meta.justLoaded) { delete meta.justLoaded; writeMeta(); setTimeout(() => RR.toast(RRt("☁️ Зареден е записът от профила")), 1200); }
  if (meta.uid) sdk().catch(() => label(RRt("⚠️ Няма връзка с профила")));
  else if (!meta.invited && !RR.isNew()) setTimeout(() => later(() => { if (user || meta.uid || meta.invited) return; meta.invited = 1; writeMeta(); showLogin(true); }), 2500);
  document.addEventListener('visibilitychange', () => { if (user) { if(document.hidden)push();else sync(); } });
  setInterval(() => { if (!document.hidden && user && !RR.busy()) sync(); }, 90000);
  window.addEventListener('online', () => { if(user && !RR.busy()) sync(); });

  // ---------- Firebase ----------
  function sdk() {
    if (fb) return fb;
    fb = (async () => {
      const [app, auth, fs] = await Promise.all([
        import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore-lite.js')]);
      const a = app.initializeApp(FIREBASE_CONFIG);
      const o = { auth, fs, A: auth.getAuth(a), db: fs.getFirestore(a) };
      try { o.A.languageCode = 'bg'; } catch (e) {}
      auth.onAuthStateChanged(o.A, u => {
        if (user?.uid !== u?.uid) boardAck = '';
        user = u;
        if (u) { label(); sync(); }
        else if (meta.uid) { meta.uid = null; writeMeta(); label(); }
        else label();
      });
      return o;
    })();
    fb.catch(() => { fb = null; });
    return fb;
  }
  const ref = f => f.fs.doc(f.db, 'saves', user.uid);

  // ---------- синхронизиране ----------
  async function sync() {
    if (busy || !user) return;
    busy = true;
    try {
      const f = await sdk(), snap = await f.fs.getDoc(ref(f));
      const cloud = snap.exists() ? snap.data() : null, local = RR.data(), ls = sig(local), first = meta.uid !== user.uid;
      if (cloud && !validData(cloud.data)) { label(RRt("⚠️ Профилът не се синхронизира")); return; }
      if (!cloud) { await upload(f, local, null); if (first) RR.toast(RRt("✓ Профилът е създаден. Влез и от другото устройство.")); return; }
      if (cloud.nick && !meta.nick) { meta.nick = cloud.nick; writeMeta(); }
      const cs = sig(cloud.data);
      if (first && meta.lastUid && meta.lastUid !== user.uid) { meta.nick = cloud.nick || ''; }
      if (first) { // първо влизане на това устройство
        if (cs === ls) link(cloud, ls);
        else if (RR.isNew()) applyCloud(cloud);
        else choose(cloud);
        return;
      }
      const cloudChanged = cloud.updated !== meta.syncedAt, localChanged = ls !== meta.sig;
      if (cloudChanged && localChanged) { if (cs === ls) link(cloud, ls); else choose(cloud); }
      else if (cloudChanged) applyCloud(cloud);
      else if (localChanged) await upload(f, local, null);
      else { label(); pushBoard(f).catch(() => {}); }
    } catch (e) { label(RRt("⚠️ Профилът не се синхронизира")); }
    finally { busy = false; }
  }
  const push = () => { if (user && !busy && sig(RR.data()) !== meta.sig) sync(); };

  async function upload(f, data, backup) {
    let o = {}; try { o = JSON.parse(data); } catch (e) {}
    const updated = Date.now(), doc = { data, updated, v: RR.VERSION, level: RR.level(o), jobs: o.jobs || 0, cash: Math.round(o.cash || 0), name: user.displayName || '' };
    if (backup) doc.backup = backup;
    if (meta.nick) doc.nick = meta.nick;
    await f.fs.setDoc(ref(f), doc, { merge: true });
    meta.uid = user.uid; meta.lastUid = user.uid; meta.syncedAt = updated; meta.sig = sig(data); writeMeta(); label();
    pushBoard(f).catch(() => {});
  }
  function link(cloud, s) { meta.uid = user.uid; meta.lastUid = user.uid; meta.syncedAt = cloud.updated; meta.sig = s; writeMeta(); label(); sdk().then(pushBoard).catch(() => {}); }

  function applyCloud(cloud) {
    if (RR.busy() || RR.modalOpen()) { later(() => sync()); return; }
    try { const current=RR.data(),backupKey=RR.key+'_backup',previous=localStorage.getItem(backupKey);if(previous&&previous!==current)localStorage.setItem(backupKey+'_'+Date.now(),previous);localStorage.setItem(backupKey,current); } catch (e) { label(RRt("⚠️ Профилът не се синхронизира"));return; }
    window.RRhold = true; // играта да не пише стария запис върху новия
    try { localStorage.setItem(RR.key, cloud.data); } catch (e) { window.RRhold = false; return; }
    meta.uid = user.uid; meta.lastUid = user.uid; meta.syncedAt = cloud.updated; meta.sig = sig(cloud.data); meta.justLoaded = 1; writeMeta();
    location.reload();
  }

  function choose(cloud) {
    if (RR.busy() || RR.modalOpen()) { later(() => sync()); return; }
    let c = {}, l = {}; try { c = JSON.parse(cloud.data); l = JSON.parse(RR.data()); } catch (e) {}
    const line = o => `${RRt("ниво ")}${RR.level(o)} · ${o.jobs || 0}${RRt(" доставки · $")}${Math.round(o.cash || 0)} · ${window.RR_LANG==='bg'?'шофьори':'drivers'}: ${o.drivers||0} · ${window.RR_LANG==='bg'?'депо':'depot'}: ${o.depot||0} · ${window.RR_LANG==='bg'?'фирмена каса':'business balance'}: $${Math.floor(o.businessCash||0)} · ${window.RR_LANG==='bg'?'коли':'cars'}: ${o.owned?.length||1}`;
    const m = RR.modal(`${RRt("<div style=\"font-size:36px\">☁️</div><div class=\"mtitle\">Кой запис да остане?</div>\n      <p class=\"muted\">В профила има друг прогрес. Избери кой да продължиш. Другият се пази като резервно копие.</p>\n      <p><b>В профила:</b><br>")}${line(c)}${RRt("</p><p><b>На това устройство:</b><br>")}${line(l)}${RRt("</p>\n      <button class=\"primary\" data-c=\"cloud\">☁️ Продължи от профила</button>\n      <button data-c=\"local\">📱 Продължи от това устройство</button>")}`);
    m.querySelector('[data-c="cloud"]').onclick = () => { RR.close(); applyCloud(cloud); };
    m.querySelector('[data-c="local"]').onclick = async () => {
      RR.close();
      busy = true;
      try { const f = await sdk(); await upload(f, RR.data(), cloud.data); RR.toast(RRt("✓ Профилът е обновен от това устройство")); }
      catch (e) { label(RRt("⚠️ Профилът не се синхронизира")); } finally { busy = false; }
    };
  }
  function later(fn) { clearInterval(waiting); waiting = setInterval(() => { if (!RR.busy() && !RR.modalOpen()) { clearInterval(waiting); fn(); } }, 1500); }

  // ---------- прозорци ----------
  function showLogin(invite) {
    const inApp = RR.inApp();
    let o = {}; try { o = JSON.parse(RR.data()); } catch (e) {}
    const intro = invite
      ? `${RRt("<div class=\"mtitle\">Запази прогреса си</div><p class=\"muted\">Ново: влез с Google и прогресът ти (<b style=\"color:#eee8d8\">ниво ")}${RR.level(o)}, ${o.jobs || 0}${RRt(" доставки</b>) ще се прехвърли в профила. После играеш от телефона и компютъра с един и същ запис и нищо не се губи.</p>")}`
      : `${RRt("<div class=\"mtitle\">Влез в профила си</div><p class=\"muted\">Така прогресът се пази и можеш да играеш от телефона и компютъра с един и същ запис.</p>")}`;
    const m = RR.modal(`<div style="font-size:36px">${invite ? '☁️' : '🔑'}</div>${intro}${RRt("\n      <button class=\"primary\" data-c=\"google\">Вход с Google</button>\n      ")}${FACEBOOK ? RRt("<button data-c=\"facebook\">Вход с Facebook</button>") : ''}
      <p class="muted" id="haccnote" style="min-height:18px;color:#e5c28a">${inApp ? RRt("Играта е отворена през приложение (напр. Messenger). Входът с Google не работи тук: натисни ⋯ горе вдясно → „Отвори в браузър“.") : ''}${RRt("</p>\n      <p class=\"muted\" style=\"font-size:12px\">Пазим само прогреса в играта и името ти. <a href=\"privacy.html\" target=\"_blank\" style=\"color:#d5b17b\">Поверителност</a></p>\n      <button data-a=\"mclose\">")}${invite ? RRt("По-късно (бутонът „🔑 Вход“ е долу)") : RRt("Затвори")}</button>`);
    const note = t => { const n = m.querySelector('#haccnote'); if (n) n.textContent = t; };
    sdk().catch(() => note(RRt("Няма връзка. Провери интернета и опитай пак.")));
    m.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
      note(RRt("Влизане…"));
      try {
        const f = await sdk();
        const P = b.dataset.c === 'google' ? f.auth.GoogleAuthProvider : f.auth.FacebookAuthProvider;
        const p = new P(); if (b.dataset.c === 'google') p.setCustomParameters({ prompt: 'select_account' });
        await f.auth.signInWithPopup(f.A, p);
        RR.close(); RR.toast(RR.isNew() ? RRt("✓ Влезе в профила си") : RRt("✓ Влезе! Прогресът ти се пази в профила"));
      } catch (e) { note(errText(e)); }
    });
  }

  function showAccount() {
    const m = RR.modal(`<div style="font-size:36px">☁️</div><div class="mtitle">${esc(user.displayName || RRt("Твоят профил"))}</div>
      <p class="muted">${esc(user.email || '')}${RRt("</p>\n      <p class=\"muted\">Прогресът се пази в профила. Влез със същия бутон на другото устройство и ще продължиш оттам.</p>\n      <p class=\"muted\" id=\"haccnote\" style=\"min-height:18px;color:#e5c28a\"></p>\n      <button class=\"primary\" data-c=\"sync\">🔄 Синхронизирай сега</button>\n      <button data-c=\"out\">🚪 Изход</button>\n      <button data-a=\"mclose\">Затвори</button>")}`);
    const note = t => { const n = m.querySelector('#haccnote'); if (n) n.textContent = t; };
    m.querySelector('[data-c="sync"]').onclick = async () => { note(RRt("Синхронизиране…")); await sync(); note(cloudOk() ? RRt("✓ Готово") : RRt("Не стана. Провери интернета.")); };
    m.querySelector('[data-c="out"]').onclick = async () => {
      try { const f = await sdk(); await f.auth.signOut(f.A); } catch (e) {}
      user = null; meta.uid = null; writeMeta(); label(); RR.close(); RR.toast(RRt("Излезе от профила. Прогресът остава и на това устройство."));
    };
  }

  // ---------- класация ----------
  const curWeek = () => Math.floor((Date.now() + 3 * 86400000) / 604800000);
  async function pushBoard(f, force = false) {
    // Never submit an unsynchronized save belonging to a different account.
    if (!user || !meta.nick || meta.uid !== user.uid || meta.sig !== sig(RR.data())) return;
    const uid = user.uid, s = RR.stats(), w = curWeek();
    const d = { nick: meta.nick, xp: Math.max(0, Math.floor(Number(s.xp)||0)), level: s.level, jobs: s.jobs, stars: s.stars, combo: s.combo, wk: w, updated: Date.now() };
    d['w' + w] = s.week === w ? Math.max(0, Math.floor(Number(s.weekJobs)||0)) : 0;
    const fingerprint = JSON.stringify([uid,d.nick,d.xp,d.level,d.jobs,d.stars,d.combo,w,d['w'+w]]);
    if (!force && boardAck === fingerprint) return;
    if (boardFlight) { await boardFlight.catch(() => {}); if (user?.uid !== uid) return; return pushBoard(f,force); }
    const doc = f.fs.doc(f.db, 'leaderboard', uid);
    boardFlight = f.fs.runTransaction(f.db, async tx => {
      const snap = await tx.get(doc);
      if (user?.uid !== uid || meta.uid !== uid) throw Error('Account changed');
      tx.set(doc, mergeBoardRecord(snap.exists()?snap.data():{},d),{merge:true});
    });
    try { await boardFlight; if(user?.uid===uid) boardAck=fingerprint; }
    finally { boardFlight=null; }
  }
  async function showBoard(mode) {
    const field = mode === 'week' ? 'w' + curWeek() : 'xp';
    const m = RR.modal(`${RRt("<div style=\"font-size:34px\">🥇</div><div class=\"mtitle\">Класация</div>\n      <div style=\"display:flex;gap:6px\"><button data-c=\"week\" ")}${mode === 'week' ? 'class="primary"' : ''}${RRt(">Тази седмица</button><button data-c=\"all\" ")}${mode === 'all' ? 'class="primary"' : ''}${RRt(">За всички времена</button></div>\n      <p class=\"muted\" style=\"font-size:12px;margin:8px 0 4px\">")}${mode === 'week' ? RRt("Кой е направил най-много доставки от понеделник насам.") : RRt("Кой е с най-високо ниво.")}${RRt("</p>\n      <div id=\"hlb\" style=\"text-align:left;font-size:14px;min-height:120px\"><p class=\"muted\" style=\"text-align:center\">Зарежда…</p></div>\n      <div id=\"hlbme\"></div>\n      <button data-a=\"mclose\">Затвори</button>")}`);
    m.querySelector('[data-c="week"]').onclick = () => showBoard('week');
    m.querySelector('[data-c="all"]').onclick = () => showBoard('all');
    const box = m.querySelector('#hlb'), me = m.querySelector('#hlbme');
    const foot = () => {
      if (!user) { me.innerHTML = `${RRt("<p class=\"muted\" style=\"margin-top:10px\">Влез с Google, за да влезеш в класацията.</p><button class=\"primary\" data-c=\"login\">🔑 Вход</button>")}`; me.querySelector('[data-c="login"]').onclick = () => showLogin(); }
      else if (!meta.nick) { me.innerHTML = `${RRt("<p class=\"muted\" style=\"margin-top:10px\">Още не си в класацията.</p><button class=\"primary\" data-c=\"join\">✏️ Включи се</button>")}`; me.querySelector('[data-c="join"]').onclick = () => askNick(mode); }
      else { me.innerHTML += `${RRt("<button data-c=\"nick\" style=\"margin-top:6px\">✏️ Смени името (")}${esc(meta.nick)})</button>`; me.querySelector('[data-c="nick"]').onclick = () => askNick(mode); }
    };
    try {
      const f = await sdk();
      if (user && meta.nick) await pushBoard(f).catch(() => {});
      const col = f.fs.collection(f.db, 'leaderboard');
      const snap = await f.fs.getDocs(f.fs.query(col, f.fs.orderBy(field, 'desc'), f.fs.limit(30)));
      if (!document.body.contains(box)) return;
      const rows = []; let mine = null, i = 0;
      snap.docs.forEach(d => { const v = d.data(); if (mode === 'week' && !(v[field] > 0)) return; i++; if (user && d.id === user.uid) mine = i;
        const val = mode === 'week' ? (v[field] === 1 && window.RR_LANG === 'en' ? '1 delivery' : `${v[field]}${RRt(" доставки")}`) : `${Number(v.xp||0).toLocaleString()} XP · ${RRt("ниво ")}${v.level || 1}`;
        rows.push(`<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 8px;border-radius:8px;${user && d.id === user.uid ? 'background:#3a4a31;font-weight:800' : i % 2 ? 'background:#ffffff08' : ''}"><span>${i <= 3 ? ['🥇', '🥈', '🥉'][i - 1] : i + '.'} ${esc(String(v.nick || RRt("Играч")).slice(0, 16))}</span><span class="muted" style="white-space:nowrap">${val}</span></div>`); });
      box.innerHTML = rows.length ? rows.join('') : `<p class="muted" style="text-align:center">${mode === 'week' ? RRt("Тази седмица още няма доставки. Бъди първи!") : RRt("Още няма играчи. Бъди първи!")}</p>`;
      me.innerHTML = '';
      if (user && meta.nick && !mine) {
        const own = await f.fs.getDoc(f.fs.doc(f.db, 'leaderboard', user.uid));
        const my = own.exists() ? Math.max(0, Number(own.data()[field])||0) : 0;
        if (mode === 'week' && !my) me.innerHTML = `${RRt("<p class=\"muted\" style=\"margin-top:8px\">Направи доставка тази седмица, за да се появиш.</p>")}`;
        else { let place = ''; try { const c = await f.fs.getCount(f.fs.query(col, f.fs.where(field, '>', my))); place = '№' + (c.data().count + 1); } catch (e) {} me.innerHTML = `${RRt("<p style=\"margin-top:8px\">Ти: <b>")}${place || RRt("извън първите 30")}</b></p>`; }
      }
      foot();
    } catch (e) {
      if (!document.body.contains(box)) return;
      box.innerHTML = `${RRt("<p class=\"muted\" style=\"text-align:center\">Класацията не се зареди. Провери интернета и опитай пак.</p>")}`; foot();
    }
  }
  function askNick(mode) {
    const first = (meta.nick || (user && user.displayName) || '').split(' ')[0].slice(0, 16);
    const m = RR.modal(`${RRt("<div style=\"font-size:34px\">✏️</div><div class=\"mtitle\">Име в класацията</div>\n      <p class=\"muted\">Това име ще виждат другите играчи. Може да е прякор.</p>\n      <input id=\"hnick\" maxlength=\"16\" value=\"")}${esc(first)}${RRt("\" style=\"width:100%;font:16px system-ui,sans-serif;border-radius:8px;border:1px solid #52634f;background:#111a16;color:#eee8d8;padding:10px;text-align:center\">\n      <p class=\"muted\" id=\"hnicknote\" style=\"min-height:18px;color:#e5c28a\"></p>\n      <button class=\"primary\" data-c=\"ok\">Запази</button><button data-c=\"back\">Назад</button>")}`);
    m.querySelector('[data-c="back"]').onclick = () => showBoard(mode);
    m.querySelector('[data-c="ok"]').onclick = async () => {
      const v = m.querySelector('#hnick').value.replace(/[<>"&\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16), note = m.querySelector('#hnicknote');
      if (v.length < 2) { note.textContent = RRt("Поне 2 букви 🙂"); return; }
      if (!user || meta.uid !== user.uid || meta.sig !== sig(RR.data())) { note.textContent=RRt("Профилът не се синхронизира"); sync(); return; }
      meta.nick = v; writeMeta(); note.textContent = RRt("Записване…");
      try { const f = await sdk(); await pushBoard(f,true); await f.fs.setDoc(ref(f), { nick: meta.nick }, { merge: true }); showBoard(mode); }
      catch (e) { note.textContent = RRt("Не стана. Провери интернета и опитай пак."); }
    };
  }

  // ---------- помощни ----------
  function label(t) {
    if (t) { RR.label(t); return; }
    if (user) { const n = (user.displayName || RRt("Профил")).split(' ')[0].slice(0, 14); btn.textContent = '☁️ ' + n; RR.label(meta.uid === user.uid ? RRt("☁️ Запазено в профила") : RRt("☁️ Свързване…")); }
    else { btn.textContent = RRt("🔑 Вход"); RR.label(''); }
  }
  const cloudOk = () => user && meta.uid === user.uid && sig(RR.data()) === meta.sig;
  function errText(e) {
    const c = (e && e.code) || '';
    if (c.includes('popup-closed') || c.includes('cancelled-popup')) return '';
    if (c.includes('popup-blocked')) return RRt("Браузърът спря прозореца за вход. Разреши изскачащите прозорци и опитай пак.");
    if (c.includes('account-exists-with-different-credential')) return RRt("Този имейл вече влиза с другия бутон. Опитай с него.");
    if (c.includes('unauthorized-domain') || c.includes('operation-not-allowed')) return RRt("Входът още не е настроен докрай. Опитай по-късно.");
    if (c.includes('network')) return RRt("Няма връзка. Провери интернета и опитай пак.");
    if (c.includes('web-storage') || c.includes('internal')) return RRt("Входът не тръгна в този браузър. Отвори играта в Chrome или Safari.");
    return RRt("Входът не стана. Опитай пак или с другия бутон.");
  }
}

function validData(str) {try {const o=JSON.parse(str);return !!o&&Array.isArray(o.owned)&&!!o.daily&&Number.isFinite(o.cash);}catch(e){return false;}}
function sig(str) { // отпечатък на прогреса без полетата, които се менят сами с времето
  let o; try { o = JSON.parse(str); } catch (e) { return 'x'; }
  if (!o || typeof o !== 'object') return 'x';
  delete o.last; delete o.businessCash; delete o.lastVersion;
  const t = JSON.stringify(o); let h = 5381;
  for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36) + ':' + t.length;
}
function readMeta() { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { return {}; } }
function writeMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// The identical UID always retains the maximum achieved XP and the best count
// within each weekly bucket, even if a stale device reconnects later.
function mergeBoardRecord(old, incoming) {
  const number = v => Number.isSafeInteger(Math.floor(Number(v))) ? Math.max(0,Math.floor(Number(v))) : 0;
  const patch = { nick: incoming.nick, updated: Math.max(number(old.updated),number(incoming.updated)), xp: Math.max(number(old.xp),number(incoming.xp)), wk: Math.max(number(old.wk),number(incoming.wk)) };
  for (const k of ['level','jobs','stars','combo']) patch[k] = Math.max(number(old[k]),number(incoming[k]));
  const bucket = 'w'+incoming.wk;
  patch[bucket] = Math.max(number(old[bucket]),number(incoming[bucket]));
  return patch;
}

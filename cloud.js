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
  let fb = null, user = null, busy = false, timer = null, waiting = null;

  btn.hidden = false;
  btn.onclick = () => { if (!RR.busy()) (user ? showAccount() : showLogin()); };
  window.RRcloud = { changed: () => { if (user) { clearTimeout(timer); timer = setTimeout(push, 3000); } } };
  label();
  if (meta.justLoaded) { delete meta.justLoaded; writeMeta(); setTimeout(() => RR.toast('☁️ Зареден е записът от профила'), 1200); }
  if (meta.uid) sdk().catch(() => label('⚠️ Няма връзка с профила'));
  else if (!meta.invited && !RR.isNew()) setTimeout(() => later(() => { if (user || meta.uid || meta.invited) return; meta.invited = 1; writeMeta(); showLogin(true); }), 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user) sync(); });
  setInterval(() => { if (!document.hidden && user && !RR.busy()) sync(); }, 90000);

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
      if (!cloud || typeof cloud.data !== 'string') { await upload(f, local, null); if (first) RR.toast('✓ Профилът е създаден. Влез и от другото устройство.'); return; }
      const cs = sig(cloud.data);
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
      else label();
    } catch (e) { label('⚠️ Профилът не се синхронизира'); }
    finally { busy = false; }
  }
  const push = () => { if (user && !busy && sig(RR.data()) !== meta.sig) sync(); };

  async function upload(f, data, backup) {
    let o = {}; try { o = JSON.parse(data); } catch (e) {}
    const updated = Date.now(), doc = { data, updated, v: RR.VERSION, level: RR.level(o), jobs: o.jobs || 0, cash: Math.round(o.cash || 0), name: user.displayName || '' };
    if (backup) doc.backup = backup;
    await f.fs.setDoc(ref(f), doc, { merge: true });
    meta.uid = user.uid; meta.syncedAt = updated; meta.sig = sig(data); writeMeta(); label();
  }
  function link(cloud, s) { meta.uid = user.uid; meta.syncedAt = cloud.updated; meta.sig = s; writeMeta(); label(); }

  function applyCloud(cloud) {
    if (RR.busy() || RR.modalOpen()) { later(() => applyCloud(cloud)); return; }
    try { localStorage.setItem(RR.key + '_backup', RR.data()); } catch (e) {}
    window.RRhold = true; // играта да не пише стария запис върху новия
    try { localStorage.setItem(RR.key, cloud.data); } catch (e) { window.RRhold = false; return; }
    meta.uid = user.uid; meta.syncedAt = cloud.updated; meta.sig = sig(cloud.data); meta.justLoaded = 1; writeMeta();
    location.reload();
  }

  function choose(cloud) {
    if (RR.busy() || RR.modalOpen()) { later(() => sync()); return; }
    let c = {}, l = {}; try { c = JSON.parse(cloud.data); l = JSON.parse(RR.data()); } catch (e) {}
    const line = o => `ниво ${RR.level(o)} · ${o.jobs || 0} доставки · $${Math.round(o.cash || 0)}`;
    const m = RR.modal(`<div style="font-size:36px">☁️</div><div class="mtitle">Кой запис да остане?</div>
      <p class="muted">В профила има друг прогрес. Избери кой да продължиш. Другият се пази като резервно копие.</p>
      <p><b>В профила:</b><br>${line(c)}</p><p><b>На това устройство:</b><br>${line(l)}</p>
      <button class="primary" data-c="cloud">☁️ Продължи от профила</button>
      <button data-c="local">📱 Продължи от това устройство</button>`);
    m.querySelector('[data-c="cloud"]').onclick = () => { RR.close(); applyCloud(cloud); };
    m.querySelector('[data-c="local"]').onclick = async () => {
      RR.close();
      busy = true;
      try { const f = await sdk(); await upload(f, RR.data(), cloud.data); RR.toast('✓ Профилът е обновен от това устройство'); }
      catch (e) { label('⚠️ Профилът не се синхронизира'); } finally { busy = false; }
    };
  }
  function later(fn) { clearInterval(waiting); waiting = setInterval(() => { if (!RR.busy() && !RR.modalOpen()) { clearInterval(waiting); fn(); } }, 1500); }

  // ---------- прозорци ----------
  function showLogin(invite) {
    const inApp = RR.inApp();
    let o = {}; try { o = JSON.parse(RR.data()); } catch (e) {}
    const intro = invite
      ? `<div class="mtitle">Запази прогреса си</div><p class="muted">Ново: влез с Google и прогресът ти (<b style="color:#eee8d8">ниво ${RR.level(o)}, ${o.jobs || 0} доставки</b>) ще се прехвърли в профила. После играеш от телефона и компютъра с един и същ запис и нищо не се губи.</p>`
      : `<div class="mtitle">Влез в профила си</div><p class="muted">Така прогресът се пази и можеш да играеш от телефона и компютъра с един и същ запис.</p>`;
    const m = RR.modal(`<div style="font-size:36px">${invite ? '☁️' : '🔑'}</div>${intro}
      <button class="primary" data-c="google">Вход с Google</button>
      ${FACEBOOK ? '<button data-c="facebook">Вход с Facebook</button>' : ''}
      <p class="muted" id="haccnote" style="min-height:18px;color:#e5c28a">${inApp ? 'Играта е отворена през приложение (напр. Messenger). Входът с Google не работи тук: натисни ⋯ горе вдясно → „Отвори в браузър“.' : ''}</p>
      <p class="muted" style="font-size:12px">Пазим само прогреса в играта и името ти. <a href="privacy.html" target="_blank" style="color:#d5b17b">Поверителност</a></p>
      <button data-a="mclose">${invite ? 'По-късно (бутонът „🔑 Вход“ е долу)' : 'Затвори'}</button>`);
    const note = t => { const n = m.querySelector('#haccnote'); if (n) n.textContent = t; };
    sdk().catch(() => note('Няма връзка. Провери интернета и опитай пак.'));
    m.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
      note('Влизане…');
      try {
        const f = await sdk();
        const P = b.dataset.c === 'google' ? f.auth.GoogleAuthProvider : f.auth.FacebookAuthProvider;
        const p = new P(); if (b.dataset.c === 'google') p.setCustomParameters({ prompt: 'select_account' });
        await f.auth.signInWithPopup(f.A, p);
        RR.close(); RR.toast(RR.isNew() ? '✓ Влезе в профила си' : '✓ Влезе! Прогресът ти се пази в профила');
      } catch (e) { note(errText(e)); }
    });
  }

  function showAccount() {
    const m = RR.modal(`<div style="font-size:36px">☁️</div><div class="mtitle">${esc(user.displayName || 'Твоят профил')}</div>
      <p class="muted">${esc(user.email || '')}</p>
      <p class="muted">Прогресът се пази в профила. Влез със същия бутон на другото устройство и ще продължиш оттам.</p>
      <p class="muted" id="haccnote" style="min-height:18px;color:#e5c28a"></p>
      <button class="primary" data-c="sync">🔄 Синхронизирай сега</button>
      <button data-c="out">🚪 Изход</button>
      <button data-a="mclose">Затвори</button>`);
    const note = t => { const n = m.querySelector('#haccnote'); if (n) n.textContent = t; };
    m.querySelector('[data-c="sync"]').onclick = async () => { note('Синхронизиране…'); await sync(); note(cloudOk() ? '✓ Готово' : 'Не стана. Провери интернета.'); };
    m.querySelector('[data-c="out"]').onclick = async () => {
      try { const f = await sdk(); await f.auth.signOut(f.A); } catch (e) {}
      user = null; meta.uid = null; writeMeta(); label(); RR.close(); RR.toast('Излезе от профила. Прогресът остава и на това устройство.');
    };
  }

  // ---------- помощни ----------
  function label(t) {
    if (t) { RR.label(t); return; }
    if (user) { const n = (user.displayName || 'Профил').split(' ')[0].slice(0, 14); btn.textContent = '☁️ ' + n; RR.label(meta.uid === user.uid ? '☁️ Запазено в профила' : '☁️ Свързване…'); }
    else { btn.textContent = '🔑 Вход'; RR.label(''); }
  }
  const cloudOk = () => user && meta.uid === user.uid && sig(RR.data()) === meta.sig;
  function errText(e) {
    const c = (e && e.code) || '';
    if (c.includes('popup-closed') || c.includes('cancelled-popup')) return '';
    if (c.includes('popup-blocked')) return 'Браузърът спря прозореца за вход. Разреши изскачащите прозорци и опитай пак.';
    if (c.includes('account-exists-with-different-credential')) return 'Този имейл вече влиза с другия бутон. Опитай с него.';
    if (c.includes('unauthorized-domain') || c.includes('operation-not-allowed')) return 'Входът още не е настроен докрай. Опитай по-късно.';
    if (c.includes('network')) return 'Няма връзка. Провери интернета и опитай пак.';
    if (c.includes('web-storage') || c.includes('internal')) return 'Входът не тръгна в този браузър. Отвори играта в Chrome или Safari.';
    return 'Входът не стана. Опитай пак или с другия бутон.';
  }
}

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

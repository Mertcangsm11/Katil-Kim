// Katil Kim? — diğer oyunlarla aynı oda kodunu, isimleri ve avatarları kullanır.
// Kendi verisi yalnızca "katil" altında durur; diğer oyunların verisine dokunmaz.
import { firebaseConfig } from "./config.js?v=1";
import { AV, AV_LBL, DEFAULT_AV, EDITOR_TABS, avatarSVG, normalizeAv } from "./avatar.js?v=1";
import { BOYUTLAR, ESYA, ODA_SAYISI, SEVIYE, acik, in_, kisilestir, ozelVaka, temiz, vakaAdi, vakaKur, yeniNumara } from "./vaka.js?v=20";
import { itiraf } from "./itiraf.js?v=20";
import { ikon, planSVG } from "./cizim.js?v=4";

/* ===== Sabitler ===== */
const H = 3600e3, D = 24 * H;
const IDS = ["m", "e"], DEFAULT_NAMES = { m: "1. Oyuncu", e: "2. Oyuncu" };
const REACTS = ["😂", "🔥", "😏", "❤️", "🤍", "😘", "💋", "😤", "👀", "🥱"];
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/* ===== Oda (diğer oyunlarla aynı kurallar) ===== */
const params = new URLSearchParams(location.search);
const LOCAL = params.has("local"), TEST = params.has("test") || LOCAL;
const ROOM_KEY = "duello-room", ME_KEY = "duello-me";
const validRoom = (c) => /^[A-Za-z0-9_-]{6,40}$/.test(c || "");
function getRoom() {
  if (LOCAL) return "yerel-deneme";
  let h = ""; try { h = decodeURIComponent(location.hash.slice(1)).trim(); } catch {}
  if (validRoom(h)) { try { localStorage.setItem(ROOM_KEY, h); } catch {} return h; }
  const s = localStorage.getItem(ROOM_KEY);
  return validRoom(s) ? s : null;
}
const ROOM = getRoom();
const fullPath = (p) => `rooms/${ROOM}/` + (p === "users" || p.startsWith("users/") ? p : `${TEST ? "test" : "live"}/${p}`);
const store = TEST ? sessionStorage : localStorage;
const other = (id) => (id === "m" ? "e" : "m");
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ===== Zaman ===== */
let db = null;
const now = () => (db ? db.now() : Date.now());
const dayOf = (t) => new Date(t + 3 * H).toISOString().slice(0, 10);
const dayLabel = (k) => { const [, m, d] = k.split("-").map(Number); return `${d} ${AYLAR[m - 1]}`; };
const iki = (x) => String(x).padStart(2, "0");
const dk = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ":" + iki(Math.floor((s % 3600) / 60)) : String(Math.floor(s / 60))) + ":" + iki(s % 60); };

/* ===== Veritabanı ===== */
async function makeFirebase(cfg) {
  const V = "10.12.2";
  const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`);
  const d = F.getDatabase(A.initializeApp(cfg));
  let off = 0, connT = null;
  F.onValue(F.ref(d, ".info/serverTimeOffset"), (s) => { off = s.val() || 0; });
  F.onValue(F.ref(d, ".info/connected"), (s) => {
    clearTimeout(connT);
    if (s.val()) setConn(true); else connT = setTimeout(() => setConn(false), 4000);
  });
  const r = (p) => F.ref(d, fullPath(p));
  return {
    now: () => Date.now() + off,
    on: (p, cb) => F.onValue(r(p), (s) => cb(s.val()), () => toast("Bu odanın verisi okunamadı", 6000)),
    get: async (p) => (await F.get(r(p))).val(),
    set: (p, v) => F.set(r(p), v),
    update: (p, v) => F.update(r(p), v),
    remove: (p) => F.remove(r(p)),
    push: (p, v) => F.push(r(p), v),
    tx: (p, fn) => F.runTransaction(r(p), fn),
  };
}
function makeLocal() {
  const KEY = "duello-local-db";
  const clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let tree = load();
  const subs = new Set();
  const split = (p) => fullPath(p).split("/").filter(Boolean);
  const getAt = (p) => { let c = tree; for (const k of split(p)) { if (c == null || typeof c !== "object") return null; c = c[k]; } return c === undefined ? null : c; };
  const setAt = (p, v) => {
    const ks = split(p); let c = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (c[ks[i]] == null || typeof c[ks[i]] !== "object") c[ks[i]] = {}; c = c[ks[i]]; }
    if (v == null) delete c[ks[ks.length - 1]]; else c[ks[ks.length - 1]] = clone(v);
  };
  const notify = () => { for (const s of subs) { const v = clone(getAt(s.p)), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(v); } } };
  const commit = () => { localStorage.setItem(KEY, JSON.stringify(tree)); notify(); };
  window.addEventListener("storage", (e) => { if (e.key === KEY) { tree = load(); notify(); } });
  return {
    now: () => Date.now(),
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.add(s); setTimeout(() => { const v = clone(getAt(p)); s.last = JSON.stringify(v); cb(v); }); return () => subs.delete(s); },
    get: async (p) => { tree = load(); return clone(getAt(p)); },
    set: async (p, v) => { tree = load(); setAt(p, v); commit(); },
    update: async (p, o) => { tree = load(); for (const k in o) setAt(p + "/" + k, o[k]); commit(); },
    remove: async (p) => { tree = load(); setAt(p, null); commit(); },
    push: async (p, v) => { tree = load(); setAt(p + "/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), v); commit(); },
    tx: async (p, fn) => { tree = load(); const nv = fn(clone(getAt(p))); if (nv !== undefined) { setAt(p, nv); commit(); return { committed: true }; } return { committed: false }; },
  };
}


/* ===== Durum =====
   katil/tek, katil/sev : ekran seçeneği ve zorluk (0 = karışık), ikisi de canlı görür
   katil/vaka           : açık dosya { id: "9-123", bas, tek, o: { m: { k0: 12 }, e: { … } }, x: { q5: "m" }, kilit: { k0: 1 }, suc: { m, e }, yan, ipc, bit, pes, ara }
                          dur: durdurulduğu an, durk: durduran; süre orada bekler, iki telefonda da durdurma ekranı çıkar, sürdürünce bas o kadar ileri alınır
                          ara: ara verilen an, süre orada durur ve iki telefon da ana ekrana döner
                          id: vaka numarası (iki telefon da aynı vakayı bu numaradan kurar), bas: dosya açılınca yazılır
     o: her oyuncunun kişi → kare önerisi. İkisi aynı kişiyi aynı kareye koyarsa o kişi kesinleşir.
        Tek telefonda her dokunuş iki öneriyi birden yazar.
   katil/oynanan/{id}   : açılmış vakalar, bir daha gelmez
   katil/yarim/{id}     : yarım kalan dosyanın katil/vaka kaydı olduğu gibi (ara: bırakıldığı an)
   katil/dosya/{id}     : kapananlar { ts, ms, yan, ipc } ya da { ts, pes }
   katil/sablon/{kod}   : hazırladığınız özel vakalar { ad, mekan, giris, N, odalar, kisiler, kurban, ts, hazir: { id, d } }
                          oynanınca katil/vaka kaydına oz (içerik) ve d (geçerli deneme) olarak kopyalanır; numarası "7-o…" biçimindedir
   katil/rekor/{boyut}  : o seviyedeki en kısa süre { ms, ts }
   katil/isaret         : basılı tutulan kare { q, f, id, ts }
   katil/tepki/{gün}    : emojiler
     not: { m: { q5: { k0: 1 } }, e: { … } }  — küçük not harfleri, iki telefonda da görünür
     carp: { m: { q5: 1 }, e: { … } }  — elle konan çarpılar, her oyuncununki ayrı durur; aynı karede ikisi de olabilir
     x: eski sürümün ortak çarpıları { q5: "m" }, okunur ama artık yazılmaz. İkisi de yalnızca elle konan çarpılardır, değeri koyan oyuncudur (eski kayıtlarda 1). Otomatik çarpılar kaydedilmez, doğru yerleşenlerden her çizimde hesaplanır;
     bu yüzden ikisi çakışmaz: karede tek çarpı görünür, kişi kaldırılırsa elle konan çarpı yerinde kalır. */
const S = { me: null, users: {}, usersLoaded: false, r: null, loaded: false, tek: false, sev: 0, oynanan: null, gecmis: {}, yarim: {}, sablon: {}, rekor: null, oz: null, hazirlik: null, day: null, id: null, v: null, svg: null, page: "oyun", geri: [], ham: null, herkes: null, sec: null, kare: null, mod: "yer", tray: false, sheet: null, ipk: null, draft: null, avTab: "yuz", editNames: false, bot: false, botT: null, unsub: null, unsubReact: null, seenReact: null, busy: false };
const name = (id) => S.users?.[id]?.name || DEFAULT_NAMES[id];
const avOf = (id) => normalizeAv(S.users?.[id]?.av, DEFAULT_AV[id]);
const avHTML = (id, size, cls = "") => `<span class="av ${cls}">${avatarSVG(avOf(id), size)}</span>`;
const namesSet = () => !!(S.users?.m?.name && S.users?.e?.name);
const emoAv = (e, size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#ffe3b8"/><text x="50" y="74" font-size="66" text-anchor="middle">${e}</text></svg>`;
const kisiAv = (p, size) => S.v.kisi[p].oy ? avatarSVG(avOf(S.v.kisi[p].oy), size) : S.v.kisi[p].av.emo ? emoAv(S.v.kisi[p].av.emo, size) : avatarSVG(normalizeAv({ ...S.v.kisi[p].av, bg: p % 8 }, DEFAULT_AV[S.v.kisi[p].c === "k" ? "e" : "m"]), size);
const bitti = () => !!(S.r && (S.r.bit || S.r.pes));
const gecen = () => (S.r.bit || S.r.pes || S.r.ara || S.r.dur || now()) - S.r.bas;
const yol = (p = "") => `katil/vaka${p ? "/" + p : ""}`;
const oneri = (id, p) => S.r?.o?.[id]?.["k" + p] ?? null;                 // id oyuncusu p kişisini hangi kareye koydu
const kesin = (p) => { const a = oneri("m", p); return a != null && a === oneri("e", p) ? a : null; };
const kilitli = (p) => !!S.r?.kilit?.["k" + p];
const kisiler_ = () => S.v.kisi.map((_, p) => p);
const kesinler = () => kisiler_().filter((p) => kesin(p) != null);
const tam = (p) => kesin(p) != null && kesin(p) === S.v.coz[p];            // kesinleşti ve doğru: yeşil
const yanlis = (p) => kesin(p) != null && !tam(p);                         // kesinleşti ama yanlış: kırmızı
const tamlar = () => kisiler_().filter(tam);
const oto = (q) => { const N = S.v.N; return tamlar().find((p) => { const x = S.v.coz[p]; return x !== q && (((x / N) | 0) === ((q / N) | 0) || x % N === q % N); }) ?? null; };   // bu kareyi satır ya da sütunuyla kapatan doğru kişi
const konmus = (p) => kesin(p) != null || oneri(S.me, p) != null;
const notVar = (id, q, p) => !!S.r?.not?.[id]?.["q" + q]?.["k" + p];
/* Karede görünecek notlar: { p, k: "m" | "e" | "b" (ikisi de) | "t" (tek telefon) }. Yerleşen kişinin notu gizlenir, kaldırılırsa geri gelir. */
function notlar(q) {
  return kisiler_().filter((p) => kesin(p) == null).map((p) => {
    const l = IDS.filter((id) => notVar(id, q, p) && oneri(id, p) == null);
    return l.length ? { p, k: S.r.tek ? "t" : l.length > 1 ? "b" : l[0] } : null;
  }).filter(Boolean);
}
const notum = (q) => kisiler_().flatMap((p) => (S.r.tek ? IDS : [S.me]).filter((id) => notVar(id, q, p)).map((id) => `not/${id}/q${q}/k${p}`));
const hepsi = () => tamlar().length === S.v.N;
const karede = (q) => ({ k: kisiler_().find((p) => kesin(p) === q) ?? null, m: kisiler_().find((p) => oneri("m", p) === q) ?? null, e: kisiler_().find((p) => oneri("e", p) === q) ?? null });
function cakisan() {
  const N = S.v.N, l = kesinler(), k = new Set();
  for (const a of l) for (const b of l) if (a !== b) { const p = kesin(a), q = kesin(b); if (((p / N) | 0) === ((q / N) | 0) || p % N === q % N) k.add(a); }
  return k;
}

/* Değişiklik yazma ve geri alma. d: { "o/m/k0": 12, "carp/m/q5": null, "not/e/q7/k1": 1 } */
const oku = (p) => p.split("/").reduce((c, k) => c?.[k], S.r) ?? null;
function uygula(d) {
  if (Object.keys(d).length) db.update(yol(), d).catch(() => toast("Kaydedilemedi, tekrar dene", 3000));
  tazele();
}
function hamle(d) {
  if (S.r?.dur) return;
  const once = {}; for (const k in d) once[k] = oku(k);
  if (Object.keys(d).every((k) => (d[k] ?? null) === once[k])) return tazele();
  S.geri.push(once); if (S.geri.length > 60) S.geri.shift(); uygula(d);
}
/* Eski sürümde yalnızca telefonda duran notları ortak kayda bir kez taşır */
function notTasi() {
  const k = `katil-not-${TEST ? "t-" : ""}${S.id}-${S.me}`; let e; try { e = JSON.parse(store.getItem(k)); store.removeItem(k); } catch {}
  if (!e || !S.me) return; const d = {};
  for (const q in e) for (const p of e[q] || []) d[`not/${S.me}/q${q}/k${p}`] = 1;
  if (Object.keys(d).length) db.update(yol(), d).catch(() => {});
}

/* ===== Görünümler ===== */
const logo = `<div class="logo">Katil Kim?</div>`;
const giris = (ic) => `<div class="center" style="padding-top:8vh">${logo}${ic}</div>`;
const viewRoom = () => giris(`<div class="card sol" style="margin-top:24px"><h2>Oyun kodu</h2>
  <p class="mut small" style="margin-top:6px">Akşam Düellosu'nda kullandığınız kodu gir. İsimler ve avatarlar oradan gelir.</p>
  <form data-act="roomform"><label class="field"><input id="roomin" aria-label="Oyun kodu" autocomplete="off" autocapitalize="off" placeholder="Oyun kodu"></label>
  <p class="small hata" id="roomerr"></p><button class="btn" type="submit">Devam</button></form></div>`);
const viewNames = () => giris(`<div class="card sol" style="margin-top:24px"><h2>Oyuncuların isimleri</h2>
  <p class="mut small" style="margin-top:6px">Diğer oyunlarda da aynı isimler görünür.</p>
  <form data-act="namesform">${IDS.map((id) => `<label class="field"><span>${DEFAULT_NAMES[id]}</span><input id="nm-${id}" maxlength="20" value="${esc(S.users?.[id]?.name || "")}" placeholder="İsim"></label>`).join("")}
  <p class="small hata" id="nmerr"></p><button class="btn" type="submit">Kaydet</button></form></div>`);
const viewSelect = () => giris(`<h2 style="margin-top:28px">Kullanıcını seç</h2><p class="mut small">Bu seçim bu telefonda hatırlanır.</p>
  <div class="pick">${IDS.map((id) => `<button data-act="pick" data-id="${id}">${avHTML(id, 96)}<span>${esc(name(id))}</span></button>`).join("")}</div>`);
function testBar() {
  if (!TEST) return "";
  return `<div class="testbar">🧪 TEST <button data-act="bot">Bot: ${S.bot ? "Açık" : "Kapalı"}</button><button data-act="reset">Sıfırla</button><button data-act="cozdur">Çözümü yerleştir</button><button data-act="switch">Kullanıcı</button></div>`;
}
function ust(orta) {
  return `${testBar()}<div class="ust">${S.id ? `<button class="ic don" data-act="don" aria-label="Ana ekrana dön"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>` : ""}<button class="ic" data-act="tray" aria-label="Emojiler" aria-expanded="${S.tray}">😊</button>
  <div class="ttl">${orta}</div><button class="ic soru" data-act="sheet" data-s="nasil" aria-label="Nasıl oynanır">?</button>
  <button class="ic" data-act="page" data-p="profil" aria-label="Profilim">${avHTML(S.me, 34)}</button>
  <div class="emo ${S.tray ? "open" : ""}">${REACTS.map((e) => `<button data-act="react" data-e="${e}" aria-label="${e} gönder">${e}</button>`).join("")}</div></div>`;
}
const ozet = (k) => [k.yan ? `${k.yan} yanlış suçlama` : "", k.ipc ? `${k.ipc} ipucu` : ""].filter(Boolean).join(", ");
const kapanan = () => Object.entries(S.gecmis || {}).filter(([, k]) => !k.yarim).sort((a, b) => b[1].ts - a[1].ts);
/* Yarım kalanlar. Eski sürümde "Bırakıldı" diye kapananların tahtası saklanmamıştı; onlar baştan başlar. */
const yarimlar = () => [...Object.entries(S.yarim || {}).filter(([, r]) => r?.bas).map(([id, r]) => ({ id, ts: r.ara || r.bas, r })),
  ...Object.entries(S.gecmis || {}).filter(([id, k]) => k.yarim && !S.yarim?.[id]).map(([id, k]) => ({ id, ts: k.ts, r: null }))].filter((x) => x.id !== S.id).sort((a, b) => b.ts - a.ts);
/* Sola kaydırınca "Sil" çıkan satır */
/* Vakanın adı: özel vakalarda kayıttaki ad, ötekilerde numaradan */
const adi = (id, r) => temiz(r?.oz?.ad || r?.ad, 30) || (/^\d-\d+$/.test(id) ? vakaAdi(id).baslik : "Özel vaka");
const satirKay = (id, ic, ad, act = "dosyasil") => `<div class="kay" data-id="${id}"><button class="sil" data-act="${act}" data-id="${id}" aria-label="${ad} dosyasını sil">Sil</button><div class="ge">${ic}</div></div>`;
function gecmisKart() {
  const y = yarimlar(), g = kapanan().filter(([id]) => id !== S.id), n = g.filter(([, k]) => !k.pes).length, alt = (l) => `<small>${l.filter(Boolean).join(" · ")}</small>`;
  return ozelKart() + (y.length ? `<div class="card"><h3>Yarım kalan dosyalar</h3>${y.map(({ id, ts, r }) => satirKay(id, `<span>${adi(id, r)}${alt([dayLabel(dayOf(ts)), SEVIYE[id[0]], r && r.ara ? dk(r.ara - r.bas) : "baştan başlar"])}</span><button class="dev" data-act="devam" data-id="${id}">Devam et</button>`, adi(id, r))).join("")}</div>` : "")
    + rekorKart() + (g.length ? `<div class="card"><h3>Kapanan dosyalar <span class="mut">${n} çözüldü</span></h3>${g.slice(0, 10).map(([id, k]) => satirKay(id, `<span>${adi(id, k)}${alt([dayLabel(dayOf(k.ts)), SEVIYE[id[0]], ozet(k)])}</span><b>${k.pes ? "Çözülemedi" : `${k.rek ? "🏆 " : ""}${dk(k.ms)}`}</b>`, adi(id, k))).join("")}</div>` : "");
}
/* Seviyelerin en hızlı süreleri. Rekor ayrı saklanır; dosya listeden silinse de kalır. */
const enIyi = (N) => { const l = kapanan().filter(([id, k]) => id[0] === String(N) && !k.pes && k.ms).map(([, k]) => k.ms); if (S.rekor?.[N]?.ms) l.push(S.rekor[N].ms); return l.length ? Math.min(...l) : null; };
const rekorKart = () => BOYUTLAR.some(enIyi) ? `<div class="card"><h3>Rekorlarınız</h3><div class="rekor">${BOYUTLAR.map((N) => `<div><small class="s${N}">${SEVIYE[N]}</small><b>${enIyi(N) ? dk(enIyi(N)) : "–"}</b></div>`).join("")}</div></div>` : "";
function ozelKart() {
  const l = Object.entries(S.sablon || {}).filter(([, o]) => o?.ad && o.N).sort((a, b) => b[1].ts - a[1].ts); if (!l.length) return "";
  return `<div class="card"><h3>Özel vakalarınız</h3>${l.map(([sid, o]) => satirKay(sid, `<button class="oad" data-act="ozduzen" data-id="${sid}">${adi(sid, o)}<small>${[temiz(o.mekan), SEVIYE[o.N], "düzenle"].filter(Boolean).join(" · ")}</small></button><button class="dev" data-act="ozoyna" data-id="${sid}" ${S.hazirlik ? "disabled" : ""}>${S.hazirlik === sid ? "Hazırlanıyor…" : "Oyna"}</button>`, adi(sid, o), "ozsil")).join("")}</div>`;
}
/* Zorluk seçimi ve yeni vaka düğmesi */
const yeniKart = () => `<div class="seg sev">${[0, ...BOYUTLAR].map((n) => `<button data-act="sev" data-n="${n}" class="${S.sev === n ? "on" : ""}">${n ? SEVIYE[n] : "Karışık"}</button>`).join("")}</div>
  <button class="btn" data-act="yeni">Yeni vaka</button>`;
const viewBos = () => `${ust("Katil Kim?")}<div class="dosya"><h1>Yeni bir dosya açın</h1><p>Her seferinde rastgele bir vaka gelir.</p></div>${yeniKart()}<button class="btn ghost" data-act="ozyeni">Özel vaka hazırla</button>${gecmisKart()}`;
function viewKapak() {
  const v = S.v;
  return `${ust("Katil Kim?")}<div class="dosya"><div class="dt">${S.r?.oz && v.mekan !== "Özel vaka" ? "Özel vaka, " : ""}${v.mekan}</div><h1>${v.baslik}</h1><p>${v.giris}</p>
  <div class="dosya-k">${v.kisi.map((k, p) => `<span class="${p === v.V ? "kur" : ""}">${kisiAv(p, 44)}</span>`).join("")}</div>
  <div class="dosya-b">${SEVIYE[v.N]} · ${v.N}×${v.N} · ${v.V} şüpheli</div></div>
  <div class="seg buyuk">${[[true, "Tek telefon"], [false, "Ayrı ayrı"]].map(([t, ad]) => `<button data-act="tek" data-t="${t ? 1 : 0}" class="${S.tek === t ? "on" : ""}">${ad}</button>`).join("")}</div>
  <p class="mut small center acik">${S.tek ? "Aynı ekrana birlikte bakarsınız, her seçim hemen kesinleşir." : "Aynı tahta iki telefonda da açılır. İkiniz aynı kişiyi aynı kareye koyunca seçim kesinleşir."}</p>
  <button class="btn" data-act="basla">Dosyayı aç</button><button class="btn ghost" data-act="birak">Başka vaka seç</button>`;
}
const MOD = [["yer", "Yerleştir"], ["not", "Not al"], ["x", "Çarpı"]];
/* Her karede tek bir şey çizilir; öncelik: kesinleşen kişi > öneri > çarpı (otomatik ya da elle) > notlar */
/* Karede kimlerin elle koyduğu çarpı var: ["m"], ["e"], ["m","e"]; "?" sahibi bilinmeyen eski kayıt */
const carpan = (q) => { const x = S.r?.x?.["q" + q], l = IDS.filter((id) => S.r?.carp?.[id]?.["q" + q] || x === id); return l.length || !x ? l : ["?"]; };
/* id'nin o karedeki çarpısını silen değişiklik; sahibi bilinmeyen eski çarpıyı herkes silebilir */
const carpSil = (q, ids) => { const d = {}, x = S.r?.x?.["q" + q]; for (const id of ids) if (S.r?.carp?.[id]?.["q" + q]) d[`carp/${id}/q${q}`] = null; if (x && (!IDS.includes(x) || ids.includes(x))) d["x/q" + q] = null; return d; };
const carpim = (q) => Object.keys(carpSil(q, S.r.tek ? IDS : [S.me])).length > 0;
const carpi = (q, kim) => `<span class="xx e-${S.svg.etiket[q] || ""} ${!kim ? "" : S.r.tek || kim[0] === "?" ? "t" : kim.length > 1 ? "b" : kim[0]}"></span>`;   // kırmızı: oyun, mavi/pembe: koyan oyuncu, yarı yarıya: ikisi, koyu: tek telefon
let cizili = new Set();
function hucreler(coz) {
  const v = S.v, N = v.N, yer = {}, simdi = new Set(); let h = "";
  if (coz) v.coz.forEach((q, p) => (yer[q] = p)); else kesinler().forEach((p) => (yer[kesin(p)] = p));
  for (let q = 0; q < N * N; q++) {
    const p = yer[q], et = S.svg.etiket[q] || ""; let ic = "", c = "";
    if (p != null) {
      const yeni = !coz && !cizili.has(p + ":" + q); if (!coz) simdi.add(p + ":" + q);
      c = coz ? (p === v.katil ? "kat" : p === v.V ? "kurb" : "") : tam(p) ? "kes" : "kes yan";
      ic = `<span class="jt ${p === v.V ? "kur" : ""} ${yeni ? "yeni" : ""}">${kisiAv(p, 60)}<b>${v.kisi[p].h}</b></span>`;
    } else if (!coz && acik(v.P, q)) {
      const o = karede(q), on = IDS.filter((id) => o[id] != null), ot = oto(q) != null, n = notlar(q);
      if (ot) c = "kp";
      if (on.length) ic = `<span class="onr e-${et}">${on.map((id) => `<i class="${id}">${v.kisi[o[id]].h}</i>`).join("")}</span>`;
      else if (ot || carpan(q).length) ic = carpi(q, ot ? null : carpan(q));   // otomatik çarpı elle konanı örter
      else if (n.length) ic = `<span class="nt e-${et} ${n.length > 4 ? "cok" : ""}">${n.map((x) => `<i class="${x.k}">${v.kisi[x.p].h}</i>`).join("")}</span>`;
    }
    if (!coz && S.kare === q) c += " sk";
    h += `<div class="${c}" data-q="${q}">${ic}</div>`;
  }
  if (!coz) cizili = simdi;
  return h;
}
const tahta = (coz) => `<div class="tahta ${coz ? "coz" : ""}" style="--n:${S.v.N};--pay:${(10 / (S.v.N * 100 + 20)) * 100}%">${S.svg.alt}<div class="iz" ${coz ? "" : 'id="iz"'}>${hucreler(coz)}</div>${S.svg.ust}</div>`;
function kisiler() {
  const v = S.v;
  return v.kisi.map((k, p) => {
    const ks = tam(p), yl = yanlis(p), et = ks ? `<i class="t">✓</i>` : yl ? `<i class="t y">✕</i>` : S.r.tek ? "" : IDS.filter((id) => oneri(id, p) != null).map((id) => `<i class="${id}"></i>`).join("");
    return `<button class="ks ${S.sec === p ? "on" : ""} ${ks ? "tm" : yl ? "yl" : ""} ${p === v.V ? "kur" : ""}" data-act="kisi" data-id="${p}">
    <span class="yz">${kisiAv(p, 34)}</span><span class="mt"><b>${k.ad}</b>${k.ip}</span><span class="et">${et}</span></button>`;
  }).join("");
}
/* Seçili karede ya da seçili kişide kaldırabileceğim şey: { d: değişiklik, ad: ekranda yazacak } ya da null */
function kalkacak() {
  const v = S.v, cek = (p) => Object.fromEntries((S.r.tek || yanlis(p) ? IDS : [S.me]).map((id) => [`o/${id}/k${p}`, null]));
  if (S.kare != null) {
    const q = S.kare, p = karede(q)[S.me];
    if (p != null) return kilitli(p) || tam(p) ? null : { d: cek(p), ad: v.kisi[p].ad };
    if (karede(q)[other(S.me)] != null) return null;
    if (oto(q) != null) return null;
    if (carpan(q).length) return carpim(q) ? { d: carpSil(q, S.r.tek ? IDS : [S.me]), ad: "Çarpı" } : null;
    const n = notum(q); if (n.length) return { d: Object.fromEntries(n.map((k) => [k, null])), ad: S.r.tek ? "Notlar" : "Notların" };
    return null;
  }
  const p = S.sec; return p != null && oneri(S.me, p) != null && !kilitli(p) && !tam(p) ? { d: cek(p), ad: v.kisi[p].ad } : null;
}
const YESIL = "Doğru seçimler kaldırılamaz";
/* "Kaldır" aracı: dokunulan karede tek şey varsa onu kaldırır, birden çok şey varsa l döner ve hangisi olduğu sorulur.
   Kırmızı kare sorulmadan kalkar, yeşil kare hiç kalkmaz. Kapsam her vakada "yalnızca benimkiler" ile başlar;
   "herkesinki" seçilirse yalnızca o vaka için ve yalnızca bu telefonda geçerlidir. */
const HERKES_KEY = TEST ? "katil-herkes-t" : "katil-herkes";
const herkes = () => !S.r?.tek && !!S.id && S.herkes === S.id;
function silinecek(q) {
  const v = S.v, op = other(S.me), hep = S.r.tek || herkes(), kim = hep ? IDS : [S.me], o = karede(q), bas = "Onunkini de kaldırmak için Kaldır'a basılı tut";
  if (o.k != null) return tam(o.k) ? { neden: YESIL } : { d: Object.fromEntries(IDS.map((id) => [`o/${id}/k${o.k}`, null])) };
  const on = IDS.filter((id) => o[id] != null).map((id) => ({ p: o[id], id, tur: "öneri", y: [`o/${id}/k${o[id]}`] }));
  if (on.length) return on.length > 1 ? { l: on } : kim.includes(on[0].id) ? { d: { [on[0].y[0]]: null } } : { neden: `Bunu ${name(op)} önerdi. ${bas}` };
  const ot = oto(q); if (ot != null && acik(v.P, q)) return { neden: "Oyunun koyduğu çarpılar kaldırılamaz" };
  const x = carpan(q);
  if (x.length > 1 && !S.r.tek) return { l: x.map((id) => ({ p: null, id, tur: "çarpı", y: Object.keys(carpSil(q, [id])) })) };
  if (x.length) return hep || x[0] !== op ? { d: carpSil(q, IDS) } : { neden: `Bu çarpıyı ${name(op)} koydu. ${bas}` };
  const no = notlar(q).flatMap(({ p }) => { const l = IDS.filter((id) => notVar(id, q, p) && oneri(id, p) == null), y = (id) => `not/${id}/q${q}/k${p}`; return S.r.tek ? [{ p, id: null, tur: "not", y: l.map(y) }] : l.map((id) => ({ p, id, tur: "not", y: [y(id)] })); });
  if (no.length > 1) return { l: no };
  if (!no.length) return { neden: "Bu karede kaldıracak bir şey yok" };
  return S.r.tek || kim.includes(no[0].id) ? { d: Object.fromEntries(no[0].y.map((k) => [k, null])) } : { neden: `Bu notu ${name(op)} aldı. ${bas}` };
}
/* Çok şeyli karede hangisinin kalkacağını soran pencere */
function secHTML() {
  const l = silinecek(S.silKare)?.l || [];
  return `<h2>Hangisini silmek istiyorsun?</h2><div class="kls">${l.map((x) => `<button data-act="silsec" data-y="${x.y.join(" ")}"><i class="${x.id || "t"}">${x.p == null ? "✕" : S.v.kisi[x.p].h}</i><span>${x.p == null ? "Çarpı" : S.v.kisi[x.p].ad}<small>${x.id ? x.id === S.me ? `Senin ${x.tur}${x.tur === "not" ? "un" : "n"}` : `${esc(in_(name(x.id)))} ${x.tur}${{ not: "u", öneri: "si", çarpı: "sı" }[x.tur]}` : "Not"}</small></span></button>`).join("")}</div><button class="btn" data-act="silsec">Hepsini sil</button>`;
}
const silBtn = () => `Kaldır${herkes() ? `<i class="m"></i><i class="e"></i>` : ""}`;
/* Tahtanın üstündeki satır: seçili kareye ya da araca göre ne yapılabileceğini söyler */
function satir() {
  const v = S.v, op = other(S.me), n = tamlar().length, y = kesinler().length - n, kal = kalkacak(), sil = kal ? `<button class="kld" data-act="kaldir">Kaldır</button>` : "";
  if (S.kare != null) {
    const o = karede(S.kare), ben = o[S.me], ob = o[op];
    if (o.k != null) return `<span>${yanlis(o.k) ? `${v.kisi[o.k].ad} burada değil` : `${v.kisi[o.k].ad} burada. ${YESIL}`}</span>${sil}`;
    if (ob != null && ben == null) return `${avHTML(op, 28)}<span>${esc(name(op))}: ${v.kisi[ob].ad} burada</span><button class="onay" data-act="onayla">Bence de</button>`;
    if (ben != null) return `<span>Önerin: ${v.kisi[ben].ad}${ob != null ? `, ${esc(name(op))}: ${v.kisi[ob].ad}` : ""}</span>${sil}`;
    const ot = oto(S.kare); if (ot != null) return `<span>Burada kimse olamaz, ${v.kisi[ot].ad} bu ${((v.coz[ot] / v.N) | 0) === ((S.kare / v.N) | 0) ? "satırda" : "sütunda"}</span>`;
    if (kal) return `<span>${kal.ad === "Çarpı" ? (S.r.tek || carpan(S.kare).length > 1 ? "Burayı çarpıladınız" : "Burayı çarpıladın") : "Burada not var"}</span>${sil}`;
    if (carpan(S.kare).length) return `<span>${esc(name(op))} burayı çarpıladı</span>`;
    return `<span>Bu karede kim vardı? Aşağıdan seç</span>`;
  }
  if (S.mod === "sil") return `<span>${S.r.tek ? "Kaldırmak istediğin kareye dokun" : herkes() ? "Dokun, ikinizin eklediği de kalkar" : "Dokun, kendi eklediğin kalkar"}</span>`;
  if (S.mod === "x") return `<span>Kimsenin olamayacağı karelere dokun</span>`;
  if (S.mod === "not") return `<span>${S.sec != null ? konmus(S.sec) ? `${v.kisi[S.sec].ad} zaten yerleşti, başka birini seç` : `${v.kisi[S.sec].ad} nerelerde olabilir? Karelere dokun` : "Aşağıdan bir kişi seç"}</span>`;
  if (S.sec != null) return `<span>${v.kisi[S.sec].ad} ${tam(S.sec) ? "doğru yerde, kaldırılamaz" : yanlis(S.sec) ? "yanlış yerde" : "neredeydi? Kareye dokun"}</span>${sil}`;
  const bek = S.r.tek ? 0 : kisiler_().filter((p) => oneri(op, p) != null && kesin(p) == null).length;
  if (bek) return `${avHTML(op, 28)}<span>${esc(name(op))} ${bek} kişi için öneri yaptı</span>`;
  return `<span>${n}/${v.N} kişi doğru yerde${y ? `, ${y} yanlış` : ""}</span>`;
}
function sucla() {
  if (!hepsi()) return "";
  const ob = S.r.tek ? null : S.r.suc?.[other(S.me)];
  return `<button class="btn" data-act="sheet" data-s="sucla">Katili açıkla${ob != null ? ` (${esc(name(other(S.me)))}: ${S.v.kisi[ob].ad})` : ""}</button>`;
}
/* Durdurulmuş oyun: tahta yalnızca bulanık bir resimdir, ifadeler ve araçlar yoktur; düşünme süresi kazandırmaz */
function viewDur() {
  const ben = S.r.tek || S.r.durk === S.me;
  return `${ust(`<span id="sayac">${dk(gecen())}</span><small class="svy s${S.v.N}">${SEVIYE[S.v.N]}</small>`)}<div class="durk"><div class="bul" aria-hidden="true" inert>${tahta().replace('id="iz"', "")}</div><div class="card"><h2>${ben ? "Oyun durduruldu" : `${esc(name(S.r.durk))} oyunu durdurdu`}</h2>
  <p>Süre bekliyor. Uygulamadan çıkabilirsiniz, döndüğünüzde oyun burada olur.</p><button class="btn" data-act="surdur">Devam et</button><button class="btn ghost" data-act="ara">Ana ekrana dön</button></div></div>`;
}
function viewOyun() {
  return `${ust(`<button class="dr" data-act="durdur" aria-label="Oyunu durdur"><span id="sayac">${dk(gecen())}</span><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="var(--card2)"/><path d="M8.3 7v8M13.7 7v8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg></button><small class="svy s${S.v.N}">${SEVIYE[S.v.N]}</small>`)}<div class="satir" id="satir">${satir()}</div>${tahta()}
  <div class="alet"><div class="seg" id="modlar">${MOD.map(([m, t]) => `<button class="${S.mod === m ? "on" : ""}" data-act="mod" data-m="${m}">${t}</button>`).join("")}</div>
  <button data-act="geri" aria-label="Geri al"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5 4 9l4 4"/><path d="M4 9h10a5 5 0 0 1 0 10H9"/></svg></button>
  <button data-act="sil" id="silbtn" class="kal ${S.mod === "sil" ? "on" : ""}" aria-pressed="${S.mod === "sil"}">${silBtn()}</button>
  <button data-act="sheet" data-s="ipucu" class="ip">İpucu</button></div>
  <div class="kisiler" id="kisiler">${kisiler()}<button class="cekil" data-act="sheet" data-s="cekil">Çözümü göster</button></div>
  <div id="sucla">${sucla()}</div>`;
}
function viewSon() {
  const v = S.v, kat = v.kisi[v.katil], kur = v.kisi[v.V], oz = ozet(S.r);
  const oy = kat.oy, ad = kat.ad, rek = S.r.bit && S.r.rek;
  const h = S.r.pes ? (oy ? `${ad} paçayı sıyırdı!` : "Bu dosya çözülemedi") : oy ? `${ad} yakalandı!` : rek ? "Katili rekor sürede yakaladınız!" : "Vakayı çözdünüz!";
  const alt = rek && oy ? `<p class="rk">Katili rekor sürede yakaladınız!</p>` : "";
  return `${ust("Katil Kim?")}<div class="card son ${rek ? "rek" : ""}">${rek ? `<div class="kupa">🏆 Yeni rekor</div>` : ""}
  ${oy ? `<div class="yaka ${S.r.pes ? "kacti" : ""}">${avatarSVG(avOf(oy), 128)}${S.r.pes ? "" : "<i></i>"}</div>` : `<div class="ikili">${avHTML("m", 60)}${avHTML("e", 60)}</div>`}<h2>${h}</h2>${alt}
  ${S.r.pes ? "" : `<strong>${dk(gecen())}</strong>`}${rek ? `<p class="mut small">${SEVIYE[v.N]} seviyesinde eski rekorunuz ${dk(S.r.rek)}</p>` : ""}${oz ? `<p class="mut small">${oz}</p>` : ""}</div>
  <div class="mektup"><h3>${S.r.pes ? "Yakalanmayan katilden not" : "İtiraf mektubu"}</h3><p>${itiraf(v, S.id, oy ? temiz(name(other(oy)), 20) : "")}</p><b>${ad}</b></div>${yeniKart()}
  <div class="dosya kapali"><div class="dt">${v.baslik}</div><h1>Katil ${kat.ad}</h1><p>${kur.ad} ile ${kat.ad} aynı odada baş başaydı: ${v.P.odalar[v.P.oda[v.coz[v.V]]].ad}.</p>${tahta(true)}
  <details><summary>Herkesin ifadesi</summary>${v.kisi.map((k) => `<p><b>${k.ad}</b> ${k.ip}</p>`).join("")}</details></div>
  ${gecmisKart()}`;
}

/* ===== Özel vaka hazırlama ===== */
const TIP = { k: ["👩", "Kadın"], e: ["👨", "Erkek"], c: ["🐱", "Kedi"], d: ["🐶", "Köpek"] };
const bosOz = () => ({ sid: null, ad: "", mekan: "", giris: "", N: 6, odalar: [], kisiler: [], kurban: { ad: "", t: "k" } });
function viewOzel() {
  const o = S.oz, ks = o.N - 3, kisi = (k, i) => `<div class="ksat"><button type="button" data-act="oztip" data-i="${i}" aria-label="${TIP[k.t][1]}, değiştir">${TIP[k.t][0]}</button><input data-oz="kisi" data-i="${i}" maxlength="20" value="${esc(k.ad)}" placeholder="${i < 0 ? "Kurbanın adı" : `${i + 1}. şüpheli`}" aria-label="${i < 0 ? "Kurbanın adı" : `${i + 1}. şüpheli`}" autocomplete="off"></div>`;
  while (o.kisiler.length < 6) o.kisiler.push({ ad: "", t: o.kisiler.length % 2 ? "e" : "k" });
  return `<button class="geri" data-act="ozkapat">‹ Ana ekran</button><h2 class="bs">${o.sid ? "Özel vakayı düzenle" : "Özel vaka hazırla"}</h2>
  <p class="mut small">Yeri ve kişileri siz seçin, bulmacayı oyun kursun. Boş bıraktıklarınızı oyun doldurur. İkiniz zaten şüphelisiniz.</p>
  <form data-act="ozform" class="card" autocomplete="off"><label class="field" style="margin-top:0"><span>Vakanın adı</span><input data-oz="ad" maxlength="30" value="${esc(o.ad)}" placeholder="Yılbaşı Gecesi"></label>
  <label class="field"><span>Nerede geçiyor?</span><input data-oz="mekan" maxlength="24" value="${esc(o.mekan)}" placeholder="Bizim ev"></label>
  <label class="field"><span>Hikâye</span><textarea data-oz="giris" maxlength="160" rows="3" placeholder="Saat 12'yi vurdu, ışıklar söndü.">${esc(o.giris)}</textarea></label>
  <div class="field"><span>Seviye</span><div class="seg sev">${BOYUTLAR.map((n) => `<button type="button" data-act="ozsev" data-n="${n}" class="${o.N === n ? "on" : ""}">${SEVIYE[n]}</button>`).join("")}</div></div>
  <div class="field"><span>Kurban</span>${kisi(o.kurban, -1)}</div>
  <div class="field"><span>Şüpheliler (soldaki simgeye dokunup değiştir)</span>${o.kisiler.slice(0, ks).map(kisi).join("")}</div>
  <div class="field"><span>Odalar</span>${Array.from({ length: ODA_SAYISI[o.N] }, (_, i) => `<input data-oz="oda" data-i="${i}" maxlength="18" value="${esc(o.odalar[i] || "")}" placeholder="${["Salon", "Mutfak", "Yatak odası", "Balkon", "Banyo", "Antre", "Kiler"][i]}" aria-label="${i + 1}. oda" autocomplete="off">`).join("")}</div>
  <p class="small hata" id="ozerr" role="alert"></p><button class="btn" type="submit">Kaydet</button></form>`;
}

/* ===== Alt pencereler ===== */
function sheetHTML() {
  const v = S.v, ka = `<button class="btn ghost" data-act="kapat">Kapat</button>`;
  if (S.sheet === "nasil") {
    const t = v ? [...new Set(v.P.nesne.map((n) => n.tip))] : Object.keys(ESYA), g = (l) => `<div class="lej">${l.map((x) => `<span>${ikon(x, 38)}${ESYA[x].ad}</span>`).join("")}</div>`;
    return `<h2>Nasıl oynanır</h2><ol class="kural"><li>Herkesi plandaki bir kareye yerleştir. Her satırda ve her sütunda yalnızca bir kişi olabilir.</li><li>Her şüphelinin ifadesi doğrudur ve yerini daraltır.</li><li>Kurbanın ifadesi yoktur. Şüphelilerin hepsi yerleşince boş kalan tek satır ve sütunun kesiştiği kareye konur.</li><li>Kurbanın odasında tek bir kişi daha vardır. O kişi katildir.</li><li>${esc(name("m"))} ve ${esc(name("e"))} de şüpheliler arasında. Katil ikinizden biri çıkabilir.</li></ol>
    <h3>Üzerine kişi konur</h3>${g(t.filter((x) => ESYA[x].ust))}<h3>Üzerine kişi konmaz</h3>${g(t.filter((x) => !ESYA[x].ust))}
    <h3>İfadeleri okurken</h3><ul class="kural"><li>"Yanında": aynı odada, üst, alt, sağ ya da soldaki kare. Çapraz sayılmaz, duvarın öbür tarafı da sayılmaz.</li><li>"Odanın köşesinde": odanın dört köşe karesinden biri. O karede sandalye, yatak ya da halı varsa yine köşe sayılır ve oraya kişi konabilir.</li><li>"Pencere önünde": duvarında mavi pencere olan kare.</li><li>"Tek kişiydi" ve "yalnızdı" derken kurban da kişi sayılır.</li></ul>
    <h3>Araçlar</h3><ul class="kural"><li>Yerleştir: kareye dokunup kişiyi seç ya da önce kişiye, sonra kareye dokun.</li><li>Not al: kişiyi seç, olabileceği karelere dokun. Küçük harfi düşer. Ayrı ayrı oynarken notları ikiniz de görürsünüz: ${esc(name("m"))} mavi, ${esc(name("e"))} pembe. Kişiyi yerleştirince notları silinir, kaldırırsan geri gelir.</li><li>Çarpı: kimsenin olamayacağını anladığın kareleri işaretler. Doğru yerleşen kişinin satırı ve sütunu kendiliğinden çarpılanır. Parmağını sürükleyebilirsin, çarpıları ikiniz de görürsünüz. Oyunun koyduğu çarpı kırmızı, ${esc(name("m"))} mavi, ${esc(name("e"))} pembe koyar. İkiniz aynı kareye koyarsanız yarı mavi yarı pembe olur; tekrar dokununca yalnızca kendi çarpın kalkar. Oyun aynı kareye çarpı koyarsa onunki görünür.</li><li>Kaldır düğmesi: bas, sonra karelere dokun. Karede tek şey varsa hemen kalkar, birden çok not ya da öneri varsa hangisini kaldıracağını sorar. Kırmızı kare sorulmadan kalkar, yeşil kare kaldırılamaz. Ayrı ayrı oynarken düğmeye basılı tutarsan onun tek başına duran not, çarpı ve önerilerini de kaldırabilirsin.</li><li>Tek kareyi kaldırmak için: Yerleştir açıkken kareye dokun, üstte çıkan Kaldır'a bas. Yerleşmiş kişiye aşağıdan dokunarak da kaldırabilirsin.</li><li>Geri al oku: son hamleden başlayarak her basışta bir hamle geri gider.</li></ul>
    <h3>Kare işaretlemek</h3><p>Bir kareye basılı tut. O kare ikinizin ekranında da yanıp söner, dolu ya da boş olması fark etmez.</p><h3>Durdurmak</h3><p>Üstteki süreye bas. Süre ve oyun iki telefonda da durur, tahta bulanıklaşır. İkinizden biri Devam et'e basınca sürer.</p><h3>Ara vermek</h3><p>Sol üstteki oka bas. Süre durur, vaka yarım kalan dosyalarda sizi bekler. Birden çok vakayı yarım bırakabilirsiniz. Listeden silmek için satırı sola kaydır.</p><h3>Ayrı ayrı oynarken</h3><div class="renk"><span><i class="m">A</i>${esc(name("m"))} öneriyor</span><span><i class="e">A</i>${esc(name("e"))} öneriyor</span><span><i class="t">A</i>Ortak karar, doğru yer</span><span><i class="t y">A</i>Ortak karar, yanlış yer</span></div><p>Biriniz öneri yapar, öbürü aynı kişiyi aynı kareye koyarsa kesinleşir. Biriniz vazgeçerse yeniden öneriye döner. Katili de birlikte seçersiniz.</p>${ka}`;
  }
  if (S.sheet === "ipucu") {
    const l = kisiler_().filter((p) => !tam(p)); if (!l.includes(S.ipk)) S.ipk = null;
    return `<h2>Kimin yerini görmek istiyorsun?</h2><p>Seçtiğin kişi doğru karesine yerleşir ve orada kalır.</p>
    <div class="sup">${l.map((p) => `<button data-act="ipsec" data-id="${p}" class="${S.ipk === p ? "sc" : ""}" aria-pressed="${S.ipk === p}"><span class="yz">${kisiAv(p, 56)}</span>${v.kisi[p].ad}</button>`).join("")}</div><button class="btn" data-act="ipucu" ${S.ipk == null ? "disabled" : ""}>${S.ipk == null ? "Bir kişi seç" : "İpucu al"}</button>${ka}`;
  }
  if (S.sheet === "silsec") return secHTML() + ka;
  if (S.sheet === "kapsam") return `<h2>Kimin eklediği kalksın?</h2><div class="rad" role="radiogroup">${[[0, "Yalnızca benimkiler"], [1, "Herkesinki", `${esc(name(other(S.me)))} ne eklediyse o da kalkar`]].map(([h, t, a]) => `<button role="radio" aria-checked="${herkes() === !!h}" data-act="kapsam" data-h="${h}"><i></i><span>${t}${a ? `<small>${a}</small>` : ""}</span></button>`).join("")}</div><p class="mut small">Bu vaka boyunca geçerlidir. Yeni vakada yeniden "Yalnızca benimkiler" olur.</p>${ka}`;
  if (S.sheet === "cik") return `<h2>Ana ekrana dön</h2><p>Vaka yarım kalan dosyalara kaydedilir, süre durur. İkiniz de ana ekrana dönersiniz, sonra "Devam et" ile kaldığınız yerden sürdürürsünüz.</p><button class="btn" data-act="ara">Kaydet ve ana ekrana dön</button><button class="btn ghost" data-act="kapat">Oyunda kal</button>`;
  if (S.sheet === "cekil") return `<h2>Çözümü göster</h2><p>Dosya ikiniz için de kapanır ve çözülemedi olarak kaydedilir.</p><button class="btn" data-act="pes">Çözümü göster</button>${ka}`;
  if (S.sheet === "sucla") {
    const op = other(S.me), ben = S.r.tek ? null : S.r.suc?.[S.me], ob = S.r.tek ? null : S.r.suc?.[op];
    return `<h2>Katil kim?</h2><p>${ben != null ? `Seçimin ${v.kisi[ben].ad}. ${ob != null ? `${esc(name(op))} ${v.kisi[ob].ad} diyor, aynı kişide anlaşmalısınız.` : `${esc(name(op))} da aynı kişiyi seçince açıklanacak.`}` : `${in_(v.kisi[v.V].ad)} odasında onunla baş başa kalan kişiyi seç.${S.r.tek ? "" : " İkiniz aynı kişiyi seçince açıklanır."}`}</p>
    <div class="sup">${v.kisi.slice(0, v.V).map((k, p) => `<button data-act="suc" data-id="${p}"><span class="yz ${ben === p ? S.me : ""} ${ob === p ? op : ""}">${kisiAv(p, 56)}</span>${k.ad}</button>`).join("")}</div>${ka}`;
  }
  return "";
}
function sheet(s) {
  const ayni = S.sheet === s; S.sheet = s; const e = $("#sheet"); if (s && ayni && e) { $(".pan", e).innerHTML = sheetHTML(); return; }
  e?.remove(); if (!s) return;
  const d = document.createElement("div"); d.id = "sheet"; d.innerHTML = `<div class="ark" data-act="kapat"></div><div class="pan" role="dialog" aria-modal="true">${sheetHTML()}</div>`; document.body.appendChild(d);
}
function viewProfile() {
  if (!S.draft) S.draft = { name: name(S.me), av: avOf(S.me) };
  const d = S.draft, a = d.av, tab = EDITOR_TABS.find((t) => t.id === S.avTab) || EDITOR_TABS[0];
  const swatches = (f, none) => `<div class="opts-row">${none ? `<button class="sty none ${!Number.isInteger(a[f]) ? "on" : ""}" data-act="av" data-f="${f}" data-v="-1" data-n="1"><span>${none}</span></button>` : ""}${AV[f].map((c, i) => `<button class="sw ${a[f] === i ? "on" : ""}" style="background:${c}" data-act="av" data-f="${f}" data-v="${i}" data-n="1"></button>`).join("")}</div>`;
  const styles = (f) => `<div class="opts-row">${AV[f].map((v) => `<button class="sty ${a[f] === v ? "on" : ""}" data-act="av" data-f="${f}" data-v="${v}">${avatarSVG({ ...a, [f]: v }, 54)}<span>${AV_LBL[v]}</span></button>`).join("")}</div>`;
  return `<button class="geri" data-act="page" data-p="oyun">‹ Oyuna dön</button>
  <div class="prof-head"><span class="av">${avatarSVG(a, 112)}</span><div class="avtabs">${EDITOR_TABS.map((t) => `<button class="${t.id === tab.id ? "on" : ""}" data-act="avtab" data-t="${t.id}">${t.label}</button>`).join("")}</div></div>
  <div class="card prof">${tab.id === "yuz" ? `<label class="field" style="margin-top:0"><span>Kullanıcı adı</span><input id="nm" maxlength="20" value="${esc(d.name)}"></label>` : ""}
  ${tab.sections.map(([t, f, kind, none]) => `<div class="sec"><h3>${t}</h3>${kind === "color" ? swatches(f, none) : styles(f)}</div>`).join("")}
  <button class="btn" style="margin-top:18px" data-act="save">Kaydet</button><p class="mut small" id="saved" style="min-height:18px"></p></div>`;
}


/* ===== Bildirim ===== */
function toast(t, ms = 1900) {
  const fx = $("#fx"); $$(".toast", fx).forEach((x) => x.remove());
  const d = document.createElement("div"); d.className = "toast"; d.textContent = t; d.style.animationDuration = ms + "ms";
  fx.appendChild(d); setTimeout(() => d.remove(), ms);
}
let connEl = null;
function setConn(ok) {
  if (ok) { connEl?.remove(); connEl = null; return; }
  if (!connEl) { connEl = document.createElement("div"); connEl.className = "conn"; connEl.textContent = "Bağlantı yok — tekrar bağlanıyor…"; document.body.appendChild(connEl); }
}

/* ===== Çizim ===== */
let last = "", sonEl = "";
function render(force = false) {
  const app = $("#app"); let html, cls = "", el;
  if (S.editNames || (S.usersLoaded && !namesSet())) { el = "isim"; if (!force && last === el) return; html = viewNames(); }
  else if (!S.me) { el = "sec"; html = viewSelect(); }
  else if (S.page === "profil") { el = "profil"; if (!force && last === el) return; html = viewProfile(); }
  else if (S.page === "ozel" && S.oz) { el = "ozel"; if (!force && last === el) return; html = viewOzel(); }
  else {
    if (!S.loaded || !S.oynanan) return;
    if (!S.v) { el = "bos"; html = viewBos(); }
    else if (!S.r?.bas) { el = "kapak"; html = viewKapak(); }
    else if (bitti()) { el = "son"; html = viewSon(); }
    else if (S.r.dur) { el = "dur"; html = viewDur(); }
    else {
      el = "oyun"; cls = "oyun";
      if (!force && last === el) return tazele();
      html = viewOyun();
    }
  }
  const y = last === el ? scrollY : 0, ks = $("#kisiler")?.scrollTop || 0, ac = $("details")?.open;
  if (html !== sonEl || last !== el) { app.className = cls; app.innerHTML = html; }
  sonEl = html; last = el; scrollTo(0, y);
  if ($("#kisiler")) $("#kisiler").scrollTop = ks; if (ac && $("details")) $("details").open = true;
}
function tazele() {   // sayfayı baştan çizmeden tahtayı, kişi listesini ve üst satırı günceller
  const iz = $("#iz"); if (!iz || !S.r) return;
  const yaz = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  const k = $("#kisiler"), y = k.scrollTop, son = $(".cekil", k);
  yaz(iz, hucreler()); yaz($("#satir"), satir()); yaz($("#sucla"), sucla());
  const kh = kisiler(); if (k._h !== kh) { k._h = kh; $$(".ks", k).forEach((x) => x.remove()); son.insertAdjacentHTML("beforebegin", kh); k.scrollTop = y; }
  $$("#modlar button").forEach((b) => b.classList.toggle("on", b.dataset.m === S.mod));
  const sb = $("#silbtn"); if (sb) { yaz(sb, silBtn()); sb.classList.toggle("on", S.mod === "sil"); sb.setAttribute("aria-pressed", S.mod === "sil"); }
  if (S.sheet === "ipucu") { if (hepsi()) sheet(null); else if ($("#sheet .pan")?._h !== (S.ipH = sheetHTML())) { sheet("ipucu"); $("#sheet .pan")._h = S.ipH; } }
  if (S.sheet === "silsec") { if (silinecek(S.silKare).l) sheet("silsec"); else sheet(null); }   // öbür telefonda değiştiyse
  if (S.sheet === "sucla") { if (hepsi()) sheet("sucla"); else sheet(null); }
}

/* ===== Oyun ===== */
const oynuyor = () => S.me && S.loaded && S.v && S.page === "oyun" && last === "oyun" && !S.sheet && S.r?.bas && !S.r.dur && !bitti();
let sur = null;            // "Ele" sürüklemesi: { ekle, d }
/* p kişisini q karesine koyar; zaten oradaysa önerimi geri çeker. */
function koy(p, q) {
  const v = S.v;
  if (kilitli(p)) return toast("İpucuyla yerleşti, yeri kesin");
  const ks = karede(q).k; if (ks != null && ks !== p && kilitli(ks)) return toast("Bu kare ipucuyla doldu");
  if (tam(p) || (ks != null && tam(ks))) { S.sec = S.kare = null; tazele(); return toast(YESIL); }
  const ot = oto(q), geriCek = (S.r.tek ? IDS : [S.me]).every((id) => oneri(id, p) === q);
  if (ot != null && ot !== p && !geriCek) { S.sec = S.kare = null; tazele(); return toast(`Burada olamaz, ${v.kisi[ot].ad} aynı satırda ya da sütunda`, 2600); }
  const d = {}, kim = S.r.tek ? IDS : [S.me], cek = kim.every((id) => oneri(id, p) === q);
  for (const id of kim) { for (const x of kisiler_()) if (x !== p && oneri(id, x) === q) d[`o/${id}/k${x}`] = null; d[`o/${id}/k${p}`] = cek ? null : q; }
  Object.assign(d, carpSil(q, kim));
  S.sec = S.kare = null; hamle(d);
  if (!cek && kesin(p) != null) toast(tam(p) ? `Doğru! ${v.kisi[p].ad} burada` : `Yanlış, ${v.kisi[p].ad} burada değil`, 2200);
}
const silSor = (q) => { S.silKare = q; S.sec = S.kare = null; tazele(); sheet("silsec"); };
function dokun(q) {
  const v = S.v;
  if (S.mod === "sil") { const k = silinecek(q); if (k.l) return silSor(q); return k.d ? hamle(k.d) : toast(k.neden, k.neden.length > 45 ? 3200 : 1900); }
  if (!acik(v.P, q)) return toast(`${ESYA[v.P.esya[q]].ad} var, buraya kişi konmaz`);
  if (S.mod === "yer") { if (S.sec != null) return koy(S.sec, q); S.kare = S.kare === q ? null : q; return tazele(); }
  if (S.sec == null) return toast("Önce aşağıdan bir kişi seç");
  if (konmus(S.sec)) return toast(`${v.kisi[S.sec].ad} zaten yerleşti`);
  if (oto(q) != null || karede(q).k != null) return toast("Burada olamaz, bu satır ya da sütun dolu");
  if (IDS.some((id) => karede(q)[id] != null)) return toast("Bu karede öneri var");
  if (!S.r.tek && carpan(q).includes(other(S.me))) return toast(`Burada ${in_(name(other(S.me)))} çarpısı var, not alınamaz`, 2400);
  const kim = S.r.tek ? IDS : [S.me], var_ = kim.filter((id) => notVar(id, q, S.sec)), d = {};
  if (var_.length && !carpim(q)) for (const id of var_) d[`not/${id}/q${q}/k${S.sec}`] = null; else d[`not/${S.me}/q${q}/k${S.sec}`] = 1;
  Object.assign(d, carpSil(q, kim));                     // çarpılı kareye not düşülürse çarpı kalkar
  hamle(d);
}
const kareBul = (ev) => { const e = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.("#iz [data-q]"); return e ? Number(e.dataset.q) : null; };
function ele(q) {
  if (q == null || !acik(S.v.P, q) || Object.values(karede(q)).some((x) => x != null) || oto(q) != null) return;   // dolu, önerili ya da otomatik çarpılı kareye dokunma
  if (sur.gec.has(q) || carpim(q) === sur.ekle) return; sur.gec.add(q);
  const kim = S.r.tek ? IDS : [S.me], kalan = carpan(q).filter((id) => id !== "?" && !kim.includes(id)), son = sur.ekle ? IDS.filter((id) => id === S.me || kalan.includes(id)) : kalan;
  Object.assign(sur.d, sur.ekle ? { [`carp/${S.me}/q${q}`]: 1 } : carpSil(q, kim)); $(`#iz [data-q="${q}"]`).innerHTML = son.length ? carpi(q, son) : "";
}
/* Kısa dokunuş parmak kalkınca işlenir; yarım saniye basılı tutmak kareyi iki ekranda da yakıp söndürür. */
let basK = null;             // { q, id, x, y, t }
const ciz = (q) => { if (oto(q) != null && acik(S.v.P, q)) toast("Bu kare zaten otomatik çarpılı"); sur = { ekle: !carpim(q), d: {}, gec: new Set() }; ele(q); };
document.addEventListener("pointerdown", (ev) => {
  if (basK) { clearTimeout(basK.t); basK = null; }
  if (sur || !oynuyor() || !ev.target.closest("#iz")) return;
  const q = kareBul(ev); if (q == null) return; ev.preventDefault();
  basK = { q, id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: setTimeout(() => { basK = null; if (oynuyor()) isaretle(q); }, 480) };
});
document.addEventListener("pointermove", (ev) => {
  if (sur) return ele(kareBul(ev));
  if (!basK || ev.pointerId !== basK.id || Math.hypot(ev.clientX - basK.x, ev.clientY - basK.y) < 10) return;
  const { q, t } = basK, y = kareBul(ev);
  if (S.mod === "x") { clearTimeout(t); basK = null; ciz(q); ele(y); }                 // çarpı sürüklemesi
  else if (y !== q) { clearTimeout(t); basK = null; }                                  // parmak başka kareye kaydı: vazgeç
});
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, (ev) => {
  if (basK) { const { q, t: z } = basK; clearTimeout(z); basK = null; if (ev.type === "pointerup" && oynuyor()) { if (S.mod === "x") ciz(q); else dokun(q); } }
  if (!sur) return; const d = sur.d; sur = null; $("#iz") && ($("#iz")._h = null); if (Object.keys(d).length) hamle(d); else tazele();
});
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest?.("#iz")) ev.preventDefault(); });
/* Kare işaretleme */
let sonIsaret = 0;
function yak(q, id) {
  const th = $("#iz")?.parentElement; if (!th || last !== "oyun") return; const N = S.v.N, W = N * 100 + 20;
  $$(`.isa.${id}`, th).forEach((x) => x.remove());
  const d = document.createElement("div"); d.className = `isa ${id}`; d.style.cssText = `left:${((q % N) * 100 + 10) / W * 100}%;top:${(((q / N) | 0) * 100 + 10) / W * 100}%;width:${10000 / W}%;height:${10000 / W}%`;
  th.appendChild(d); setTimeout(() => d.remove(), 3200);
}
function isaretle(q) { const ts = now(); sonIsaret = ts; yak(q, S.me); db.set("katil/isaret", { q, f: S.me, id: S.id, ts }).catch(hata); }
function onIsaret(v) { if (!v || v.ts === sonIsaret || v.id !== S.id || now() - v.ts > 8000 || !IDS.includes(v.f)) return; sonIsaret = v.ts; yak(v.q, v.f); }

const hata = () => toast("Kaydedilemedi, tekrar dene", 3000);
async function basla() {
  if (S.busy) return; S.busy = true;
  try { const t = now(), tek = S.tek; await db.tx(yol("bas"), (c) => c || t); if (!S.r?.o && S.r?.tek == null) await db.set(yol("tek"), tek); S.geri = []; if (!S.r?.oz) await db.set(`katil/oynanan/${S.id}`, t); }
  catch { hata(); }
  S.busy = false;
}
async function yeni() {
  if (S.busy) return; S.busy = true;
  try {
    const sonlar = [S.id, ...kapanan().map(([id]) => id)].filter(Boolean), id = yeniNumara(S.sev, { ...S.oynanan, ...S.yarim, ...(S.id ? { [S.id]: 1 } : {}) }, sonlar);
    await db.tx(yol(), (c) => (c?.id && !c.bit && !c.pes ? undefined : { id }));       // öbür telefon az önce yeni vaka getirdiyse o kalır
    scrollTo(0, 0);
  } catch { hata(); }
  S.busy = false;
}
/* Sol üstteki ok: oyundayken sorar, açılmamış ya da kapanmış dosyada doğrudan ana ekrana döner */
const don = () => (S.r?.dur && !bitti() ? ara() : S.r?.bas && !bitti() ? sheet("cik") : db.remove(yol()).catch(hata));
const durdur = () => { if (oynuyor()) db.tx(yol(), (c) => (c?.id === S.id && c.bas && !c.bit && !c.pes && !c.dur ? { ...c, dur: now(), durk: S.me } : undefined)).catch(hata); };
const surdur = () => db.tx(yol(), (c) => (c?.id === S.id && c.dur ? { ...c, bas: c.bas + Math.max(0, now() - c.dur), dur: null, durk: null } : undefined)).catch(hata);
/* Açık vakayı yarım kalanlara taşır; tek yazmada olduğu için veri arada kaybolmaz */
async function ara() {
  if (S.busy || !S.r?.bas || bitti()) return; S.busy = true;
  try { await db.update("katil", { [`yarim/${S.id}`]: { ...S.r, ara: S.r.ara || S.r.dur || now(), dur: null, durk: null }, vaka: null }); } catch { hata(); }
  S.busy = false;
}
async function devam(id) {
  if (S.busy) return; S.busy = true;
  const r = S.yarim?.[id], t = now(), yeni = r?.bas ? { ...r, id, bas: r.bas + Math.max(0, t - (r.ara || t)), ara: null } : { id, bas: t, tek: S.tek };   // ara süresi sayılmaz
  try {
    const s = await db.tx(yol(), (c) => (c?.id && !c.bit && !c.pes ? undefined : yeni));
    if (s?.committed !== false) { await db.update("katil", { [`yarim/${id}`]: null, ...(S.gecmis?.[id]?.yarim ? { [`dosya/${id}`]: null } : {}) }); scrollTo(0, 0); }
  } catch { hata(); }
  S.busy = false;
}
/* ===== Özel vakalar ===== */
/* Geçerli denemeyi arka planda bulur; tarayıcı desteklemezse aynı işi burada yapar */
function uret(id, oz) {
  return new Promise((ok) => {
    const burada = () => setTimeout(() => ok(ozelVaka(id, oz).deneme), 60);
    try { const w = new Worker("./isci.js?v=20", { type: "module" }); w.onmessage = (e) => { w.terminate(); e.data.d != null ? ok(e.data.d) : burada(); }; w.onerror = () => { w.terminate(); burada(); }; w.postMessage({ id, oz }); } catch { burada(); }
  });
}
const icerik = ({ ad, mekan, giris, odalar, kisiler, kurban }) => ({ ad, ...(mekan ? { mekan } : {}), ...(giris ? { giris } : {}), ...(odalar?.length ? { odalar } : {}), ...(kisiler?.length ? { kisiler } : {}), ...(kurban ? { kurban } : {}) });
const kod = () => Math.random().toString(36).slice(2, 8).padEnd(6, "x");
/* Sıradaki bulmacayı önceden hazırlar ki "Oyna" beklemesin */
async function hazirla(sid, o) {
  const id = `${o.N}-o${kod()}`, d = await uret(id, icerik(o));
  if (S.sablon?.[sid]?.ts === o.ts && !S.sablon[sid].hazir) db.set(`katil/sablon/${sid}/hazir`, { id, d }).catch(() => {});
}
async function ozOyna(sid) {
  const o = S.sablon?.[sid]; if (!o || S.hazirlik || S.busy) return;
  S.hazirlik = sid; render(true);
  try {
    let h = o.hazir; if (!h?.id || S.gecmis?.[h.id] || S.yarim?.[h.id]) { const id = `${o.N}-o${kod()}`; h = { id, d: await uret(id, icerik(o)) }; }
    const s = await db.tx(yol(), (c) => (c?.id && !c.bit && !c.pes ? undefined : { id: h.id, d: h.d, oz: icerik(o) }));
    if (s?.committed !== false) { scrollTo(0, 0); await db.remove(`katil/sablon/${sid}/hazir`); hazirla(sid, o); }
  } catch { hata(); }
  S.hazirlik = null; render(true);
}
function ozAc(sid) {
  const o = sid ? S.sablon?.[sid] : null, b = bosOz();
  S.oz = o ? { ...b, sid, ad: o.ad || "", mekan: o.mekan || "", giris: o.giris || "", N: o.N, odalar: [...(o.odalar || [])], kisiler: (o.kisiler || []).map((x) => ({ ...x })), kurban: o.kurban ? { ...o.kurban } : b.kurban } : b;
  S.page = "ozel"; render(true); scrollTo(0, 0);
}
async function ozKaydet() {
  const o = S.oz, er = (t) => { $("#ozerr").textContent = t; }, ks = o.kisiler.slice(0, o.N - 3).map((k) => ({ ad: temiz(k.ad, 20), t: k.t })).filter((k) => k.ad), kr = { ad: temiz(o.kurban.ad, 20), t: o.kurban.t };
  const od = o.odalar.slice(0, ODA_SAYISI[o.N]).map((x) => temiz(x, 18)).filter(Boolean), kc = (x) => x.toLocaleLowerCase("tr"), cift = (l) => l.find((x, i) => l.findIndex((y) => kc(y) === kc(x)) !== i);
  if (!temiz(o.ad, 30)) return er("Vakaya bir ad verin");
  const c = cift([...IDS.map((id) => temiz(name(id), 20)), ...ks.map((k) => k.ad), ...(kr.ad ? [kr.ad] : [])]); if (c) return er(`${c} iki kez yazılmış. Herkesin adı farklı olmalı, ikiniz zaten listedesiniz`);
  const c2 = cift(od); if (c2) return er(`${c2} iki kez yazılmış. Odaların adı farklı olmalı`);
  const sid = o.sid || kod(), y = { ...icerik({ ad: temiz(o.ad, 30), mekan: temiz(o.mekan), giris: temiz(o.giris, 160), odalar: od, kisiler: ks, kurban: kr.ad ? kr : null }), N: o.N, ts: now() };
  try { await db.set(`katil/sablon/${sid}`, y); S.page = "oyun"; S.oz = null; render(true); scrollTo(0, 0); toast("Özel vaka kaydedildi, ikiniz de görüyorsunuz", 2600); hazirla(sid, y); } catch { er("Kaydedilemedi, tekrar deneyin"); }
}
/* Kelime Köprüsü'ndeki gibi: satırı sola kaydırınca sağdan "Sil" çıkar */
const SIL_W = 84;
let kayan = null, acikKay = null;
function kaydir(el, x, anim) {
  const g = $(".ge", el); if (!g) return; g.style.transition = anim ? "transform .22s ease-out" : "none"; g.style.transform = x ? `translateX(${x}px)` : "";
  if (x) el.classList.add("ac"); else setTimeout(() => { if (!g.style.transform) el.classList.remove("ac"); }, 230);
}
let kaydi = 0;                                                     // kaydırma biterken parmağın altındaki düğme çalışmasın
document.addEventListener("pointerdown", (ev) => {
  const el = ev.target.closest(".kay");
  if (acikKay && acikKay !== el) { kaydir(acikKay, 0, true); acikKay = null; }
  kayan = el && ev.target.closest(".ge") ? { el, id: ev.pointerId, x: ev.clientX, y: ev.clientY, bas: acikKay === el ? -SIL_W : 0, yon: 0, son: 0 } : null;
});
document.addEventListener("pointermove", (ev) => {
  if (!kayan || ev.pointerId !== kayan.id) return;
  const dx = ev.clientX - kayan.x, dy = ev.clientY - kayan.y;
  if (!kayan.yon) { if (Math.hypot(dx, dy) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { kayan = null; return; } kayan.yon = 1; }
  const x = kayan.bas + dx; kayan.son = x > 0 ? 0 : x < -SIL_W ? -SIL_W + (x + SIL_W) * 0.25 : x;
  kaydir(kayan.el, kayan.son, false);
});
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, (ev) => {
  if (!kayan || ev.pointerId !== kayan.id) return;
  const { el, bas, yon, son } = kayan; kayan = null;
  const ac = yon ? son < (bas ? -SIL_W * 0.7 : -SIL_W * 0.4) : false;
  if (yon || bas) { kaydir(el, ac ? -SIL_W : 0, true); kaydi = Date.now(); }
  acikKay = ac ? el : null;
});
async function dosyaSil(id, el) {
  acikKay = null; el.style.height = el.offsetHeight + "px"; void el.offsetHeight; el.classList.add("gidiyor"); el.style.height = "0";
  await new Promise((r) => setTimeout(r, 220));
  const k = S.gecmis?.[id], N = id[0], rk = k?.ms && !k.pes && k.ms === enIyi(N) ? { [`rekor/${N}`]: { ms: k.ms, ts: k.ts } } : {};   // rekor dosyayla birlikte silinmesin
  try { await db.update("katil", { [`yarim/${id}`]: null, [`dosya/${id}`]: null, ...rk }); } catch { hata(); }
  render(true);
}
const artir = (k) => db.tx(yol(k), (c) => (c || 0) + 1);
async function ipucu() {
  const v = S.v, p = S.ipk; if (S.busy || S.r?.dur || p == null || tam(p)) return;
  S.busy = true;
  try {
    const q = v.coz[p], d = { [`kilit/k${p}`]: 1, ...carpSil(q, IDS) };
    for (const id of IDS) { for (const x of kisiler_()) if (x !== p && oneri(id, x) === q) d[`o/${id}/k${x}`] = null; d[`o/${id}/k${p}`] = q; }
    S.ipk = null; sheet(null); S.sec = S.kare = null; S.geri = []; await db.update(yol(), d); await artir("ipc"); toast(`${v.kisi[p].ad} yerine yerleşti`, 2600);
  } catch { hata(); }
  S.busy = false;
}
const dosyaAd = () => (S.r?.oz ? { ad: S.v.baslik } : {});
async function suc(p) {
  if (S.busy || S.r?.dur) return; const v = S.v;
  if (cakisan().size) { sheet(null); return toast("Aynı satırda ya da sütunda iki kişi var", 2600); }
  S.busy = true;
  try {
    let son = null;                                    // ikinci seçen telefon sonucu değerlendirir
    await db.tx(yol("suc"), (c) => (son = S.r.tek ? { m: p, e: p } : { ...(c || {}), [S.me]: p }));
    if (son.m !== son.e || son.m == null) { S.busy = false; return tazele(); }
    if (p === v.katil && hepsi() && v.coz.every((q, x) => kesin(x) === q)) {
      const t = now(), ms = t - S.r.bas, eski = enIyi(v.N), rek = eski && ms < eski;            // o seviyedeki ilk çözüm rekor sayılmaz, yalnızca kaydedilir
      await db.update("katil", { [`dosya/${S.id}`]: { ts: t, ms, yan: S.r.yan || 0, ipc: S.r.ipc || 0, ...(rek ? { rek: 1 } : {}), ...dosyaAd() }, ...(!eski || rek ? { [`rekor/${v.N}`]: { ms, ts: t } } : {}), ...(rek ? { "vaka/rek": eski } : {}), "vaka/bit": t });
    } else { await db.remove(yol("suc")); await artir("yan"); }
  } catch { hata(); }
  S.busy = false;
}
async function pes() {
  if (S.busy || bitti()) return; S.busy = true;
  try { const t = now(); await db.set(`katil/dosya/${S.id}`, { ts: t, pes: 1, ...dosyaAd() }); await db.set(yol("pes"), t); } catch { hata(); }
  S.busy = false;
}
/* Oyun verisi geldiğinde: iki telefonda da aynı anda kutlama ya da "olmadı" uyarısı */
function onOyun(v) {
  if (v && !v.id) v = null;
  const yeniMi = (v?.id || null) !== S.id, once = S.loaded && !yeniMi ? S.r : undefined; S.r = v; S.loaded = true;
  if (yeniMi) { vakaAc(v?.id || null, v); if (v?.bas && S.me) notTasi(); }
  if (v?.ara && v.bas && !v.bit && !v.pes) return ara();                       // önceki sürümde ara verilmiş dosya: yarım kalanlara taşı
  if (v?.dur && !once?.dur) { if (basK) clearTimeout(basK.t); basK = sur = null; S.sec = S.kare = null; if (S.sheet !== "nasil") sheet(null); }   // öbür telefon durdurduysa yarım hamle ve açık pencere düşer
  if (!S.usersLoaded) return;
  if (once !== undefined && !once?.bit && v?.bit) { sheet(null); setTimeout(() => (S.v.kisi[S.v.katil].oy ? ["🚨", "🚓", "😱"] : v.rek ? ["🏆", "🎉", "👏"] : ["🔍", "⚖️", "👏"]).forEach((e) => floatEmoji(e))); }
  if (once !== undefined && !once?.pes && v?.pes) sheet(null);
  if (once?.bas && (v?.yan || 0) > (once.yan || 0)) {
    sheet(null); const f = document.createElement("div"); f.className = "kirmizi"; $("#fx").appendChild(f); setTimeout(() => f.remove(), 700);
    toast("Olmadı, katil o değil", 3200);
  }
  const vardi = last; if (sur) return; render(yeniMi); if (vardi !== last || yeniMi) scrollTo(0, 0); runBot();
}
function runBot() {   // test: önerilerimi onaylar, arada kendi de önerir
  if (!TEST || !S.bot || !S.me || S.botT || !S.r?.bas || S.r.dur || bitti() || S.r.tek) return;
  S.botT = setTimeout(() => {
    S.botT = null; if (!S.r?.bas || S.r.dur || bitti()) return; const op = other(S.me), v = S.v;
    const botKoy = (p, q) => { const d = { [`o/${op}/k${p}`]: q }; for (const x of kisiler_()) if (x !== p && oneri(op, x) === q) d[`o/${op}/k${x}`] = null; db.update(yol(), d); };   // bir karede tek öneri
    const p = kisiler_().find((p) => oneri(S.me, p) != null && kesin(p) == null), y = v.sira.find((p) => oneri(op, p) == null && karede(v.coz[p]).k == null);
    if (hepsi()) { if (S.r.suc?.[S.me] != null) return; if (S.r.suc?.[op] == null) db.set(yol("suc/" + op), v.katil); }
    else if (p != null) botKoy(p, oneri(S.me, p));
    else if (y != null && !kisiler_().some((p) => oneri(op, p) != null && kesin(p) == null)) botKoy(y, v.coz[y]);
  }, 2000);
}

/* ===== Emojiler ===== */
function sendReact(e) {
  floatEmoji(e);   // panel açık kalır, yalnızca 😊 düğmesi kapatır
  db.push(`katil/tepki/${S.day}`, { f: S.me, em: e, ts: now() }).catch(() => toast("Emoji gönderilemedi"));
}
function floatEmoji(e, from) {
  const fx = $("#fx");
  for (let k = 0; k < (from ? 5 : 3); k++) {
    const d = document.createElement("div"); d.className = "fly"; d.textContent = e;
    d.style.left = 10 + Math.random() * 80 + "%"; d.style.animationDelay = k * 0.15 + "s"; fx.appendChild(d); setTimeout(() => d.remove(), 3400);
  }
  if (from) toast(`${from}: ${e}`, 2600);
}
function onReact(r) {
  r = r || {};
  if (!S.seenReact) { S.seenReact = new Set(Object.keys(r)); return; }
  for (const [k, v] of Object.entries(r)) { if (S.seenReact.has(k)) continue; S.seenReact.add(k); if (S.me && v && v.f === other(S.me) && REACTS.includes(v.em)) floatEmoji(v.em, name(v.f)); }
}

/* ===== Etkileşim ===== */
/* Kaldır'a basılı tutmak kapsam seçimini açar; parmak kalkınca gelen dokunuş yok sayılır */
let basT = null, basildi = false;
document.addEventListener("pointerdown", (ev) => {
  clearTimeout(basT); basildi = false;
  if (ev.button || !ev.target.closest?.("#silbtn") || !oynuyor() || S.r.tek) return;
  basT = setTimeout(() => { basildi = true; sheet("kapsam"); }, 500);
});
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, () => clearTimeout(basT));
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest?.("#silbtn")) ev.preventDefault(); });
document.addEventListener("click", (ev) => { if (basildi) { basildi = false; ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-act]"); if (!b || b.tagName === "FORM") return;
  switch (b.dataset.act) {
    case "pick": S.me = b.dataset.id; store.setItem(ME_KEY, S.me); S.draft = null; if (S.r?.bas) notTasi(); render(true); break;
    case "tray": S.tray = !S.tray; $(".emo")?.classList.toggle("open", S.tray); b.setAttribute("aria-expanded", S.tray); break;
    case "react": sendReact(b.dataset.e); break;
    case "page": S.page = b.dataset.p; S.draft = null; render(true); scrollTo(0, 0); break;
    case "sheet": if (b.dataset.s === "ipucu") { if (hepsi()) { toast("Herkes doğru yerde, katili açıkla"); break; } S.ipk = S.sec != null && !tam(S.sec) ? S.sec : null; } sheet(b.dataset.s); break;
    case "durdur": durdur(); break;
    case "surdur": surdur(); break;
    case "ipsec": S.ipk = Number(b.dataset.id); sheet("ipucu"); break;
    case "kapat": sheet(null); if (b.closest("#sheet")) try { localStorage.setItem("katil-kural", "1"); } catch {} break;
    case "basla": { let g; try { g = localStorage.getItem("katil-kural"); localStorage.setItem("katil-kural", "1"); } catch { g = 1; } if (!g) sheet("nasil"); else basla(); break; }   // ilk seferde önce kurallar
    case "mod": S.mod = b.dataset.m; S.kare = null; if (S.mod !== "not") S.sec = null; tazele(); break;
    case "sil": S.mod = S.mod === "sil" ? "yer" : "sil"; S.sec = S.kare = null; tazele(); break;
    case "kapsam": S.herkes = b.dataset.h === "1" ? S.id : null; try { S.herkes ? store.setItem(HERKES_KEY, S.id) : store.removeItem(HERKES_KEY); } catch {} S.mod = "sil"; S.sec = S.kare = null; sheet(null); tazele(); break;
    case "kisi": { if (!oynuyor()) break; const p = Number(b.dataset.id); if (S.mod === "yer" && S.kare != null) { koy(p, S.kare); break; } if (S.mod === "x" || S.mod === "sil") S.mod = "yer"; S.sec = S.sec === p ? null : p; tazele(); break; }
    case "onayla": { const p = karede(S.kare)[other(S.me)]; if (p != null) koy(p, S.kare); break; }
    case "silsec": {   // pencere açıkken kare değişmiş olabilir: yalnızca hâlâ duranlar silinir
      const l = (silinecek(S.silKare).l || []).flatMap((x) => x.y), y = b.dataset.y ? b.dataset.y.split(" ").filter((k) => l.includes(k)) : l; sheet(null); if (y.length) hamle(Object.fromEntries(y.map((k) => [k, null]))); break; }
    case "kaldir": { if (S.kare != null && silinecek(S.kare).l) { silSor(S.kare); break; } const k = kalkacak(); S.sec = S.kare = null; if (k) { hamle(k.d); toast(`${k.ad} kaldırıldı`); } else tazele(); break; }
    case "geri": { const o = S.geri.pop(); S.sec = S.kare = null; if (!o) { toast("Geri alınacak hamle yok"); tazele(); break; } 
      const ki = (k) => /^o\//.test(k) ? Number(k.split("/k")[1]) : null;
      if (Object.keys(o).some((k) => ki(k) != null && tam(ki(k)))) { toast(YESIL); tazele(); break; }      // yeşil kare geri alarak da kalkmaz
      for (const k in o) if (ki(k) != null && o[k] != null && tamlar().some((p) => S.v.coz[p] === o[k])) delete o[k];
      uygula(o); break; }
    case "tek": db.set("katil/tek", b.dataset.t === "1").catch(hata); break;
    case "don": don(); break;
    case "ara": ara(); break;
    case "devam": if (Date.now() - kaydi > 350) devam(b.dataset.id); break;
    case "dosyasil": dosyaSil(b.dataset.id, b.closest(".kay")); break;
    case "ozyeni": ozAc(null); break;
    case "ozduzen": if (Date.now() - kaydi > 350) ozAc(b.dataset.id); break;
    case "ozoyna": if (Date.now() - kaydi > 350) ozOyna(b.dataset.id); break;
    case "ozkapat": S.page = "oyun"; S.oz = null; render(true); scrollTo(0, 0); break;
    case "ozsev": S.oz.N = Number(b.dataset.n); { const y = scrollY; render(true); scrollTo(0, y); } break;
    case "oztip": { const i = Number(b.dataset.i), k = i < 0 ? S.oz.kurban : S.oz.kisiler[i], l = Object.keys(TIP); k.t = l[(l.indexOf(k.t) + 1) % l.length]; b.textContent = TIP[k.t][0]; b.setAttribute("aria-label", TIP[k.t][1] + ", değiştir"); break; }
    case "ozsil": { const el = b.closest(".kay"), id = b.dataset.id; acikKay = null; el.style.height = el.offsetHeight + "px"; void el.offsetHeight; el.classList.add("gidiyor"); el.style.height = "0"; await new Promise((r) => setTimeout(r, 220)); await db.remove(`katil/sablon/${id}`).catch(hata); render(true); break; }
    case "ipucu": ipucu(); break;
    case "suc": suc(Number(b.dataset.id)); break;
    case "pes": pes(); break;
    case "avtab": { const nm = $("#nm"); if (nm) S.draft.name = nm.value; S.avTab = b.dataset.t; render(true); break; }
    case "av": {
      const f = b.dataset.f, v = b.dataset.n ? Number(b.dataset.v) : b.dataset.v, nm = $("#nm"); if (nm) S.draft.name = nm.value;
      S.draft.av = { ...S.draft.av, [f]: v }; if (v === -1) delete S.draft.av[f];
      const rows = $$(".opts-row").map((r) => r.scrollLeft); render(true); $$(".opts-row").forEach((r, i) => (r.scrollLeft = rows[i] || 0)); break;
    }
    case "save": {
      const nmEl = $("#nm"), nm = ((nmEl ? nmEl.value : S.draft.name) || "").trim().slice(0, 20) || name(S.me); S.draft.name = nm;
      try { await db.update(`users/${S.me}`, { name: nm, av: { ...S.draft.av, v: 2 } }); const s = $("#saved"); if (s) s.textContent = "Kaydedildi, diğer oyunlarda da güncellendi"; }
      catch { toast("Kaydedilemedi, tekrar dene", 3000); }
      break;
    }
    case "bot": S.bot = !S.bot; render(true); runBot(); break;
    case "reset": if (!TEST) return; clearTimeout(S.botT); S.botT = null; await db.remove("katil"); break;
    case "sev": db.set("katil/sev", Number(b.dataset.n)).catch(hata); break;
    case "yeni": yeni(); break;
    case "birak": db.tx(yol(), (c) => (c && c.bas ? undefined : null)).catch(hata); break;
    case "cozdur": { if (!TEST || last !== "oyun") return; const d = {}; S.v.coz.forEach((q, p) => IDS.forEach((id) => (d[`o/${id}/k${p}`] = q))); hamle(d); break; }
    case "switch": store.removeItem(ME_KEY); S.me = null; S.page = "oyun"; render(true); break;
  }
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (ev.target.dataset.act === "roomform") {
    const c = ($("#roomin")?.value || "").trim();
    if (!validRoom(c)) { $("#roomerr").textContent = "En az 6 karakter; sadece harf, rakam, - ve _"; return; }
    localStorage.setItem(ROOM_KEY, c); location.hash = encodeURIComponent(c); location.reload(); return;
  }
  if (ev.target.dataset.act === "ozform") return ozKaydet();
  if (ev.target.dataset.act === "namesform") {
    const v = {}; for (const id of IDS) v[id] = ($("#nm-" + id)?.value || "").trim().slice(0, 20);
    if (!v.m || !v.e) { $("#nmerr").textContent = "İki ismi de yaz"; return; }
    if (v.m === v.e) { $("#nmerr").textContent = "İsimler farklı olmalı"; return; }
    await db.update("users", { "m/name": v.m, "e/name": v.e }); S.editNames = false; render(true);
  }
});
document.addEventListener("input", (ev) => {
  const o = S.oz, f = ev.target.dataset?.oz, i = Number(ev.target.dataset?.i), x = ev.target.value;
  if (o && f) { if (f === "kisi") (i < 0 ? o.kurban : o.kisiler[i]).ad = x; else if (f === "oda") o.odalar[i] = x; else o[f] = x; $("#ozerr").textContent = ""; return; }
  if (ev.target.id === "nm" && S.draft) S.draft.name = ev.target.value; });

/* ===== Başlangıç ===== */
/* İki oyuncuyu güncel adlarıyla şüphelilerin arasına koyar; ad değişince yeniden çağrılır */
function kisiKur() { S.v = S.ham ? kisilestir(S.ham, IDS.map((id) => ({ id, ad: name(id) })), S.r?.oz) : null; }
function vakaAc(id, r) {   // açık dosya değişti: vakayı numarasından kur
  S.id = id; S.ham = id ? (r?.oz ? ozelVaka(id, r.oz, r.d || 0) : vakaKur(id)) : null; kisiKur(); try { S.herkes = id && store.getItem(HERKES_KEY) === id ? id : null; } catch { S.herkes = null; } S.svg = S.v ? planSVG(S.v.P) : null;
  S.mod = "yer"; S.sec = S.kare = null; S.geri = []; sheet(null); sur = null;
}
function gunKur() {     // emojiler güne göre tutulur, eskiler silinir
  S.day = dayOf(now()); const day = S.day; S.unsubReact?.(); S.seenReact = null;
  S.unsubReact = db.on(`katil/tepki/${day}`, (v) => { if (day === S.day) onReact(v); });
}
function tick() {
  if (dayOf(now()) !== S.day) gunKur();
  const y = $("#sayac"); if (y && S.r?.bas) y.textContent = dk(gecen());
}
async function init() {
  const app = $("#app");
  if (!ROOM) { app.innerHTML = viewRoom(); return; }
  if (!LOCAL && !location.hash) history.replaceState(null, "", location.pathname + location.search + "#" + encodeURIComponent(ROOM));
  if (LOCAL) db = makeLocal();
  else { try { db = await makeFirebase(firebaseConfig); } catch { app.innerHTML = `<div class="card center" style="margin-top:20vh">Bağlanılamadı. İnterneti kontrol edip sayfayı yenile.</div>`; return; } }
  S.me = store.getItem(ME_KEY); if (!IDS.includes(S.me)) S.me = null;
  gunKur();
  db.on("users", (v) => { S.users = v || {}; S.usersLoaded = true; kisiKur(); render(); });
  db.on("katil/tek", (v) => { S.tek = !!v; if (S.usersLoaded) render(); });
  db.on("katil/sev", (v) => { S.sev = v || 0; if (S.usersLoaded) render(); });
  db.on("katil/oynanan", (v) => { S.oynanan = v || {}; if (S.usersLoaded) render(); });
  db.on("katil/vaka", onOyun);
  db.on("katil/yarim", (v) => { S.yarim = v || {}; if (S.usersLoaded) render(); });
  db.on("katil/sablon", (v) => { S.sablon = v || {}; if (S.usersLoaded) render(); });
  db.on("katil/rekor", (v) => { S.rekor = v || {}; if (S.usersLoaded) render(); });
  db.on("katil/isaret", onIsaret);
  db.on("katil/dosya", (v) => { S.gecmis = v || {}; if (S.usersLoaded) render(); });
  setInterval(tick, 500);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  try { const all = await db.get("katil/tepki"); for (const k of Object.keys(all || {})) if (k < S.day) db.remove(`katil/tepki/${k}`); } catch {}
}
init();

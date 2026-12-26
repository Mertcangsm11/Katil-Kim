// Katil Kim? — vaka üreticisi. Aynı numara her telefonda aynı vakayı üretir; her vakanın tek çözümü vardır.

import { HAVUZ } from "./havuz.js?v=2";

/* ===== Rastgelelik (tohumlu) ===== */
function tohum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function uretec(a) {
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.n = (k) => Math.floor(f() * k);
  f.sec = (d) => d[f.n(d.length)];
  f.kar = (d) => { d = d.slice(); for (let i = d.length - 1; i > 0; i--) { const j = f.n(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  return f;
}

/* ===== Eşyalar ===== ust: üzerine kişi konabilir */
export const ESYA = {
  sandalye: { ad: "Sandalye", ust: "Bir sandalyede oturuyordu.", tek: "Sandalyede oturan tek kişiydi." },
  yatak: { ad: "Yatak", iki: 1, ust: "Bir yatakta uzanıyordu.", tek: "Yatakta uzanan tek kişiydi." },
  hali: { ad: "Halı", iki: 1, ust: "Bir halının üzerindeydi.", tek: "Halının üzerindeki tek kişiydi." },
  masa: { ad: "Masa", yan: "Bir masanın yanındaydı." },
  bitki: { ad: "Bitki", yan: "Bir bitkinin yanındaydı." },
  tv: { ad: "Televizyon", yan: "Bir televizyonun yanındaydı." },
  kitaplik: { ad: "Kitaplık", yan: "Bir kitaplığın yanındaydı." },
  lamba: { ad: "Lamba", yan: "Bir lambanın yanındaydı." },
  kasa: { ad: "Kasa", yan: "Bir kasanın yanındaydı." },
  piyano: { ad: "Piyano", yan: "Bir piyanonun yanındaydı." },
};

/* ===== Mekânlar ===== [oda adı, "nerede" hâli, o odaya yakışan eşyalar] */
const MEKAN = [
  { ad: "Köşk", odalar: [["Salon", "Salondaydı", "piyano hali sandalye lamba bitki"], ["Mutfak", "Mutfaktaydı", "masa sandalye bitki"], ["Yatak odası", "Yatak odasındaydı", "yatak lamba kitaplik"], ["Banyo", "Banyodaydı", "sandalye bitki hali"], ["Kütüphane", "Kütüphanedeydi", "kitaplik sandalye masa lamba"], ["Kış bahçesi", "Kış bahçesindeydi", "bitki sandalye masa"], ["Çalışma odası", "Çalışma odasındaydı", "masa kasa sandalye kitaplik"], ["Misafir odası", "Misafir odasındaydı", "yatak tv bitki"]],
    vaka: [["Sönen Şamdan", "Elektrikler gitti, geldiğinde {k} yerde yatıyordu."], ["Miras Yemeği", "Vasiyet okunmadan bir saat önce {k} susturuldu."], ["Beşinci Fincan", "Sofrada bir fincan fazlaydı, {k} ise eksik."], ["Köşkte Son Bahar", "{k} köşkü satacağını yeni açıklamıştı."], ["Kırık Ayna", "Ayna kırıldığında herkes koştu, {k} koşmadı."], ["Son Mektup", "{k} mektubu zarfa koymuştu ama gönderemedi."]] },
  { ad: "Otel", odalar: [["Lobi", "Lobideydi", "sandalye bitki masa hali"], ["Restoran", "Restorandaydı", "masa sandalye bitki"], ["101 No", "101 numaradaydı", "yatak tv lamba"], ["102 No", "102 numaradaydı", "yatak lamba masa"], ["Bar", "Bardaydı", "sandalye piyano masa"], ["Resepsiyon", "Resepsiyondaydı", "kasa sandalye bitki"], ["Çamaşırhane", "Çamaşırhanedeydi", "masa hali lamba"], ["Müdür odası", "Müdür odasındaydı", "kasa masa kitaplik sandalye"]],
    vaka: [["Kayıp Anahtar", "101'in anahtarı bulunduğunda {k} için çok geçti."], ["Gece Resepsiyonu", "Zil üç kez çaldı, {k} hiç cevap vermedi."], ["Çıkış Saati", "{k} sabah otelden ayrılacaktı."], ["Oda Servisi", "Tepsi kapıda duruyordu, {k} kapıyı açmadı."], ["Rahatsız Etmeyin", "Kapıdaki kart iki gündür asılıydı, {k} içerideydi."], ["Fazla Bavul", "Lobide sahipsiz bir bavul vardı. {k} için gelmişti."]] },
  { ad: "Tiyatro", odalar: [["Sahne", "Sahnedeydi", "piyano sandalye hali lamba"], ["Kulis", "Kulisteydi", "sandalye masa lamba"], ["Fuaye", "Fuayedeydi", "hali bitki sandalye"], ["Gişe", "Gişedeydi", "kasa sandalye masa"], ["Dekor deposu", "Dekor deposundaydı", "yatak bitki masa kitaplik"], ["Kostüm odası", "Kostüm odasındaydı", "sandalye lamba hali"], ["Loca", "Locadaydı", "sandalye bitki"], ["Rejisör odası", "Rejisör odasındaydı", "tv kitaplik masa"]],
    vaka: [["Son Perde", "Alkışlar dindi, {k} selama çıkmadı."], ["Suflörün Sessizliği", "Üçüncü perdede {k} repliğini kaçırdı."], ["Sahte Bıçak", "Bıçak sahte olmalıydı. {k} buna güvenmişti."], ["Genel Prova", "Prova bittiğinde {k} hâlâ yerdeydi."], ["Boş Koltuk", "{k} için ayrılan koltuk bütün gece boş kaldı."], ["Kırmızı Pelerin", "Pelerini son giyen {k} idi."]] },
  { ad: "Müze", odalar: [["Giriş holü", "Giriş holündeydi", "kasa sandalye bitki"], ["Heykel salonu", "Heykel salonundaydı", "hali lamba sandalye"], ["Arşiv", "Arşivdeydi", "kitaplik masa sandalye"], ["Atölye", "Atölyedeydi", "masa lamba sandalye"], ["Kafe", "Kafedeydi", "masa sandalye bitki"], ["Güvenlik odası", "Güvenlik odasındaydı", "tv sandalye kasa"], ["Halı galerisi", "Halı galerisindeydi", "hali lamba bitki"], ["Müzik salonu", "Müzik salonundaydı", "piyano sandalye hali"]],
    vaka: [["Boş Vitrin", "Vitrin kırılmamıştı ama {k} her şeyi görmüştü."], ["Kapanış Anonsu", "Son ziyaretçi çıktı sanıldı. {k} içerideydi."], ["Sahte Tablo", "{k} tablonun sahte olduğunu bu gece söyleyecekti."], ["Kör Kamera", "Dört dakikalık kayıt eksik, {k} de öyle."], ["Gece Bekçisi", "Bekçi turunu tamamladı, {k} saymadığı tek kişiydi."], ["Eksik Etiket", "{k} etiketteki yanlışı fark eden ilk kişiydi."]] },
  { ad: "Yat", odalar: [["Güverte", "Güvertedeydi", "sandalye hali masa"], ["Kaptan köşkü", "Kaptan köşkündeydi", "sandalye tv masa"], ["Kamara", "Kamaradaydı", "yatak lamba kitaplik"], ["Süit kamara", "Süit kamaradaydı", "yatak tv bitki"], ["Kuzine", "Kuzinedeydi", "masa sandalye"], ["Ambar", "Ambardaydı", "kasa masa lamba"], ["Yemek salonu", "Yemek salonundaydı", "masa sandalye piyano bitki"], ["Makine dairesi", "Makine dairesindeydi", "lamba kasa sandalye"]],
    vaka: [["Demir Alırken", "Kıyıdan ayrıldılar, {k} dönüşü göremedi."], ["Üç Mil Açıkta", "Telsiz sustuğunda {k} çoktan susmuştu."], ["Durgun Deniz", "Dalga yoktu, {k} kendi kendine düşmüş olamazdı."], ["Kaptanın Defteri", "{k} için son satır yarım kalmıştı."], ["Yarım Kadeh", "Güvertede yarım bir kadeh kaldı. {k} ona hiç dönmedi."], ["Sis Düdüğü", "Düdük çaldı, {k} sesini duyuramadı."]] },
  { ad: "Dağ evi", odalar: [["Oturma odası", "Oturma odasındaydı", "hali tv sandalye lamba"], ["Mutfak", "Mutfaktaydı", "masa sandalye bitki"], ["Çatı katı", "Çatı katındaydı", "yatak lamba kitaplik"], ["Kiler", "Kilerdeydi", "kasa masa lamba"], ["Sauna", "Saunadaydı", "sandalye bitki"], ["Antre", "Antredeydi", "hali bitki sandalye"], ["Yatak odası", "Yatak odasındaydı", "yatak lamba tv"], ["Kayak odası", "Kayak odasındaydı", "sandalye masa kasa"]],
    vaka: [["Kapanan Yol", "Kar yolu kapattı. {k} ve katil aynı çatının altındaydı."], ["Tek Ayak İzi", "Dışarıda tek iz yoktu, {k} içeride öldürüldü."], ["Sönmüş Ocak", "Ateşi {k} yakacaktı."], ["Çığ Uyarısı", "Uyarı 21.00'de geldi, {k} 21.10'da bulundu."], ["Kesik Telefon", "{k} yardım çağırmak istedi, hat kesikti."], ["Fazladan Kızak", "Beş kişi geldi, altı kızak vardı. {k} nedenini biliyordu."]] },
  { ad: "Kampüs", odalar: [["Amfi", "Amfideydi", "sandalye masa tv"], ["Laboratuvar", "Laboratuvardaydı", "masa lamba sandalye"], ["Kantin", "Kantindeydi", "masa sandalye bitki tv"], ["Kütüphane", "Kütüphanedeydi", "kitaplik sandalye masa lamba"], ["Dekanlık", "Dekanlıktaydı", "kasa hali masa sandalye"], ["Revir", "Revirdeydi", "yatak lamba bitki"], ["Müzik odası", "Müzik odasındaydı", "piyano sandalye hali"], ["Yurt odası", "Yurt odasındaydı", "yatak kitaplik masa"]],
    vaka: [["Final Haftası", "Sorular çalındı, kimin aldığını bilen {k} idi."], ["Gece Kütüphanesi", "Kitaplar yerdeydi, {k} de öyle."], ["Son Ders", "{k} ders bitmeden sınıftan çıkmıştı."], ["Kayıp Tez", "Tezin tek kopyası {k} adlı kişideydi."], ["Kilitli Dolap", "Dolabın şifresini yalnızca {k} biliyordu."], ["Mezuniyet Provası", "Kepler havaya atıldı, {k} yakalayamadı."]] },
  { ad: "Televizyon stüdyosu", odalar: [["Ana stüdyo", "Ana stüdyodaydı", "sandalye hali lamba tv"], ["Reji", "Rejideydi", "tv sandalye masa"], ["Makyaj odası", "Makyaj odasındaydı", "sandalye lamba masa"], ["Haber merkezi", "Haber merkezindeydi", "masa tv sandalye"], ["Kantin", "Kantindeydi", "masa sandalye bitki"], ["Kurgu odası", "Kurgu odasındaydı", "tv masa hali sandalye"], ["Aksesuar deposu", "Aksesuar deposundaydı", "yatak piyano kasa lamba"], ["Konuk odası", "Konuk odasındaydı", "hali bitki sandalye"]],
    vaka: [["Canlı Yayın", "Yayın kesildiğinde {k} hâlâ kadrajdaydı."], ["Reklam Arası", "Dört dakikalık ara, {k} için son araydı."], ["Yanlış Altyazı", "Altyazıda {k} hakkında bir cümle belirdi. Doğru çıktı."], ["Kapalı Mikrofon", "{k} bir şey söyledi ama mikrofonu kapalıydı."], ["Son Konuk", "{k} programın sürpriz konuğuydu."], ["Kayıp Kaset", "Kaseti izleyen tek kişi {k} idi."]] },
  { ad: "Bağ evi", odalar: [["Mahzen", "Mahzendeydi", "kasa masa lamba"], ["Tadım odası", "Tadım odasındaydı", "masa sandalye bitki hali"], ["Taş salon", "Taş salondaydı", "hali piyano sandalye"], ["Mutfak", "Mutfaktaydı", "masa sandalye bitki"], ["Kahya odası", "Kahya odasındaydı", "yatak kasa lamba"], ["Veranda", "Verandadaydı", "sandalye bitki masa"], ["Üst oda", "Üst odadaydı", "yatak kitaplik lamba"], ["Yazıhane", "Yazıhanedeydi", "masa kitaplik kasa sandalye"]],
    vaka: [["Bağbozumu", "Son sepet geldiğinde {k} ortada yoktu."], ["1974 Rekoltesi", "Şişenin sahte olduğunu yalnızca {k} anladı."], ["Kırık Mantar", "Mahzenin kapısı açık, {k} ise yerdeydi."], ["Satılık Arazi", "İmza yarına kalmıştı, {k} yarını göremedi."], ["Köpekler Havlamadı", "Köpekler hiç havlamadı. {k} katili tanıyordu."], ["Uzun Sofra", "Herkes kadeh kaldırdı, {k} kaldırmadı."]] },
  { ad: "Tren garı", odalar: [["Bekleme salonu", "Bekleme salonundaydı", "sandalye bitki hali"], ["Bilet gişesi", "Bilet gişesindeydi", "kasa sandalye masa"], ["Emanet", "Emanetteydi", "kasa kitaplik masa sandalye"], ["Lokanta", "Lokantadaydı", "masa sandalye bitki piyano"], ["Makinist odası", "Makinist odasındaydı", "yatak lamba tv"], ["Telgrafhane", "Telgrafhanedeydi", "masa sandalye lamba"], ["Şef odası", "Şef odasındaydı", "kitaplik masa hali kasa"], ["Yataklı vagon", "Yataklı vagondaydı", "yatak lamba bitki"]],
    vaka: [["Rötarlı Tren", "Tren kırk dakika gecikti, {k} o kadar bekleyemedi."], ["Tek Yön Bilet", "{k} dönüş bileti almamıştı."], ["Peron 4", "Peron 4 yıllardır kapalıydı. {k} oradan gelmişti."], ["Son Anons", "Anonsta {k} üç kez arandı."], ["Emanet Dolabı", "Dolabın anahtarı {k} öldüğünde avucundaydı."], ["Gece Treni", "Trenden dokuz kişi indi, {k} inenlerden değildi."]] },
];

/* ===== Kişiler ===== k: kadın, e: erkek */
const KISI = {
  A: ["Aylin k", "Atilla e", "Asuman k"], B: ["Burak e", "Berrin k", "Bülent e"], C: ["Ceyda k", "Cihan e", "Cavit e"],
  D: ["Defne k", "Doruk e", "Demet k"], E: ["Emre e", "Elif k", "Ercan e"], F: ["Figen k", "Ferit e", "Feride k"],
  G: ["Gökhan e", "Gizem k", "Gülten k"], H: ["Hale k", "Hakan e", "Hülya k"],
};
const KURBAN = ["Vedat e", "Vildan k", "Volkan e", "Vuslat k", "Vural e", "Verda k"];
const SAC = { k: ["sacak", "bob", "uzun", "ortadan", "dalgali", "uzunkivircik", "atkuyrugu", "orgu", "topuz"], e: ["kisa", "fade", "yan", "pompadour", "kivircik", "kel", "kazinmis"] };
function yuz(R, c) {
  return { v: 2, skin: R.n(7), hair: R.sec(SAC[c]), hairColor: R.n(9), brows: R.sec(["normal", "kalin", "ince", "kavisli", "catik"]), eyeShape: R.sec(c === "k" ? ["buyuk", "badem", "kirpikli"] : ["normal", "badem", "buyuk"]), eyes: R.n(6),
    mouth: R.sec(c === "k" ? ["gulus", "sirit", "ruj"] : ["gulus", "sirit", "saskin"]), facial: c === "e" ? R.sec(["yok", "yok", "biyik", "burma", "keci", "kirli", "kisasakal", "gursakal"]) : "yok", beardColor: R.n(9), face: R.sec(["yok", "yok", "ben", "cil"]),
    glasses: R.sec(["yok", "yok", "gozluk", "yuvarlak"]), head: R.sec(["yok", "yok", "yok", "sapka", "bere"]), jewel: c === "k" ? R.sec(["yok", "kupe", "kolye"]) : "yok", outfit: R.sec(["kazak", "balikci", "gomlek", "ceket"]), outfitColor: R.n(12) };
}

/* ===== Türkçe ekler ===== */
const sonUnlu = (s) => [...s.toLocaleLowerCase("tr")].filter((h) => "aeıioöuü".includes(h)).pop();
export function in_(ad) { const u = sonUnlu(ad), e = "aı".includes(u) ? "ın" : "ei".includes(u) ? "in" : "ou".includes(u) ? "un" : "ün"; return ad + "'" + ("aeıioöuü".includes(ad.at(-1)) ? "n" : "") + e; }

const unluBiter = (ad) => "aeıioöuü".includes(ad.toLocaleLowerCase("tr").at(-1));
export function e_(ad) { const e = "aıou".includes(sonUnlu(ad)) ? "a" : "e"; return ad + "'" + (unluBiter(ad) ? "y" : "") + e; }
export function i_(ad) { const u = sonUnlu(ad), e = "aı".includes(u) ? "ı" : "ei".includes(u) ? "i" : "ou".includes(u) ? "u" : "ü"; return ad + "'" + (unluBiter(ad) ? "y" : "") + e; }
/* Oda adından "nerede" hâli: Mutfak → Mutfaktaydı, Yatak odası → Yatak odasındaydı. Emin olunamayan adlarda eksiz yazılır. */
export function nerede(ad) {
  const a = ad.toLocaleLowerCase("tr"), son = a.at(-1), u = sonUnlu(a.split(" ").at(-1)); if (!u || !/\p{L}/u.test(son)) return "Bulunduğu yer: " + ad;
  const kelime = a.split(" "), sn = kelime.at(-1), kalin = "aıou".includes(u);
  const iyelik = kelime.length > 1 && "ıiuü".includes(son) && !["kapı", "lobi", "çarşı", "kıyı", "avlu", "kuyu", "sahil yolu"].includes(sn);
  return ad + (iyelik ? "n" : "") + ("fstkçşhp".includes(son) ? "t" : "d") + (kalin ? "aydı" : "eydi");
}
export const temiz = (t, n = 24) => String(t ?? "").replace(/[<>&"`{}]/g, "").replace(/\s+/g, " ").trim().slice(0, n).trim();

/* ===== Plan ===== */
function planKur(R, N, mekan) {
  const hedef = { 6: 4, 7: 5, 8: 6, 9: 7 }[N];
  let d = [[0, 0, N, N]];                                   // satır, sütun, boy, en
  while (d.length < hedef) {
    d.sort((a, b) => b[2] * b[3] - a[2] * a[3] || a[0] - b[0] || a[1] - b[1]);
    const [r, c, h, w] = d.shift(), yatay = h > w || (h === w && R() < 0.5), u = yatay ? h : w;
    if (u < 4) return null;
    const k = 2 + R.n(u - 3);
    d.push(...(yatay ? [[r, c, k, w], [r + k, c, h - k, w]] : [[r, c, h, k], [r, c + k, h, w - k]]));
  }
  if (d.some(([, , h, w]) => h * w < 4 || h * w > N * 2.6)) return null;
  const odaTanim = R.kar(mekan.odalar).slice(0, hedef), oda = Array(N * N), esya = Array(N * N).fill(null), nesne = [];
  const renk = R.kar([0, 1, 2, 3, 4, 5, 6]);
  d.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  d.forEach(([r, c, h, w], i) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) oda[y * N + x] = i; });
  d.forEach(([r, c, h, w], i) => {
    const havuz = R.kar(odaTanim[i][2].split(" ")); let kalan = Math.max(2, Math.round(h * w * 0.4)), blok = 0, t = 0;
    while (kalan > 0 && t < 14) {
      const tip = havuz[t++ % havuz.length], iki = ESYA[tip].iki, ust = !!ESYA[tip].ust;
      if (!ust && blok >= Math.floor(h * w * 0.3)) continue;
      const bos = []; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (!esya[y * N + x]) bos.push([y, x]);
      const [y, x] = R.sec(bos); let hu = [y * N + x], yon = 0;
      if (iki) {
        const es = R.kar([[0, 1], [1, 0]]).find(([a, b]) => y + a < r + h && x + b < c + w && !esya[(y + a) * N + x + b]);
        if (!es || nesne.some((n) => n.oda === i && n.tip === tip)) continue;
        yon = es[0]; hu.push((y + es[0]) * N + x + es[1]);
      }
      nesne.push({ tip, r: y, c: x, yon, oda: i }); hu.forEach((q) => (esya[q] = tip)); kalan -= hu.length; if (!ust) blok++;
    }
  });
  const cam = {};                                           // hücre -> duvar yönü (u,a,s,g)
  const kenar = []; for (let i = 0; i < N; i++) kenar.push([i, "u"], [(N - 1) * N + i, "a"], [i * N, "s"], [i * N + N - 1, "g"]);
  let k = 0; for (const [q, y] of R.kar(kenar)) { if (k >= N - 3) break; if (cam[q] || (esya[q] && !ESYA[esya[q]].ust)) continue; cam[q] = y; k++; }
  return { N, oda, esya, nesne, cam, odalar: odaTanim.map(([ad, da], i) => ({ ad, da, renk: renk[i], r: d[i][0], c: d[i][1], h: d[i][2], w: d[i][3] })) };
}
export const acik = (P, q) => !P.esya[q] || !!ESYA[P.esya[q]].ust;
function komsu(P, q) { const N = P.N, r = (q / N) | 0, c = q % N, o = []; if (r) o.push(q - N); if (r < N - 1) o.push(q + N); if (c) o.push(q - 1); if (c < N - 1) o.push(q + 1); return o.filter((x) => P.oda[x] === P.oda[q]); }

/* ===== İpuçları ===== */
function tekli(P, i, q) {          // yalnızca kareye bakan koşul
  const N = P.N, r = (q / N) | 0, c = q % N;
  switch (i.t) {
    case "oda": return P.oda[q] === i.o;
    case "ust": case "tek": return P.esya[q] === i.e;
    case "yan": return komsu(P, q).some((x) => P.esya[x] === i.e);
    case "cam": case "camtek": return !!P.cam[q];
    case "kose": { const o = P.odalar[P.oda[q]]; return (r === o.r || r === o.r + o.h - 1) && (c === o.c || c === o.c + o.w - 1); }
    default: return true;
  }
}
function ikili(P, i, q, x) {       // başka bir kişiyle ilişki
  const N = P.N, dr = ((x / N) | 0) - ((q / N) | 0), dc = (x % N) - (q % N);
  switch (i.t) {
    case "ayni": return P.oda[q] === P.oda[x];
    case "yukari": return i.k ? dr === i.k : dr > 0;
    case "asagi": return i.k ? -dr === i.k : dr < 0;
    case "sol": return i.k ? dc === i.k : dc > 0;
    case "sag": return i.k ? -dc === i.k : dc < 0;
    default: return true;
  }
}
const odaSayi = (i) => (i.t === "yalniz" ? 1 : i.t === "sayi" ? i.n : 0);
function yazi(P, i, ad) {
  const x = i.p != null ? ad[i.p] : "";
  switch (i.t) {
    case "oda": return P.odalar[i.o].da + ".";
    case "ust": return ESYA[i.e].ust;
    case "tek": return ESYA[i.e].tek;
    case "yan": return ESYA[i.e].yan;
    case "cam": return "Pencere önündeydi.";
    case "camtek": return "Pencere önündeki tek kişiydi.";
    case "kose": return "Bulunduğu odanın bir köşesindeydi.";
    case "yalniz": return "Bulunduğu odada yalnızdı.";
    case "sayi": return `Bulunduğu odada, kendisi dahil ${i.n} kişi vardı.`;
    case "ayni": return `${x} ile aynı odadaydı.`;
    case "yukari": return i.k ? `${in_(x)} satırından tam ${i.k} satır yukarıdaydı.` : `${in_(x)} satırından daha yukarıdaydı.`;
    case "asagi": return i.k ? `${in_(x)} satırından tam ${i.k} satır aşağıdaydı.` : `${in_(x)} satırından daha aşağıdaydı.`;
    case "sol": return i.k ? `${in_(x)} sütunundan tam ${i.k} sütun soldaydı.` : `${in_(x)} sütunundan daha soldaydı.`;
    case "sag": return i.k ? `${in_(x)} sütunundan tam ${i.k} sütun sağdaydı.` : `${in_(x)} sütunundan daha sağdaydı.`;
  }
}
function dogrular(P, coz, p) {     // çözüme göre p için söylenebilecek doğru ipuçları
  const q = coz[p], N = P.N, V = N - 1, o = [], oth = coz.filter((_, i) => i !== p), e = P.esya[q], say = coz.filter((x) => P.oda[x] === P.oda[q]).length;
  o.push({ t: "oda", o: P.oda[q] });
  if (e) o.push({ t: "ust", e }, ...(oth.some((x) => P.esya[x] === e) ? [] : [{ t: "tek", e }]));
  for (const y of new Set(komsu(P, q).map((x) => P.esya[x]).filter((y) => y && ESYA[y].yan))) o.push({ t: "yan", e: y });
  if (P.cam[q]) o.push(oth.some((x) => P.cam[x]) ? { t: "cam" } : { t: "camtek" });
  if (tekli(P, { t: "kose" }, q)) o.push({ t: "kose" });
  if (say === 1) o.push({ t: "yalniz" }); else if (say > 2) o.push({ t: "sayi", n: say });
  for (let x = 0; x < V; x++) if (x !== p) {
    if (P.oda[coz[x]] === P.oda[q]) o.push({ t: "ayni", p: x });
    const dr = ((coz[x] / N) | 0) - ((q / N) | 0), dc = (coz[x] % N) - (q % N), a = Math.abs(dr), b = Math.abs(dc);
    o.push({ t: dr > 0 ? "yukari" : "asagi", p: x }, { t: dc > 0 ? "sol" : "sag", p: x });
    if (a <= 3) o.push({ t: dr > 0 ? "yukari" : "asagi", p: x, k: a });
    if (b <= 3) o.push({ t: dc > 0 ? "sol" : "sag", p: x, k: b });
  }
  return o;
}

/* ===== Çözüm sayacı ===== kurbanın odasında tam 2 kişi olmalı */
export function cozumler(P, ip, sinir) {
  const N = P.N, V = N - 1, kare = Array.from({ length: N * N }, (_, q) => q).filter((q) => acik(P, q));
  const aday = ip.map((l) => kare.filter((q) => l.every((i) => tekli(P, i, q))));
  const yer = Array(N).fill(-1), sat = Array(N).fill(0), sut = Array(N).fill(0), od = P.odalar.map(() => 0), bul = [];
  const lim = ip.map((l, p) => (p === V ? 2 : l.reduce((a, i) => odaSayi(i) || a, 0)));
  const uygun = (p, q) => {
    if (sat[(q / N) | 0] || sut[q % N]) return false;
    const y = od[P.oda[q]] + 1; if (lim[p] && y > lim[p]) return false;
    for (let x = 0; x < N; x++) if (yer[x] >= 0) {
      if (lim[x] && P.oda[yer[x]] === P.oda[q] && y > lim[x]) return false;
      for (const i of ip[x]) { if (i.p === p && !ikili(P, i, yer[x], q)) return false; if (i.t === "tek" && P.esya[q] === i.e) return false; if (i.t === "camtek" && P.cam[q]) return false; }
      for (const i of ip[p]) { if (i.p === x && !ikili(P, i, q, yer[x])) return false; if (i.t === "tek" && P.esya[yer[x]] === i.e) return false; if (i.t === "camtek" && P.cam[yer[x]]) return false; }
    }
    return true;
  };
  let adim = 0;
  (function ara(k) {
    if (bul.length >= sinir || ++adim > 4000) return;
    if (k === N) { if (yer.every((q, p) => !lim[p] || od[P.oda[q]] === lim[p])) bul.push(yer.slice()); return; }
    let en = -1, enL = null;
    for (let p = 0; p < N; p++) if (yer[p] < 0) { const l = aday[p].filter((q) => uygun(p, q)); if (!l.length) return; if (!enL || l.length < enL.length) { en = p; enL = l; } }
    for (const q of enL) { yer[en] = q; sat[(q / N) | 0] = sut[q % N] = 1; od[P.oda[q]]++; ara(k + 1); yer[en] = -1; sat[(q / N) | 0] = sut[q % N] = 0; od[P.oda[q]]--; if (bul.length >= sinir) return; }
  })(0);
  if (adim > 4000) while (bul.length < sinir) bul.push(null);
  return bul;
}

/* ===== Mantık çözücü ===== tahminsiz çözülebildiğini ve kişilerin hangi sırayla bulunduğunu gösterir */
export function mantik(P, ip) {
  const N = P.N, V = N - 1, sr = (q) => (q / N) | 0, st = (q) => q % N;
  const kare = Array.from({ length: N * N }, (_, q) => q).filter((q) => acik(P, q));
  const lim = ip.map((l, p) => (p === V ? 2 : l.reduce((a, i) => odaSayi(i) || a, 0)));
  const A = ip.map((l) => kare.filter((q) => l.every((i) => tekli(P, i, q))));
  let sira = [], dene = 0;
  function yay(A, kayit) {
    for (let deg = true; deg; ) {
      deg = false;
      const ele = (p, f) => { const l = A[p].filter(f); if (l.length !== A[p].length) { A[p] = l; deg = true; } return l.length; };
      for (let p = 0; p < N; p++) {
        if (!A[p].length) return false;
        if (kayit && A[p].length === 1 && !sira.includes(p)) sira.push(p);
        for (const g of [sr, st]) { const s = new Set(A[p].map(g)); if (s.size === 1) { const v = g(A[p][0]); for (let x = 0; x < N; x++) if (x !== p && !ele(x, (q) => g(q) !== v)) return false; } }
        for (const i of ip[p]) {
          if (i.p != null) { if (!ele(p, (q) => A[i.p].some((x) => ikili(P, i, q, x))) || !ele(i.p, (x) => A[p].some((q) => ikili(P, i, q, x)))) return false; }
          if (i.t === "tek") for (let x = 0; x < N; x++) if (x !== p && !ele(x, (q) => P.esya[q] !== i.e)) return false;
          if (i.t === "camtek") for (let x = 0; x < N; x++) if (x !== p && !ele(x, (q) => !P.cam[q])) return false;
        }
        if (lim[p]) {
          const kesin = (o) => A.reduce((s, a, x) => s + (x !== p && a.every((q) => P.oda[q] === o)), 0), olasi = (o) => A.reduce((s, a, x) => s + (x !== p && a.some((q) => P.oda[q] === o)), 0);
          if (!ele(p, (q) => kesin(P.oda[q]) < lim[p] && olasi(P.oda[q]) >= lim[p] - 1)) return false;
          const o = P.oda[A[p][0]];
          if (A[p].every((q) => P.oda[q] === o) && kesin(o) === lim[p] - 1) for (let x = 0; x < N; x++) if (x !== p && !A[x].every((q) => P.oda[q] === o) && !ele(x, (q) => P.oda[q] !== o)) return false;
        }
      }
      for (const g of [sr, st]) for (let v = 0; v < N; v++) { const k = []; for (let p = 0; p < N; p++) if (A[p].some((q) => g(q) === v)) k.push(p); if (!k.length) return false; if (k.length === 1) ele(k[0], (q) => g(q) === v); }
      if (!deg) for (const g of [sr, st]) for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) { const s = new Set([...A[a], ...A[b]].map(g)); if (s.size < 2) return false; if (s.size === 2) for (let x = 0; x < N; x++) if (x !== a && x !== b && !ele(x, (q) => !s.has(g(q)))) return false; }
    }
    return true;
  }
  if (!yay(A, true)) return null;
  while (A.some((a) => a.length > 1)) {
    let oldu = false;
    const ps = A.map((_, p) => p).filter((p) => A[p].length > 1).sort((a, b) => A[a].length - A[b].length || a - b);
    dis: for (const p of ps) for (const q of A[p]) { const B = A.map((a) => a.slice()); B[p] = [q]; if (!yay(B, false)) { A[p] = A[p].filter((x) => x !== q); dene++; oldu = true; break dis; } }
    if (!oldu || !yay(A, true)) return null;
  }
  return { yer: A.map((a) => a[0]), sira, dene };
}

/* ===== Vaka ===== */
const agirlik = { oda: 3, ust: 3, tek: 5, yan: 6, cam: 3, camtek: 5, kose: 3, yalniz: 4, sayi: 4, ayni: 3, yukari: 1, asagi: 1, sol: 1, sag: 1 };
const enFazla = { oda: 2, ust: 2, tek: 2, yan: 3, cam: 2, camtek: 1, kose: 2, yalniz: 2, sayi: 2, ayni: 2, yukari: 1, asagi: 1, sol: 1, sag: 1 };
export const SEVIYE = { 6: "Kolay", 7: "Orta", 8: "Zor", 9: "Çok zor" };
export function vakaUret(anahtar, N, bas = 0, ozelMekan = null) {
  const no = Number(anahtar.split("-")[1]);
  for (let deneme = bas; ; deneme++) {
    const R = uretec(tohum(`katil-kim|${anahtar}|${N}|${deneme}`));
    const mekan = ozelMekan || MEKAN[no % MEKAN.length];
    const P = planKur(R, N, mekan); if (!P) continue;
    // çözüm: her satır ve sütunda bir kişi, kurban tek kişiyle aynı odada
    let coz = null;
    for (let t = 0; t < 60 && !coz; t++) {
      const s = R.kar([...Array(N).keys()]), y = s.map((c, r) => r * N + c); if (!y.every((q) => acik(P, q))) continue;
      const sayi = P.odalar.map((_, o) => y.filter((q) => P.oda[q] === o)), iki = sayi.filter((l) => l.length === 2); if (!iki.length || Math.max(...sayi.map((l) => l.length)) > 4) continue;
      const kur = R.sec(R.sec(iki)); coz = [...R.kar(y.filter((q) => q !== kur)), kur];
    }
    if (!coz) continue;
    const V = N - 1, katil = coz.findIndex((q, i) => i !== V && P.oda[q] === P.oda[coz[V]]);
    const tum = coz.map((_, p) => (p === V ? [] : dogrular(P, coz, p).filter((i) => !(p === katil && i.t === "sayi"))));
    const cek = (p, ip) => {
      const say = {}; ip.forEach((l, x) => x !== p && l.forEach((i) => (say[i.t] = (say[i.t] || 0) + 1)));
      const yon = ["yukari", "asagi", "sol", "sag"], cok = yon.reduce((a, t) => a + (say[t] || 0), 0) >= Math.ceil(N / 3), l = tum[p].filter((i) => (say[i.t] || 0) < enFazla[i.t] && !(cok && yon.includes(i.t))); if (!l.length) return null;
      let t = R() * l.reduce((a, i) => a + agirlik[i.t], 0); for (const i of l) if ((t -= agirlik[i.t]) <= 0) return [i]; return [l.at(-1)];
    };
    let ip = coz.map(() => []); for (let p = 0; p < V; p++) ip[p] = cek(p, ip) || [];
    let s = cozumler(P, ip, 80).length;
    for (let t = 0; t < 70 && s > 1; t++) {
      if ((t === 30 && s > 25) || (t === 50 && s > 6)) break;
      const p = R.n(V), y = ip.slice(), c = cek(p, ip); if (!c) continue;
      const cift = ip.filter((l) => l.length > 1).length;
      y[p] = t > 25 && ip[p].length === 1 && cift < Math.floor(N / 3) && ip[p][0].t !== c[0].t && ip[p][0].t !== "oda" && !(ip[p][0].p != null && ip[p][0].p === c[0].p) && !(ip[p][0].e && ip[p][0].e === c[0].e) && !(/^cam/.test(c[0].t) && /^cam/.test(ip[p][0].t)) ? [ip[p][0], c[0]] : c;
      const k = cozumler(P, y, Math.min(80, s + 1)).length; if (k > 0 && k <= s) { ip = y; s = k; }
    }
    if (s !== 1 || ip.slice(0, V).some((l) => !l.length)) continue;
    const m = mantik(P, ip); if (!m || m.dene > { 6: 0, 7: 1, 8: 3, 9: 5 }[N]) continue;
    const harf = "ABCDEFGH".slice(0, V), kisi = [...harf].map((h) => R.sec(KISI[h])).concat(KURBAN[R.n(KURBAN.length)]).map((x) => { const [ad, c] = x.split(" "); return { ad, c, h: ad[0], av: yuz(R, c) }; });
    const ad = kisi.map((k) => k.ad), [baslik, giris] = mekan.vaka[ozelMekan ? 0 : Math.floor(no / MEKAN.length) % 6];
    kisi.forEach((k, p) => (k.ip = p === V ? "Kurban. Boş kalan son satır ve sütundaydı. Odasında ondan başka tam 1 kişi vardı, o da katil." : ip[p].map((i) => yazi(P, i, ad)).join(" ")));
    return { N, P, kisi, coz, katil, V, ip, sira: m.sira, dene: m.dene, deneme, mekan: mekan.ad, baslik, giris: giris.replace("{k}", ad[V]) };
  }
}

/* ===== Oyuncular ve özel kadro =====
   Hazır vakaya iki oyuncuyu ve (özel vakada) seçilen kişileri adlarıyla ekler. Vakanın kendisine (plan, çözüm, ifadeler) dokunmaz.
   Bu kişilerin baş harfini taşıyan karakterler çıkar, böylece her harf tek kişinindir.
   oyuncular: [{ id, ad }]   oz: { kisiler: [{ ad, t }], kurban: { ad, t } }   t: k kadın, e erkek, c kedi, d köpek */
const ALFABE = "ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ";
const YEDEK_KURBAN = { e: ["Kemal", "Zeki", "Rıza", "Tarık"], k: ["Keriman", "Zerrin", "Rana", "Tülin"] };
const YEDEK_KISI = ["İpek k", "Kaan e", "Leyla k", "Nihat e", "Okan e", "Pelin k", "Rüya k", "Selim e", "Tuna e", "Yasemin k", "Şule k", "Ufuk e", "Ömer e", "Zafer e"];
export const HAYVAN = { c: "🐱", d: "🐶" };
const kendiYuzu = (ad, t) => (HAYVAN[t] ? { emo: HAYVAN[t] } : yuz(uretec(tohum("yuz|" + ad + t)), t));   // aynı ad her vakada aynı yüz
export function kisilestir(v, oyuncular, oz = null) {
  const V = v.V, dolu = new Set();
  const harfAl = (ad) => { const h = [...ad.toLocaleUpperCase("tr")].filter((x) => /\p{L}/u.test(x)).concat([..."ZYXWTSRPONMLKJ"]).find((x) => !dolu.has(x)); dolu.add(h); return h; };   // harf doluysa addaki sonraki harf
  const oyn = oyuncular.map(({ id, ad }) => { ad = String(ad).replace(/[<>&"`]/g, "").trim() || "Oyuncu"; return { ad, h: harfAl(ad), oy: id }; });
  const ozel = ({ ad, t }) => { ad = temiz(ad, 20); t = "kecd".includes(t) ? t : "k"; return { ad, h: harfAl(ad), c: HAYVAN[t] ? "k" : t, t, av: kendiYuzu(ad, t) }; };
  const ek = (oz?.kisiler || []).filter((x) => x && temiz(x.ad)).slice(0, V - oyn.length).map(ozel);
  let kur = v.kisi[V];
  if (oz?.kurban && temiz(oz.kurban.ad)) kur = ozel(oz.kurban);
  else { if (dolu.has(kur.h)) { const ad = YEDEK_KURBAN[kur.c].find((x) => !dolu.has(x[0])) || "Vedat"; kur = { ...kur, ad, h: ad[0] }; } dolu.add(kur.h); }
  const diger = v.kisi.slice(0, V).filter((k) => !dolu.has(k.h)).slice(0, V - oyn.length - ek.length);
  diger.forEach((k) => dolu.add(k.h));
  for (const x of YEDEK_KISI) { if (diger.length + ek.length + oyn.length >= V) break; const [ad, c] = x.split(" "); if (!dolu.has(ad[0])) { dolu.add(ad[0]); diger.push({ ad, c, h: ad[0], av: kendiYuzu(ad, c) }); } }
  const sira = (k) => { const i = ALFABE.indexOf(k.h); return i < 0 ? 99 : i; };
  const kisi = [...diger, ...ek, ...oyn].sort((a, b) => sira(a) - sira(b)).concat(kur), ad = kisi.map((k) => k.ad);
  return { ...v, giris: v.kendiGiris ? v.giris : v.giris.replace(v.kisi[V].ad, kur.ad), kisi: kisi.map((k, p) => ({ ...k, ip: p === V ? v.kisi[V].ip : v.ip[p].map((i) => yazi(v.P, i, ad)).join(" ") })) };
}

/* ===== Özel vaka =====
   oz: { ad, mekan, giris, odalar: [ad], kisiler, kurban }. Boş bırakılanları oyun doldurur. Bulmaca yine aynı motorla, tek çözümlü üretilir. */
export const ODA_SAYISI = { 6: 4, 7: 5, 8: 6, 9: 7 };
const ODA_ESYA = [[/yatak|uyku|misafir|çocuk|bebek|yurt|kamara|çadır/, "yatak lamba kitaplik bitki"], [/salon|oturma|living/, "hali tv sandalye lamba bitki"], [/mutfak|yemek|kafe|kantin|restoran|lokanta|meyhane|büfe/, "masa sandalye bitki"],
  [/banyo|tuvalet|wc|hamam|sauna|duş/, "sandalye bitki hali"], [/balkon|teras|bahçe|veranda|havuz|kamelya|avlu/, "sandalye bitki masa"], [/çalışma|ofis|büro|toplantı|müdür/, "masa kasa sandalye kitaplik"],
  [/kütüphane|kitap|sınıf|okul|arşiv/, "kitaplik sandalye masa lamba"], [/kiler|depo|garaj|bodrum|ardiye|kasa/, "kasa masa lamba sandalye"], [/antre|hol|koridor|giriş/, "hali bitki sandalye"], [/müzik|sahne|bar|konser|piyano/, "piyano sandalye hali lamba"], [/sinema|oyun|tv|televizyon/, "tv sandalye hali lamba"]];
const odaEsya = (ad) => ODA_ESYA.find(([r]) => r.test(ad.toLocaleLowerCase("tr")))?.[1] || "sandalye masa bitki lamba hali";
export function ozelVaka(id, oz, d = 0) {
  const N = Number(id[0]), ayni = (a, b) => a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr"), oda = [];
  for (const x of [...(oz.odalar || []).map((x) => temiz(x, 18)), ...["Salon", "Mutfak", "Yatak odası", "Banyo", "Balkon", "Çalışma odası", "Antre"]]) if (x && oda.length < ODA_SAYISI[N] && !oda.some((y) => ayni(x, y))) oda.push(x);
  const kendi = temiz(oz.giris, 160), v = vakaUret(id, N, d, { ad: temiz(oz.mekan) || "Özel vaka", odalar: oda.map((x) => [x, nerede(x), odaEsya(x)]), vaka: [[temiz(oz.ad, 30) || "Özel vaka", kendi || "{k} ile son görüşen kişi aranızda. Hepiniz masum olduğunuzu söylüyorsunuz."]] });
  return { ...v, kendiGiris: !!kendi };
}

/* ===== Havuz ===== vaka numarası: "9-123" = 9×9'luk 123. vaka. Geçerli denemeler önceden bulunup doğrulandı. */
export const BOYUTLAR = [6, 7, 8, 9];
export const vakaKur = (id, d) => vakaUret(id, Number(id[0]), d ?? HAVUZ[id[0]]?.[Number(id.split("-")[1])] ?? 0);
export const vakaAdi = (id) => { const no = Number(id.split("-")[1]), m = MEKAN[no % MEKAN.length]; return { mekan: m.ad, baslik: m.vaka[Math.floor(no / MEKAN.length) % 6][0] }; };
/* Oynanmamış rastgele bir vaka. N boşsa zorluk da rastgele. sonlar: son oynanan numaralar (yeniden eskiye),
   aynı mekân arka arkaya ve aynı hikâye yakın zamanda gelmesin diye. Havuz biterse yeni numara üretir. */
export function yeniNumara(N, oynanan, sonlar = []) {
  sonlar = sonlar.filter((x) => /^\d-\d+$/.test(x));                   // özel vakalar sayılmaz
  const sec = (l) => l[Math.floor(Math.random() * l.length)];
  const bos = (n) => HAVUZ[n].map((_, i) => `${n}-${i}`).filter((id) => !oynanan[id]);
  let n = N || sec(BOYUTLAR), l = bos(n);
  if (!l.length && !N) { const dolu = BOYUTLAR.filter((x) => bos(x).length); if (dolu.length) { n = sec(dolu); l = bos(n); } }
  if (!l.length) { let i = HAVUZ[n].length; while (oynanan[`${n}-${i}`]) i++; return `${n}-${i}`; }
  const mek = sonlar.slice(0, 4).map((x) => vakaAdi(x).mekan), bas = sonlar.slice(0, 40).map((x) => vakaAdi(x).baslik);
  for (const f of [(id) => { const a = vakaAdi(id); return !mek.includes(a.mekan) && !bas.includes(a.baslik); }, (id) => !mek.includes(vakaAdi(id).mekan)]) { const k = l.filter(f); if (k.length) return sec(k); }
  return sec(l);
}

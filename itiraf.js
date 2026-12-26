// Katil Kim? — vaka çözülünce katilin yazdığı itiraf. Aynı vakada iki telefonda da aynı mektup çıkar.
import { e_, i_, in_ } from "./vaka.js?v=20";

/* {k} kurban, {kE} kurbana, {kI} kurbanı, {kN} kurbanın, {o} odada (Mutfakta), {b} öbür oyuncu */
const BAS = [
  "Tamam, tamam. Bendim.", "Avukatım konuşma dedi ama dayanamayacağım.", "Bu kadar çabuk bulacağınızı düşünmemiştim.", "Yazıklar olsun, bir tek siz fark ettiniz.", "İnkâr edecektim ama satırla sütunu görünce sustum.",
  "Bakın, dışarıdan kötü göründüğünün farkındayım.", "Önce şunu söyleyeyim: ifadem doğruydu.", "Planım kusursuzdu. Neredeyse.", "Kaçacaktım ama ayakkabımı bulamadım.", "Beni o ızgara ele verdi, biliyorum.",
  "Suçu başkasına atacaktım, sıra gelmedi.", "Peki. Kelepçeyi çok sıkmayın.", "Bunu size yüz yüze söylemek isterdim.", "Çarpıları koymaya başladığınızda anlamıştım.",
];
const NEDEN = {
  "Köşk": ["{k} köşkü satıp yerine otopark yaptıracaktı. Gülleri kim sulayacaktı, onu düşünen yok.", "{kN} vasiyetinde bana yalnızca bir şamdan kalıyordu. Tek kollu.", "On beş yıl \"çay ister misin\" dedim, {k} bir kere \"sen de iç\" demedi."],
  "Otel": ["{k} açık büfeden termosla çıkıyordu. Her sabah. Gözümün önünde.", "{k} odama üç kez \"havlu geldi\" diye girdi. Hiç havlu yoktu.", "{k} yorumlara bir yıldız verip altına \"güzeldi\" yazmış. Buna dayanamadım."],
  "Tiyatro": ["{k} en duygusal sahnemde hapşırdı. Üç gece üst üste.", "Başrol benimdi. {k} afişe kendi adını tükenmez kalemle yazmış.", "Alkışlar banaydı ama eğilen hep {k} oldu."],
  "Müze": ["{k} heykele yaslanıp fotoğraf çektirdi. Flaşla.", "Sahte tabloyu ben yapmıştım. {k} \"çocuk çizmiş gibi\" dedi.", "{k} bir günde on dört kez \"ben de yaparım bunu\" dedi."],
  "Yat": ["{k} dört gün boyunca \"kaptan\" diye hitap edilmesini istedi. Yüzme bilmiyordu.", "{k} son dilim karpuzu denize düşürdü ve güldü. Ben gülmedim.", "Demiri atmayı {k} unuttu ama azarı ben işittim."],
  "Dağ evi": ["Üç gün kar altında kaldık, {k} her akşam aynı fıkrayı anlattı.", "{k} son odunu şömineye değil, selfie için ateşe attı.", "{k} battaniyenin tamamını alıp \"üşüdün mü\" diye sordu."],
  "Kampüs": ["Grup ödevini tek başıma yaptım. {k} sunumda \"biz\" dedi.", "{k} finalden bir gün önce notlarımı istedi, sonra \"yazın okunmuyor\" dedi.", "{k} kütüphanede sesli cips yedi. Baharatlı değildi bile."],
  "Televizyon stüdyosu": ["{k} canlı yayında adımı üç farklı şekilde söyledi. Hiçbiri benim adım değildi.", "Mikrofonumu {k} kapattı. Ülkenin en iyi fıkrası orada kaldı.", "{k} reyting için beni yağmura çıkardı. Stüdyodaydık."],
  "Bağ evi": ["{k} kırk yıllık şişeyi açıp içine soda koydu.", "{k} tadımda \"üzüm gibi\" dedi. Kırk yıllık emeğime, üzüm gibi.", "{k} bağı satıp yerine villa dikecekti. Havuzlu."],
  "Tren garı": ["{k} cam kenarı koltuğuma oturdu ve uyuyor numarası yaptı.", "{k} kompartımanda haşlanmış yumurta açtı. Pencere açılmıyordu.", "{k} \"tren kaçmaz\" dedi. Kaçtı."],
  "*": ["{k} mesajımı gördü ve on bir gün cevap yazmadı.", "Ödünç verdiğim şemsiyeyi {k} hiç getirmedi. Üç kış geçti.", "{k} dizinin sonunu söyledi. Final bölümünü. Yüzüme bakarak.", "Son dilimi {k} yedi, sonra \"isteyen var mıydı\" diye sordu.", "{k} şarj aletimi aldı ve \"bende değil\" dedi. Elindeydi.", "{k} bana \"abartıyorsun\" dedi. Buyurun, abartmak nasıl olurmuş görsün.", "{k} her fotoğrafta gözümün kapalı olduğunu seçip paylaştı."],
};
const SON = [
  "Pişman mıyım? Biraz. En çok yakalandığım için.", "{o} bir ışık açık kalmasaydı şimdi evimdeydim.", "Cezam neyse çekerim ama hücre pencereli olsun.", "Şimdi izninizle, son bir çay içeceğim.", "Yine olsa yine {o} beklerdim.",
  "Beni ziyarete gelin. Börek getirin.", "Bu mektubu saklayın, bir gün film olur.", "Bir dahaki sefere köşede durmayacağım.", "İtirafım bu kadar. İmza yerine parmak izim zaten sizde var.", "Hepinize kırgınım, en çok da sandalyeye.",
  "{o} geçirdiğim o beş dakikayı geri isterim.", "Hâkim beye selam söyleyin.", "Dürüst olayım, sizi hafife almışım.", "Neyse, en azından artık ifade vermeyeceğim.",
];
const OYUNCU_BAS = ["Evet, bendim. Ve oturup kendi katilimi, yani kendimi aradım.", "Bütün oyun boyunca yüzümden belli olmasın diye uğraştım.", "{b}, sana söyleyecektim ama önce kareyi işaretledin.", "Kendi ifademi okurken bile inandım kendime."];
const OYUNCU_SON = ["{b} beni ele verdi ama olsun, hâlâ onu seviyorum.", "{b}, kefaletimi yatırırsan akşam yemeği benden.", "{b} bundan sonra bana arkasını dönmesin.", "Görüş gününde {b} gelsin, başkasını istemem.", "{b}, bunu ailelere anlatmayalım."];
const HAYVAN_MEKTUP = {
  c: ["Miyav. {k} mamamı beş dakika geç verdi.", "Mrrr. {k} koltuğuma oturdu. Benim koltuğuma. Uyarmak için bakmıştım.", "Miyav miyav. Bardağı masadan ben ittim, {kE} denk geldi. Yine olsa yine iterim."],
  d: ["Hav. {k} topu atıyormuş gibi yaptı ama atmadı.", "Hav hav. {k} \"gezmeye gidiyoruz\" dedi, veterinere gittik.", "Hırr. Kemiğimi {k} sakladı. Bulunca olanlar oldu. Kuyruğum için özür dilerim."],
};
const HAYVAN_SON = { c: "Pişman değilim. Şimdi uyuyacağım.", d: "Çok pişmanım. Yine de beni sevin." };
function karma(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/* v: vaka, id: numarası, baska: katil oyuncuysa öbür oyuncunun adı */
export function itiraf(v, id, baska) {
  const kat = v.kisi[v.katil], k = v.kisi[v.V].ad, sec = (l, t) => l[karma(id + "|" + t) % l.length], oda = v.P.odalar[v.P.oda[v.coz[v.katil]]].da;
  const o = /(?:[dt][ae])yd[ıi]$/.test(oda) ? oda.replace(/yd[ıi]$/, "") : "Orada";
  const koy = (t) => t.replace(/\{(kE|kI|kN|k|o|b)\}/g, (_, a) => ({ kE: e_(k), kI: i_(k), kN: in_(k), k, o, b: baska })[a]);
  const l = HAYVAN_MEKTUP[kat.t] ? [sec(HAYVAN_MEKTUP[kat.t], "h"), HAYVAN_SON[kat.t]] : [sec(kat.oy ? OYUNCU_BAS : BAS, "b"), sec(NEDEN[v.mekan] || NEDEN["*"], "n"), sec(kat.oy ? OYUNCU_SON : SON, "s")];
  // cümle ortasında oda adı küçük harfle başlar
  return l.map(koy).join(" ").replace(/(\p{Ll}+ )(\p{Lu}\p{Ll}*)(?=[^.]*)/gu, (m, a, w) => (o.startsWith(w) ? a + w.toLocaleLowerCase("tr") : m));
}

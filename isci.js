// Özel vakayı arka planda üretir; zor seviyede birkaç saniye sürebilir, ekran donmasın diye ayrı çalışır.
import { ozelVaka } from "./vaka.js?v=20";
onmessage = (e) => { try { postMessage({ d: ozelVaka(e.data.id, e.data.oz).deneme }); } catch (x) { postMessage({ hata: String(x) }); } };

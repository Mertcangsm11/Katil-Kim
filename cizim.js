// Katil Kim? — ev planı ve eşya çizimleri (her kare 100x100 birim)
const K = "#26302d", C = (d, f, e = "") => `<path d="${d}" fill="${f}" stroke="${K}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" ${e}/>`;
const RR = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${K}" stroke-width="4"/>`;
const O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${K}" stroke-width="4"/>`;
const L = (d, w = 3, s = K) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const CIZ = {
  sandalye: () => RR(20, 12, 60, 20, 9, "#2f7f86") + RR(24, 28, 52, 52, 10, "#4fa7ad") + L("M31 80v8M69 80v8", 5),
  yatak: () => RR(8, 12, 184, 76, 8, "#8a5a3b") + RR(16, 18, 170, 64, 7, "#fbf6ea") + RR(24, 28, 34, 44, 9, "#fff") + RR(74, 18, 112, 64, 7, "#c9574a") + L("M92 20v60", 4, "#fbf6ea"),
  hali: () => RR(10, 14, 180, 72, 4, "#8f3f5b") + `<rect x="22" y="25" width="156" height="50" rx="2" fill="none" stroke="#f0cf8a" stroke-width="4"/>` + `<path d="M100 32l22 18-22 18-22-18z" fill="#f0cf8a"/>` + L("M10 22H4M10 36H4M10 50H4M10 64H4M10 78H4M190 22h6M190 36h6M190 50h6M190 64h6M190 78h6"),
  masa: () => L("M22 78v12M78 78v12", 7) + RR(10, 20, 80, 60, 7, "#b97b45") + L("M20 40h38M34 60h44", 3, "#8a5630"),
  bitki: () => C("M50 60C20 56 14 34 18 22c18 2 30 14 32 38z", "#4d8a4a") + C("M50 60c30-4 36-26 32-38-18 2-30 14-32 38z", "#5f9f56") + C("M50 60C38 40 40 18 50 8c10 10 12 32 0 52z", "#76b566") + C("M30 58h40l-6 32H36z", "#c96a3d"),
  tv: () => L("M34 88h32M50 74v14", 6) + RR(8, 16, 84, 58, 7, "#2b3338") + RR(17, 24, 66, 42, 3, "#7fc4d6") + L("M28 54l14-18M46 54l10-13", 4, "#e8f7fb"),
  kitaplik: () => RR(10, 8, 80, 84, 5, "#7a4e2d") + `<path d="M18 16h64v30H18zM18 54h64v30H18z" fill="#4b2f1b"/>` + [["#d9584a", 21, 20, 26], ["#e9b44c", 32, 24, 22], ["#4fa7ad", 43, 18, 28], ["#f3ead7", 62, 22, 24], ["#5f9f56", 21, 60, 24], ["#c9574a", 40, 56, 28], ["#e9b44c", 51, 62, 22], ["#7d9fc9", 68, 58, 26]].map(([f, x, y, h]) => `<rect x="${x}" y="${y}" width="9" height="${h}" fill="${f}"/>`).join(""),
  lamba: () => L("M50 46v38", 6) + RR(32, 82, 36, 9, 4, "#6b5f55") + C("M34 12h32l16 38H18z", "#f6cf5f"),
  kasa: () => RR(12, 14, 76, 70, 6, "#7b8a90") + RR(21, 23, 58, 52, 3, "#a3b1b6") + O(50, 49, 14, "#dfe6e8") + L("M50 37v24M38 49h24", 4) + L("M22 86v5M78 86v5", 7),
  piyano: () => C("M12 86V30C12 14 40 8 56 16c14 8 8 24 22 28 12 4 12 14 12 20v22z", "#2f2a2c") + `<rect x="15" y="68" width="72" height="16" fill="#fbf6ea"/>` + L("M27 68v16M39 68v16M51 68v16M63 68v16M75 68v16", 3),
};
export const ikon = (t, s = 34) => `<svg width="${t === "yatak" || t === "hali" ? s * 2 : s}" height="${s}" viewBox="0 0 ${t === "yatak" || t === "hali" ? 200 : 100} 100" aria-hidden="true">${CIZ[t]()}</svg>`;
const RENK = [["#ecd9b0", "#e2cb9b"], ["#c8dabf", "#b9cdaf"], ["#d3d8d6", "#c4cbc8"], ["#dfbe97", "#d3af85"], ["#cbc2ab", "#bdb39a"], ["#e9e6dc", "#dbd7ca"], ["#efdf97", "#e4d184"]];   // mavi ve pembe oyuncu önerilerine ayrıldı
export function planSVG(P) {
  const N = P.N, W = N * 100, gb = `viewBox="-10 -10 ${W + 20} ${W + 20}"`; let z = "", ds = "", cam = "", du = "";
  for (let q = 0; q < N * N; q++) { const r = (q / N) | 0, c = q % N, k = RENK[P.odalar[P.oda[q]].renk]; z += `<rect x="${c * 100}" y="${r * 100}" width="100.5" height="100.5" fill="${k[(r + c) % 2]}"/>`; }
  for (let i = 1; i < N; i++) z += `<path d="M${i * 100} 0V${W}M0 ${i * 100}H${W}" stroke="#26302d" stroke-opacity=".22" stroke-width="2.5"/>`;
  for (const n of P.nesne) ds += `<g transform="translate(${n.c * 100} ${n.r * 100})${n.yon ? " translate(100 0) rotate(90)" : ""}">${CIZ[n.tip]()}</g>`;
  for (const o of P.odalar) du += `<rect x="${o.c * 100}" y="${o.r * 100}" width="${o.w * 100}" height="${o.h * 100}" fill="none" stroke="${K}" stroke-width="10"/>`;
  for (const [q, y] of Object.entries(P.cam)) {
    const r = (q / N) | 0, c = q % N, [x, t, w, h] = { u: [c * 100 + 14, -10, 72, 18], a: [c * 100 + 14, W - 8, 72, 18], s: [-10, r * 100 + 14, 18, 72], g: [W - 8, r * 100 + 14, 18, 72] }[y];
    cam += `<rect x="${x}" y="${t}" width="${w}" height="${h}" rx="4" fill="#8fe3ff" stroke="${K}" stroke-width="4"/>`;
  }
  // oda adları: odanın en boş kenar satırına
  let ad = ""; const etiket = {};   // etiket: oda adının üstünü (u) ya da altını (a) kapladığı kareler
  for (const o of P.odalar) {
    const fs = Math.min(2.85 * N, (o.w * 100 - 26) / (o.ad.length * 0.56)), w = o.ad.length * fs * 0.56 + 16, h = fs * 1.25;
    const dolu = (r) => { let s = 0; for (let c = o.c; c < o.c + Math.min(o.w, Math.ceil(w / 100)); c++) s += P.esya[r * N + c] ? 1 : 0; return s; };
    const alt = dolu(o.r + o.h - 1) <= dolu(o.r), x = o.c * 100 + 6, y = alt ? (o.r + o.h) * 100 - h - 6 : o.r * 100 + 6;
    for (let c = o.c; c < o.c + Math.min(o.w, Math.ceil((w + 6) / 100)); c++) etiket[(alt ? o.r + o.h - 1 : o.r) * N + c] = alt ? "a" : "u";
    ad += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 3}" fill="#26302d" fill-opacity=".86"/><text x="${x + w / 2}" y="${y + h * 0.76}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${o.ad}</text>`;
  }
  return { etiket, alt: `<svg class="pl" ${gb} aria-hidden="true">${z}${ds}${du}<rect x="-3" y="-3" width="${W + 6}" height="${W + 6}" rx="6" fill="none" stroke="${K}" stroke-width="14"/>${cam}</svg>`, ust: `<svg class="pl ad" ${gb} aria-hidden="true">${ad}</svg>` };
}

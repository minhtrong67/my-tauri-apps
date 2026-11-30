/** Draws the listening report as a PNG (canvas, 2x for sharp text) and returns it as base64. Colours come from the current theme. */

export interface ReportSlice { label: string; value: number; token: string }
export interface ReportData {
  title: string;
  period: string;
  generated: string;
  kpis: { label: string; value: string; sub?: string; good?: boolean | null }[];
  trend: { title: string; labels: string[]; values: number[]; every: number };
  donuts: { title: string; center: string; sub: string; slices: ReportSlice[] }[];
  lists: { title: string; rows: { name: string; sub?: string; n: number; text: string }[] }[];
  footer: string;
  empty: string;
}

const W = 1200;
const PAD = 48;
const SCALE = 2;
const FONT = 'system-ui, "Segoe UI Variable Text", "Segoe UI", Roboto, Arial, sans-serif';

const css = (token: string) => {
  if (token.startsWith('#')) return token;
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--fl-${token}`).trim();
  return v ? `rgb(${v})` : '#888';
};

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  c.beginPath();
  c.moveTo(x + tl, y);
  c.lineTo(x + w - tr, y); c.arcTo(x + w, y, x + w, y + tr, tr);
  c.lineTo(x + w, y + h - br); c.arcTo(x + w, y + h, x + w - br, y + h, br);
  c.lineTo(x + bl, y + h); c.arcTo(x, y + h, x, y + h - bl, bl);
  c.lineTo(x, y + tl); c.arcTo(x, y, x + tl, y, tl);
  c.closePath();
}

function fit(c: CanvasRenderingContext2D, text: string, max: number) {
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

const loadLogo = () =>
  new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = '/icon.png';
  });

export async function renderReport(d: ReportData): Promise<string> {
  const logo = await loadLogo();
  const rows = Math.max(...d.lists.map((l) => Math.max(l.rows.length, 1)));
  const H = 150 + 130 + 24 + 300 + 24 + 270 + 24 + (56 + rows * 54) + 24 + 56 + 24;
  const cv = document.createElement('canvas');
  cv.width = W * SCALE;
  cv.height = H * SCALE;
  const c = cv.getContext('2d');
  if (!c) throw new Error('canvas');
  c.scale(SCALE, SCALE);
  c.textBaseline = 'alphabetic';

  const bg = css('surface'), card = css('surface-container-low'), line = css('outline-variant'), ink = css('on-surface'), dim = css('on-surface-variant');
  const prim = css('primary'), onPrim = css('on-primary');
  const font = (w: number, s: number) => (c.font = `${w} ${s}px ${FONT}`);
  const text = (t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') => { c.fillStyle = color; c.textAlign = align; c.fillText(t, x, y); };
  const panel = (x: number, y: number, w: number, h: number) => {
    rr(c, x, y, w, h, 14); c.fillStyle = card; c.fill();
    c.strokeStyle = line; c.lineWidth = 1; c.stroke();
  };

  c.fillStyle = bg; c.fillRect(0, 0, W, H);

  // header band
  const g = c.createLinearGradient(0, 0, W, 150);
  g.addColorStop(0, css('primary'));
  g.addColorStop(1, css('tertiary'));
  c.fillStyle = g; c.fillRect(0, 0, W, 150);
  if (logo) { rr(c, PAD, 36, 78, 78, 18); c.save(); c.clip(); c.drawImage(logo, PAD, 36, 78, 78); c.restore(); }
  const tx = logo ? PAD + 100 : PAD;
  font(700, 34); text(d.title, tx, 80, onPrim);
  font(500, 18); c.globalAlpha = 0.9; text(d.period, tx, 112, onPrim); c.globalAlpha = 1;
  font(500, 15); c.globalAlpha = 0.85; text(d.generated, W - PAD, 112, onPrim, 'right'); c.globalAlpha = 1;
  font(700, 18); text('Fluent Music', W - PAD, 80, onPrim, 'right');

  let y = 150 + 24;

  // KPI tiles
  const gap = 16;
  const kw = (W - PAD * 2 - gap * (d.kpis.length - 1)) / d.kpis.length;
  d.kpis.forEach((k, i) => {
    const x = PAD + i * (kw + gap);
    panel(x, y, kw, 106);
    font(500, 14); text(fit(c, k.label.toUpperCase(), kw - 36), x + 18, y + 30, dim);
    let fs = 32;
    font(700, fs);
    while (fs > 18 && c.measureText(k.value).width > kw - 36) font(700, --fs);
    text(fit(c, k.value, kw - 36), x + 18, y + 68, ink);
    if (k.sub) { font(600, 13); text(fit(c, k.sub, kw - 36), x + 18, y + 92, k.good == null ? dim : k.good ? css('success') : css('error')); }
  });
  y += 106 + 24;

  // trend
  panel(PAD, y, W - PAD * 2, 300);
  font(700, 18); text(d.trend.title, PAD + 24, y + 38, ink);
  {
    const x0 = PAD + 24, x1 = W - PAD - 24, top = y + 70, bottom = y + 300 - 44;
    const max = Math.max(1, ...d.trend.values);
    c.strokeStyle = line; c.lineWidth = 1; c.setLineDash([4, 4]);
    for (const f of [0, 0.5, 1]) { const yy = bottom - f * (bottom - top); c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke(); }
    c.setLineDash([]);
    const n = d.trend.values.length;
    const slot = (x1 - x0) / n;
    const bw = Math.min(34, slot * 0.62);
    d.trend.values.forEach((v, i) => {
      const h = v ? Math.max(4, (v / max) * (bottom - top - 18)) : 2;
      const x = x0 + slot * i + (slot - bw) / 2;
      c.globalAlpha = v === max ? 1 : v ? 0.62 : 0.2;
      rr(c, x, bottom - h, bw, h, [5, 5, 0, 0]); c.fillStyle = prim; c.fill();
      c.globalAlpha = 1;
      if (v === max && v > 0) { font(600, 13); text(String(v), x + bw / 2, bottom - h - 6, dim, 'center'); }
      if (i % d.trend.every === 0) { font(500, 12); text(d.trend.labels[i], x + bw / 2, bottom + 22, dim, 'center'); }
    });
  }
  y += 300 + 24;

  // donuts
  const dw = (W - PAD * 2 - gap) / 2;
  d.donuts.forEach((dn, i) => {
    const x = PAD + i * (dw + gap);
    panel(x, y, dw, 270);
    font(700, 18); text(dn.title, x + 24, y + 38, ink);
    const cx = x + 24 + 80, cy = y + 70 + 80, R = 74, th = 24;
    const total = dn.slices.reduce((a, s) => a + s.value, 0);
    c.lineWidth = th; c.strokeStyle = css('surface-container-highest');
    c.beginPath(); c.arc(cx, cy, R - th / 2, 0, Math.PI * 2); c.stroke();
    let a = -Math.PI / 2;
    c.lineCap = 'butt';
    for (const s of dn.slices) {
      if (!s.value || !total) continue;
      const sweep = (s.value / total) * Math.PI * 2;
      c.strokeStyle = css(s.token);
      c.beginPath(); c.arc(cx, cy, R - th / 2, a, a + sweep - (dn.slices.length > 1 ? 0.02 : 0)); c.stroke();
      a += sweep;
    }
    font(700, 28); text(dn.center, cx, cy + 8, ink, 'center');
    font(500, 12); text(fit(c, dn.sub, 80), cx, cy + 28, dim, 'center');
    let ly = y + 86;
    for (const s of dn.slices.slice(0, 6)) {
      c.fillStyle = css(s.token); c.beginPath(); c.arc(x + 210, ly - 5, 6, 0, Math.PI * 2); c.fill();
      font(500, 15); text(fit(c, s.label, dw - 210 - 24 - 110), x + 226, ly, ink);
      font(600, 15); text(`${s.value}  ·  ${total ? Math.round((s.value / total) * 100) : 0}%`, x + dw - 24, ly, dim, 'right');
      ly += 30;
    }
  });
  y += 270 + 24;

  // top lists
  const lh = 56 + rows * 54;
  d.lists.forEach((l, i) => {
    const x = PAD + i * (dw + gap);
    panel(x, y, dw, lh);
    font(700, 18); text(l.title, x + 24, y + 38, ink);
    if (!l.rows.length) { font(500, 15); text(d.empty, x + 24, y + 80, dim); }
    const max = Math.max(1, ...l.rows.map((r) => r.n));
    l.rows.forEach((r, j) => {
      const ry = y + 56 + j * 54;
      font(700, 15); text(String(j + 1), x + 24, ry + 26, dim);
      font(600, 15); text(fit(c, r.name, dw - 48 - 36 - 90), x + 56, ry + 22, ink);
      font(500, 13); if (r.sub) text(fit(c, r.sub, dw - 48 - 36 - 90), x + 56, ry + 40, dim);
      font(600, 14); text(r.text, x + dw - 24, ry + 22, dim, 'right');
      const bw2 = dw - 48 - 36 - 90;
      rr(c, x + 56, ry + (r.sub ? 46 : 32), bw2, 4, 2); c.fillStyle = css('surface-container-highest'); c.fill();
      rr(c, x + 56, ry + (r.sub ? 46 : 32), Math.max(4, (r.n / max) * bw2), 4, 2); c.fillStyle = css(i === 0 ? 'primary' : 'tertiary'); c.fill();
    });
  });
  y += lh + 24;

  // footer
  c.strokeStyle = line; c.lineWidth = 1; c.beginPath(); c.moveTo(PAD, y); c.lineTo(W - PAD, y); c.stroke();
  font(500, 14); text(d.footer, PAD, y + 30, dim);
  text('Fluent Music', W - PAD, y + 30, dim, 'right');

  return cv.toDataURL('image/png').split(',')[1];
}

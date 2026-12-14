// All measurements here are in output pixels, except for imagePage (PDF points).
export const MAX_EDGE = 8192;
export const MAX_AREA = 16_000_000;
export const mm = 72 / 25.4;
export const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const median = (numbers) => {
  const list = numbers.slice().sort((a, b) => a - b);
  return (list[Math.floor(list.length / 2)] + list[Math.floor((list.length - 1) / 2)]) / 2;
};

export function measure(item, ppi = 300) {
  const factor = item.pdf ? ppi / 72 : 1;
  const w = item.w * factor,
    h = item.h * factor;
  return item.turn % 2 ? { w: h, h: w } : { w, h };
}

export function recommend(items, ppi, target = 1.45, label = 0) {
  const sizes = items.map((item) => measure(item, ppi));
  const count = items.length;
  const aspect = Math.exp(median(sizes.map((s) => Math.log(s.w / s.h))));
  // Vector PDF pages can be redrawn. Let the photos set the useful pixel
  // budget for mixed documents, so a PDF does not inflate small photos.
  const photos = sizes.filter((_, i) => !items[i].pdf);
  const long = clamp(median((photos.length ? photos : sizes).map((s) => Math.max(s.w, s.h))), 32, 1440);
  const w = long * Math.min(1, aspect),
    h = long * Math.min(1, 1 / aspect);
  // Prefer complete rows and an easily viewed overall shape. Very wide and
  // very tall images tend to benefit from fewer or more columns respectively.
  let best = Infinity,
    columns = 1;
  for (let c = 1; c <= count; c++) {
    const r = Math.ceil(count / c);
    const blank = (c * r - count) / count;
    const panelAspect = w / (h + label * Math.min(w, h));
    const score = 2.9 * blank + Math.abs(Math.log(((c / r) * panelAspect) / target)) + 0.24 * Math.abs(Math.log(c / r)) + (r > c ? 0.15 : 0);
    if (score < best) {
      best = score;
      columns = c;
    }
  }
  return { columns, w, h };
}

export function layout(items, options) {
  const { ppi, spacing, size, labels, cover } = options;
  const n = items.length;
  const paper = (w, h) => [Math.round((w * ppi) / 25.4), Math.round((h * ppi) / 25.4)];
  const presets = {
    square: [2400, 2400],
    slide: [1920, 1080],
    custom: options.custom,
    a4: paper(210, 297),
    a4wide: paper(297, 210),
    a3: paper(297, 420),
    a3wide: paper(420, 297),
  };
  const target = size === "auto" ? 1.45 : presets[size][0] / presets[size][1];
  const caption = labels === "none" ? 0 : 0.135;
  const suggested = recommend(items, ppi, target, caption);
  const cols = options.four ? 2 : clamp(options.columns || suggested.columns, 1, n);
  const rows = options.four ? 2 : Math.ceil(n / cols);
  const capacity = cols * rows;
  const sheets = Math.ceil(n / capacity);
  const gutter = spacing / 100;
  const gap = Math.min(suggested.w, suggested.h) * gutter;
  const cap = Math.min(suggested.w, suggested.h) * caption;
  const sw = cols * suggested.w + (cols + 1) * gap;
  const sh = rows * (suggested.h + cap) + (rows + 1) * gap;
  const scale = Math.min(1, MAX_EDGE / Math.max(sw, sh), Math.sqrt(MAX_AREA / (sw * sh)));
  const auto = [Math.max(32, Math.floor(sw * scale + 0.00001)), Math.max(32, Math.floor(sh * scale + 0.00001))];
  const [width, height] = size === "auto" ? auto : presets[size];
  // Solve for the short edge of a panel with proportional gutters and captions.
  const unit = Math.min(width / (cols + (cols + 1) * gutter), height / (rows * (1 + caption) + (rows + 1) * gutter));
  const g = unit * gutter,
    line = unit * caption;
  const cw = (width - g * (cols + 1)) / cols;
  const ch = (height - g * (rows + 1)) / rows - line;
  let enlarged = 0,
    maxScale = 1;
  const panels = items.map((item, i) => {
    const row = Math.floor((i % capacity) / cols);
    const used = options.four ? cols : Math.min(cols, n - row * cols);
    const x = g + ((i % cols) + (cols - used) / 2) * (cw + g);
    const y = g + row * (ch + line + g);
    const { w, h } = measure(item, ppi);
    const factor = (cover ? Math.max : Math.min)(cw / w, ch / h);
    if (!item.pdf && factor > 1.005) {
      enlarged++;
      maxScale = Math.max(maxScale, factor);
    }
    return { x, y, cw, ch, line, w: w * factor, h: h * factor };
  });
  return { cols, rows, capacity, sheets, width, height, panels, suggested, auto, enlarged, maxScale, unit };
}

export function imagePage(item, paper, margin) {
  const { w, h } = measure(item);
  const [short, long] = paper === "letter" ? [612, 792] : [210 * mm, 297 * mm];
  let [width, height] = w > h ? [long, short] : [short, long];
  if (item.pdf || paper === "original") {
    const scale = item.pdf ? 1 : 72 / 300;
    return { width: w * scale, height: h * scale, w: w * scale, h: h * scale };
  }
  const scale = Math.min((width - 2 * margin * mm) / w, (height - 2 * margin * mm) / h);
  return { width, height, w: w * scale, h: h * scale };
}

export function pageRange(text, count) {
  const pages = new Set();
  for (const part of text.split(",")) {
    const match = /^\s*(\d+)\s*(?:[-–—]\s*(\d+)\s*)?$/.exec(part);
    if (!match) throw Error("Enter page numbers or ranges separated by commas.");
    const start = Number(match[1]),
      end = Number(match[2] || start);
    if (start < 1 || end > count || start > end) throw Error("Use increasing ranges between 1 and " + count + ".");
    for (let i = start; i <= end; i++) pages.add(i - 1);
  }
  return [...pages];
}

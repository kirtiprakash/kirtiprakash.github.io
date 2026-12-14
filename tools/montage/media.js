import { imagePage, measure } from "./layout.js?v=2";

const fail = (message) => {
  throw Error(message);
};
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export function encode(c, type) {
  return new Promise((resolve, reject) =>
    c.toBlob(
      (blob) => {
        if (!blob) reject(Error("The browser could not encode this canvas. Try a smaller size."));
        else resolve(blob);
      },
      type,
      0.96
    )
  );
}

export function thumbnail(image, edge = 690) {
  const scale = Math.min(1, edge / Math.max(image.width, image.height));
  const out = canvas(image.width * scale, image.height * scale);
  const ctx = out.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, out.width, out.height);
  return out;
}

async function decode(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      fail("Cannot decode this image. Try a PNG or JPG copy.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

async function pdfImage(page, edge) {
  const v = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: edge / Math.max(v.width, v.height) });
  const c = canvas(viewport.width, viewport.height);
  try {
    await page.render({ canvasContext: c.getContext("2d"), viewport }).promise;
  } finally {
    page.cleanup();
  }
  return c;
}

export async function readFile(file, progress) {
  const name = file.name;
  if (file.type === "application/pdf" || /\.pdf$/i.test(name)) {
    const pdfjs = await import("./lib/pdf.min.js");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./lib/pdf.worker.min.js", import.meta.url).href;
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false,
      useSystemFonts: true,
      enableXfa: false,
      stopAtErrors: true,
    });
    try {
      const pdf = await task.promise,
        items = [];
      if (!pdf.numPages) fail("This PDF has no pages.");
      for (let number = 1; number <= pdf.numPages; number++) {
        progress("Reading " + name + " · " + number + " of " + pdf.numPages);
        const page = await pdf.getPage(number);
        const v = page.getViewport({ scale: 1 });
        const thumb = await pdfImage(page, pdf.numPages > 40 ? 320 : 640);
        items.push({ file, name, pdf, number, w: v.width, h: v.height, thumb, turn: 0 });
      }
      return items;
    } catch (e) {
      await task.destroy().catch(() => {});
      if (e.name === "PasswordException") fail("Please choose an unlocked PDF.");
      fail("Unable to read this PDF. Try an unencrypted, flattened copy.");
    }
  }
  if (!/\.(png|jpe?g|jfif|webp|avif|gif|bmp)$/i.test(name) && !/^image\/(png|jpe?g|webp|avif|gif|bmp)$/i.test(file.type)) {
    fail("Unsupported format. Add PDF, PNG, JPG, WebP, AVIF, GIF or BMP files.");
  }
  const img = await decode(file);
  try {
    return [{ file, name, w: img.width, h: img.height, thumb: thumbnail(img), turn: 0 }];
  } finally {
    img.close?.();
  }
}

export function fileLabel(item) {
  return item.name + (item.pdf ? " · p. " + item.number : "");
}

function panelLabel(item, style, index) {
  if (style === "names") return fileLabel(item);
  if (style === "numbers") return String(index + 1);
  let alpha = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) alpha = String.fromCharCode(65 + ((n - 1) % 26)) + alpha;
  return alpha;
}

function drawImage(ctx, src, turn, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((turn * Math.PI) / 2);
  if (turn % 2) ctx.drawImage(src, -h / 2, -w / 2, h, w);
  else ctx.drawImage(src, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function panel(ctx, src, item, index, p, options) {
  const { x, y, cw, ch, w, h, line } = p;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, cw, ch);
  ctx.clip();
  drawImage(ctx, src, item.turn, x + cw / 2, y + ch / 2, w, h);
  ctx.restore();
  if (!line) return;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.font = "600 " + line * 0.69 + "px Arial, sans-serif";
  let text = panelLabel(item, options.labels, index);
  if (ctx.measureText(text).width > cw) {
    while (text.length > 1 && ctx.measureText(text + "…").width > cw) text = text.slice(0, -1);
    text += "…";
  }
  ctx.fillStyle = options.background === "#121c25" ? "#fff" : "#182e43";
  ctx.fillText(text, x, y + ch + 0.56 * line, cw);
  ctx.restore();
}

function prepare(c, width, height, scale, bg) {
  c.width = Math.max(1, Math.round(width * scale));
  c.height = Math.max(1, Math.round(height * scale));
  const ctx = c.getContext("2d");
  if (!ctx) fail("Unable to draw this canvas. Reduce its size and retry.");
  ctx.scale(c.width / width, c.height / height);
  if (bg !== "transparent") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  c.classList.toggle("transparent", bg === "transparent");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

export function preview(c, items, selected, plan, options, merge, edge) {
  const item = items[selected];
  if (!item) return;
  const { width, height, w, h } = merge ? imagePage(item, options.paper, options.margin) : plan;
  const ctx = prepare(c, width, height, edge / Math.max(width, height), merge ? "#fff" : options.background);
  if (merge) drawImage(ctx, item.thumb, item.turn, width / 2, height / 2, w, h);
  else {
    const start = Math.floor(selected / plan.capacity) * plan.capacity;
    for (let i = start; i < Math.min(start + plan.capacity, items.length); i++) {
      panel(ctx, items[i].thumb, items[i], i, plan.panels[i], options);
    }
  }
}

async function pdfLibrary() {
  if (!window.PDFLib) await import("./lib/pdf-lib.min.js");
  return window.PDFLib;
}

async function original(item, edge) {
  if (item.pdf) return pdfImage(await item.pdf.getPage(item.number), Math.min(4096, Math.ceil(edge)));
  if (item.sample) return item.sample;
  return decode(item.file);
}

// A canvas encoder usually writes 96 ppi. Store the selected density in the
// PNG pHYs or JPEG JFIF header so the print dimensions travel with the file.
async function withDensity(blob, ppi) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const data = new DataView(bytes.buffer);
  if (blob.type === "image/jpeg") {
    if (data.getUint16(2) === 0xffe0 && data.getUint32(6) === 0x4a464946) {
      bytes[13] = 1;
      data.setUint16(14, ppi);
      data.setUint16(16, ppi);
      return new Blob([bytes], { type: blob.type });
    }
    const header = new Uint8Array([255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, ppi >> 8, ppi & 255, ppi >> 8, ppi & 255, 0, 0]);
    return new Blob([bytes.subarray(0, 2), header, bytes.subarray(2)], { type: blob.type });
  }
  const chunk = new Uint8Array(21),
    v = new DataView(chunk.buffer);
  v.setUint32(0, 9);
  v.setUint32(4, 0x70485973);
  v.setUint32(8, Math.round(ppi / 0.0254));
  v.setUint32(12, Math.round(ppi / 0.0254));
  chunk[16] = 1;
  v.setUint32(17, checksum(chunk.subarray(4, 17)));
  for (let i = 8; i + 12 <= bytes.length; i += 12 + data.getUint32(i)) {
    const type = data.getUint32(i + 4);
    if (type === 0x70485973 || type === 0x49444154) {
      const skip = type === 0x70485973 ? 12 + data.getUint32(i) : 0;
      return new Blob([bytes.subarray(0, i), chunk, bytes.subarray(i + skip)], { type: blob.type });
    }
  }
  return blob;
}

// CRC-32 for PNG density chunks and uncompressed ZIP entries.
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
  return i;
});
function checksum(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// Images are already compressed. Store them directly to avoid re-encoding
// and keep a single user-initiated download even for large sets of sheets.
async function sheetArchive(blobs, extension) {
  const parts = [],
    directory = [];
  let offset = 0,
    directorySize = 0;
  if (blobs.length > 65535) fail("Too many sheets for one archive.");
  for (const [index, blob] of blobs.entries()) {
    const name = new TextEncoder().encode("sheet-" + String(index + 1).padStart(3, "0") + "." + extension);
    const crc = checksum(new Uint8Array(await blob.arrayBuffer()));
    const local = new Uint8Array(30 + name.length),
      l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(4, 20, true);
    l.setUint16(12, 33, true);
    l.setUint32(14, crc, true);
    l.setUint32(18, blob.size, true);
    l.setUint32(22, blob.size, true);
    l.setUint16(26, name.length, true);
    local.set(name, 30);
    const central = new Uint8Array(46 + name.length),
      d = new DataView(central.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    central.set(local.subarray(4, 30), 6);
    d.setUint32(42, offset, true);
    central.set(name, 46);
    parts.push(local, blob);
    directory.push(central);
    offset += local.length + blob.size;
    directorySize += central.length;
    if (offset + directorySize > 0xffffffff) fail("Archive too large. Download separate sheets.");
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, blobs.length, true);
  end.setUint16(10, blobs.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end.buffer], { type: "application/zip" });
}

export async function collageFile(items, plan, options, progress, singleSheet = null) {
  const out = canvas(plan.width, plan.height);
  const first = singleSheet ?? 0;
  const last = singleSheet === null ? plan.sheets : first + 1;
  const images = [];
  const doc = options.format === "PDF" ? await (await pdfLibrary()).PDFDocument.create() : null;
  try {
    for (let sheet = first; sheet < last; sheet++) {
      const ctx = prepare(out, plan.width, plan.height, 1, options.background);
      const start = sheet * plan.capacity;
      for (let i = start; i < Math.min(items.length, start + plan.capacity); i++) {
        progress("Drawing panel " + (i + 1) + " of " + items.length + "…");
        const p = plan.panels[i],
          item = items[i];
        const src = await original(item, Math.max(p.w, p.h));
        try {
          panel(ctx, src, item, i, p, options);
        } finally {
          src.close?.();
          if (item.pdf) src.width = 0;
        }
      }
      const blob = await encode(out, options.format === "JPG" ? "image/jpeg" : "image/png");
      if (doc) {
        const w = (plan.width * 72) / options.ppi,
          h = (plan.height * 72) / options.ppi;
        const page = doc.addPage([w, h]),
          image = await doc.embedPng(await blob.arrayBuffer());
        page.drawImage(image, { x: 0, y: 0, width: w, height: h });
      } else images.push(await withDensity(blob, options.ppi));
    }
    if (doc) {
      progress("Creating PDF…");
      return new Blob([await doc.save()], { type: "application/pdf" });
    }
    if (images.length === 1) return images[0];
    progress("Packing " + images.length + " sheets…");
    return await sheetArchive(images, options.format.toLowerCase());
  } finally {
    out.width = 0;
  }
}

export async function mergeFile(items, options, progress) {
  const lib = await pdfLibrary(),
    doc = await lib.PDFDocument.create();
  const copies = new Map();
  for (const item of items) {
    const pos = doc.getPageCount() + 1;
    progress("Preparing page " + pos + " of " + items.length + "…");
    if (item.pdf) {
      if (!copies.has(item.pdf)) {
        const group = items.filter((entry) => entry.pdf === item.pdf);
        const source = await lib.PDFDocument.load(await item.file.arrayBuffer());
        const pages = await doc.copyPages(
          source,
          group.map((entry) => entry.number - 1)
        );
        copies.set(item.pdf, new Map(group.map((entry, i) => [entry, pages[i]])));
      }
      const page = copies.get(item.pdf).get(item);
      page.setRotation(lib.degrees((page.getRotation().angle + 90 * item.turn) % 360));
      doc.addPage(page);
    } else {
      const { width, height, w, h } = imagePage(item, options.paper, options.margin);
      const page = doc.addPage([width, height]),
        src = await original(item);
      const dims = measure(item);
      // Limit working memory for phone photos while retaining enough pixels for print.
      const scale = Math.min(1, Math.sqrt(16000000 / (dims.w * dims.h)), 8192 / Math.max(dims.w, dims.h));
      const raster = canvas(dims.w * scale, dims.h * scale);
      try {
        const ctx = prepare(raster, raster.width, raster.height, 1, "white");
        drawImage(ctx, src, item.turn, raster.width / 2, raster.height / 2, raster.width, raster.height);
        const jpeg = item.sample || /jpe?g/i.test(item.file.type);
        const bytes = await (await encode(raster, jpeg ? "image/jpeg" : "image/png")).arrayBuffer();
        const image = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
        page.drawImage(image, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h });
      } finally {
        src.close?.();
        raster.width = 0;
      }
    }
  }
  progress("Saving PDF…");
  return new Blob([await doc.save()], { type: "application/pdf" });
}

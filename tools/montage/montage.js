import { clamp, layout, MAX_AREA, MAX_EDGE, pageRange } from "./layout.js?v=2";
import { readFile, thumbnail, preview, collageFile, mergeFile, fileLabel } from "./media.js?v=2";
import { illustration } from "./samples.js";

const el = (id) => document.getElementById(id);
const val = (id) => el(id).value;
const set = (id, text) => {
  el(id).textContent = text;
};
const show = (id, visible) => {
  el(id).hidden = !visible;
};
const press = (button, active) => button.setAttribute("aria-pressed", String(active));
const number = (id) => Number(val(id));
const listen = (id, fn) => el(id).addEventListener("click", fn);
const countOf = (n, noun) => n + " " + noun + (n === 1 ? "" : "s");
const pixels = (w, h) => w + " × " + h + " px";
let items = [],
  selected = 0,
  merge = false,
  grid = "auto",
  busy = false,
  dragging = null;
let plan,
  options,
  modeChosen = false;
const undoStack = [];
const openPdfs = new Set();
const sheetIndex = () => Math.floor(selected / plan.capacity);
const examples = () => Boolean(items[0]?.sample);

function settings() {
  const columns = grid === "custom" ? number("columns") : grid === "auto" || grid === "four" ? 0 : Number(grid);
  return {
    columns,
    four: grid === "four",
    spacing: number("gap"),
    ppi: number("ppi"),
    size: val("size"),
    custom: [number("width"), number("height")],
    labels: val("labels"),
    cover: val("fit") === "cover",
    background: val("background"),
    format: val("format"),
    paper: val("paper"),
    margin: number("margin"),
  };
}

function indicateBusy(value) {
  busy = value;
  el("add").disabled = value;
  el("editor").inert = value;
  el("editor").setAttribute("aria-busy", String(value));
}
function replace(next, focus = 0) {
  // Deleted pages stay available for Undo, including the last page of a PDF.
  const live = new Set(next.filter((item) => item.pdf).map((item) => item.pdf));
  for (const edit of undoStack) for (const { item } of edit.removed) if (item.pdf) live.add(item.pdf);
  for (const pdf of openPdfs)
    if (!live.has(pdf)) {
      openPdfs.delete(pdf);
      pdf.destroy().catch(() => {});
    }
  for (const pdf of live) openPdfs.add(pdf);
  const lastEdit = undoStack.at(-1);
  show("undoBar", !!lastEdit);
  set("deletedText", lastEdit ? lastEdit.message : "");
  items = next;
  selected = clamp(focus, 0, Math.max(0, items.length - 1));
  if (grid !== "custom" && grid !== "four") grid = "auto";
  el("columns").max = String(items.length || 1);
  el("columns").value = clamp(number("columns"), 1, items.length || 1);
  el("range").value = "";
  set("rangeError", "");
  buildStrip();
  render();
}

function deletePages(indices) {
  if (busy || !indices.length) return;
  const targets = new Set(indices);
  const removed = [];
  const next = items.filter((item, index) => {
    if (!targets.has(index)) return true;
    removed.push({ item, index });
    return false;
  });
  if (!removed.length) return;
  const first = removed[0].index;
  const kind = merge || removed[0].item.pdf ? "Page " : "Image ";
  const message = removed.length === 1 ? kind + (first + 1) + " deleted." : removed.length + " pages deleted.";
  undoStack.push({ removed, focus: selected, message });
  replace(next, first);
}

function undoDeletion() {
  if (busy || !undoStack.length) return;
  const { removed, focus, order } = undoStack.pop();
  if (order) {
    const existed = new Set(order);
    replace([...order, ...items.filter((item) => !existed.has(item))], focus);
    return;
  }
  const restored = items.slice();
  for (const { item, index } of removed) restored.splice(index, 0, item);
  replace(restored, focus);
}

async function addFiles(files) {
  if (busy || !files.length) return;
  indicateBusy(true);
  set("problem", "");
  set("exportStatus", "");
  const incoming = [],
    errors = [];
  try {
    for (const file of files) {
      set("notice", "Reading " + file.name + "…");
      try {
        const loaded = await readFile(file, (text) => set("notice", text));
        for (const item of loaded) incoming.push(item);
      } catch (err) {
        errors.push(file.name + " — " + err.message);
      }
    }
    if (incoming.length) {
      const base = examples() ? [] : items;
      if (!base.length) {
        undoStack.length = 0;
        if (!modeChosen) merge = incoming.every((item) => item.pdf);
      }
      replace([...base, ...incoming], base.length);
    }
  } finally {
    indicateBusy(false);
    set("notice", "");
    set("problem", errors.join("\n"));
  }
}

function miniGrid(c, r, n) {
  const icon = document.createElement("span");
  icon.className = "mini";
  icon.setAttribute("aria-hidden", "true");
  const cols = Math.min(7, c),
    rows = Math.min(6, r);
  icon.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
  icon.style.gridTemplateRows = "repeat(" + rows + ", " + (r === 1 ? ".72rem" : "1fr") + ")";
  if (c === 1) icon.style.width = "1.05rem";
  for (let i = 0; i < Math.min(n, cols * rows); i++) icon.append(document.createElement("i"));
  return icon;
}

function layoutButtons() {
  const n = items.length,
    c = plan.suggested.columns,
    r = Math.ceil(n / c);
  const alt = c !== r ? r : n === 4 ? 4 : Math.min(n, Math.ceil(n / Math.max(1, r - 1)));
  const suggestedFour = c === 2 && r === 2;
  const choices = [["auto", c]];
  if (!suggestedFour) choices.push(["four", 2]);
  if (n > 1 && !(alt === 2 && Math.ceil(n / alt) === 2)) choices.push([String(alt), alt]);
  choices.push(["custom", 0]);
  const key = [n, c, alt].join("/");
  if (el("layouts").dataset.key !== key) {
    el("layouts").replaceChildren();
    el("layouts").dataset.key = key;
    for (const [kind, cols] of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.kind = kind;
      if (cols) {
        const rows = kind === "four" ? 2 : Math.ceil(n / cols);
        const four = cols === 2 && rows === 2;
        if (kind === "auto") {
          const badge = document.createElement("small");
          badge.textContent = "Suggested";
          button.append(badge);
        }
        button.append(miniGrid(cols, rows, four ? 4 : n), cols + " × " + rows);
        button.setAttribute("aria-label", cols + " × " + rows);
        button.title = countOf(cols, "column") + " × " + countOf(rows, "row");
      } else {
        button.innerHTML = '<svg aria-hidden="true"><use href="#icon-sliders"/></svg>Custom';
        button.title = "Set the number of columns";
      }
      button.onclick = () => {
        if (kind === "custom" && grid !== "custom") el("columns").value = Math.min(plan.cols, n);
        modeChosen = true;
        grid = kind === "auto" && suggestedFour ? "four" : kind;
        render();
      };
      el("layouts").append(button);
    }
  }
  const active = grid === "four" && suggestedFour ? "auto" : grid;
  for (const button of el("layouts").children) press(button, button.dataset.kind === active);
  show("columnRow", grid === "custom");
  show("strips", grid === "custom" && n > 1);
  set("rowCount", countOf(plan.rows, "row"));
}

function render() {
  const n = items.length;
  set("exportStatus", "");
  press(el("collage"), !merge);
  press(el("merge"), merge);
  show("collageSettings", !merge && n);
  show("mergeSettings", merge && n);
  show("formatRow", !merge && n);
  show("arrange", n && !examples());
  show("preview", n);
  show("empty", !n);
  const paging = n && (merge || (grid === "four" && n > 4));
  show("pager", paging);
  show("hint", !paging);
  show("deletePage", merge && n);
  show("remove", !merge);
  set("removeLabel", items[selected]?.pdf ? "Delete page" : "Delete image");
  show("settings", n);
  el("editor").classList.toggle("blank", !n);
  el("enlarge").disabled = !n;
  set("countText", examples() ? countOf(n, "sample image") : countOf(n, merge ? "page" : "item"));
  set("hint", examples() ? "Drop PDF, PNG, JPG or other images here" : n ? "Drop or paste to add more" : "Add files to begin");
  if (!n) return;
  if (val("format") !== "PNG" && val("background") === "transparent") el("background").value = "#ffffff";
  el("background").querySelector("[value=transparent]").disabled = val("format") !== "PNG";
  el("background").querySelector("[value=transparent]").textContent = val("format") === "PNG" ? "Transparent" : "Transparent (PNG only)";
  options = settings();
  let error = "";
  if (grid === "custom" && (!el("columns").checkValidity() || !options.columns)) {
    error = "Enter a whole number of columns from 1 to " + n + ".";
    options.columns = 1;
  }
  if (
    options.size === "custom" &&
    (options.custom.some((x) => !Number.isInteger(x) || x < 32 || x > MAX_EDGE) || options.custom[0] * options.custom[1] > MAX_AREA)
  ) {
    error = "Use 32–8,192 pixels per side, up to 16 million pixels in total.";
    options.size = "auto";
  }
  plan = layout(items, options);
  if (grid !== "auto" && grid !== "custom" && grid !== "four" && el("layouts").dataset.key?.split("/")[1] !== String(plan.suggested.columns)) {
    grid = "auto";
    options.columns = 0;
    plan = layout(items, options);
  }
  layoutButtons();
  const { width: w, height: h, auto, enlarged } = plan;
  el("size").options[0].textContent = options.size === "auto" ? "Suggested · " + pixels(...auto) : "Suggested";
  show("dimensions", val("size") === "custom");
  const hasImages = items.some((item) => !item.pdf);
  show("paperRow", hasImages);
  show("marginRow", hasImages && options.paper !== "original");
  show("sheetsInfo", grid === "four" && plan.sheets > 1);
  set("sheetsInfo", "Four per sheet · " + countOf(plan.sheets, "sheet") + " in total");
  set("gapValue", options.spacing + "%");
  set("marginValue", options.margin + " mm");
  const cm = (x) => ((x * 2.54) / options.ppi).toFixed(1);
  set("print", cm(w) + " × " + cm(h) + " cm at " + options.ppi + " ppi");
  set("quality", error || (enlarged ? countOf(enlarged, "image") + (enlarged === 1 ? " needs" : " need") + " enlarging. Detail may soften." : ""));
  show("shrink", enlarged && !error && Math.min(w, h) / plan.maxScale >= 32);
  el("shrink").textContent = "Use " + pixels(Math.floor(w / plan.maxScale), Math.floor(h / plan.maxScale)) + " to avoid enlargement";
  el("download").disabled = Boolean(error && !merge);
  const multiple = !merge && plan.sheets > 1;
  const zip = multiple && options.format !== "PDF";
  set("downloadText", zip ? "Download " + options.format + " sheets (.zip)" : "Download " + (merge ? "PDF" : options.format));
  show("oneSheet", zip && !error);
  set(
    "summary",
    merge
      ? countOf(n, "page") + " · one PDF"
      : multiple
        ? countOf(plan.sheets, "sheet") + " · " + pixels(w, h) + " each"
        : pixels(w, h) + " · " + (examples() ? "Sample collage" : countOf(n, "panel"))
  );
  updateSelection();
}

function updateSelection() {
  const item = items[selected];
  if (!item) return;
  const index = merge ? selected : sheetIndex();
  const total = merge ? items.length : plan.sheets;
  set("page", (merge ? "" : "Sheet ") + (index + 1) + " / " + total);
  set("oneSheet", "Download sheet " + (index + 1) + " only");
  set("removeLabel", item.pdf ? "Delete page" : "Delete image");
  el("prev").setAttribute("aria-label", merge ? "Previous page" : "Previous sheet");
  el("next").setAttribute("aria-label", merge ? "Next page" : "Next sheet");
  el("prev").disabled = index === 0;
  el("next").disabled = index === total - 1;
  el("earlier").disabled = selected === 0;
  el("later").disabled = selected === items.length - 1;
  const list = el("items");
  if (list.children.length) {
    const label = fileLabel(item);
    set("itemName", label);
    el("itemName").title = label;
    const current = list.children[selected];
    for (const node of list.querySelectorAll("[aria-pressed=true]")) press(node, false);
    press(current.firstChild, true);
    const { left, right } = current.getBoundingClientRect(),
      bounds = list.getBoundingClientRect();
    if (left < bounds.left) list.scrollLeft += left - bounds.left - 3;
    if (right > bounds.right) list.scrollLeft += right - bounds.right + 3;
  }
  el("preview").setAttribute(
    "aria-label",
    merge
      ? "Page " + (selected + 1) + " of " + items.length
      : "Sheet " + (index + 1) + " of " + total + " with " + plan.cols + " columns and " + plan.rows + " rows"
  );
  preview(el("preview"), items, selected, plan, options, merge, 1600);
}

function buildStrip() {
  const list = el("items");
  list.replaceChildren();
  if (examples()) return;
  items.forEach((item, i) => {
    const li = document.createElement("li"),
      btn = document.createElement("button");
    btn.type = "button";
    btn.draggable = true;
    btn.dataset.index = i;
    btn.title = fileLabel(item);
    btn.setAttribute("aria-label", "Select " + (i + 1) + " · " + btn.title);
    press(btn, false);
    const img = new Image();
    if (!item.icon) item.icon = thumbnail(item.thumb, 144).toDataURL("image/png");
    img.src = item.icon;
    img.alt = "";
    img.draggable = false;
    img.style.transform = "rotate(" + 90 * item.turn + "deg)" + (item.turn % 2 ? " scale(.9)" : "");
    const pos = document.createElement("span");
    pos.textContent = i + 1;
    btn.append(img, pos);
    li.append(btn);
    list.append(li);
    btn.onclick = () => {
      selected = i;
      updateSelection();
    };
    btn.ondragstart = (e) => {
      dragging = i;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(i));
    };
    btn.ondragend = () => {
      dragging = null;
      btn.classList.remove("target");
    };
    btn.ondragover = (e) => {
      if (dragging === null) return;
      e.preventDefault();
      btn.classList.add("target");
    };
    btn.ondragleave = () => btn.classList.remove("target");
    btn.ondrop = (e) => {
      if (dragging === null) return;
      e.preventDefault();
      btn.classList.remove("target");
      move(dragging, i);
      dragging = null;
    };
  });
}

function move(from, to) {
  if (to < 0 || to >= items.length || to === from) return;
  items.splice(to, 0, items.splice(from, 1)[0]);
  selected = to;
  buildStrip();
  render();
}

async function download(singleSheet = null) {
  if (busy || !items.length || el("download").disabled) return;
  const progress = (text) => set("exportStatus", text);
  el("exportStatus").classList.remove("error");
  indicateBusy(true);
  progress("Preparing download…");
  try {
    const blob = merge ? await mergeFile(items, options, progress) : await collageFile(items, plan, options, progress, singleSheet);
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    const ext = blob.type === "application/zip" ? "zip" : merge ? "pdf" : options.format.toLowerCase();
    const suffix = singleSheet === null ? "" : "-sheet-" + (singleSheet + 1);
    a.download = (merge ? "merged" : "montage") + (examples() ? "-sample" : "") + suffix + "." + ext;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    progress("Download ready · " + (blob.size >= 1048576 ? (blob.size / 1048576).toFixed(1) + " MB" : Math.ceil(blob.size / 1024) + " KB"));
  } catch (e) {
    el("exportStatus").classList.add("error");
    progress(
      merge
        ? "Could not merge these files. Try unlocked, flattened PDFs or a smaller batch."
        : "Could not export this canvas. Try a smaller size or fewer panels."
    );
    console.error(e);
  } finally {
    indicateBusy(false);
  }
}

function openPreview() {
  if (!items.length || busy) return;
  set("zoomTitle", merge ? "Page " + (selected + 1) + " of " + items.length : pixels(plan.width, plan.height));
  preview(el("zoomCanvas"), items, selected, plan, options, merge, 2400);
  el("zoom").showModal();
}
listen("add", () => el("files").click());
listen("empty", () => el("files").click());
el("files").onchange = (event) => {
  const files = Array.from(event.target.files);
  event.target.value = "";
  addFiles(files);
};
listen("collage", () => {
  modeChosen = true;
  merge = false;
  render();
});
listen("merge", () => {
  modeChosen = true;
  merge = true;
  render();
});
listen("enlarge", openPreview);
listen("preview", openPreview);
listen("closeZoom", () => el("zoom").close());
el("zoom").onclick = (e) => {
  if (e.target === el("zoom")) el("zoom").close();
};
el("zoom").onclose = () => {
  el("zoomCanvas").width = 0;
};
listen("prev", () => {
  selected = merge ? selected - 1 : (sheetIndex() - 1) * plan.capacity;
  updateSelection();
});
listen("next", () => {
  selected = merge ? selected + 1 : (sheetIndex() + 1) * plan.capacity;
  updateSelection();
});
listen("earlier", () => move(selected, selected - 1));
listen("later", () => move(selected, selected + 1));
listen("turn", () => {
  items[selected].turn = (items[selected].turn + 1) % 4;
  if (grid !== "custom" && grid !== "four") grid = "auto";
  buildStrip();
  render();
});
listen("remove", () => deletePages([selected]));
listen("deletePage", () => deletePages([selected]));
listen("undo", undoDeletion);
listen("sort", () => {
  const current = items[selected];
  items.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }) || (a.number || 0) - (b.number || 0));
  selected = items.indexOf(current);
  buildStrip();
  render();
});
listen("clear", () => {
  el("confirmClear").returnValue = "";
  el("confirmClear").showModal();
});
el("confirmClear").onclose = () => {
  if (el("confirmClear").returnValue === "clear") {
    undoStack.length = 0;
    replace([]);
    set("problem", "");
  }
};
el("rangeForm").onsubmit = (event) => {
  event.preventDefault();
  try {
    const chosen = pageRange(val("range"), items.length);
    if (event.submitter?.value === "delete") deletePages(chosen);
    else {
      const kept = new Set(chosen);
      const removed = items.flatMap((item, index) => (kept.has(index) ? [] : [{ item, index }]));
      if (removed.length || chosen.some((i, j) => i !== j))
        undoStack.push({
          removed,
          order: items.slice(),
          focus: selected,
          message: removed.length ? countOf(removed.length, "page") + " removed." : "Pages reordered.",
        });
      replace(chosen.map((i) => items[i]));
    }
    el("ranges").open = false;
  } catch (e) {
    set("rangeError", e.message);
  }
};
el("settings").oninput = (event) => {
  modeChosen = true;
  if (event.target.id === "size" && val("size") === "custom") {
    el("width").value = plan.width;
    el("height").value = plan.height;
  }
  render();
};
listen("across", () => {
  el("columns").value = items.length;
  render();
});
listen("down", () => {
  el("columns").value = 1;
  render();
});
listen("shrink", () => {
  if (grid !== "four") grid = "custom";
  el("columns").value = plan.cols;
  el("size").value = "custom";
  el("width").value = Math.floor(plan.width / plan.maxScale);
  el("height").value = Math.floor(plan.height / plan.maxScale);
  render();
});
listen("reset", () => {
  grid = "auto";
  for (const id of ["size", "labels", "fit", "ppi", "format", "background"]) el(id).selectedIndex = 0;
  el("gap").value = "4";
  render();
});
listen("download", () => download());
listen("oneSheet", () => download(sheetIndex()));
document.addEventListener("paste", (e) => {
  if (busy || e.target.tagName === "INPUT" || document.querySelector("dialog[open]")) return;
  const files = Array.from(e.clipboardData?.files || []);
  if (files.length) {
    e.preventDefault();
    addFiles(files);
  }
});
let depth = 0;
document.addEventListener("dragenter", (e) => {
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  depth++;
  if (!busy && !document.querySelector("dialog[open]")) show("drop", true);
});
document.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) e.preventDefault();
});
document.addEventListener("dragleave", () => {
  depth = Math.max(0, depth - 1);
  if (!depth) show("drop", false);
});
document.addEventListener("drop", (e) => {
  depth = 0;
  show("drop", false);
  if (!e.dataTransfer.types.includes("Files")) return;
  e.preventDefault();
  if (!document.querySelector("dialog[open]")) addFiles(Array.from(e.dataTransfer.files));
});

replace(
  ["Summit", "Forest", "Valley", "Lighthouse", "Canyon", "Sailboat"].map((name, i) => {
    const sample = illustration(i);
    return { name: name + ".png", sample, thumb: thumbnail(sample), w: sample.width, h: sample.height, turn: 0 };
  })
);

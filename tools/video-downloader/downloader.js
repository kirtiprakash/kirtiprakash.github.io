"use strict";

const $ = (id) => document.getElementById(id);
const nasaId = "F7QKD1c_8BE";
const nasaAsset = "GSFC_20140711_Landsat_m11606_Lunar";
const mediaTypes = new Map([
  ["video/mp4", "mp4"], ["video/x-m4v", "m4v"], ["video/webm", "webm"],
  ["video/quicktime", "mov"], ["video/ogg", "ogv"], ["application/ogg", "ogv"]
]);
const extensionPattern = /\.(mp4|m4v|webm|mov|ogv)$/i;
const requestOptions = { credentials: "omit", referrerPolicy: "no-referrer" };
let directory = null;
let operation = null;

function publicUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error("Paste the full HTTPS link to the post or video file."); }
  if (url.username || url.password || url.protocol !== "https:") {
    throw new Error("Use an HTTPS link without embedded sign-in details.");
  }
  return url;
}

function identify(value) {
  const url = publicUrl(value.trim());
  const host = url.hostname.replace(/^(www|mobile|m)\./, "");
  if (host === "x.com" || host === "twitter.com") {
    const post = url.pathname.match(/^\/(?:[a-z0-9_]{1,15}|i\/web)\/status\/(\d{1,20})(?:\/video\/([1-4]))?\/?$/i);
    if (!post) throw new Error("Paste the link to an individual X post or its numbered video.");
    return { kind: "x", id: post[1], number: post[2] ? Number(post[2]) : null };
  }
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    let id;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (/^\/watch\/?$/.test(url.pathname)) id = url.searchParams.get("v");
    else id = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})\/?$/)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) throw new Error("Use a link to an individual YouTube video or Short.");
    return { kind: "youtube", id };
  }
  if (/\.(?:m3u8|mpd)$/i.test(url.pathname)) throw new Error("This link is a streaming playlist. Paste a link to a complete video file.");
  return { kind: "direct", url: url.href };
}

function safeBase(value) {
  return String(value || "video").replace(/\.[^.]+$/, (match) => extensionPattern.test(match) ? "" : match)
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "_")
    .trim().slice(0, 95).replace(/[. ]+$/, "").replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i, "_$1$2") || "video";
}

function fileNameFromUrl(url) {
  const last = new URL(url).pathname.split("/").pop();
  try { return decodeURIComponent(last); } catch { return last; }
}

function addLink(text, href) {
  const a = document.createElement("a");
  a.textContent = text;
  a.href = publicUrl(href).href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  $("actions").append(a);
}

function status(text, isError = false) {
  $("result").dataset.kind = isError ? "error" : "";
  $("result").textContent = text;
}

async function lookup(url, signal, provider) {
  let response;
  try {
    response = await fetch(url, { ...requestOptions, signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]) });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(provider + " could not be reached. Try again or paste a direct video file link.");
  }
  if (response.status === 404 || response.status === 410) return null;
  if (response.status === 429) throw new Error(provider + " is limiting requests. Try again later or paste a direct video file link.");
  if (!response.ok) throw new Error(provider + " could not return this video. Try the source link below or paste a direct file link.");
  try { return await response.json(); }
  catch { throw new Error(provider + " returned an unreadable response. Try again or paste a direct video file link."); }
}

function xMp4(value) {
  try {
    const url = publicUrl(value);
    return url.hostname === "video.twimg.com" && /\.mp4$/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}

async function resolvePost(input, signal) {
  addLink("View X post", "https://x.com/i/web/status/" + input.id);
  status("Finding the video attached to this X post…");
  const json = await lookup("https://api.fxtwitter.com/2/status/" + input.id, signal, "The X post lookup");
  const post = json?.status;
  if (!post || post.id !== input.id) throw new Error("This X post is unavailable. Check that the link opens publicly.");
  const attachments = post.media?.all || post.media?.videos || [];
  const item = input.number ? attachments[input.number - 1] : attachments.find(m => m.type === "video" || m.type === "gif");
  const formats = (item?.formats || []).filter(f => xMp4(f.url)).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  const url = xMp4(formats[0]?.url) || xMp4(item?.url);
  if (!url) throw new Error(input.number ? "That attachment has no downloadable MP4. Check the numbered video link." : "This X post has no downloadable MP4 attachment.");
  const number = attachments.indexOf(item) + 1;
  return { url, name: "X-" + input.id + (attachments.length > 1 ? "-video-" + number : "") };
}

async function resolveYouTube(id, signal) {
  if (id === nasaId) {
    addLink("NASA source and rights", "https://science.nasa.gov/missions/landsat/landsat-looks-to-the-moon/");
    return {
      url: "https://images-assets.nasa.gov/video/" + nasaAsset + "/" + nasaAsset + "~medium.mp4",
      name: "NASA - Landsat Looks to the Moon"
    };
  }
  addLink("Open YouTube video", "https://www.youtube.com/watch?v=" + id);
  status("Checking for a downloadable archive copy…");
  const identifier = "youtube-" + id;
  const data = await lookup("https://archive.org/metadata/" + identifier, signal, "Internet Archive");
  if (data?.metadata?.identifier === identifier && !data.is_dark && !data.metadata["access-restricted-item"]) {
    const files = (data.files || []).filter(f => typeof f.name === "string" && extensionPattern.test(f.name) &&
      f.private !== "true" && f.private !== true && !f.name.split("/").some(p => p === "." || p === "..") && !/(?:^|[._-])(thumb|preview|sample)(?:[._-]|$)/i.test(f.name));
    const film = files.find(f => f.source === "original") || files[0];
    if (film) {
      addLink("View archive record", "https://archive.org/details/" + identifier);
      return { url: "https://archive.org/download/" + identifier + "/" + film.name.split("/").map(encodeURIComponent).join("/"),
        name: String(data.metadata.title || id) + " [" + id + "]" };
    }
  }
  throw new Error("No downloadable archive copy was found for this YouTube link. Open the video and look in its description for a publisher download, then paste that file link here.");
}

function setBusy(busy) {
  for (const id of ["save", "video", "rights", "choose", "reset-folder", "example"]) $(id).disabled = busy;
  $("cancel").hidden = !busy;
  if (!busy) $("meter").hidden = true;
}

async function unusedFile(dir, name, ext) {
  for (let n = 0; ; n++) {
    const filename = name + (n ? " (" + n + ")" : "") + "." + ext;
    try { await dir.getFileHandle(filename); }
    catch (e) {
      if (e.name === "NotFoundError") return dir.getFileHandle(filename, { create: true });
      if (e.name !== "TypeMismatchError") throw e;
    }
  }
}

async function saveInFolder(dir, stream, name, ext, signal) {
  const write = async () => {
    signal.throwIfAborted();
    const handle = await unusedFile(dir, name, ext);
    try {
      const writer = await handle.createWritable();
      await stream.pipeTo(writer, {signal});
      return handle.name;
    } catch (error) {
      // The handle was newly created. Remove its empty entry after an interrupted transfer.
      try { await dir.removeEntry(handle.name); } catch { /* Folder access may have been revoked. */ }
      throw error;
    }
  };
  return navigator.locks ? navigator.locks.request("video-downloader-save", {signal}, write) : write();
}

async function saveMedia(media, signal) {
  addLink("Open video file", media.url);
  status("Downloading video…");
  const response = await fetch(media.url, { ...requestOptions, signal });
  if (!response.ok || response.status === 206 || !response.body) {
    throw new Error("The host did not return a complete video. Open the video file below to check availability.");
  }
  const mime = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  const extFromPath = new URL(response.url || media.url).pathname.match(extensionPattern)?.[1]?.toLowerCase();
  const ext = mediaTypes.get(mime) || ((!mime || mime === "application/octet-stream") && extFromPath);
  if (!ext) throw new Error("This link returned a web page or an unsupported file. Paste a direct MP4, WebM, MOV or Ogg video link.");
  const name = safeBase(media.name || fileNameFromUrl(media.url));
  const total = Number(response.headers.get("Content-Length"));
  let received = 0;
  const meter = $("meter");
  meter.hidden = false;
  meter.removeAttribute("value");
  const stream = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      received += chunk.byteLength;
      if (total > 0) meter.value = Math.min(100, 100 * received / total);
      controller.enqueue(chunk);
    },
    flush() { if (!received) throw new Error("The video host returned an empty file."); }
  }), { signal });
  if (directory) {
    const filename = await saveInFolder(directory, stream, name, ext, signal);
    status("Saved “" + filename + "” in “" + directory.name + "”.");
  } else {
    const blob = await new Response(stream, {headers: {"Content-Type": mime || "application/octet-stream"}}).blob();
    signal.throwIfAborted();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name + "." + ext;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    status("Sent “" + a.download + "” to your browser’s downloads.");
  }
}

function updateSource() {
  $("rights").checked = false;
  $("actions").replaceChildren();
  status("");
  let id;
  try { const input = identify($("video").value); if (input.kind === "youtube") id = input.id; } catch { /* Validate on submit. */ }
  $("credit").hidden = id !== nasaId;
}

$("video").addEventListener("input", updateSource);
$("example").addEventListener("click", () => {
  $("video").value = "https://www.youtube.com/watch?v=" + nasaId;
  updateSource();
  $("video").focus();
});
$("choose").hidden = typeof window.showDirectoryPicker !== "function";
$("choose").addEventListener("click", async () => {
  try {
    directory = await window.showDirectoryPicker({id: "public-domain-videos", mode: "readwrite"});
    $("folder").textContent = directory.name;
    $("reset-folder").hidden = false;
    status("");
  } catch (e) {
    if (e.name !== "AbortError") status("Folder selection is unavailable here. Use browser downloads or open the page in a full browser window.", true);
  }
});
$("reset-folder").addEventListener("click", () => {
  directory = null;
  $("folder").textContent = "Browser downloads";
  $("reset-folder").hidden = true;
  status("");
});
if (location.protocol === "file:") $("local-copy").hidden = true;
$("cancel").addEventListener("click", () => operation?.abort());

$("download-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (operation || !$("rights").checked) return;
  const controller = new AbortController();
  operation = controller;
  $("actions").replaceChildren();
  setBusy(true);
  let media;
  try {
    const input = identify($("video").value);
    if (input.kind === "x") media = await resolvePost(input, controller.signal);
    else if (input.kind === "youtube") media = await resolveYouTube(input.id, controller.signal);
    else media = { url: input.url };
    await saveMedia(media, controller.signal);
  } catch (e) {
    if (controller.signal.aborted) status("Download cancelled.");
    else if (e.name === "NotAllowedError") status("Folder access was declined. Choose a folder again or select “Use browser downloads”.", true);
    else if (e.name === "QuotaExceededError") status("There is not enough free space for this video. Choose another destination.", true);
    else if (media && e.name === "TypeError") status("The browser could not read the video from its host. Open the video file below and use “Save video as…” in the player.", true);
    else status(e.message || "The download could not be completed.", true);
  } finally {
    controller.abort();
    operation = null;
    setBusy(false);
  }
});

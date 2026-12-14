"use strict";

const $ = (id) => document.getElementById(id);
const nasaId = "F7QKD1c_8BE";
const nasaAsset = "GSFC_20140711_Landsat_m11606_Lunar";
const mediaTypes = new Map([
  ["video/mp4", "mp4"],
  ["video/x-m4v", "m4v"],
  ["video/webm", "webm"],
  ["video/quicktime", "mov"],
  ["video/ogg", "ogv"],
  ["application/ogg", "ogv"],
]);
const extensionPattern = /\.(mp4|m4v|webm|mov|ogv)$/i;
const requestOptions = { credentials: "omit", referrerPolicy: "no-referrer" };
let directory = null;
let operation = null;

function publicUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Paste the full HTTPS link to the post or video file.");
  }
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
  return (
    String(value || "video")
      .replace(/\.[^.]+$/, (match) => (extensionPattern.test(match) ? "" : match))
      .replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "_")
      .trim()
      .slice(0, 95)
      .replace(/[. ]+$/, "")
      .replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i, "_$1$2") || "video"
  );
}

function fileNameFromUrl(url) {
  const last = new URL(url).pathname.split("/").pop();
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

function addLink(text, href, target = "actions") {
  const a = document.createElement("a");
  a.textContent = text;
  a.href = publicUrl(href).href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  $(target).append(a);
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
  try {
    return await response.json();
  } catch {
    throw new Error(provider + " returned an unreadable response. Try again or paste a direct video file link.");
  }
}

function xMp4(value) {
  try {
    const url = publicUrl(value);
    return url.hostname === "video.twimg.com" && /\.mp4$/i.test(url.pathname) ? url.href : null;
  } catch {
    return null;
  }
}

async function resolvePost(input, signal) {
  addLink("View X post", "https://x.com/i/web/status/" + input.id);
  status("Finding the video attached to this X post…");
  const json = await lookup("https://api.fxtwitter.com/2/status/" + input.id, signal, "The X post lookup");
  const post = json?.status;
  if (!post || post.id !== input.id) throw new Error("This X post is unavailable. Check that the link opens publicly.");
  const attachments = post.media?.all || post.media?.videos || [];
  const item = input.number ? attachments[input.number - 1] : attachments.find((m) => m.type === "video" || m.type === "gif");
  const formats = (item?.formats || []).filter((f) => xMp4(f.url)).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  const url = xMp4(formats[0]?.url) || xMp4(item?.url);
  if (!url)
    throw new Error(
      input.number ? "That attachment has no downloadable MP4. Check the numbered video link." : "This X post has no downloadable MP4 attachment."
    );
  const number = attachments.indexOf(item) + 1;
  return { url, name: "X-" + input.id + (attachments.length > 1 ? "-video-" + number : "") };
}

const youtubeUrl = (id) => "https://www.youtube.com/watch?v=" + id;
const archiveRoot = "https://archive.org/";
let checkedVideo = null;

function exactSource(record, id) {
  const values = (key) => [record[key]].flat().filter((s) => typeof s === "string");
  const ids = values("youtube-id");
  if (ids.length) return ids.length === 1 && ids[0] === id;
  if (values("external-identifier").includes("urn:youtube:" + id)) return true;
  return values("source").some((link) => {
    try {
      const input = identify(link.replace(/^http:/i, "https:"));
      return input.kind === "youtube" && input.id === id;
    } catch {
      return false;
    }
  });
}

function disabledFlag(value) {
  return value === true || value === 1 || /^(true|yes|1)$/i.test(String(value));
}

async function archiveItem(identifier, id, signal) {
  const data = await lookup(archiveRoot + "metadata/" + encodeURIComponent(identifier), signal, "Internet Archive");
  const record = data?.metadata;
  if (
    !record ||
    record.identifier !== identifier ||
    disabledFlag(data.is_dark) ||
    disabledFlag(record["access-restricted-item"]) ||
    disabledFlag(record["no-download"]) ||
    disabledFlag(record.private) ||
    !Array.isArray(data.files)
  )
    return [];
  const conventional = identifier === "youtube-" + id;
  if ((!conventional || record["youtube-id"]) && !exactSource(record, id)) return [];

  const files = data.files.filter(
    (f) =>
      f &&
      typeof f.name === "string" &&
      extensionPattern.test(f.name) &&
      !disabledFlag(f.private) &&
      !disabledFlag(f.restricted) &&
      Number(f.size) !== 0 &&
      !f.name.includes("\\") &&
      !f.name.split("/").some((p) => !p || p === "." || p === "..") &&
      !/(?:^|[ ._-])(thumb|preview|sample|trailer)(?:[ ._-]|$)/i.test(f.name)
  );
  // A collection may mention one video ID while holding many unrelated films.
  // Only offer files that can be tied to the individual record.
  const originals = files.filter((f) => f.source === "original");
  const identified = files.filter((f) => {
    const stem = f.name.replace(extensionPattern, "");
    return stem === id || stem.endsWith("-" + id) || stem.endsWith("[" + id + "]");
  });
  const eligible = identified.length ? identified : originals.length ? originals : files;
  if (eligible.length !== 1 && !identified.length) return [];
  const versions = files.filter(
    (f) => eligible.includes(f) || (f.source === "derivative" && eligible.some((original) => original.name === f.original))
  );
  // Prefer MP4 for playback, but keep the original available at its native resolution.
  return versions
    .sort((a, b) => Number(/\.mp4$/i.test(b.name)) - Number(/\.mp4$/i.test(a.name)))
    .map((film) => ({
      url: archiveRoot + "download/" + encodeURIComponent(identifier) + "/" + film.name.split("/").map(encodeURIComponent).join("/"),
      name: String(record.title || id) + " [" + id + "]",
      title: String(record.title || id),
      size: Number(film.size),
      height: Number(film.height),
      source: "Internet Archive",
      record: archiveRoot + "details/" + encodeURIComponent(identifier),
    }));
}

async function indexedArchives(id, signal) {
  const params = new URLSearchParams({
    q: 'mediatype:movies AND (youtube-id:"' + id + '" OR external-identifier:"urn:youtube:' + id + '" OR source:"' + youtubeUrl(id) + '")',
    "fl[]": "identifier",
    rows: "6",
    output: "json",
  });
  const json = await lookup(archiveRoot + "advancedsearch.php?" + params, signal, "Internet Archive search");
  if (!Array.isArray(json?.response?.docs)) throw new Error("Archive search is unavailable.");
  const keys = json.response.docs
    .map((item) => item.identifier)
    .filter((key) => typeof key === "string" && /^[a-zA-Z0-9_][a-zA-Z0-9._-]{0,199}$/.test(key) && key !== "youtube-" + id);
  const results = await Promise.allSettled([...new Set(keys)].map((key) => archiveItem(key, id, signal)));
  signal.throwIfAborted();
  const files = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (!files.length && results.some((r) => r.status === "rejected")) throw new Error("Archive records unavailable.");
  return files;
}

function wikiSourceMatches(text, id) {
  // A mention in a caption, related link or film title is not a source match.
  const source = text.match(/(?:^|\n)\s*\|\s*source\s*=\s*([\s\S]*?)(?=\n\s*\|\s*[^|\n={}]+\s*=|\n\s*\}\}|$)/i)?.[1] || "";
  const ids = new Set();
  const patterns = [
    /(?:https?:)?\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^\s#]*?&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/gi,
    /\{\{\s*(?:from[ _]+)?youtube\s*\|\s*(?:1\s*=\s*)?([\w-]{11})(?=\s*[|}])/gi,
  ];
  for (const pattern of patterns) for (const match of source.matchAll(pattern)) ids.add(match[1]);
  return ids.size === 1 && ids.has(id);
}

async function commonsFiles(id, signal) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: 'filetype:video insource:"' + id + '"',
    gsrnamespace: "6",
    gsrlimit: "6",
    prop: "imageinfo|revisions",
    rvprop: "content",
    rvslots: "main",
    iiprop: "url|mime|size|extmetadata",
    iiextmetadatafilter: "LicenseShortName|License",
    formatversion: "2",
    format: "json",
    origin: "*",
  });
  const json = await lookup("https://commons.wikimedia.org/w/api.php?" + params, signal, "Wikimedia Commons");
  if (!json || json.error) throw new Error("Commons search unavailable.");
  const matches = [];
  for (const page of json.query?.pages || []) {
    const info = page.imageinfo?.[0];
    const text = page.revisions?.[0]?.slots?.main?.content;
    if (!info || typeof text !== "string" || !wikiSourceMatches(text, id)) continue;
    const licence = info.extmetadata?.License?.value;
    if (!/^(pd|cc-zero|cc0)$/i.test(licence || "") || !mediaTypes.has(info.mime)) continue;
    let url;
    try {
      url = publicUrl(info.url);
    } catch {
      continue;
    }
    if (
      url.host !== "upload.wikimedia.org" ||
      !url.pathname.startsWith("/wikipedia/commons/") ||
      !extensionPattern.test(url.pathname) ||
      !Number.isSafeInteger(page.pageid)
    )
      continue;
    url.search = "";
    const title = page.title.replace(/^File:/, "").replace(extensionPattern, "");
    matches.push({
      url: url.href,
      name: title + " [" + id + "]",
      title,
      size: Number(info.size),
      height: Number(info.height),
      source: "Wikimedia Commons",
      record: "https://commons.wikimedia.org/?curid=" + page.pageid,
    });
  }
  return matches.sort((a, b) => a.size - b.size);
}

async function resolveYouTube(id, signal) {
  if (id === nasaId) {
    return {
      id,
      title: "Landsat Looks to the Moon",
      author: "NASA Goddard",
      files: [
        {
          url: "https://images-assets.nasa.gov/video/" + nasaAsset + "/" + nasaAsset + "~medium.mp4",
          source: "NASA",
          record: "https://science.nasa.gov/missions/landsat/landsat-looks-to-the-moon/",
          name: "NASA - Landsat Looks to the Moon",
        },
      ],
    };
  }
  const url = youtubeUrl(id);
  const tasks = [
    lookup("https://www.youtube.com/oembed?url=" + encodeURIComponent(url) + "&format=json", signal, "YouTube"),
    archiveItem("youtube-" + id, id, signal),
    indexedArchives(id, signal),
    commonsFiles(id, signal),
  ];
  const [metadata, ...searches] = await Promise.allSettled(tasks);
  signal.throwIfAborted();
  const info = metadata.status === "fulfilled" ? metadata.value : null;
  const results = searches.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const files = [...new Map(results.map((f) => [f.url, f])).values()];
  return {
    id,
    files,
    title: info?.title || files[0]?.title || "YouTube video",
    author: info?.author_name || "",
    channel: info?.author_url,
    incomplete: searches.some((r) => r.status === "rejected"),
    unavailable: metadata.status === "fulfilled" && info === null,
  };
}

function setStage(stage) {
  const checking = stage === "check" || stage === "missing";
  $("youtube-help").hidden = stage !== "check";
  $("destination").hidden = checking;
  $("rights").required = !checking;
  $("save").classList.toggle("retry", stage === "missing");
  $("save").textContent = stage === "missing" ? "Check again" : checking ? "Check availability" : "Save video";
}

function fileDescription(file, includeSource = true) {
  const ext = new URL(file.url).pathname.match(extensionPattern)?.[1]?.toUpperCase();
  const size = file.size > 0 ? (file.size / 1000000).toFixed(1) + " MB" : "";
  return [ext, file.height > 0 ? file.height + "p" : "", size, includeSource ? file.source : ""].filter(Boolean).join(" · ");
}

function showSources(video) {
  const found = video.files.length > 0;
  setStage(found ? "ready" : "missing");
  $("source-panel").hidden = false;
  $("source-title").textContent = video.title;
  $("byline").textContent = video.author;
  $("byline").hidden = !video.author;
  $("source-links").replaceChildren();
  $("sources").hidden = video.files.length <= 1;
  $("alternatives").hidden = found;
  $("rights").checked = false;
  $("source-list").replaceChildren();
  const summary = $("source-message");
  if (found) {
    $("availability").textContent = video.files.length === 1 ? fileDescription(video.files[0]) : video.files.length + " matching files";
    summary.textContent = "Check the source to confirm that the recording and soundtrack are in the public domain.";
    const differentSources = new Set(video.files.map((f) => f.source)).size > 1;
    video.files.forEach((file, i) => $("source-list").add(new Option(fileDescription(file, differentSources), String(i))));
    updateRecord();
  } else {
    const publisher = video.channel?.toLowerCase() === "https://www.youtube.com/@charlierose";
    $("availability").textContent = video.incomplete ? "Search incomplete" : video.unavailable ? "Video unavailable" : "Viewing options";
    summary.textContent = video.incomplete
      ? "Some sources could not be checked. No file was found in the sources that responded. Try again or use a direct video link."
      : video.unavailable
        ? "YouTube could not confirm this video and no matching file was found. Check the video link or use a publisher’s file link."
        : publisher
          ? "Charlie Rose offers streaming and restricts downloads. We found no public-domain file for this video. No file was saved."
          : "There is no matching download in the sources checked. You can watch on YouTube or use a direct file link from the publisher.";
    addLink("Open on YouTube", youtubeUrl(video.id), "source-links");
    if (publisher) addLink("Publisher’s terms", "https://charlierose.com/terms", "source-links");
    addLink("Offline viewing help", "https://support.google.com/youtube/answer/11977233", "source-links");
  }
  status("");
}

function updateRecord() {
  const file = checkedVideo?.files[Number($("source-list").value)];
  if (!file) return;
  $("source-links").replaceChildren();
  addLink("View " + file.source + " record", file.record, "source-links");
  addLink("Open on YouTube", youtubeUrl(checkedVideo.id), "source-links");
  $("actions").replaceChildren();
  $("rights").checked = false;
  status("");
}

function setBusy(busy) {
  for (const id of ["save", "video", "rights", "choose", "reset-folder", "example", "use-file", "source-list"]) $(id).disabled = busy;
  $("cancel").hidden = !busy;
  if (!busy) $("meter").hidden = true;
}

async function unusedFile(dir, name, ext) {
  for (let n = 0; ; n++) {
    const filename = name + (n ? " (" + n + ")" : "") + "." + ext;
    try {
      await dir.getFileHandle(filename);
    } catch (e) {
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
      await stream.pipeTo(writer, { signal });
      return handle.name;
    } catch (error) {
      // The handle was newly created. Remove its empty entry after an interrupted transfer.
      try {
        await dir.removeEntry(handle.name);
      } catch {
        /* Folder access may have been revoked. */
      }
      throw error;
    }
  };
  return navigator.locks ? navigator.locks.request("video-downloader-save", { signal }, write) : write();
}

async function saveMedia(media, signal) {
  addLink("Open video file", media.url);
  status("Downloading video…");
  let response;
  try {
    response = await fetch(media.url, { ...requestOptions, signal });
  } catch (error) {
    if (signal.aborted || media.source !== "Internet Archive") throw error;
    // Some Archive file hosts permit native playback but not cross-origin fetch.
    // Let the browser handle the file without sending it through a proxy.
    const player = document.createElement("video");
    player.controls = true;
    player.playsInline = true;
    player.preload = "metadata";
    player.src = media.url;
    player.setAttribute("aria-label", media.title);
    $("actions").prepend(player);
    status(
      "The archive did not allow a direct transfer. Use the player’s Download menu or right-click “Open video file” and choose “Save link as…”."
    );
    return;
  }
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
  const stream = response.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (total > 0) meter.value = Math.min(100, (100 * received) / total);
        controller.enqueue(chunk);
      },
      flush() {
        if (!received) throw new Error("The video host returned an empty file.");
      },
    }),
    { signal }
  );
  if (directory) {
    const filename = await saveInFolder(directory, stream, name, ext, signal);
    status("Saved “" + filename + "” in “" + directory.name + "”.");
  } else {
    const blob = await new Response(stream, { headers: { "Content-Type": mime || "application/octet-stream" } }).blob();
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

const defaultHint = $("video").placeholder;
function updateSource() {
  checkedVideo = null;
  $("video").placeholder = defaultHint;
  $("source-panel").hidden = true;
  $("source-links").replaceChildren();
  $("source-list").replaceChildren();
  $("alternatives").querySelector("details").open = false;
  $("rights").checked = false;
  $("actions").replaceChildren();
  status("");
  let id;
  try {
    const input = identify($("video").value);
    if (input.kind === "youtube") id = input.id;
  } catch {
    /* Validate on submit. */
  }
  $("credit").hidden = id !== nasaId;
  setStage(id ? "check" : "direct");
}

updateSource();
$("video").addEventListener("input", updateSource);
$("source-list").addEventListener("change", updateRecord);
$("use-file").addEventListener("click", () => {
  $("video").value = "";
  updateSource();
  $("video").placeholder = "Paste a direct HTTPS video file link";
  $("video").focus();
});
$("example").addEventListener("click", () => {
  $("video").value = "https://www.youtube.com/watch?v=" + nasaId;
  updateSource();
  $("video").focus();
});
$("choose").hidden = typeof window.showDirectoryPicker !== "function";
$("choose").addEventListener("click", async () => {
  try {
    directory = await window.showDirectoryPicker({ id: "public-domain-videos", mode: "readwrite" });
    $("folder").textContent = directory.name;
    $("reset-folder").hidden = false;
    status("");
  } catch (e) {
    if (e.name !== "AbortError")
      status("Folder selection is unavailable here. Use browser downloads or open the page in a full browser window.", true);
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
  if (operation) return;
  const controller = new AbortController();
  operation = controller;
  $("actions").replaceChildren();
  setBusy(true);
  let media;
  try {
    const input = identify($("video").value);
    if (input.kind === "youtube" && (checkedVideo?.id !== input.id || !checkedVideo?.files.length)) {
      setStage("check");
      $("source-panel").hidden = true;
      status("Checking YouTube, Internet Archive and Wikimedia Commons…");
      const video = await resolveYouTube(input.id, controller.signal);
      controller.signal.throwIfAborted();
      checkedVideo = video;
      showSources(video);
      $("source-title").focus({ preventScroll: true });
      return;
    }
    if (!$("rights").checked) {
      updateSource();
      $("rights").reportValidity();
      return;
    }
    if (input.kind === "x") media = await resolvePost(input, controller.signal);
    else if (input.kind === "youtube") media = checkedVideo.files[Number($("source-list").value)];
    else media = { url: input.url };
    await saveMedia(media, controller.signal);
  } catch (e) {
    if (controller.signal.aborted) status(media ? "Download cancelled." : "Lookup cancelled.");
    else if (e.name === "NotAllowedError") status("Folder access was declined. Choose a folder again or select “Use browser downloads”.", true);
    else if (e.name === "QuotaExceededError") status("There is not enough free space for this video. Choose another destination.", true);
    else if (media && e.name === "TypeError")
      status("The browser could not read the video from its host. Open the video file below and use “Save video as…” in the player.", true);
    else status(e.message || "The download could not be completed.", true);
  } finally {
    controller.abort();
    operation = null;
    setBusy(false);
  }
});

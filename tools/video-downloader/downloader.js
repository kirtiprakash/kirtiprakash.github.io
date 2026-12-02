"use strict";

const helper = "http://127.0.0.1:18764";
const isLocal = location.origin === helper;
const byId = (id) => document.getElementById(id);
const form = byId("download-form");
const video = byId("video");
const rights = byId("rights");
const save = byId("save");
const choose = byId("choose");
const result = byId("result");
const meter = byId("meter");
const exampleUrl = "https://www.youtube.com/watch?v=F7QKD1c_8BE";
let pollTimer;
let previousAnnouncement = "";

function canonicalUrl(value) {
  let u;
  try { u = new URL(value.trim()); } catch { return null; }
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password || u.port) return null;
  const host = u.hostname.toLowerCase().replace(/^(?:www|mobile|m)\./, "");
  let id;
  if (host === "youtu.be") {
    id = u.pathname.match(/^\/([\w-]{11})\/?$/)?.[1];
  } else if (host === "youtube.com") {
    id = /^\/watch\/?$/.test(u.pathname) ? u.searchParams.get("v") : u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1];
  } else if (host === "twitter.com" || host === "x.com") {
    const post = u.pathname.match(/^\/(?:[a-z\d_]{1,15}|i\/web)\/status\/(\d{1,20})(?:\/video\/([1-4]))?\/?$/i);
    return post ? "https://x.com/i/web/status/" + post[1] + (post[2] ? "/video/" + post[2] : "") : null;
  }
  return id && /^[\w-]{11}$/.test(id) ? "https://www.youtube.com/watch?v=" + id : null;
}

function message(text, kind = "") {
  result.dataset.kind = kind;
  if (previousAnnouncement !== text) result.textContent = text;
  previousAnnouncement = text;
}

function updateLink() {
  video.setCustomValidity("");
  const url = canonicalUrl(video.value);
  byId("local-link").href = helper + "/" + (url ? "#" + new URLSearchParams({ video: url }) : "");
  byId("credit").hidden = url !== exampleUrl;
  byId("original").hidden = url !== exampleUrl;
  byId("original-note").hidden = url !== exampleUrl;
}
video.addEventListener("input", () => { rights.checked = false; updateLink(); });
byId("example").addEventListener("click", () => {
  video.value = exampleUrl;
  rights.checked = false;
  updateLink();
  video.focus();
});
if (location.hash) {
  const fromPage = new URLSearchParams(location.hash.slice(1)).get("video");
  if (fromPage && canonicalUrl(fromPage)) video.value = canonicalUrl(fromPage);
  if (isLocal) history.replaceState(null, "", location.pathname);
}
updateLink();

async function api(path, payload) {
  let response;
  try {
    response = await fetch(helper + "/api/" + path, {
      method: payload ? "POST" : "GET",
      headers: payload ? { "Content-Type": "application/json" } : {},
      body: payload ? JSON.stringify(payload) : undefined,
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(path === "folder" ? 300000 : 15000)
    });
  } catch {
    throw new Error("Open the local helper, then try again. If your browser blocks the connection, use “Open the local downloader” in the setup panel.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The helper could not complete this request.");
  return data;
}

function showStatus(data) {
  byId("folder").textContent = data.folder;
  const busy = data.state === "running";
  save.disabled = busy;
  choose.disabled = busy;
  meter.hidden = !busy;
  if (typeof data.percent === "number") meter.value = data.percent;
  else meter.removeAttribute("value");
  message(data.state === "idle" ? "Connected. Ready to save." : data.message, data.state === "error" ? "error" : "");
  byId("reconnect").hidden = true;
  clearTimeout(pollTimer);
  if (busy) pollTimer = setTimeout(poll, 800);
}

async function poll() {
  try {
    showStatus(await api("status"));
  } catch (error) {
    meter.hidden = true;
    message("Progress unavailable. " + error.message + " Reconnect to check whether the file was saved.", "error");
    byId("reconnect").hidden = false;
    choose.disabled = false;
    save.disabled = false;
  }
}
byId("reconnect").addEventListener("click", async () => { byId("reconnect").hidden = true; await poll(); });
choose.addEventListener("click", async () => {
  choose.disabled = true;
  save.disabled = true;
  message("Opening the folder chooser on your computer…");
  try {
    const data = await api("folder", {});
    showStatus(data);
    if (data.state !== "running") message("Save folder: " + data.folder);
  } catch (error) { message(error.message, "error"); }
  finally { if (meter.hidden) { choose.disabled = false; save.disabled = false; } }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const url = canonicalUrl(video.value);
  if (!url) {
    video.setCustomValidity("Use a YouTube video or Short, or an X (Twitter) status link.");
    video.reportValidity();
    return;
  }
  save.disabled = true;
  choose.disabled = true;
  message("Connecting to the local helper…");
  try {
    showStatus(await api("download", { url, publicDomain: rights.checked }));
  } catch (error) {
    message(error.message, "error");
    save.disabled = false;
    choose.disabled = false;
    byId("reconnect").hidden = false;
  }
});
if (isLocal) {
  byId("setup-title").textContent = "Local helper is running";
  byId("setup-intro").textContent = "Keep the helper window open. You can save another video here when the current download finishes.";
  byId("setup").querySelector("ol").hidden = true;
  byId("setup").querySelector(".fine").hidden = true;
  byId("fallback").hidden = true;
  poll();
} else {
  byId("package").href = "video-helper.zip";
}

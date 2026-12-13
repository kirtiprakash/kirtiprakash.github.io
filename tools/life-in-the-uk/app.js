/* Independent study guide. Static files only. All learner state stays on this device. */
(function () {
  "use strict";
  const { study, sets, eras, early, crown, battles, modern, pairs, recall, sources } = GUIDE;
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const main = $("#main"),
    dialog = $("#dialog");
  const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const path = {
    arrow: "M4 12h16m-6-6 6 6-6 6",
    up: "M6 18 18 6M6 6h12v12",
    back: "M20 12H4m6-6-6 6 6 6",
    clock: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6v6l4 2",
    book: "M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14",
    search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0m-2 5.5 5 5",
    graph: "M4 20v-7m8 7V4m8 16V9",
    menu: "M3 6h18M3 12h18M3 18h18",
    close: "M5 5l14 14M5 19 19 5",
    check: "m4 12 5 5L20 6",
    flag: "M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0",
    cards: "M4 7h16a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2M5 4h14",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    swap: "M4 7h15l-4-4m5 14H5l4 4",
    refresh: "M20 6v5h-5M4 18v-5h5M20 11a8 8 0 0 0-14-5m-2 7a8 8 0 0 0 14 5",
    star: "m12 3 3 6 6.5 1-4.75 4.5L18 21l-6-3-6 3 1.25-6.5L2.5 10 9 9z",
  };
  const icon = (k, size = 19) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path[k]}"/></svg>`;
  const art = (idx, cls = "") => {
    const n = idx % 16,
      isTopic = idx >= 16;
    const rows = isTopic
      ? [
          [32, 325],
          [325, 632],
          [632, 928],
          [928, 1249],
        ]
      : [
          [32, 302],
          [319, 613],
          [630, 927],
          [974, 1232],
        ];
    const cols = isTopic
      ? [
          [22, 322],
          [322, 614],
          [614, 922],
          [922, 1239],
        ]
      : [
          [10, 310],
          [310, 624],
          [624, 937],
          [937, 1247],
        ];
    const [x, x2] = cols[n % 4],
      [y, y2] = rows[Math.floor(n / 4)],
      size = Math.max(x2 - x, y2 - y);
    return `<span aria-hidden="true" class="art ${cls}" style="background-image:url(${isTopic ? "topics" : "history"}.webp);background-size:${
      125400 / size
    }%;background-position:${(50 * (x + x2 - size)) / (1254 - size)}% ${(50 * (y + y2 - size)) / (1254 - size)}%"></span>`;
  };
  const pad = (x) => String(x).padStart(2, "0");
  const link = (dest, txt, cls = "btn") => `<a class="${cls}" href="#${dest}">${txt}</a>`;
  const act = (cmd, text, cls = "btn", extra = "") => `<button type="button" data-do="${cmd}" class="${cls}" ${extra}>${text}</button>`;
  const back = (dest, name) => link(dest, icon("back", 16) + name, "back");
  const heading = (text, more = "") => `<div class="between heading"><h2>${text}</h2>${more}</div>`;
  const intro = (label, title, sub = "", id) =>
    `<div class="pageintro introArt"><div><div class="eyebrow">${label}</div><h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div>${
      id != null ? art(id, "topart") : ""
    }</div>`;
  const panel = (s, cls = "") => `<div class="panel ${cls}">${s}</div>`;
  const wrap = (s, cls = "") => `<div class="wrap pad ${cls}">${s}</div>`;
  const note = (title, s, cls = "") => `<div class="note ${cls}"><div class="label">${title}</div>${s}</div>`;
  const facts = (rows) => `<dl class="facts">${rows.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const meter = (a, b) => `<div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (a / Math.max(1, b)) * 100)}%"></i></div>`;
  const stats = (items) =>
    `<div class="stats">${items.map(([v, label]) => `<div><strong>${v}</strong><div class="small">${label}</div></div>`).join("")}</div>`;
  const tabs = (opts, cur) =>
    `<div class="tabs">${opts.map(([to, title]) => `<a href="#${to}" ${cur === to ? 'aria-current="page"' : ""}>${title}</a>`).join("")}</div>`;
  const fold = (a, b) => `<details><summary>${a}</summary><p>${b}</p></details>`;
  const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const qs = {};
  sets.forEach((s) => s.qs.forEach((q) => (qs[q.id] = q)));
  const chapters = ["All topics", "Values", "Geography", "History", "Culture", "Government & law"];
  const key = "kp.lifeintheuk.study.v1";
  function empty() {
    return {
      learned: [],
      last: 0,
      history: [],
      answers: {},
      deck: {},
      checks: {},
      attempt: null,
      result: null,
    };
  }
  let state = empty(),
    stored = true;
  function warn() {
    stored = false;
    $("#notice").hidden = false;
    $("#notice").textContent = "Storage is unavailable. Progress will only last until you close or reload this page.";
  }
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(key) || "{}"));
  } catch (e) {
    warn();
  }
  function save() {
    if (stored)
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch (e) {
        warn();
      }
  }
  const mistakes = () => Object.keys(state.answers).filter((id) => qs[id] && !state.answers[id]);
  const completed = (set) => state.history.filter((h) => h.set === set);
  const lessonDone = (i) => state.learned.includes(i);
  const nextLesson = () => {
    let i = study.findIndex((s, n) => !lessonDone(n));
    return i === -1 ? 0 : i;
  };
  const recent = (i) => completed(i).slice(-1)[0];
  const dateText = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const timeLeft = (a) => Math.max(0, Math.ceil((a.end - Date.now()) / 1000));
  const clock = (a) => pad(Math.floor(timeLeft(a) / 60)) + ":" + pad(timeLeft(a) % 60);
  const navItems = [
    ["home", "Overview"],
    ["lessons", "Lessons"],
    ["history", "History"],
    ["cards", "Flashcards"],
    ["mocks", "Mock tests"],
    ["resources", "Resources"],
  ];
  $("#nav").innerHTML = navItems.map(([to, name]) => link(to, name, "")).join("");
  $("#progressLink").innerHTML = icon("graph") + "<span>My progress</span>";
  $("#progressLink").setAttribute("aria-label", "My progress");
  $("#menu").innerHTML = icon("menu", 22);
  $("#searchButton").innerHTML = icon("search", 22);
  let current = "home",
    arg = "",
    filter = 0,
    eraFilter = -1,
    hide = false,
    cardRun = null,
    game = null,
    wrongOnly = false;
  function menu(open) {
    $("#menu").setAttribute("aria-expanded", String(open));
    $("#nav").classList.toggle("open", open);
    $("#menu").innerHTML = icon(open ? "close" : "menu", 22);
  }
  function go(route) {
    if (location.hash === "#" + route) routePage();
    else location.hash = route;
  }
  function session() {
    const a = state.attempt;
    $("#session").innerHTML =
      a && current !== "quiz"
        ? `<div class="wrap row">${a.title} ${a.end ? `· <b id="timer">${clock(a)}</b> left` : "in progress"} ${link("quiz", "Resume →", "")}</div>`
        : "";
  }
  function routePage() {
    if (location.hash === "#main") {
      history.replaceState(null, "", "#home");
    }
    const parts = location.hash.slice(1).split("/");
    current = parts[0] || "home";
    arg = parts[1] || "";
    if (dialog.open) dialog.close();
    menu(false);
    wrongOnly = false;
    const screens = {
      home,
      lessons: lessonsPage,
      lesson,
      history: historyPage,
      game: orderGame,
      cards: flashcards,
      mocks,
      quiz,
      results,
      progress,
      resources,
      plan: resources,
      sources: resources,
      settlement: resources,
    };
    if (!Object.prototype.hasOwnProperty.call(screens, current)) current = "home";
    if (current === "lesson" && !study[Number(arg) - 1]) current = "lessons";
    if (current === "quiz" && !state.attempt) current = state.result ? "results" : "mocks";
    const group =
      {
        lesson: "lessons",
        game: "history",
        plan: "resources",
        sources: "resources",
        settlement: "resources",
        quiz: "mocks",
        results: "progress",
      }[current] || current;
    all("nav a,#progressLink").forEach((a) => {
      if (a.hash === "#" + group) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (current !== "cards") cardRun = null;
    if (current !== "game") game = null;
    if (current !== "history") {
      hide = false;
      eraFilter = -1;
    }
    session();
    main.innerHTML = screens[current]();
    document.title = (main.querySelector("h1") || {}).textContent || "Life in the UK Test";
    if (current !== "home") document.title += " · Life in the UK";
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (state.attempt && state.attempt.end && timeLeft(state.attempt) === 0) finish(true);
  }
  function home() {
    const n = nextLesson(),
      start = state.learned.length === study.length ? "Review lessons" : state.learned.length || state.last ? "Continue learning" : "Start learning";
    const shortcuts = [
      ["timeline", 1, "Timeline", "65 key events"],
      ["monarchs", 5, "Kings & queens", "1066 to today"],
      ["battles", 8, "Battles", "Leaders & outcomes"],
      ["pairs", 20, "Date pairs", "14 memory tricks"],
    ];
    return `<section class="hero"><div class="wrap"><div>
 <div class="eyebrow">Independent study guide</div>
 <h1>Life in the UK Test</h1>
 <p>Explore British history, culture and government with 15 illustrated lessons and 300 practice questions.</p>
 <div class="actions">${link(
   state.learned.length === 15 ? "lessons" : "lesson/" + (!lessonDone(state.last) ? state.last + 1 : n + 1),
   start + icon("arrow")
 )}${link("mocks", icon("clock") + "Take a mock test", "btn alt")}</div>
 </div></div></section>
 <div class="wrap homebody"><section>${heading("History at a glance", link("game", "Play date challenge " + icon("arrow", 16), "textlink"))}
 <div class="shortcuts">${shortcuts
   .map(([route, img, name, small]) =>
     link("history/" + route, art(img) + `<div><h3>${name}</h3><div class="small">${small}</div></div>` + icon("up", 17), "")
   )
   .join("")}</div></section>
 <section class="section">${lessonDirectory()}</section>
 <section class="section banner"><div><h2>Three weeks to prepare</h2><p>Study one lesson a day, then try five mock tests and review your mistakes.</p></div>${link(
   "plan",
   "Open study plan " + icon("arrow"),
   "btn light"
 )}</section></div>`;
  }
  function lessonDirectory() {
    return `<div id="directory">${heading(
      "Study by topic",
      `<div class="chips" role="group" aria-label="Filter lessons">${chapters
        .map((c, i) => act("filter:" + i, c, "chip", `aria-pressed="${i === filter}"`))
        .join("")}</div>`
    )}
 <div class="grid" id="lessonGrid">${study
   .map((s, i) => {
     const last = recent(i);
     return filter && s.ch !== filter
       ? ""
       : link(
           "lesson/" + (i + 1),
           art(i + 17) +
             `<div><div class="label">Lesson ${pad(i + 1)} · ${chapters[s.ch]}</div><h3>${s.title}</h3><div class="small ${
               lessonDone(i) ? "done" : ""
             }">${lessonDone(i) ? "✓ Read · " : ""}${last ? "Last score " + last.score + "/12" : "12 questions"}</div></div>` +
             icon("arrow", 17),
           "lesson"
         );
   })
   .join("")}</div></div>`;
  }
  function lessonsPage() {
    return wrap(
      intro(
        "The five handbook chapters",
        "Illustrated lessons",
        "Read the six key points in each lesson, answer the recall question and try the 12-question quiz.",
        26
      ) +
        lessonDirectory() +
        `<div class="actions">${act("mix", "Try 12 mixed questions " + icon("arrow"))} ${link("plan", "See the 21-day plan", "plain")}</div>`
    );
  }
  function lesson() {
    const n = Number(arg),
      i = n - 1,
      s = study[i];
    state.last = i;
    save();
    const last = recent(i);
    return wrap(
      back("lessons", "All lessons") +
        intro("Lesson " + pad(n) + " of 15 · " + chapters[s.ch], s.title) +
        `<div class="layout"><div>${panel(
          `<div class="pair">${art(17 + i)}<div><h3>${s.tag}</h3><p>${s.lead}</p></div></div><hr><h2>${s.section}</h2>${facts(s.tbl)}`
        )}
 ${note("Try without looking", `<h3>${s.ask}</h3>${fold("Reveal the answer", s.reply)}`)}
 <div class="actions">${act("learn:" + i, lessonDone(i) ? "Mark unread" : "Mark as read " + icon("check"), "btn alt")}${act(
   "start:" + i,
   "Start lesson quiz " + icon("arrow")
 )}</div>
 <div class="between section">${i ? link("lesson/" + i, "← Previous lesson", "textlink") : "<span></span>"}${link(
   i < 14 ? "lesson/" + (n + 1) : "mocks",
   i < 14 ? "Next lesson →" : "Mock tests →",
   "textlink"
 )}</div></div>
 <aside class="panel stick rail"><div class="label">Your progress</div><b>${state.learned.length} of 15 lessons read</b>${meter(
   state.learned.length,
   15
 )}
 ${act("start:" + i, icon("book") + "Quiz · 12 questions")}${link("cards/t" + i, icon("cards") + "Lesson flashcards", "btn alt")}
 ${last ? `<div class="small">Last score · ${last.score}/12</div>` : ""}
 ${
   s.ch === 3
     ? link("history", "Explore the timeline →", "textlink")
     : [1, 8].includes(i)
       ? link("cards/nations", "Compare the four nations →", "textlink")
       : ""
 }
 <a class="textlink" href="Life_in_the_UK_Study_Guide.pdf#page=${i + 4}" target="_blank" rel="noopener">Read in PDF ${icon(
   "up",
   14
 )}</a></aside></div>`
    );
  }

  // Illustrated reference and before/after game
  const eraArt = [
    [19, 2, 2, 0, 0, 0, 28, 1, 1, 2, 20, 20, 2, 2, 24, 2, 3],
    [3, 4, 4, 21, 21, 5, 8, 21, 20, 6, 6, 28, 21, 22, 20, 28],
    [21, 28, 2, 20, 28, 9, 20, 10, 11, 20, 7, 23, 23, 24, 24, 24],
    [11, 29, 11, 13, 12, 13, 13, 24, 29, 14, 21, 29, 28, 20, 11, 21],
  ];
  const eraIcons = [1, 5, 23, 14];
  const historyNav = [
    ["timeline", "Timeline"],
    ["monarchs", "Kings & queens"],
    ["battles", "Battles"],
    ["pairs", "Date pairs"],
    ["extras", "More dates"],
  ];
  const wives = [
    ["Catherine of Aragon", "Annulled · mother of Mary I"],
    ["Anne Boleyn", "Beheaded · mother of Elizabeth I"],
    ["Jane Seymour", "Died · mother of Edward VI"],
    ["Anne of Cleves", "Annulled"],
    ["Catherine Howard", "Beheaded"],
    ["Catherine Parr", "Survived Henry"],
  ];
  const expandedBattles = battles[0].concat(
    [
      ["1805", "Trafalgar", "Nelson defeats the French and Spanish fleets. N for Nelson and Navy."],
      ["1815", "Waterloo", "Wellington and Blücher defeat Napoleon on land. W for Wellington and Waterloo."],
    ],
    battles[1]
  );
  function year(value) {
    return hide ? act("reveal", "Reveal", "year", 'data-value="' + escape(value) + '"') : `<b class="year">${value}</b>`;
  }
  function timelineTable(rows) {
    return `<div class="dates">${rows
      .map(
        ([d, f, t]) =>
          `<div class="dateRow">${year(d)}<b data-reveal="${escape(f)}">${
            hide ? f.replace(/\b[12]\d{3}\b/g, "____") : f
          }</b><span data-hint="${escape(t)}">${hide ? "" : t}</span></div>`
      )
      .join("")}</div>`;
  }
  function group(title, img, rows, tag = "") {
    return panel(
      `<div class="eraTitle">${art(img)}<div><h2>${title}</h2>${tag ? `<p class="small">${tag}</p>` : ""}</div></div>${timelineTable(rows)}`
    );
  }
  function historyPage() {
    const page = historyNav.some((a) => a[0] === arg) ? arg : "timeline";
    const deck = { timeline: "dates", monarchs: "royals", battles: "wars", pairs: "pairs", extras: "extras" }[page];
    return wrap(
      intro("Visual revision", "British history", "Use the pictures and memory clues, then hide the dates and try to recall them.", 2) +
        tabs(
          historyNav.map(([r, n]) => ["history/" + r, n]),
          "history/" + page
        ) +
        `<div class="between controls"><div class="row">${
          page === "timeline"
            ? `<select id="era" aria-label="Choose a period"><option value="-1">All periods</option>${eras
                .map((e, i) => `<option value="${i}" ${i === eraFilter ? "selected" : ""}>${e.name}</option>`)
                .join("")}</select>`
            : ""
        }
 ${act("hide", hide ? "Show all dates" : "Hide dates", "btn alt compact", `aria-pressed="${hide}"`)}</div>
 <div class="row">${link("game", "Date challenge", "textlink")}${link(
   "cards/" + (deck === "dates" && eraFilter >= 0 ? "e" + eraFilter : deck),
   icon("cards") + "Practise cards",
   "btn compact"
 )}</div></div>
 <div class="stream" id="reference">${historyContent(page)}</div>
 <div class="actions">${link("resources", icon("download") + "Printable history sheets", "btn alt")}${link(
   "sources",
   "History sources ↗",
   "textlink"
 )}</div>`
    );
  }
  function historyContent(page) {
    if (page === "monarchs") {
      return `<p>${
        hide
          ? "Try to recall the start and end of each reign. Look out for the republic and the joint rule of William and Mary."
          : "The line follows England from 1066, then Great Britain from 1707 and the UK from 1801. The English crown was abolished in 1649 and restored in 1660. Some claims and reigns overlap."
      }</p>
 <div class="twos">${crown
   .map(([title, cue, items], i) =>
     panel(
       `<div class="eraTitle">${art([2, 20, 3, 4, 6, 7, 21][i])}<div><h3>${title}</h3><p class="small">${cue}</p></div></div>${items
         .map(([n, d]) => `<div class="dateRow"><b>${n}</b><span>${hide ? year(d) : d}</span></div>`)
         .join("")}`,
       "dynasty"
     )
   )
   .join("")}
 ${panel(
   `<div class="eraTitle">${art(5)}<div><h3>Henry VIII’s six wives</h3><p class="small">First names in order · C A J / A C C</p></div></div>${wives
     .map(([n, d]) => `<div class="dateRow"><b>${n}</b><span>${d}</span></div>`)
     .join("")}`,
   "dynasty"
 )}</div>
 ${panel(
   `<h2>Who came next?</h2>${facts([
     [
       "Three children",
       "Henry VIII’s children ruled in E–M–E order. Edward VI came first, followed by Mary I and then Elizabeth I. Lady Jane Grey’s disputed reign came between Edward and Mary.",
     ],
     [
       "Two Marys",
       "Mary I was Elizabeth I’s half-sister. Their cousin Mary, Queen of Scots, was the mother of James VI of Scotland, who became James I of England.",
     ],
     ["Two rulers", "William III and Mary II took the throne together in 1689. After Mary died, William reigned alone."],
     ["Three kings in 1936", "G–E–G. George V died. His son Edward VIII abdicated and Edward’s younger brother became George VI."],
   ])}`
 )}`;
    }
    if (page === "battles")
      return `<div class="twos">${[9, 10]
        .map((img, k) =>
          panel(
            `<div class="pair">${art(img)}<div><h3>${k ? "Waterloo" : "Trafalgar"}</h3><p>${k ? "Wellington on land" : "Nelson at sea"}</p>${year(
              k ? "1815" : "1805"
            )}</div></div>`
          )
        )
        .join("")}</div>
 ${group("From Edington to Waterloo", 2, expandedBattles.slice(0, 13))}
 ${
   hide
     ? ""
     : note(
         "Two battles in 1066",
         "Harold defeated Harald Hardrada at Stamford Bridge on 25 September. He marched south and lost to William at Hastings on 14 October. Think north before south, win before loss."
       )
 }
 ${group("The world wars", 24, battles[1], hide ? "" : "1914–1918 and 1939–1945")}
 <div class="twos">${[12, 13]
   .map((img, k) =>
     panel(
       `<div class="pair">${art(img)}<div><h3>${k ? "Battle of Britain" : "Dunkirk"}</h3><p>${
         k ? "RAF pilots defend Britain in the air." : "The evacuation brings troops back by sea."
       }</p></div></div>`
     )
   )
   .join("")}</div>`;
    if (page === "pairs")
      return `<div class="twos">${pairs
        .map(([d, e, t], i) =>
          panel(
            `<div class="pair">${art([2, 20, 3, 21, 6, 22, 20, 28, 10, 20, 11, 12, 14, 29][i])}<div><div class="row">${year(d + " / " + e)}</div><p>${
              hide ? t.replace(/\b[12]\d{3}\b/g, "____") : t
            }</p></div></div>`
          )
        )
        .join("")}</div>`;
    if (page === "extras")
      return (
        early
          .concat(modern)
          .map((rows, i) =>
            group(
              ["Early people and places", "Charters, crowns and print", "Industry and reform", "Votes, migration and devolution"][i],
              [19, 20, 23, 11][i],
              rows
            )
          )
          .join("") +
        (hide
          ? ""
          : note(
              "Three pictures for 1948",
              "The Empire Windrush arrived at Tilbury in June. In July the NHS began and London hosted the Olympic Games. London also hosted in 1908 and 2012."
            ))
      );
    return eras.map((e, i) => (eraFilter !== -1 && eraFilter !== i ? "" : group(e.name, eraIcons[i], e.entries, hide ? "" : e.years))).join("");
  }
  function reveal(b) {
    const value = b.dataset.value,
      row = b.closest(".dateRow");
    if (row && row.parentElement.classList.contains("dates")) {
      const label = row.querySelector("b[data-reveal]"),
        hint = row.querySelector("[data-hint]");
      if (label) label.textContent = label.dataset.reveal;
      if (hint) hint.textContent = hint.dataset.hint;
    }
    const answer = document.createElement("b");
    answer.className = "year";
    answer.textContent = value;
    b.replaceWith(answer);
  }
  const eventPool = [];
  eras.forEach((e, i) =>
    e.entries.forEach(([date, title, clue], j) => {
      const num = parseInt(
        date
          .replace(/[^0-9]+/g, " ")
          .trim()
          .split(" ")[0],
        10
      );
      if (!date.includes("–") && !date.includes(",") && !date.includes("s") && !date.includes("c."))
        eventPool.push({ date, title, clue, num, img: eraArt[i][j] });
    })
  );
  function deal() {
    const x = shuffle(eventPool.filter((e) => !game.seen.includes(e.num)))[0],
      y = shuffle(eventPool.filter((y) => y.num !== x.num && !game.seen.includes(y.num)))[0];
    game.seen.push(x.num, y.num);
    game.events = [x, y];
    game.choice = -1;
  }
  function orderGame() {
    if (!game) {
      game = { round: 1, score: 0, seen: [] };
      deal();
    }
    const g = game,
      chosen = g.choice >= 0;
    const right = g.events[0].num < g.events[1].num ? 0 : 1;
    return wrap(
      back("history", "British history") +
        intro(
          "Date challenge · " + g.round + " of 10",
          "Which happened first?",
          "Pick the earlier event. You’ll see both dates and a memory clue after each choice."
        ) +
        `<div class="between"><b>${g.score} correct</b>${act("resetGame", "New round", "textlink")}</div>${meter(g.round - 1 + (chosen ? 1 : 0), 10)}
 <div class="twos challenge">${g.events
   .map((e, i) =>
     act(
       "pick:" + i,
       art(e.img) + `<h2>${e.title}</h2>${chosen ? `<div class="year">${e.date} · ${right === i ? "Earlier" : "Later"}</div><p>${e.clue}</p>` : ""}`,
       "panel flash" + (chosen && right === i ? " isBack" : ""),
       chosen ? 'aria-disabled="true"' : ""
     )
   )
   .join("")}</div>
 ${
   chosen
     ? note(
         g.choice === right ? "Correct" : "The other event came first",
         g.round === 10 ? "Final score · " + g.score + " out of 10." : g.events[right].date + " came before " + g.events[1 - right].date + ".",
         g.choice === right ? "good" : "bad"
       )
     : ""
 }
 <div class="actions">${chosen ? act("nextGame", g.round === 10 ? "Play again" : "Next pair " + icon("arrow")) : ""}${link(
   "cards/dates",
   "Try date flashcards",
   "textlink"
 )}</div>`,
      "narrow"
    );
  }

  // Each card keeps its most recent rating. Detailed mock questions stay out of these decks.
  const decks = {},
    byCard = {};
  function deck(id, title, img, rows) {
    const cards = rows.map(([front, answer, hint, image], i) => {
      const card = { id: id + "_" + i, front, answer, hint, img: image == null ? img : image };
      byCard[card.id] = card;
      return card;
    });
    decks[id] = { title, img, cards };
  }
  function prompts(entries) {
    return entries.map(([d, t, c]) => [t, d, c]);
  }
  eras.forEach((e, i) =>
    deck(
      "e" + i,
      e.name,
      eraIcons[i],
      prompts(e.entries).map((r, j) => r.concat(eraArt[i][j]))
    )
  );
  decks.dates = {
    title: "Key dates",
    img: 1,
    cards: [0, 1, 2, 3].reduce((a, i) => a.concat(decks["e" + i].cards), []),
  };
  const royalRows = [];
  crown.forEach(([name, , list], i) =>
    list.forEach(([n, d]) =>
      royalRows.push([
        n === "No English monarch"
          ? "When did England have no monarch?"
          : "When did " + n + " rule" + (n === "Lady Jane Grey" ? " (disputed claim)" : "") + "?",
        d,
        name,
        { "Henry VIII": 4, "Elizabeth I": 5, "Charles I": 6, Victoria: 7 }[n] || [2, 20, 21, 3, 21, 21, 21][i],
      ])
    )
  );
  deck("royals", "Kings & queens", 5, royalRows);
  deck(
    "wars",
    "Battles & wars",
    8,
    expandedBattles.map(([d, n, t], i) => [
      n.replace(/\b[12]\d{3}\b/g, "____"),
      d,
      t,
      [1, 2, 2, 2, 2, 2, 3, 8, 6, 21, 2, 9, 10, 24, 13, 12, 13, 13, 24][i],
    ])
  );
  deck("extras", "More historical dates", 23, prompts(early.concat(modern).reduce((a, b) => a.concat(b), [])));
  deck(
    "pairs",
    "Date pairs",
    20,
    pairs.map(([d, e, t]) => [t.replace(/\b[12]\d{3}\b/g, "____"), d + " and " + e, t])
  );
  // Reverse associations strengthen recall across geography, culture and the royal sequence.
  const nations = [
    ["England", "London", "St George", "23 April", "rose", "Scafell Pike", "Picture a rose on England’s red cross."],
    ["Scotland", "Edinburgh", "St Andrew", "30 November", "thistle", "Ben Nevis", "Picture a thistle on a high peak above Edinburgh."],
    ["Wales", "Cardiff", "St David", "1 March", "daffodil or leek", "Yr Wyddfa (Snowdon)", "D for David, D for daffodil. His day comes first."],
    ["Northern Ireland", "Belfast", "St Patrick", "17 March", "shamrock", "Slieve Donard", "Picture 17 shamrocks on the ferry to Belfast."],
  ];
  const nationCards = [];
  nations.forEach(([name, city, saint, date, plant, peak, clue]) => {
    nationCards.push(
      ["What is the capital of " + name + "?", city, clue],
      ["Which patron saint is associated with " + name + "?", saint, date + " · " + clue],
      ["Which UK nation is represented by the " + plant + "?", name, saint + " · " + date + ". " + clue],
      ["What is the highest peak in " + name + "?", peak, name + " · " + city + " · " + saint]
    );
  });
  deck("nations", "Four nations", 18, nationCards);
  const family = wives.map(([name, outcome], i) => [
    "Who was Henry VIII’s " + ["first", "second", "third", "fourth", "fifth", "sixth"][i] + " wife?",
    name,
    outcome,
  ]);
  family.push([
    "Which of Henry VIII’s children ruled, and in what order?",
    "Edward VI, Mary I, Elizabeth I",
    "E–M–E. Lady Jane Grey’s disputed reign fell between Edward and Mary.",
  ]);
  deck("family", "The Tudor family", 4, family);
  deck(
    "recall",
    "Final recall",
    26,
    recall.map(([n, t]) => [n, t, "Explain this distinction to someone else."])
  );
  study.forEach((s, i) =>
    deck(
      "t" + i,
      s.title,
      17 + i,
      sets[i].qs.map((q) => [q.stem, q.ans.map((k) => q.opts[k]).join(" and "), q.why])
    )
  );
  function again() {
    return Object.values(byCard).filter((c) => state.deck[c.id] === "again");
  }
  function newCards(id, reuse) {
    const set = id === "again" ? { title: "Needs practice", cards: again() } : decks[id];
    if (!set && !reuse) return;
    cardRun = {
      id,
      title: reuse ? cardRun.title : set.title,
      cards: shuffle(reuse || set.cards),
      at: 0,
      back: false,
      missed: [],
    };
  }
  function flashcards() {
    if (!arg || (!Object.prototype.hasOwnProperty.call(decks, arg) && arg !== "again")) {
      cardRun = null;
      const tile = (id) => {
        const d = decks[id],
          known = d.cards.filter((c) => state.deck[c.id] === "ok").length;
        return link(
          "cards/" + id,
          art(d.img) + `<div><h3>${d.title}</h3><p class="small">${d.cards.length} cards${known ? " · " + known + " known" : ""}</p></div>`,
          "tile"
        );
      };
      return wrap(
        intro(
          "Active recall",
          "Flashcards",
          "Choose from " +
            Object.keys(byCard).length +
            " cards. Say the answer aloud and flip the card. Mark it “Again” to bring it back for review.",
          26
        ) +
          (again().length
            ? `<div class="banner reserve"><div><h3>${
                again().length
              } to practise again</h3><p>These cards come from your most recent ratings.</p></div>${link(
                "cards/again",
                "Review now " + icon("arrow"),
                "btn light"
              )}</div>`
            : "") +
          `<div class="tiles">${["dates", "royals", "wars", "pairs", "extras", "family", "nations", "recall"]
            .map(tile)
            .join("")}</div><section class="section">${heading("By lesson")}<div class="tiles">${study
            .map((s, i) => tile("t" + i))
            .join("")}</div></section>`
      );
    }
    if (!cardRun || cardRun.id !== arg) newCards(arg);
    const d = cardRun,
      c = d.cards[d.at],
      n = d.cards.length;
    const head = back("cards", "All flashcards") + intro("Flashcards", d.title);
    if (!c)
      return wrap(
        head +
          panel(
            `<h2>${n ? "Deck complete" : "Nothing waiting for review"}</h2><p>${
              n
                ? `You knew ${n - d.missed.length} out of ${n} on this round. ${
                    d.missed.length ? "Try the remaining cards once more." : "Try a new deck or come back tomorrow."
                  }`
                : "Mark a card “Again” to bring it here."
            }</p><div class="actions">${d.missed.length ? act("repeat", "Retry " + d.missed.length + " cards") : ""}${
              n ? act("reshuffle", "Reshuffle", "btn alt") : ""
            }${link("cards", "Choose a deck", "textlink")}</div>`
          ),
        "narrow"
      );
    return wrap(
      head +
        `<div class="between"><b>Card ${d.at + 1} of ${n}</b>${act("reshuffle", icon("refresh", 16) + "Reshuffle", "textlink")}</div>${meter(d.at, n)}
 ${act(
   "flip",
   art(c.img) +
     `<div class="label">${d.back ? "Answer" : "Recall"}</div><h2>${d.back ? c.answer : c.front}</h2>${
       d.back ? "<p>" + c.hint + "</p>" : ""
     }<span class="textlink">${icon("swap", 17)} ${d.back ? "Show question" : "Reveal answer"}</span>`,
   "panel flash" + (d.back ? " isBack" : "")
 )}
 <div class="actions center">${
   d.back
     ? act("rate:again", icon("refresh") + "Again", "btn alt") + act("rate:ok", icon("check") + "Got it")
     : act("flip", "Flip card " + icon("swap"))
 }</div>
 <p class="small center section">Space to flip · 1 for Again · 2 for Got it</p>`,
      "narrow"
    );
  }
  function drawCards() {
    const y = window.scrollY;
    main.innerHTML = flashcards();
    main.focus({ preventScroll: true });
    window.scrollTo(0, y);
  }
  function rate(result) {
    const d = cardRun,
      c = d.cards[d.at];
    if (!d.back || !c) return;
    state.deck[c.id] = result;
    if (result === "again") d.missed.push(c);
    d.at++;
    d.back = false;
    save();
    drawCards();
  }
  function mocks() {
    return wrap(
      intro(
        "Exam practice",
        "Mock tests",
        "Each paper uses a separate set of 24 original questions. Choose all required answers. The test marks your work when you submit or time runs out.",
        28
      ) +
        stats([
          ["24", "Questions"],
          ["45 min", "Time allowed"],
          ["18 / 24", "Pass mark"],
          ["75%", "Required score"],
        ]) +
        `<section class="section">${heading("Choose a paper", link("resources", "What to expect " + icon("arrow", 16), "textlink"))}<div class="grid">
 ${sets
   .slice(15)
   .map((s, k) => {
     const i = k + 15,
       last = recent(i),
       inProgress = state.attempt && state.attempt.set === i;
     return panel(
       `<div class="between"><h3>${s.title}</h3>${
         last ? '<span class="tag">' + (last.score >= 18 ? "Passed" : "Keep practising") + "</span>" : icon("clock", 22)
       }</div>
 <p class="small">${last ? `Latest · ${last.score}/24 on ${dateText(last.date)}` : inProgress ? "In progress" : "Fresh paper · 24 questions"}</p>
 <div class="actions">${
   inProgress ? link("quiz", "Resume test") : act("start:" + i, (last ? "Retake" : "Start") + " test " + s.ID + " " + icon("arrow"), "btn compact")
 }</div>`,
       "stacked"
     );
   })
   .join("")}
 ${panel(
   `<h3>Mixed practice</h3><p class="small">12 untimed questions drawn from the lessons, with feedback after each answer.</p><div class="actions">${act(
     "mix",
     "Start practice",
     "btn alt compact"
   )}</div>`,
   "stacked"
 )}</div></section>
 ${note(
   "How marking works",
   "One point per fully correct question. For TWO, select exactly the right pair. Wrong or blank answers score zero. You can flag questions and change your choices until you submit. A timed test continues if you leave the page."
 )}
 <div class="actions">${link("progress", "View results & mistakes " + icon("arrow"), "textlink")}</div>`
    );
  }
  function modal(title, html) {
    dialog.innerHTML = `<div class="between"><h2 id="dialogTitle">${title}</h2>${act(
      "close",
      icon("close"),
      "icon",
      'aria-label="Close"'
    )}</div>${html}`;
    if (!dialog.open) dialog.showModal();
  }
  function prepare(set) {
    if (state.attempt) {
      modal(
        "Practice in progress",
        `<p>Resume ${
          state.attempt.title
        } or finish it before starting another set. Unanswered questions will score zero if submitted.</p><div class="actions">${link(
          "quiz",
          "Resume"
        )}${act("finish", "Submit current set", "btn alt")}</div>`
      );
      return;
    }
    if (set >= 15) {
      modal(
        sets[set].title,
        `<p>24 questions · 45 minutes · 18 correct to pass</p><p>The clock runs continuously, even if you leave. Your answers are saved in this browser. You’ll see the explanations after submission.</p><div class="actions">${act(
          "begin:" + set,
          icon("clock") + "Start timer"
        )}${act("close", "Cancel", "plain")}</div>`
      );
    } else begin(set);
  }
  function begin(set) {
    if (state.attempt) return;
    const mix = set === -1,
      review = set === -2;
    const ids = review
      ? shuffle(mistakes())
      : mix
        ? shuffle(sets.slice(0, 15).map((s) => shuffle(s.qs)[0].id)).slice(0, 12)
        : sets[set].qs.map((q) => q.id);
    if (!ids.length) return;
    state.attempt = {
      set,
      title: mix ? "Mixed practice" : review ? "Mistake review" : sets[set].title,
      ids,
      at: 0,
      choices: {},
      flags: {},
      checked: {},
      end: set >= 15 ? Date.now() + 2700000 : 0,
    };
    save();
    if (dialog.open) dialog.close();
    go("quiz");
  }
  const selected = (a, id) => a.choices[id] || [];
  const complete = (a, id) => selected(a, id).length === qs[id].ans.length;
  const right = (a, id) => complete(a, id) && qs[id].ans.every((i) => selected(a, id).includes(i));
  const fullAnswer = (q) => q.ans.map((i) => q.opts[i]).join(" + ");
  const countFull = (a) => a.ids.filter((id) => complete(a, id)).length;
  function quiz() {
    const a = state.attempt,
      id = a.ids[a.at],
      q = qs[id],
      done = !!a.checked[id],
      two = q.ans.length === 2,
      n = a.ids.length;
    const atEnd = a.at === n - 1,
      filled = countFull(a);
    const options = q.opts
      .map((s, i) => {
        const pick = selected(a, id).includes(i),
          correct = q.ans.includes(i),
          status = done ? (correct ? " correct" : pick ? " incorrect" : "") : "";
        return act(
          "choose:" + i,
          `<b>${String.fromCharCode(65 + i)}</b><span>${s}</span>${
            done && correct ? icon("check") : done && pick ? icon("close") : pick ? icon("check") : ""
          }`,
          "choice" + status,
          `aria-pressed="${pick}" ${done ? "disabled" : ""}`
        );
      })
      .join("");
    const next =
      !a.end && !done
        ? act("mark", "Check answer", "btn", complete(a, id) ? "" : "disabled")
        : act(atEnd ? "confirm" : "jump:" + (a.at + 1), atEnd ? "Finish & review" : "Next " + icon("arrow"));
    return wrap(`<div class="between heading"><div><div class="label">${a.end ? "Timed mock" : "Practice"}</div><h1 style="font-size:1.9rem">${
      a.title
    }</h1></div>${
      a.end
        ? `<div class="clock">${icon("clock")}<span id="timer" role="timer">${clock(a)}</span></div>`
        : link("progress", "Save & leave", "textlink")
    }</div>
 <div class="layout quiz"><div class="panel">
 <div class="between questionTop"><b>Question ${a.at + 1} of ${n}</b>${act(
   "flag",
   icon("flag", 17) + (a.flags[id] ? "Flagged" : "Flag"),
   "plain" + (a.flags[id] ? " flagged" : ""),
   `aria-pressed="${!!a.flags[id]}"`
 )}</div>
 ${meter(filled, n)}
 <h2 class="question" id="prompt">${q.stem}</h2><p id="instruction" class="small" aria-live="polite">${
   two ? "Select TWO answers · " + selected(a, id).length + "/2 selected" : "Select one answer"
 }</p>
 <div role="group" aria-labelledby="prompt" class="options">${options}</div>
 ${done ? note(right(a, id) ? "Correct" : "Correct answer · " + fullAnswer(q), q.why, right(a, id) ? "good" : "bad") : ""}
 <div class="between actions">${act("jump:" + (a.at - 1), "← Back", "plain", a.at ? "" : "disabled")}${next}</div></div>
 <aside class="panel"><h3>${filled} of ${n} answered</h3>
 <div class="numbers">${a.ids
   .map((key, i) =>
     act(
       "jump:" + i,
       i + 1,
       "number" + (complete(a, key) ? " answered" : selected(a, key).length ? " half" : "") + (a.flags[key] ? " flagged" : ""),
       `aria-label="Question ${i + 1}, ${complete(a, key) ? "answered" : "incomplete"}${a.flags[key] ? ", flagged" : ""}" ${
         a.at === i ? 'aria-current="step"' : ""
       }`
     )
   )
   .join("")}</div>
 <div class="small">Green means answered. A red dot marks a flag.</div>
 <div class="rail actions">${act("confirm", a.end ? "Review & submit" : "Finish practice", "btn alt compact")}${act(
   "abandon",
   "Discard attempt",
   "plain"
 )}</div></aside></div>`);
  }
  function drawQuiz(keep = false, focus = "") {
    const y = window.scrollY;
    main.innerHTML = quiz();
    const target = focus && main.querySelector('[data-do="' + focus + '"]');
    (target || main).focus({ preventScroll: true });
    window.scrollTo(0, keep ? y : 0);
    save();
  }
  function quizAction(cmd, value) {
    const a = state.attempt;
    if (!a) return;
    if (a.end && timeLeft(a) === 0) {
      finish(true);
      return;
    }
    const id = a.ids[a.at],
      q = qs[id];
    if (cmd === "jump") {
      if (a.ids[value]) a.at = value;
      drawQuiz();
      return;
    }
    if (cmd === "flag") {
      a.flags[id] = !a.flags[id];
      drawQuiz(true, "flag");
      return;
    }
    if (cmd === "choose" && !a.checked[id]) {
      let v = selected(a, id).slice();
      if (v.includes(value)) v = v.filter((i) => i !== value);
      else if (q.ans.length === 1) v = [value];
      else if (v.length < 2) v.push(value);
      else {
        $("#instruction").textContent = "Two answers selected. Deselect one before choosing another.";
        return;
      }
      a.choices[id] = v;
      drawQuiz(true, "choose:" + value);
      return;
    }
    if (cmd === "mark" && !a.end && complete(a, id)) {
      a.checked[id] = true;
      drawQuiz(true);
      const feedback = main.querySelector(".note");
      feedback.setAttribute("tabindex", "-1");
      feedback.focus({ preventScroll: true });
      feedback.scrollIntoView({ block: "nearest" });
      return;
    }
    if (cmd === "confirm") {
      const blank = a.ids.findIndex((k) => !complete(a, k)),
        flag = a.ids.findIndex((k) => a.flags[k]);
      modal(
        "Ready to submit?",
        `<p>${countFull(a)} of ${a.ids.length} answered · ${a.ids.filter((k) => a.flags[k]).length} flagged</p>
 ${blank !== -1 ? "<p>Blank and incomplete answers will score zero.</p>" : ""}<div class="actions">${act("finish", "Submit answers")}${
   blank !== -1 ? act("jump:" + blank, "First incomplete", "btn alt") : ""
 }${flag !== -1 ? act("jump:" + flag, "First flag", "plain") : ""}${act("close", "Continue", "plain")}</div>`
      );
    }
    if (cmd === "abandon")
      modal(
        "Discard this attempt?",
        `<p>These answers will be lost. Previous scores and progress will stay saved.</p><div class="actions">${act(
          "discard",
          "Discard",
          "btn red"
        )}${act("close", "Keep going", "btn alt")}</div>`
      );
  }
  function finish(expired = false) {
    const a = state.attempt;
    if (!a) return;
    const score = a.ids.filter((id) => right(a, id)).length;
    a.ids.forEach((id) => {
      state.answers[id] = right(a, id);
    });
    const h = { score, set: a.set, total: a.ids.length, title: a.title, date: Date.now() };
    state.history.push(h);
    state.attempt = null;
    state.result = Object.assign({}, a, h, { expired });
    save();
    if (dialog.open) dialog.close();
    go("results");
  }
  setInterval(() => {
    const a = state.attempt;
    if (!a || !a.end) return;
    if (timeLeft(a) === 0) {
      finish(true);
      return;
    }
    const el = $("#timer");
    if (el) {
      el.textContent = clock(a);
      if (timeLeft(a) < 301) el.parentElement.classList.add("warn");
    }
  }, 500);
  function results() {
    const a = state.result;
    if (!a) return progress();
    const count = a.total - a.score;
    return wrap(
      intro(
        a.expired ? "Time is up · submitted automatically" : a.title,
        a.score +
          " / " +
          a.total +
          " · " +
          (a.end ? (a.score >= 18 ? "Practice pass" : "Below pass mark") : count ? "Keep practising" : "All correct"),
        a.end
          ? "The pass mark is 18 out of 24. Your practice result has no official status."
          : "Check the explanation for each answer, then retry any mistakes."
      ) +
        `<div class="actions reserve">${mistakes().length ? act("review", "Retry all mistakes (" + mistakes().length + ")") : ""}${link(
          "progress",
          "My progress",
          "btn alt"
        )}${a.set >= 0 && a.set < 14 ? link("lesson/" + (a.set + 2), "Next lesson →", "textlink") : link("mocks", "Mock tests →", "textlink")}</div>
 ${panel(`<div class="between heading"><h2>Answer review</h2>${
   count ? act("wrongOnly", wrongOnly ? "Show all answers" : "Missed only (" + count + ")", "textlink") : ""
 }</div>
 ${a.ids
   .map((id, i) => {
     const q = qs[id],
       yes = right(a, id);
     if (wrongOnly && yes) return "";
     return `<div class="rline"><div class="label ${yes ? "" : "miss"}">${i + 1} · ${yes ? "Correct" : complete(a, id) ? "Incorrect" : "Incomplete"}${
       a.flags[id] ? " · Flagged" : ""
     }</div><b>${q.stem}</b>${
       yes
         ? ""
         : `<p>Your answer · ${
             selected(a, id)
               .map((x) => q.opts[x])
               .join(" + ") || "Blank"
           }</p>`
     }<p><b>Answer · ${fullAnswer(q)}</b></p><p>${q.why}</p></div>`;
   })
   .join("")}`)}`,
      "narrow"
    );
  }

  // Progress, study schedule, resources and full-text search
  function progress() {
    const miss = mistakes(),
      seen = Object.keys(state.answers),
      m = state.history.filter((s) => s.set >= 15);
    const chaptersData = chapters
      .slice(1)
      .map((c, i) => {
        const ids = seen.filter((id) => qs[id] && qs[id].ch === i + 1),
          ok = ids.filter((id) => state.answers[id]).length;
        return `<div class="between"><b>${c}</b><span class="small">${
          ids.length ? ok + " of " + ids.length + " correct" : "No attempts"
        }</span></div>${meter(ok, ids.length)}`;
      })
      .join("");
    return wrap(
      intro(
        "Your practice record",
        "My progress",
        "Each question counts once here, using your latest submitted answer. Revisit the topics where you missed the most.",
        11
      ) +
        stats([
          [state.learned.length + "/15", "Lessons read"],
          [seen.length + "/300", "Questions tried"],
          [m.length ? Math.max(...m.map((s) => s.score)) + "/24" : "—", "Best mock"],
          [miss.length, "To retry"],
        ]) +
        `<div class="twos section">${panel(
          `<h2>By chapter</h2><p class="small reserve">Correct answers out of questions attempted</p>${chaptersData}`
        )}
 ${panel(`<h2>Next steps</h2><p>${
   miss.length
     ? "Practise your missed questions with an explanation after each choice."
     : "Any mistakes from submitted quizzes and mock tests will appear here."
 }</p>
 <div class="rail actions">${
   miss.length
     ? act("review", "Retry " + miss.length + " mistakes " + icon("refresh"))
     : link("lesson/" + (nextLesson() + 1), state.learned.length === 15 ? "Return to lessons" : "Open lesson " + (nextLesson() + 1))
 }${again().length ? link("cards/again", "Review " + again().length + " flashcards", "btn alt") : ""}${
   state.result ? link("results", "Review last answers", "btn alt") : ""
 }${link("mocks", "Take a mock test", "btn alt")}${link("plan", "21-day study plan →", "textlink")}</div>`)}</div>
 <section class="section">${heading("Practice history")}
 ${panel(
   state.history.length
     ? state.history
         .slice()
         .reverse()
         .map(
           (h) =>
             `<div class="between rline"><div><b>${h.title}</b> <span class="small">· ${dateText(h.date)}</span></div><b>${h.score}/${
               h.total
             } · ${Math.round((100 * h.score) / h.total)}%</b></div>`
         )
         .join("")
     : "<p>Finish a lesson quiz or a mock test to record your first score.</p>"
 )}</section>
 <div class="section between"><p class="small">Progress stays in this browser and can be lost if you clear site data.</p>${act(
   "reset",
   "Clear progress",
   "textlink"
 )}</div>`
    );
  }
  const official = "https://www.gov.uk/life-in-the-uk-test";
  const gov = (url, txt) => `<a class="under" href="${url}" target="_blank" rel="noopener">${txt} ↗</a>`;
  const testChecks = [
    "Read the official handbook and check whether you need the test.",
    "Book through GOV.UK at least three days ahead. The fee is £50. Request any access arrangements when booking.",
    "Match your name exactly to your ID. If you have an eVisa, follow the share code instructions on GOV.UK.",
    "Read the confirmation for your centre, time and ID requirements. Bring the same original ID you booked with. Follow the eVisa instructions if applicable.",
    "Plan to attend without family or children. The centre will take your photograph.",
    "After passing, keep your unique reference number for your application. If you need another attempt, each new booking has a fee.",
  ];
  function checks(list, prefix) {
    return list
      .map(
        (v, i) =>
          `<label class="check"><input type="checkbox" data-check="${prefix + i}" ${
            state.checks[prefix + i] ? "checked" : ""
          }><span>${v}</span></label>`
      )
      .join("");
  }
  function resources() {
    const nav = tabs(
      [
        ["resources", "PDFs & test day"],
        ["plan", "21-day plan"],
        ["settlement", "ILR guidance"],
        ["sources", "Sources"],
      ],
      current
    );
    let body;
    if (current === "plan") {
      const days = study
        .map((s, i) => ["lesson/" + (i + 1), s.title, lessonDone(i) && !!recent(i)])
        .concat(sets.slice(15).map((s, i) => ["mocks", s.title, !!recent(i + 15)]));
      body =
        panel(`<h2>One lesson a day</h2><p>On days 1–15, mark the lesson as read and submit its quiz. Start the next day with yesterday’s mistakes. On days 16–20, complete one new mock each day. Ticks update automatically.</p><hr>
 ${days
   .map(
     ([url, n, done], i) =>
       `<div class="between rline"><div><span class="label">Day ${i + 1}</span><b>${n}</b></div>${link(
         url,
         done ? "✓ Review" : "Open →",
         "textlink"
       )}</div>`
   )
   .join("")}
 <div class="rline"><div class="label">Day 21</div><h3>Final recall</h3><div class="actions">${link("cards/recall", "Recall cards")}${link(
   "progress",
   "Review mistakes",
   "btn alt"
 )}${link("resources", "Test-day checklist", "textlink")}</div></div>`) +
        note(
          "A personal goal",
          "Aim for 21 out of 24 on three fresh mocks in a row. This is a revision target. The official pass mark is 18 out of 24."
        );
    } else if (current === "settlement") {
      body =
        panel(`<h2>Indefinite leave to remain</h2><p>ILR allows you to settle in the UK. Passing the test is one possible requirement. Your visa route determines the residence period, other evidence and any exemptions. Check your latest Home Office decision and the rules in force on the day you apply.</p>
 <div class="actions">${gov("https://www.gov.uk/indefinite-leave-to-remain", "Find your settlement route on GOV.UK")}</div>
 <hr><h3>Family visa as a partner</h3><p>On the five-year partner route, you normally need five continuous years with qualifying permission as a partner. Time on a different visa or as a fiancé does not count towards those five years. Check the relationship, living arrangements, financial evidence and any English language requirement for your route. Different rules apply to other partner routes and dependants of workers.</p>
 <p>${gov("https://www.gov.uk/indefinite-leave-to-remain-family/partner-family-visa", "Partner and spouse requirements")}</p>
 <hr><h3>Work and long residence</h3><p>For the Skilled Worker route, check qualifying visas, time abroad, salary and sponsor confirmation. Long residence has separate rules about which periods count. Always use the guidance for the route you are applying under.</p>
 <div class="actions">${gov("https://www.gov.uk/indefinite-leave-to-remain-tier-2-t2-skilled-worker-visa", "Skilled Worker guidance")}${gov(
   "https://www.gov.uk/long-residence",
   "Long residence"
 )}</div>`) +
        note(
          "Do you need to sit the test?",
          `GOV.UK lists exceptions for people under 18 or aged 65 and over, previous passes and qualifying long-term medical conditions with supporting evidence. ${gov(
            official,
            "Check exemptions and evidence"
          )}<p class="small">General signposting only · December 2026. This page cannot establish individual eligibility.</p>`
        );
    } else if (current === "sources") {
      body = panel(`<h2>Official test information</h2><ul><li>${gov(official, "GOV.UK · Booking, identification and exemptions")}</li><li>${gov(
        official + "/what-happens-test",
        "GOV.UK · Test format, results and retakes"
      )}</li><li>${gov("https://www.officiallifeintheuk.co.uk/shop", "Official handbook and learning materials")}</li></ul>
 <hr><h2>History and the constitution</h2><ul>${Object.entries(sources)
   .filter(([n]) => n !== "Test handbook")
   .map(([n, url]) => `<li>${gov(url, n)}</li>`)
   .join("")}</ul>
 <hr><h2>Government and law</h2><ul>${[
   ["https://www.gov.uk/government/how-government-works", "How government works"],
   ["https://www.parliament.uk/about/mps-and-lords/members/electing-mps/", "Electing MPs"],
   ["https://www.parliament.uk/about/how/laws/index/", "How laws are made"],
   ["https://www.gov.uk/courts/magistrates-courts", "Criminal courts"],
   ["https://www.gov.uk/report-crime", "Reporting a crime"],
   ["https://www.gov.uk/income-tax/how-you-pay-income-tax", "Paying Income Tax"],
 ]
   .map(([u, n]) => "<li>" + gov(u, n) + "</li>")
   .join("")}</ul><hr>
 <p>Independent practice questions and memory aids. Illustrations are visual prompts. Topic proportions are for revision and do not predict the live test. See the ${link(
   "resources",
   "study guide",
   "under"
 )} for more references.</p>
 <p><a href="font-licences.txt">Fraunces and DM Sans font licences</a></p>`);
    } else {
      body = `<div class="tiles reserve">${[
        ["Life_in_the_UK_Study_Guide.pdf", "Study guide", "72 pages · 300 questions", 26],
        ["UK_History_Cheat_Sheet_A3.pdf", "History poster", "A3 · one page", 1],
        ["UK_History_Revision_A4.pdf", "History sheets", "A4 · four pages", 5],
      ]
        .map(
          ([f, n, t, img]) =>
            `<a class="tile" href="${f}" download>${art(img)}<div><div class="label">PDF ${icon(
              "download",
              15
            )}</div><h3>${n}</h3><p class="small">${t}</p></div></a>`
        )
        .join("")}</div>
 ${panel(
   `<h2>Test-day checklist</h2><p>${gov(official, "Book only through GOV.UK")} · ${gov(
     official + "/what-happens-test",
     "Read the latest instructions"
   )}</p>${checks(testChecks, "test")}`
 )}
 ${note(
   "24 questions · 45 minutes · 75% to pass",
   "Allow time to revisit anything you flag. Check questions asking for TWO answers. Use the last five minutes to review any blanks. This is a study suggestion. Follow the instructions at the test centre."
 )}
 <div class="actions">${link("plan", "21-day plan", "btn")}${link("settlement", "Settlement guidance →", "textlink")}</div>`;
    }
    return wrap(
      intro(
        "Study resources",
        {
          resources: "Print & prepare",
          plan: "Your 21-day plan",
          settlement: "Settlement and the test",
          sources: "Reading & sources",
        }[current],
        "Use the current official Guide for New Residents alongside these independent study materials."
      ) +
        nav +
        `<div class="resources">${body}</div>`,
      current === "resources" ? "" : "narrow"
    );
  }
  const index = [];
  function addHit(path, heading, text, detail) {
    index.push({ path, heading, text, detail });
  }
  study.forEach((s, i) => {
    addHit("lesson/" + (i + 1), s.title, s.lead, "Lesson " + (i + 1));
    s.tbl.forEach(([t, d]) => addHit("lesson/" + (i + 1), t, d, s.title));
  });
  eras.forEach((e) => e.entries.forEach(([d, t, h]) => addHit("history/timeline", d + " · " + t, h, e.name)));
  crown.forEach(([t, , list]) => list.forEach(([n, d]) => addHit("history/monarchs", n, d, t)));
  wives.forEach(([n, d]) => addHit("history/monarchs", n, d, "Six wives"));
  expandedBattles.forEach(([d, n, t]) => addHit("history/battles", d + " · " + n, t, "Battles"));
  early.concat(modern).forEach((group) => group.forEach(([d, n, t]) => addHit("history/extras", d + " · " + n, t, "More dates")));
  pairs.forEach(([a, b, t]) => addHit("history/pairs", a + " and " + b, t, "Date pairs"));
  addHit("settlement", "ILR guidance", "Family visas, settlement and test exemptions", "Resources");
  addHit("resources", "PDFs and test day", "Downloads, official booking and identification", "Resources");
  const normal = (t) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[’']/g, "");
  function search(value) {
    const words = normal(value.trim()).split(/\s+/);
    const items = value.trim() ? index.filter((o) => words.every((k) => normal(o.heading + " " + o.text + " " + o.detail).includes(k))) : [];
    $("#matches").innerHTML = value.trim()
      ? items.length
        ? items
            .slice(0, 40)
            .map(
              (o, i) =>
                `<a class="hit" data-find="${index.indexOf(o)}" href="#${o.path}"><span class="label">${o.detail}</span><b>${
                  o.heading
                }</b><span class="small">${o.text}</span></a>`
            )
            .join("")
        : "<p>No matches. Try a different word or year.</p>"
      : "<p>Try “Hastings”, “1918”, “Wales” or “elections”.</p>";
  }
  function showSearch() {
    modal(
      "Search the guide",
      '<input id="query" class="searchbox" type="search" placeholder="Search a date, person or topic" aria-label="Search a date, person or topic" autocomplete="off"><div id="matches"></div>'
    );
    search("");
    $("#query").focus();
    $("#query").oninput = (e) => search(e.target.value);
  }
  function findHit(i) {
    const o = index[i];
    if (!o) return;
    hide = false;
    eraFilter = -1;
    function locate() {
      const prefix = o.heading.split(" · ")[0];
      const candidates = all(".dateRow,.facts>div,main h1,main h2");
      const el =
        candidates.find((node) => node.textContent.includes(prefix) && node.textContent.includes(o.text)) ||
        candidates.find((node) => node.textContent.includes(prefix));
      if (el) {
        el.scrollIntoView({ block: "center" });
        if (el.animate)
          el.animate([{ backgroundColor: "#f7dc9d" }, { backgroundColor: "transparent" }], {
            duration: 2800,
          });
      }
    }
    if (location.hash === "#" + o.path) {
      go(o.path);
      locate();
    } else {
      window.addEventListener("hashchange", locate, { once: true });
      go(o.path);
    }
  }
  document.addEventListener("click", (event) => {
    if (event.target.closest(".skip")) {
      event.preventDefault();
      main.focus();
      return;
    }
    const hit = event.target.closest("[data-find]");
    if (hit) {
      event.preventDefault();
      dialog.close();
      findHit(Number(hit.dataset.find));
      return;
    }
    if (event.target.closest("a")) {
      if (dialog.open) dialog.close();
      menu(false);
      return;
    }
    const b = event.target.closest("[data-do]");
    if (!b) {
      if (!event.target.closest("nav")) menu(false);
      return;
    }
    const [cmd, v] = b.dataset.do.split(":"),
      n = Number(v);
    if (cmd === "menu") {
      menu(!$("#nav").classList.contains("open"));
      return;
    }
    if (cmd === "search") {
      showSearch();
      return;
    }
    if (cmd === "close") {
      dialog.close();
      return;
    }
    if (cmd === "filter") {
      filter = n;
      $("#directory").outerHTML = lessonDirectory();
      $('[data-do="filter:' + n + '"]').focus({ preventScroll: true });
    }
    if (cmd === "learn") {
      state.learned = lessonDone(n) ? state.learned.filter((i) => i !== n) : state.learned.concat(n);
      save();
      const y = scrollY;
      main.innerHTML = lesson();
      window.scrollTo(0, y);
      $('[data-do="learn:' + n + '"]').focus({ preventScroll: true });
    }
    if (cmd === "hide") {
      hide = !hide;
      const y = scrollY;
      main.innerHTML = historyPage();
      window.scrollTo(0, y);
      $('[data-do="hide"]').focus({ preventScroll: true });
    }
    if (cmd === "reveal") reveal(b);
    if (cmd === "pick" && game.choice === -1) {
      game.choice = n;
      if (game.events[n].num < game.events[1 - n].num) game.score++;
      main.innerHTML = orderGame();
      $('[data-do="nextGame"]').focus({ preventScroll: true });
      $(".note").scrollIntoView({ block: "nearest" });
    }
    if (cmd === "nextGame" || cmd === "resetGame") {
      if (cmd === "resetGame" || game.round === 10) game = null;
      else {
        game.round++;
        deal();
      }
      routePage();
    }
    if (cmd === "flip") {
      cardRun.back = !cardRun.back;
      drawCards();
    }
    if (cmd === "rate") rate(v);
    if (cmd === "reshuffle" || cmd === "repeat") {
      newCards(arg, cmd === "repeat" ? cardRun.missed : cardRun.cards);
      drawCards();
    }
    if (cmd === "start") prepare(n);
    if (cmd === "mix") prepare(-1);
    if (cmd === "review") prepare(-2);
    if (cmd === "begin") begin(n);
    if (["choose", "flag", "mark", "jump", "confirm", "abandon"].includes(cmd)) {
      if (dialog.open) dialog.close();
      quizAction(cmd, n);
    }
    if (cmd === "finish") finish(false);
    if (cmd === "discard") {
      const s = state.attempt.set;
      state.attempt = null;
      save();
      dialog.close();
      go(s < 0 ? "progress" : s < 15 ? "lesson/" + (s + 1) : "mocks");
    }
    if (cmd === "wrongOnly") {
      wrongOnly = !wrongOnly;
      main.innerHTML = results();
      $('[data-do="wrongOnly"]').focus({ preventScroll: true });
    }
    if (cmd === "reset")
      modal(
        "Clear local progress?",
        `<p>This removes all your lesson ticks, quiz scores, saved answers, flashcard ratings and any unfinished attempt in this browser. This cannot be undone.</p><div class="actions">${act(
          "close",
          "Cancel",
          "btn alt"
        )}${act("erase", "Clear everything", "btn red")}</div>`
      );
    if (cmd === "erase") {
      state = empty();
      cardRun = null;
      save();
      routePage();
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.id === "era") {
      eraFilter = Number(el.value);
      main.innerHTML = historyPage();
      $("#era").focus({ preventScroll: true });
    }
    if (el.dataset.check) {
      state.checks[el.dataset.check] = el.checked;
      save();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches("select,input,textarea")) return;
    if (e.key === "Escape") menu(false);
    if (e.key === "/") {
      e.preventDefault();
      showSearch();
      return;
    }
    if (current === "cards" && cardRun && cardRun.cards[cardRun.at]) {
      if (e.code === "Space" && !e.target.closest("button,a")) {
        e.preventDefault();
        cardRun.back = !cardRun.back;
        drawCards();
      }
      if (e.key === "1" || e.key === "2") rate(e.key === "1" ? "again" : "ok");
    }
    if (current === "quiz" && state.attempt && /^[1-4]$/.test(e.key)) {
      const opt = $('[data-do="choose:' + (Number(e.key) - 1) + '"]');
      if (opt) opt.click();
    }
  });
  window.addEventListener("hashchange", routePage);
  window.addEventListener("pageshow", () => {
    if (state.attempt && state.attempt.end && !timeLeft(state.attempt)) finish(true);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key && event.newValue) {
      try {
        state = Object.assign(empty(), JSON.parse(event.newValue));
        cardRun = null;
        routePage();
      } catch (e) {
        warn();
      }
    }
  });
  routePage();
})();

/* 영어 문장 형식별 동사 암기 — app.js */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

  const STORE = {
    get(k, d) { try { const v = localStorage.getItem("vf_" + k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("vf_" + k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem("vf_" + k); } catch (e) {} }
  };

  const FORM_KEYS = FORMS.map(f => f.key);

  const state = {
    form: STORE.get("form", "all"),
    maskEn: false,
    maskKo: false,
    maskBadge: false,
    filterStar: false,
    filterTodo: false,
    fcMode: STORE.get("fcmode", "enko"),
    fcStarOnly: false,
    fcShuffle: false,
    deck: [],
    fcIdx: 0,
    qMode: "form",
    qStar: false,
    qList: [],
    qIdx: 0,
    qScore: 0,
    qWrong: [],
    qLocked: false
  };
  if (state.form !== "all" && FORM_KEYS.indexOf(state.form) < 0) state.form = "all";
  if (state.fcMode !== "enko" && state.fcMode !== "koen") state.fcMode = "enko";

  /* ── helpers ── */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function slug(word) {
    return word.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }
  function audioOf(v) { return v.en.map(w => "audio/" + slug(w) + ".mp3"); }
  function audioFor(w) { return "audio/" + slug(w) + ".mp3"; }
  function isDone(id) { return STORE.get("done_" + id, "") === "1"; }
  function isStar(id) { return STORE.get("star_" + id, "") === "1"; }
  function setDone(id, v) { v ? STORE.set("done_" + id, "1") : STORE.del("done_" + id); }
  function setStar(id, v) { v ? STORE.set("star_" + id, "1") : STORE.del("star_" + id); }
  function formItems(key) { return VERBS.filter(v => v.form === key); }
  function scopeItems() { return state.form === "all" ? VERBS.slice() : formItems(state.form); }
  function scopeLabel() {
    if (state.form === "all") return "전체";
    return FORM_MAP[state.form].label;
  }

  /* ── audio ── */
  const audio = $("#audioPlayer");
  let queue = [];
  let qPos = 0;
  let currentBtn = null;

  function stopAudio() {
    queue = [];
    qPos = 0;
    try { audio.pause(); } catch (e) {}
    if (currentBtn) { currentBtn.classList.remove("playing"); currentBtn = null; }
  }
  function playNext() {
    if (qPos >= queue.length) { stopAudio(); return; }
    const src = queue[qPos++];
    audio.src = src;
    const p = audio.play();
    if (p && p.catch) p.catch(function () { stopAudio(); });
  }
  function playFiles(files, btn) {
    if (!files || !files.length) return;
    if (btn && btn === currentBtn) { stopAudio(); return; }
    stopAudio();
    currentBtn = btn || null;
    if (currentBtn) currentBtn.classList.add("playing");
    queue = files.slice();
    qPos = 0;
    playNext();
  }
  audio.addEventListener("ended", playNext);
  audio.addEventListener("error", function () {
    if (qPos < queue.length) playNext(); else stopAudio();
  });

  /* ── header / progress ── */
  function updateProgress() {
    const items = scopeItems();
    const done = items.filter(v => isDone(v.id)).length;
    const star = items.filter(v => isStar(v.id)).length;
    $("#doneCount").textContent = done;
    $("#starCount").textContent = star;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    $("#progressFill").style.width = pct + "%";
    $("#totalCount").textContent = items.length;
    const sub = state.form === "all"
      ? "전체 · 5가지 형식 · " + items.length + "항목"
      : FORM_MAP[state.form].label + " · " + FORM_MAP[state.form].abbr + " · " + items.length + "항목";
    $("#scopeSubtitle").textContent = sub + " · 암기 " + pct + "%";
  }

  /* ── form tabs ── */
  function renderFormTabs() {
    const wrap = $("#formTabs");
    wrap.innerHTML = "";
    const mk = (key, label, n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "form-tab t-" + key + (state.form === key ? " active" : "");
      b.dataset.form = key;
      b.innerHTML = esc(label) + '<span class="n">' + n + "개</span>";
      b.addEventListener("click", function () { setForm(key); });
      return b;
    };
    wrap.appendChild(mk("all", "전체", VERBS.length));
    FORMS.forEach(f => wrap.appendChild(mk(f.key, f.tab, formItems(f.key).length)));
  }

  function setForm(key) {
    state.form = key;
    STORE.set("form", key);
    stopAudio();
    $$("#formTabs .form-tab").forEach(b => b.classList.toggle("active", b.dataset.form === key));
    renderSummary();
    updateProgress();
    renderList();
    buildDeck();
    renderCard();
    state.revealed = {};
    renderCheat();
    if ($("#panel-quiz").classList.contains("active")) startQuiz();
    else renderQuizScope();
  }

  /* ── form summary ── */
  function renderSummary() {
    const box = $("#formSummary");
    if (state.form === "all") {
      box.className = "summary t-all";
      box.style.setProperty("--fc", "var(--accent)");
      box.style.setProperty("--fc-soft", "var(--accent-soft)");
      let rows = FORMS.map(f =>
        '<div class="legend-row t-' + f.key + '">' +
        '<span class="lv" style="color:var(--fc)">' + esc(f.label) + "</span>" +
        '<span class="ls">' + esc(f.structure) + "</span></div>"
      ).join("");
      let checks = FINAL_CHECK.map(c =>
        '<div class="cr"><div class="cl">' + esc(c.label) + "</div><div class=\"cp\">" + esc(c.point) + "</div></div>"
      ).join("");
      box.innerHTML =
        '<div class="summary-head"><span class="name" style="color:var(--accent)">전체 · 5가지 문장 형식</span></div>' +
        '<div class="desc">형식 버튼을 눌러 한 형식만 골라 외우거나, 전체를 섞어 테스트할 수 있어요.</div>' +
        '<div class="legend">' + rows + "</div>" +
        '<div class="check-table">' + checks + "</div>";
      return;
    }
    const f = FORM_MAP[state.form];
    box.className = "summary " + f.key;
    box.style.removeProperty("--fc");
    box.style.removeProperty("--fc-soft");
    let html =
      '<div class="summary-head"><span class="name">' + esc(f.label) + "</span>" +
      '<span class="badge"><span>' + esc(f.abbr) + "</span></span></div>" +
      '<div class="structure">' + esc(f.structure) + "</div>" +
      '<div class="desc">' + esc(f.desc) + "</div>" +
      (f.sub ? '<div class="desc"><b>' + esc(f.sub) + "</b></div>" : "") +
      '<div class="tip">💡 ' + esc(f.tip) + "</div>";
    if (f.example) {
      html +=
        '<div class="example">' +
        '<div class="ex-text">' +
        '<div class="ex-en">' + esc(f.example.en) + "</div>" +
        '<div class="ex-ko">' + esc(f.example.ko) + "</div>" +
        '<div class="ex-sub">' + esc(f.example.sub) + "</div>" +
        "</div>" +
        '<button class="icon-btn ex-speak" type="button" title="예문 듣기" data-audio="' + esc(f.example.audio) + '">🔊</button>' +
        "</div>";
    }
    box.innerHTML = html;
    const exBtn = $(".ex-speak", box);
    if (exBtn) exBtn.addEventListener("click", function () { playFiles([exBtn.dataset.audio], exBtn); });
  }

  /* ── list ── */
  function passFilter(v) {
    if (state.filterStar && !isStar(v.id)) return false;
    if (state.filterTodo && isDone(v.id)) return false;
    return true;
  }

  function wordCard(v) {
    const f = FORM_MAP[v.form];
    const done = isDone(v.id);
    const starred = isStar(v.id);
    const card = document.createElement("div");
    card.className = "word-card " + f.key + (done ? " done" : "");
    card.dataset.id = v.id;

    let badge = '<span class="badge maskable' + (state.maskBadge ? " masked" : "") + '">' +
      esc(f.label) + '<span class="b-abbr">' + esc(f.abbr) + "</span></span>";
    let cat = v.cat ? '<span class="cat maskable' + (state.maskKo ? " masked" : "") + '">' + esc(v.cat) + "</span>" : "";

    card.innerHTML =
      '<div class="word-main">' +
      '<div class="card-top">' + badge + cat + "</div>" +
      '<div class="word-en maskable' + (state.maskEn ? " masked" : "") + '">' + esc(v.en.join(" / ")) + "</div>" +
      '<div class="word-ko maskable' + (state.maskKo ? " masked" : "") + '">' + esc(v.ko) + "</div>" +
      (v.note ? '<div class="word-note maskable' + (state.maskKo ? " masked" : "") + '">📌 ' + esc(v.note) + "</div>" : "") +
      "</div>" +
      '<div class="word-actions">' +
      '<button class="icon-btn speak" type="button" title="발음 듣기">🔊</button>' +
      '<button class="icon-btn star' + (starred ? " on" : "") + '" type="button" title="헷갈림">★</button>' +
      '<button class="icon-btn check' + (done ? " on" : "") + '" type="button" title="암기 완료">✓</button>' +
      "</div>";

    $$(".maskable", card).forEach(el => {
      el.addEventListener("click", function () { el.classList.toggle("masked"); });
    });

    const speakBtn = $(".speak", card);
    speakBtn.addEventListener("click", function () { playFiles(audioOf(v), speakBtn); });

    $(".star", card).addEventListener("click", function (e) {
      const next = !isStar(v.id);
      setStar(v.id, next);
      e.currentTarget.classList.toggle("on", next);
      updateProgress();
    });
    $(".check", card).addEventListener("click", function (e) {
      const next = !isDone(v.id);
      setDone(v.id, next);
      if (next && isStar(v.id)) { setStar(v.id, false); $(".star", card).classList.remove("on"); }
      e.currentTarget.classList.toggle("on", next);
      card.classList.toggle("done", next);
      updateProgress();
      if (state.filterTodo && next) card.style.display = "none";
    });
    return card;
  }

  function renderList() {
    const body = $("#listBody");
    body.innerHTML = "";
    const groups = state.form === "all" ? FORMS : [FORM_MAP[state.form]];
    let shown = 0;
    groups.forEach(f => {
      const items = formItems(f.key).filter(passFilter);
      if (!items.length) return;
      shown += items.length;
      const head = document.createElement("div");
      head.className = "group-head " + f.key;
      head.innerHTML = "<span>" + esc(f.label) + '</span><span class="g-desc">' + esc(f.structure) + "</span>";
      body.appendChild(head);
      const grid = document.createElement("div");
      grid.className = "word-grid";
      items.forEach(v => grid.appendChild(wordCard(v)));
      body.appendChild(grid);
    });
    if (!shown) {
      body.innerHTML = '<div class="empty">조건에 맞는 항목이 없어요' +
        (state.filterStar ? " — ⭐ 헷갈림이 하나도 없어요! 🎉" : " 🎉") + "</div>";
    }
  }

  const maskEnBtn = $("#maskEnBtn");
  const maskKoBtn = $("#maskKoBtn");
  const maskBadgeBtn = $("#maskBadgeBtn");
  const filterStarBtn = $("#filterStarBtn");
  const filterTodoBtn = $("#filterTodoBtn");

  maskEnBtn.addEventListener("click", function () {
    state.maskEn = !state.maskEn; maskEnBtn.classList.toggle("on", state.maskEn); renderList();
  });
  maskKoBtn.addEventListener("click", function () {
    state.maskKo = !state.maskKo; maskKoBtn.classList.toggle("on", state.maskKo); renderList();
  });
  maskBadgeBtn.addEventListener("click", function () {
    state.maskBadge = !state.maskBadge; maskBadgeBtn.classList.toggle("on", state.maskBadge); renderList();
  });
  filterStarBtn.addEventListener("click", function () {
    state.filterStar = !state.filterStar; filterStarBtn.classList.toggle("on", state.filterStar); renderList();
  });
  filterTodoBtn.addEventListener("click", function () {
    state.filterTodo = !state.filterTodo; filterTodoBtn.classList.toggle("on", state.filterTodo); renderList();
  });

  /* ── 한눈에 보기 (치트시트) ── */
  state.cheatMode = STORE.get("cheatmode", "all");
  if (["all", "first", "full"].indexOf(state.cheatMode) < 0) state.cheatMode = "all";
  state.cheatHideKo = STORE.get("cheathideko", "0") === "1";
  state.revealed = {};
  state.cheatView = [];

  function maskWord(w) {
    return String(w).split(" ").map(function (part) {
      if (!/[A-Za-z]/.test(part)) return part;
      if (state.cheatMode === "first") return part.charAt(0) + "_".repeat(Math.max(0, part.length - 1));
      return "_".repeat(part.length);
    }).join(" ");
  }

  function renderCheat() {
    const body = $("#cheatBody");
    const hint = $("#cheatHint");
    const blocks = CHEAT.filter(b => state.form === "all" || b.form === state.form);
    state.cheatView = blocks;

    if (hint) {
      const scopeNote = state.form === "all" ? "" : "지금은 ‘" + FORM_MAP[state.form].label + "’만 보고 있어요. 위의 ‘전체’를 누르면 모든 형식이 한 번에 보여요. ";
      hint.textContent = scopeNote + (state.cheatMode === "all"
        ? "형식 → 의미 묶음 → 동사 순서로 한 장에 모았어요. 단어를 탭하면 발음이 나오고, 묶음 끝 🔊는 그 묶음 전체를 읽어 줘요."
        : "단어를 탭하면 그 단어만 정답이 보이고, 다시 탭하면 가려져요. 묶음 끝 🔊는 정답 발음을 들려줘요.");
    }

    if (!blocks.length) {
      body.innerHTML = '<div class="cheat-empty">이 형식에 등록된 동사가 없어요</div>';
      return;
    }

    let html = "";
    let lastTitle = "";
    blocks.forEach(function (b, bi) {
      const showHead = b.title !== lastTitle;
      lastTitle = b.title;
      html += '<div class="cblock ' + b.form + '">';
      if (showHead) {
        html += '<div class="cb-head"><span>' + esc(b.title) + "</span>" +
          (!b.section ? '<span class="cb-sub">' + esc(b.sub) + "</span>" : "") +
          '<span class="cb-abbr">' + esc(b.abbr || FORM_MAP[b.form].abbr) + "</span></div>";
      }
      if (b.section) html += '<div class="cb-subline">' + esc(b.sub) + "</div>";

      b.groups.forEach(function (g, gi) {
        html += '<div class="cheat-group">';
        if (g.ko && !state.cheatHideKo) html += '<span class="cg-ko">' + esc(g.ko) + "</span>";
        g.words.forEach(function (w, wi) {
          const key = bi + "|" + gi + "|" + wi;
          const rev = !!state.revealed[key] && state.cheatMode !== "all";
          const txt = state.cheatMode === "all" || rev ? w : maskWord(w);
          html += '<button class="cw' + (rev ? " rev" : (state.cheatMode === "all" ? "" : " blank")) +
            '" type="button" data-k="' + key + '" data-w="' + esc(w) + '">' + esc(txt) + "</button>";
        });
        html += '<button class="cg-speak" type="button" data-bi="' + bi + '" data-gi="' + gi +
          '" title="이 묶음 발음 듣기">🔊</button>';
        html += "</div>";
      });
      html += "</div>";
    });
    body.innerHTML = html;
  }

  function setCheatMode(mode) {
    state.cheatMode = mode;
    STORE.set("cheatmode", mode);
    state.revealed = {};
    $("#cheatAllBtn").classList.toggle("on", mode === "all");
    $("#cheatFirstBtn").classList.toggle("on", mode === "first");
    $("#cheatFullBtn").classList.toggle("on", mode === "full");
    $("#cheatResetBtn").style.display = mode === "all" ? "none" : "";
    renderCheat();
  }

  $("#cheatAllBtn").addEventListener("click", function () { setCheatMode("all"); });
  $("#cheatFirstBtn").addEventListener("click", function () { setCheatMode("first"); });
  $("#cheatFullBtn").addEventListener("click", function () { setCheatMode("full"); });
  $("#cheatResetBtn").addEventListener("click", function () {
    state.revealed = {};
    stopAudio();
    renderCheat();
  });
  $("#cheatKoBtn").addEventListener("click", function () {
    state.cheatHideKo = !state.cheatHideKo;
    STORE.set("cheathideko", state.cheatHideKo ? "1" : "0");
    $("#cheatKoBtn").classList.toggle("on", state.cheatHideKo);
    renderCheat();
  });

  $("#cheatBody").addEventListener("click", function (e) {
    const spk = e.target.closest(".cg-speak");
    if (spk) {
      const b = state.cheatView[+spk.dataset.bi];
      if (!b) return;
      const g = b.groups[+spk.dataset.gi];
      if (!g) return;
      playFiles(g.words.map(audioFor), spk);
      return;
    }
    const chip = e.target.closest(".cw");
    if (!chip) return;
    const w = chip.dataset.w;
    if (state.cheatMode === "all") { playFiles([audioFor(w)], chip); return; }
    const k = chip.dataset.k;
    const now = !state.revealed[k];
    if (now) state.revealed[k] = 1; else delete state.revealed[k];
    chip.textContent = now ? w : maskWord(w);
    chip.classList.toggle("rev", now);
    chip.classList.toggle("blank", !now);
    if (now) playFiles([audioFor(w)], chip);
  });

  /* ── flashcards ── */
  function buildDeck() {
    let deck = scopeItems().filter(v => !state.fcStarOnly || isStar(v.id));
    if (state.fcShuffle) deck.sort(function () { return Math.random() - 0.5; });
    state.deck = deck;
    state.fcIdx = 0;
  }

  const fcCard = $("#fcCard");
  const fcFront = $("#fcFront");
  const fcBack = $("#fcBack");
  const fcBadge = $("#fcBadge");

  function fcBadgeHtml(v) {
    const f = FORM_MAP[v.form];
    let h = '<span class="badge">' + esc(f.label) + "</span>";
    if (isStar(v.id)) h += '<span class="badge" style="background:var(--amber-soft);color:var(--amber)">⭐</span>';
    return h;
  }

  function renderCard() {
    fcCard.classList.remove("flipped", "f1", "f2", "f4", "f5a", "f5b");
    const deck = state.deck;
    if (!deck.length) {
      $("#fcIndexText").textContent = "0 / 0";
      fcBadge.innerHTML = "";
      fcFront.innerHTML = state.fcStarOnly ? "헷갈리는 항목이 없어요 🎉" : "항목이 없어요";
      fcBack.innerHTML = "";
      return;
    }
    if (state.fcIdx >= deck.length) state.fcIdx = 0;
    if (state.fcIdx < 0) state.fcIdx = deck.length - 1;
    const v = deck[state.fcIdx];
    const f = FORM_MAP[v.form];
    fcCard.classList.add(f.key);
    $("#fcIndexText").textContent = (state.fcIdx + 1) + " / " + deck.length;
    fcBadge.innerHTML = fcBadgeHtml(v);

    if (state.fcMode === "enko") {
      fcFront.innerHTML = (v.cat ? '<span class="fc-cat">' + esc(v.cat) + "</span>" : "") + esc(v.en.join(" / "));
      fcBack.innerHTML =
        '<div class="bk-ko">' + esc(v.ko) + "</div>" +
        '<div class="bk-structure">' + esc(f.label) + " · " + esc(f.structure) + "</div>" +
        (v.note ? '<div class="bk-note">📌 ' + esc(v.note) + "</div>" : "");
    } else {
      fcFront.innerHTML =
        '<span class="fc-cat">' + esc(f.label) + " · " + esc(f.abbr) + "</span>" +
        '<span class="fc-ko">' + (v.cat ? esc(v.cat) + " — " : "") + esc(v.ko) + "</span>";
      fcBack.innerHTML =
        '<div class="bk-en">' + esc(v.en.join(" / ")) + "</div>" +
        '<div class="bk-structure">' + esc(f.label) + " · " + esc(f.structure) + "</div>" +
        (v.note ? '<div class="bk-note">📌 ' + esc(v.note) + "</div>" : "");
    }
  }

  fcCard.addEventListener("click", function (e) {
    if (e.target.closest("#fcSpeakBtn")) return;
    fcCard.classList.toggle("flipped");
  });
  $("#fcSpeakBtn").addEventListener("click", function (e) {
    e.stopPropagation();
    const v = state.deck[state.fcIdx];
    if (v) playFiles(audioOf(v), e.currentTarget);
  });

  function afterAnswer(v, known) {
    if (known) { setDone(v.id, true); setStar(v.id, false); }
    else { setStar(v.id, true); setDone(v.id, false); }
    updateProgress();
  }

  $("#fcAgainBtn").addEventListener("click", function () {
    const v = state.deck[state.fcIdx];
    if (!v) return;
    afterAnswer(v, false);
    if (state.fcStarOnly) {
      // 헷갈림 모드에서는 남겨 두고 다음으로
      state.fcIdx = (state.fcIdx + 1) % state.deck.length;
    } else {
      state.fcIdx = (state.fcIdx + 1) % state.deck.length;
    }
    renderCard();
  });
  $("#fcKnowBtn").addEventListener("click", function () {
    const v = state.deck[state.fcIdx];
    if (!v) return;
    afterAnswer(v, true);
    if (state.fcStarOnly) {
      state.deck.splice(state.fcIdx, 1);
      if (!state.deck.length) { renderCard(); return; }
      if (state.fcIdx >= state.deck.length) state.fcIdx = 0;
    } else {
      state.fcIdx = (state.fcIdx + 1) % state.deck.length;
    }
    renderCard();
  });
  $("#fcPrevBtn").addEventListener("click", function () {
    if (!state.deck.length) return;
    state.fcIdx = (state.fcIdx - 1 + state.deck.length) % state.deck.length;
    renderCard();
  });
  $("#fcNextBtn").addEventListener("click", function () {
    if (!state.deck.length) return;
    state.fcIdx = (state.fcIdx + 1) % state.deck.length;
    renderCard();
  });

  function setFcMode(mode) {
    state.fcMode = mode;
    STORE.set("fcmode", mode);
    $("#fcModeEnKo").classList.toggle("on", mode === "enko");
    $("#fcModeKoEn").classList.toggle("on", mode === "koen");
    $("#fcModeText").textContent = mode === "enko" ? "동사 → 형식+뜻" : "형식+뜻 → 동사";
    renderCard();
  }
  $("#fcModeEnKo").addEventListener("click", function () { setFcMode("enko"); });
  $("#fcModeKoEn").addEventListener("click", function () { setFcMode("koen"); });
  $("#fcStarBtn").addEventListener("click", function () {
    state.fcStarOnly = !state.fcStarOnly;
    $("#fcStarBtn").classList.toggle("on", state.fcStarOnly);
    buildDeck();
    renderCard();
  });
  $("#fcShuffleBtn").addEventListener("click", function () {
    state.fcShuffle = !state.fcShuffle;
    $("#fcShuffleBtn").classList.toggle("on", state.fcShuffle);
    buildDeck();
    renderCard();
  });

  /* ── quiz ── */
  function renderQuizScope() {
    const items = scopeItems().filter(v => !state.qStar || isStar(v.id));
    const modeTxt = state.qMode === "form" ? "형식 맞추기" : "뜻 맞추기";
    $("#quizScopeLine").textContent =
      scopeLabel() + " " + items.length + "개에서 출제 · " + modeTxt + (state.qStar ? " · ⭐ 헷갈림만" : "");
  }

  function startQuiz(customList) {
    let base = customList ? customList.slice() : scopeItems().filter(v => !state.qStar || isStar(v.id));
    base.sort(function () { return Math.random() - 0.5; });
    state.qList = base;
    state.qIdx = 0;
    state.qScore = 0;
    state.qWrong = [];
    state.qLocked = false;
    renderQuizScope();
    renderQuiz();
  }

  function formOptionsHtml(cur) {
    return FORMS.map(f =>
      '<button class="opt-btn" type="button" data-form="' + f.key + '">' +
      "<span>" + esc(f.label) + "</span>" +
      '<span class="opt-abbr">' + esc(f.abbr) + "</span>" +
      "</button>"
    ).join("");
  }

  function meaningOptionsHtml(cur) {
    const pool = VERBS.filter(v => v.ko !== cur.ko);
    const picks = pool.sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    const opts = [cur].concat(picks).sort(function () { return Math.random() - 0.5; });
    return opts.map(o =>
      '<button class="opt-btn" type="button" data-id="' + esc(o.id) + '">' +
      "<span>" + esc(o.ko) + "</span>" +
      "</button>"
    ).join("");
  }

  function renderQuiz() {
    const box = $("#quizBox");
    renderQuizScope();
    if (!state.qList.length) {
      box.innerHTML = '<div class="quiz-result"><h3>출제할 항목이 없어요</h3>' +
        "<p>" + (state.qStar ? "⭐ 헷갈림으로 저장된 항목이 없어요. 먼저 목록이나 플래시카드에서 ★를 눌러 보세요." : "이 형식에 등록된 동사가 없어요.") + "</p>" +
        '<div class="res-btns"><button class="btn-big btn-know" id="quizRestart2" type="button">전체로 다시 시작</button></div></div>';
      const r = $("#quizRestart2");
      if (r) r.addEventListener("click", function () { state.form = "all"; setForm("all"); startQuiz(); });
      return;
    }
    if (state.qIdx >= state.qList.length) {
      const total = state.qList.length;
      box.innerHTML =
        '<div class="quiz-result">' +
        "<h3>" + state.qScore + " / " + total + " 정답!</h3>" +
        "<p>" + (state.qWrong.length
          ? "틀린 " + state.qWrong.length + "개는 자동으로 ⭐ 헷갈림에 저장했어요."
          : total + "개를 모두 맞혔어요! 🏆") + "</p>" +
        '<div class="res-btns">' +
        (state.qWrong.length ? '<button class="btn-big btn-again" id="retryWrong" type="button">틀린 ' + state.qWrong.length + "개만 다시</button>" : "") +
        '<button class="btn-big btn-know" id="restartQuiz" type="button">처음부터 다시</button>' +
        "</div></div>";
      const rw = $("#retryWrong");
      if (rw) rw.addEventListener("click", function () { startQuiz(state.qWrong); });
      $("#restartQuiz").addEventListener("click", function () { startQuiz(); });
      return;
    }

    const cur = state.qList[state.qIdx];
    const f = FORM_MAP[cur.form];
    const isFormMode = state.qMode === "form";
    const opts = isFormMode ? formOptionsHtml(cur) : meaningOptionsHtml(cur);
    const ambiguous = ["f1-08", "f1-15", "f2-07", "f2-08"].indexOf(cur.id) >= 0;
    const hint = isFormMode && ambiguous ? "뜻: " + cur.ko + " → 이 뜻일 때의 형식을 고르세요" : "";

    box.innerHTML =
      '<div class="quiz-top"><span>문제 ' + (state.qIdx + 1) + " / " + state.qList.length + "</span>" +
      "<span>맞힌 개수 " + state.qScore + "</span></div>" +
      '<div class="quiz-q-label">' + (isFormMode ? "이 동사는 몇 형식일까요?" : "이 동사의 뜻은?") + "</div>" +
      '<div class="quiz-q">' + (isFormMode && cur.cat ? '<span class="q-cat">' + esc(cur.cat) + "</span>" : "") + esc(cur.en.join(" / ")) + "</div>" +
      (hint ? '<div class="quiz-hint">' + esc(hint) + "</div>" : "") +
      '<div class="quiz-speak-row"><button class="icon-btn" id="quizSpeak" type="button" title="발음 듣기">🔊</button></div>' +
      '<div class="quiz-opts">' + opts + "</div>";

    $("#quizSpeak").addEventListener("click", function (e) { playFiles(audioOf(cur), e.currentTarget); });

    $$("#quizBox .opt-btn").forEach(btn => {
      btn.addEventListener("click", function () {
        if (state.qLocked) return;
        state.qLocked = true;
        let ok = false;
        if (isFormMode) {
          ok = btn.dataset.form === cur.form;
          if (ok) btn.classList.add("correct");
          else {
            btn.classList.add("wrong");
            const right = $('#quizBox .opt-btn[data-form="' + cur.form + '"]');
            if (right) right.classList.add("correct");
          }
        } else {
          ok = btn.dataset.id === cur.id;
          if (ok) btn.classList.add("correct");
          else {
            btn.classList.add("wrong");
            const right = $('#quizBox .opt-btn[data-id="' + cur.id + '"]');
            if (right) right.classList.add("correct");
          }
        }
        if (ok) {
          state.qScore++;
          setDone(cur.id, true);
          setStar(cur.id, false);
        } else {
          state.qWrong.push(cur);
          setStar(cur.id, true);
          setDone(cur.id, false);
        }
        updateProgress();
        setTimeout(function () {
          state.qIdx++;
          state.qLocked = false;
          renderQuiz();
        }, ok ? 550 : 1050);
      });
    });
  }

  $("#qModeForm").addEventListener("click", function () {
    state.qMode = "form";
    $("#qModeForm").classList.add("on");
    $("#qModeMeaning").classList.remove("on");
    startQuiz();
  });
  $("#qModeMeaning").addEventListener("click", function () {
    state.qMode = "meaning";
    $("#qModeMeaning").classList.add("on");
    $("#qModeForm").classList.remove("on");
    startQuiz();
  });
  $("#qStarBtn").addEventListener("click", function () {
    state.qStar = !state.qStar;
    $("#qStarBtn").classList.toggle("on", state.qStar);
    startQuiz();
  });

  /* ── main tabs ── */
  $$(".tab-btn").forEach(btn => {
    btn.addEventListener("click", function () {
      $$(".tab-btn").forEach(b => b.classList.remove("active"));
      $$(".panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      $("#panel-" + btn.dataset.tab).classList.add("active");
      stopAudio();
      document.body.classList.toggle("cheat-on", btn.dataset.tab === "cheat");
      if (btn.dataset.tab === "cheat") { renderCheat(); }
      if (btn.dataset.tab === "list") { renderList(); }
      if (btn.dataset.tab === "card") { buildDeck(); renderCard(); }
      if (btn.dataset.tab === "quiz") { startQuiz(); }
    });
  });

  /* ── timer ── */
  let timerSec = 3600;
  let timerInt = null;
  const timerDisplay = $("#timerDisplay");
  const timerToggle = $("#timerToggle");
  function renderTimer() {
    const m = String(Math.floor(timerSec / 60)).padStart(2, "0");
    const s = String(timerSec % 60).padStart(2, "0");
    timerDisplay.textContent = m + ":" + s;
  }
  timerToggle.addEventListener("click", function () {
    if (timerInt) {
      clearInterval(timerInt);
      timerInt = null;
      timerToggle.textContent = "재개";
    } else {
      if (timerSec <= 0) timerSec = 3600;
      timerToggle.textContent = "일시정지";
      timerInt = setInterval(function () {
        if (timerSec > 0) { timerSec--; renderTimer(); }
        else { clearInterval(timerInt); timerInt = null; timerToggle.textContent = "완료!"; }
      }, 1000);
    }
  });
  $("#timerReset").addEventListener("click", function () {
    if (timerInt) { clearInterval(timerInt); timerInt = null; }
    timerSec = 3600;
    timerToggle.textContent = "시작";
    renderTimer();
  });

  /* ── boot ── */
  renderFormTabs();
  renderSummary();
  updateProgress();
  renderList();
  setCheatMode(state.cheatMode);
  $("#cheatKoBtn").classList.toggle("on", state.cheatHideKo);
  document.body.classList.add("cheat-on");
  setFcMode(state.fcMode);
  buildDeck();
  renderCard();
  renderQuizScope();
  renderQuiz();
  renderTimer();
})();

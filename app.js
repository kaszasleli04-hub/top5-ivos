(function () {
  "use strict";

  const STORAGE_KEY = "top5_ivos_state_v4";
  const PREV_KEYS = ["top5_ivos_state_v3", "top5_ivos_state_v2", "top5_ivos_state_v1"];
  const CATEGORIES = window.TOP5_CATEGORIES || [];
  const QUESTIONS = window.TOP5_QUESTIONS || [];
  const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));
  const NSFW_CAT_IDS = new Set(CATEGORIES.filter((c) => c.nsfw).map((c) => c.id));
  const ALL_CAT_IDS = CATEGORIES.map((c) => c.id);
  const VALID_NSFW_MODES = ["off", "mixed", "only"];

  const DEFAULT_STATE = () => ({
    teamA: "A csapat",
    teamB: "B csapat",
    totalRounds: 10,
    nsfwMode: "off",
    muted: false,
    enabledCats: ALL_CAT_IDS.slice(),
    usedIds: [],
    game: null
  });

  let state = loadState();
  let undoStack = [];
  let actionLock = false;
  let toastTimer = null;
  let resetConfirmTimer = null;
  let audioCtx = null;

  const $ = (id) => document.getElementById(id);

  function loadState() {
    try {
      const currentRaw = localStorage.getItem(STORAGE_KEY);
      if (currentRaw) {
        const parsed = JSON.parse(currentRaw);
        const validCatIds = new Set(ALL_CAT_IDS);
        const enabledCats = Array.isArray(parsed.enabledCats)
          ? parsed.enabledCats.filter((id) => validCatIds.has(id))
          : [];
        return {
          teamA: typeof parsed.teamA === "string" && parsed.teamA.trim() ? parsed.teamA.trim().slice(0, 16) : "A csapat",
          teamB: typeof parsed.teamB === "string" && parsed.teamB.trim() ? parsed.teamB.trim().slice(0, 16) : "B csapat",
          totalRounds: [5, 10, 15].includes(parsed.totalRounds) ? parsed.totalRounds : 10,
          nsfwMode: VALID_NSFW_MODES.includes(parsed.nsfwMode) ? parsed.nsfwMode : "off",
          muted: Boolean(parsed.muted),
          enabledCats: enabledCats.length ? enabledCats : ALL_CAT_IDS.slice(),
          usedIds: Array.isArray(parsed.usedIds) ? parsed.usedIds : [],
          game: parsed.game || null
        };
      }
      // Migrate preferences cleanly from v3/v2/v1 (resetting IDs/cats for the v3.0.0 objective 130-question bank)
      for (const k of PREV_KEYS) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        return {
          teamA: typeof parsed.teamA === "string" && parsed.teamA.trim() ? parsed.teamA.trim().slice(0, 16) : "A csapat",
          teamB: typeof parsed.teamB === "string" && parsed.teamB.trim() ? parsed.teamB.trim().slice(0, 16) : "B csapat",
          totalRounds: [5, 10, 15].includes(parsed.totalRounds) ? parsed.totalRounds : 10,
          nsfwMode: VALID_NSFW_MODES.includes(parsed.nsfwMode) ? parsed.nsfwMode : "off",
          muted: Boolean(parsed.muted),
          enabledCats: ALL_CAT_IDS.slice(),
          usedIds: [],
          game: null
        };
      }
      return DEFAULT_STATE();
    } catch (_) {
      return DEFAULT_STATE();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
    }
  }

  // Native haptic bridge
  function haptic(type) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === "function") {
        window.AndroidBridge.vibrate(type || "light");
      }
    } catch (_) {
    }
  }

  // Lightweight Web Audio sound effects (zero asset files)
  function ensureAudio() {
    if (state.muted) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(freq, duration, type, volume, delay) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {
    }
  }

  function sfxCheck(count) {
    const base = [440, 493.88, 554.37, 659.25, 783.99];
    const f = base[Math.max(0, Math.min(4, (count || 1) - 1))];
    playTone(f, 0.14, "triangle", 0.08, 0);
  }

  function sfxUncheck() {
    playTone(300, 0.09, "sine", 0.05, 0);
  }

  function sfxSkip() {
    playTone(380, 0.08, "sine", 0.05, 0);
    playTone(290, 0.11, "sine", 0.045, 0.055);
  }

  function sfxRoundWin() {
    playTone(523.25, 0.14, "triangle", 0.085, 0);
    playTone(659.25, 0.22, "triangle", 0.09, 0.09);
  }

  function sfxGameWin() {
    playTone(523.25, 0.16, "triangle", 0.09, 0);
    playTone(659.25, 0.16, "triangle", 0.09, 0.1);
    playTone(783.99, 0.18, "triangle", 0.095, 0.2);
    playTone(1046.5, 0.42, "triangle", 0.1, 0.31);
  }

  // Question pool helpers
  function matchesNsfwMode(q) {
    if (state.nsfwMode === "off") return !q.nsfw;
    if (state.nsfwMode === "only") return Boolean(q.nsfw);
    return true;
  }

  function getEligibleQuestions() {
    const enabled = new Set(state.enabledCats);
    const byMode = QUESTIONS.filter(matchesNsfwMode);
    const pool = byMode.filter((q) => enabled.has(q.cat));
    return pool.length ? pool : byMode;
  }

  function setNsfwMode(mode) {
    if (!VALID_NSFW_MODES.includes(mode)) return;
    state.nsfwMode = mode;
    if (mode === "only") {
      // Ensure at least one 18+ category is enabled
      const hasNsfw = state.enabledCats.some((id) => NSFW_CAT_IDS.has(id));
      if (!hasNsfw) {
        NSFW_CAT_IDS.forEach((id) => state.enabledCats.push(id));
      }
    } else if (mode === "off") {
      // Ensure at least one non-18+ category is enabled
      const hasClean = state.enabledCats.some((id) => !NSFW_CAT_IDS.has(id));
      if (!hasClean) {
        ALL_CAT_IDS.forEach((id) => {
          if (!NSFW_CAT_IDS.has(id) && !state.enabledCats.includes(id)) state.enabledCats.push(id);
        });
      }
    }
    saveState();
    haptic("light");
    renderHome();
    if (!$("modal-bank").classList.contains("hidden")) renderBankSheet();
  }

  function getRemainingCount() {
    const used = new Set(state.usedIds);
    return getEligibleQuestions().filter((q) => !used.has(q.id)).length;
  }

  function drawNextQuestion(avoidId) {
    const pool = getEligibleQuestions();
    const used = new Set(state.usedIds);
    let candidates = pool.filter((q) => !used.has(q.id) && q.id !== avoidId);

    if (candidates.length === 0) {
      // Recycle only eligible categories
      const poolIds = new Set(pool.map((q) => q.id));
      state.usedIds = state.usedIds.filter((id) => !poolIds.has(id));
      candidates = pool.filter((q) => q.id !== avoidId);
      if (candidates.length === 0) candidates = pool;
      showToast("Minden kérdés elfogyott — újrakeverve!");
    }

    const idx = Math.floor(Math.random() * candidates.length);
    return candidates[idx];
  }

  function getQuestionById(id) {
    return QUESTIONS.find((q) => q.id === id) || null;
  }

  function markUsed(id) {
    if (id != null && !state.usedIds.includes(id)) {
      state.usedIds.push(id);
    }
  }

  // Toast
  function showToast(msg, actionLabel, onAction) {
    const el = $("toast");
    const msgEl = $("toast-msg");
    const actEl = $("toast-action");
    clearTimeout(toastTimer);
    msgEl.textContent = msg;
    if (actionLabel && typeof onAction === "function") {
      actEl.textContent = actionLabel;
      actEl.classList.remove("hidden");
      actEl.onclick = () => {
        hideToast();
        onAction();
      };
    } else {
      actEl.classList.add("hidden");
      actEl.onclick = null;
    }
    el.classList.remove("hidden");
    toastTimer = setTimeout(hideToast, actionLabel ? 3600 : 2200);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    $("toast").classList.add("hidden");
  }

  // Screens
  function showScreen(name) {
    ["home", "game", "result"].forEach((s) => {
      $("screen-" + s).classList.toggle("active", s === name);
    });
  }

  function openModal(id) {
    $(id).classList.remove("hidden");
  }

  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function anyModalOpen() {
    return ["modal-rules", "modal-bank", "modal-exit"].find((id) => !$(id).classList.contains("hidden")) || null;
  }

  // Team names sync
  function syncTeamNamesFromInputs() {
    const a = $("input-team-a").value.trim().slice(0, 16);
    const b = $("input-team-b").value.trim().slice(0, 16);
    state.teamA = a || "A csapat";
    state.teamB = b || "B csapat";
    saveState();
  }

  // Render Home
  function renderHome() {
    $("input-team-a").value = state.teamA === "A csapat" ? "" : state.teamA;
    $("input-team-b").value = state.teamB === "B csapat" ? "" : state.teamB;

    document.querySelectorAll("#rounds-picker .seg-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.rounds) === state.totalRounds);
    });

    document.querySelectorAll("#nsfw-picker .seg-btn, #bank-nsfw-picker .seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nsfw === state.nsfwMode);
    });

    const nsfwHint = $("nsfw-hint");
    if (nsfwHint) {
      nsfwHint.classList.toggle("is-nsfw", state.nsfwMode !== "off");
      nsfwHint.textContent =
        state.nsfwMode === "off"
          ? "Csak általános"
          : state.nsfwMode === "mixed"
            ? "Általános + 18+"
            : "Csak 18+ ital & stat";
    }

    const eligible = getEligibleQuestions().length;
    const remaining = getRemainingCount();
    $("home-bank-summary").textContent = `${eligible} kérdés · ${remaining} új`;

    const resumeBtn = $("btn-resume-game");
    if (state.game && !state.game.finished) {
      resumeBtn.classList.remove("hidden");
      const rTxt = state.game.suddenDeath
        ? "Döntő kör"
        : `${state.game.round} / ${state.game.totalRounds}. kör`;
      $("resume-label").textContent = `Folytatás (${rTxt} · ${state.game.scoreA}–${state.game.scoreB})`;
    } else {
      resumeBtn.classList.add("hidden");
    }
  }

  // Snapshot for Undo
  function pushUndo() {
    if (!state.game) return;
    undoStack.push({
      game: JSON.parse(JSON.stringify(state.game)),
      usedIds: state.usedIds.slice()
    });
    if (undoStack.length > 20) undoStack.shift();
  }

  function performUndo() {
    if (!undoStack.length) return;
    const snap = undoStack.pop();
    state.game = snap.game;
    state.usedIds = snap.usedIds;
    saveState();
    haptic("light");
    playTone(420, 0.08, "sine", 0.05, 0);
    renderGame(true);
    showToast("Előző lépés visszaállítva");
  }

  // Start / Resume game
  function startNewGame() {
    syncTeamNamesFromInputs();
    undoStack = [];
    const firstQ = drawNextQuestion(null);
    state.game = {
      totalRounds: state.totalRounds,
      round: 1,
      scoreA: 0,
      scoreB: 0,
      activeTeam: null,
      suddenDeath: false,
      finished: false,
      answersHidden: false,
      currentQId: firstQ.id,
      checked: [false, false, false, false, false],
      history: []
    };
    saveState();
    haptic("medium");
    playTone(480, 0.09, "triangle", 0.07, 0);
    showScreen("game");
    renderGame(true);
  }

  function resumeGame() {
    syncTeamNamesFromInputs();
    if (!state.game || state.game.finished) {
      startNewGame();
      return;
    }
    haptic("light");
    showScreen("game");
    renderGame(true);
  }

  function startSuddenDeath() {
    if (!state.game) return;
    pushUndo();
    const nextQ = drawNextQuestion(state.game.currentQId);
    state.game.suddenDeath = true;
    state.game.finished = false;
    state.game.round += 1;
    state.game.activeTeam = null;
    state.game.currentQId = nextQ.id;
    state.game.checked = [false, false, false, false, false];
    state.game.answersHidden = false;
    saveState();
    haptic("medium");
    playTone(587.33, 0.14, "triangle", 0.085, 0);
    showScreen("game");
    renderGame(true);
  }

  // Render Game Card
  function renderGame(animate) {
    const g = state.game;
    if (!g) {
      showScreen("home");
      renderHome();
      return;
    }

    const q = getQuestionById(g.currentQId) || QUESTIONS[0];
    if (g.currentQId !== q.id) g.currentQId = q.id;

    // Topbar
    const roundPill = $("round-pill");
    if (g.suddenDeath) {
      roundPill.classList.add("sudden-death");
      $("round-text").textContent = "DÖNTŐ KÖR";
    } else {
      roundPill.classList.remove("sudden-death");
      $("round-text").textContent = `KÖR ${g.round} / ${g.totalRounds}`;
    }

    $("btn-undo").disabled = undoStack.length === 0;
    $("btn-toggle-hide").classList.toggle("is-active", Boolean(g.answersHidden));
    $("icon-eye-open").classList.toggle("hidden", Boolean(g.answersHidden));
    $("icon-eye-closed").classList.toggle("hidden", !g.answersHidden);
    $("icon-sound-on").classList.toggle("hidden", Boolean(state.muted));
    $("icon-sound-off").classList.toggle("hidden", !state.muted);

    // Scoreboard
    $("label-team-a").textContent = state.teamA;
    $("label-team-b").textContent = state.teamB;
    $("score-a").textContent = String(g.scoreA);
    $("score-b").textContent = String(g.scoreB);
    $("score-pill-a").classList.toggle("turn", g.activeTeam === "a");
    $("score-pill-b").classList.toggle("turn", g.activeTeam === "b");

    // Win buttons
    $("win-name-a").textContent = state.teamA;
    $("win-name-b").textContent = state.teamB;

    // Card content
    const card = $("question-card");
    card.classList.toggle("answers-hidden", Boolean(g.answersHidden));
    $("card-cat").textContent = CAT_MAP[q.cat] || "ÁLTALÁNOS";
    $("card-nsfw").classList.toggle("hidden", !q.nsfw);
    $("card-note").textContent = q.note || "";
    $("card-question").textContent = q.q;

    const list = $("top5-list");
    list.innerHTML = "";
    const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';

    q.items.forEach((item, i) => {
      const li = document.createElement("li");
      li.className = "top5-item" + (i === 0 ? " is-first" : "") + (g.checked[i] ? " checked" : "");
      li.dataset.index = String(i);
      li.innerHTML = `
        <span class="rank-num">${i + 1}</span>
        <div class="item-body">
          <div class="item-answer">${escapeHtml(item.a)}</div>
          ${item.d ? `<div class="item-detail">${escapeHtml(item.d)}</div>` : ""}
        </div>
        <span class="item-check" aria-hidden="true">${checkSvg}</span>
      `;
      li.addEventListener("click", () => toggleCheck(i));
      list.appendChild(li);
    });

    updateCardFooter();

    if (animate) {
      card.classList.remove("anim-out", "anim-in");
      void card.offsetWidth;
      card.classList.add("anim-in");
    }
  }

  function updateCardFooter() {
    const g = state.game;
    if (!g) return;
    const found = g.checked.filter(Boolean).length;
    $("card-found-count").textContent = `${found} / 5`;
    const hint = $("card-hint");
    if (found === 5) {
      hint.textContent = "Mind az 5 megvan! Add át a pontot.";
      hint.classList.add("done");
    } else if (found > 0) {
      hint.textContent = g.activeTeam
        ? `${g.activeTeam === "a" ? state.teamA : state.teamB} tippel · hiba esetén csere`
        : "Tippeljetek tovább · hiba esetén másik csapat";
      hint.classList.remove("done");
    } else {
      hint.textContent = "Először az 1. helyre tippelnek · utána Top 5";
      hint.classList.remove("done");
    }
  }

  function toggleCheck(index) {
    const g = state.game;
    if (!g || g.answersHidden) return;
    const nextVal = !g.checked[index];
    g.checked[index] = nextVal;
    saveState();

    const item = $("top5-list").children[index];
    if (item) item.classList.toggle("checked", nextVal);

    const found = g.checked.filter(Boolean).length;
    updateCardFooter();
    haptic("light");
    if (nextVal) sfxCheck(found);
    else sfxUncheck();
  }

  function setActiveTeam(team) {
    const g = state.game;
    if (!g) return;
    g.activeTeam = g.activeTeam === team ? null : team;
    saveState();
    haptic("light");
    $("score-pill-a").classList.toggle("turn", g.activeTeam === "a");
    $("score-pill-b").classList.toggle("turn", g.activeTeam === "b");
    updateCardFooter();
  }

  function swapActiveTeam() {
    const g = state.game;
    if (!g) return;
    if (!g.activeTeam) g.activeTeam = "a";
    else g.activeTeam = g.activeTeam === "a" ? "b" : "a";
    saveState();
    haptic("light");
    playTone(500, 0.06, "sine", 0.04, 0);
    $("score-pill-a").classList.toggle("turn", g.activeTeam === "a");
    $("score-pill-b").classList.toggle("turn", g.activeTeam === "b");
    updateCardFooter();
  }

  // Skip question — NO point, round does NOT advance!
  function skipQuestion() {
    const g = state.game;
    if (!g || actionLock) return;
    actionLock = true;
    pushUndo();

    const skippedId = g.currentQId;
    markUsed(skippedId);
    const nextQ = drawNextQuestion(skippedId);
    g.currentQId = nextQ.id;
    g.checked = [false, false, false, false, false];
    g.activeTeam = null;
    saveState();

    haptic("skip");
    sfxSkip();

    const card = $("question-card");
    card.classList.add("anim-out");
    setTimeout(() => {
      renderGame(true);
      actionLock = false;
    }, 150);

    showToast("Kérdés átugorva — nincs pont", "Vissza", performUndo);
  }

  // Award round win to team A or B
  function awardRound(winner) {
    const g = state.game;
    if (!g || actionLock) return;
    actionLock = true;
    pushUndo();

    const q = getQuestionById(g.currentQId);
    markUsed(g.currentQId);

    if (winner === "a") g.scoreA += 1;
    else g.scoreB += 1;

    g.history.push({
      round: g.round,
      q: q ? q.q : "",
      winner,
      suddenDeath: Boolean(g.suddenDeath)
    });

    const isEnd = g.suddenDeath || g.round >= g.totalRounds;
    if (isEnd) {
      g.finished = true;
      saveState();
      haptic("win");
      sfxGameWin();
      setTimeout(() => {
        renderResult();
        showScreen("result");
        launchConfetti(g.scoreA === g.scoreB ? "tie" : (g.scoreA > g.scoreB ? "a" : "b"));
        actionLock = false;
      }, 180);
      return;
    }

    const prevId = g.currentQId;
    const nextQ = drawNextQuestion(prevId);
    g.round += 1;
    g.currentQId = nextQ.id;
    g.checked = [false, false, false, false, false];
    g.activeTeam = null;
    g.answersHidden = false;
    saveState();

    haptic("medium");
    sfxRoundWin();

    const card = $("question-card");
    card.classList.add("anim-out");
    setTimeout(() => {
      renderGame(true);
      actionLock = false;
    }, 160);
  }

  // Result screen
  function renderResult() {
    const g = state.game;
    if (!g) return;

    const tie = g.scoreA === g.scoreB;
    const aWon = g.scoreA > g.scoreB;
    const title = $("result-title");
    const boxA = $("final-a-box");
    const boxB = $("final-b-box");
    const sdBtn = $("btn-sudden-death");
    const playAgainBtn = $("btn-play-again");

    boxA.classList.toggle("winner-a", aWon);
    boxB.classList.toggle("winner-b", !tie && !aWon);

    $("final-name-a").textContent = state.teamA;
    $("final-name-b").textContent = state.teamB;
    $("final-score-a").textContent = String(g.scoreA);
    $("final-score-b").textContent = String(g.scoreB);

    title.classList.remove("win-a", "win-b", "win-tie");
    if (tie) {
      $("result-eyebrow").textContent = `${g.totalRounds} KÖR UTÁN`;
      title.textContent = "Döntetlen!";
      title.classList.add("win-tie");
      sdBtn.classList.remove("hidden");
      playAgainBtn.classList.remove("btn-primary");
      playAgainBtn.classList.add("btn-secondary");
    } else {
      $("result-eyebrow").textContent = g.suddenDeath ? "DÖNTŐ KÖR UTÁN" : "JÁTÉK VÉGE";
      title.textContent = `${aWon ? state.teamA : state.teamB} nyert!`;
      title.classList.add(aWon ? "win-a" : "win-b");
      sdBtn.classList.add("hidden");
      playAgainBtn.classList.remove("btn-secondary");
      playAgainBtn.classList.add("btn-primary");
    }

    const recap = $("recap-list");
    recap.innerHTML = "";
    (g.history || []).forEach((h) => {
      const li = document.createElement("li");
      li.className = "recap-row";
      const label = h.suddenDeath ? "Döntő" : `${h.round}.`;
      const winName = h.winner === "a" ? state.teamA : state.teamB;
      li.innerHTML = `
        <span class="recap-q">${label} ${escapeHtml(h.q)}</span>
        <span class="recap-winner ${h.winner}">${escapeHtml(winName)}</span>
      `;
      recap.appendChild(li);
    });
  }

  function launchConfetti(winner) {
    const layer = $("confetti-layer");
    layer.innerHTML = "";
    const palette =
      winner === "a"
        ? ["#38BDF8", "#7DD3FC", "#FCD34D", "#F8FAFC"]
        : winner === "b"
          ? ["#FB7185", "#FDA4AF", "#FCD34D", "#F8FAFC"]
          : ["#F59E0B", "#38BDF8", "#FB7185", "#34D399"];

    for (let i = 0; i < 36; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti-piece";
      piece.style.left = (Math.random() * 100).toFixed(1) + "%";
      piece.style.backgroundColor = palette[i % palette.length];
      piece.style.animationDuration = (1.8 + Math.random() * 1.4).toFixed(2) + "s";
      piece.style.animationDelay = (Math.random() * 0.45).toFixed(2) + "s";
      layer.appendChild(piece);
    }
    setTimeout(() => { layer.innerHTML = ""; }, 3900);
  }

  // Question Bank Sheet
  function renderBankSheet() {
    const total = getEligibleQuestions().length;
    const rem = getRemainingCount();
    $("stat-total").textContent = String(total);
    $("stat-remaining").textContent = String(rem);

    document.querySelectorAll("#bank-nsfw-picker .seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nsfw === state.nsfwMode);
    });

    const chips = $("cat-chips");
    chips.innerHTML = "";
    const enabled = new Set(state.enabledCats);

    CATEGORIES.forEach((cat) => {
      const count = QUESTIONS.filter((q) => q.cat === cat.id).length;
      const isCatNsfw = Boolean(cat.nsfw);
      const dimmed =
        (state.nsfwMode === "off" && isCatNsfw) ||
        (state.nsfwMode === "only" && !isCatNsfw);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "cat-chip" +
        (isCatNsfw ? " is-nsfw" : "") +
        (enabled.has(cat.id) ? " active" : "") +
        (dimmed ? " is-dim" : "");
      btn.innerHTML = `<span>${escapeHtml(cat.name)}</span><span class="chip-count">${count}</span>`;
      btn.addEventListener("click", () => {
        if (state.nsfwMode === "off" && isCatNsfw) {
          state.nsfwMode = "mixed";
          if (!state.enabledCats.includes(cat.id)) state.enabledCats.push(cat.id);
          saveState();
          haptic("light");
          showToast("18+ szűrő: Vegyes módra váltva");
          renderBankSheet();
          renderHome();
          return;
        }
        if (state.nsfwMode === "only" && !isCatNsfw) {
          state.nsfwMode = "mixed";
          if (!state.enabledCats.includes(cat.id)) state.enabledCats.push(cat.id);
          saveState();
          haptic("light");
          showToast("18+ szűrő: Vegyes módra váltva");
          renderBankSheet();
          renderHome();
          return;
        }
        if (enabled.has(cat.id)) {
          const sameModeRemaining = state.enabledCats.filter((id) => {
            if (id === cat.id) return false;
            if (state.nsfwMode === "off") return !NSFW_CAT_IDS.has(id);
            if (state.nsfwMode === "only") return NSFW_CAT_IDS.has(id);
            return true;
          });
          if (sameModeRemaining.length === 0) {
            showToast("Legalább 1 kategória maradjon aktív");
            return;
          }
          state.enabledCats = state.enabledCats.filter((id) => id !== cat.id);
        } else {
          state.enabledCats.push(cat.id);
        }
        saveState();
        haptic("light");
        renderBankSheet();
        renderHome();
      });
      chips.appendChild(btn);
    });

    const resetBtn = $("btn-reset-used");
    resetBtn.classList.remove("confirming");
    resetBtn.textContent = "Használt kérdések törlése";
    resetBtn.disabled = state.usedIds.length === 0;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Back button hook for Android
  window.__handleBack = function () {
    const modalId = anyModalOpen();
    if (modalId) {
      closeModal(modalId);
      return true;
    }
    if ($("screen-game").classList.contains("active")) {
      openModal("modal-exit");
      return true;
    }
    if ($("screen-result").classList.contains("active")) {
      showScreen("home");
      renderHome();
      return true;
    }
    return false;
  };

  // Wire events
  function initEvents() {
    $("input-team-a").addEventListener("input", () => {
      syncTeamNamesFromInputs();
    });
    $("input-team-b").addEventListener("input", () => {
      syncTeamNamesFromInputs();
    });

    document.querySelectorAll("#rounds-picker .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.totalRounds = Number(btn.dataset.rounds);
        saveState();
        haptic("light");
        renderHome();
      });
    });

    document.querySelectorAll("#nsfw-picker .seg-btn, #bank-nsfw-picker .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setNsfwMode(btn.dataset.nsfw);
      });
    });

    $("btn-start-game").addEventListener("click", startNewGame);
    $("btn-resume-game").addEventListener("click", resumeGame);

    $("btn-open-rules").addEventListener("click", () => {
      haptic("light");
      openModal("modal-rules");
    });
    $("btn-open-bank").addEventListener("click", () => {
      haptic("light");
      renderBankSheet();
      openModal("modal-bank");
    });
    $("btn-open-bank-inline").addEventListener("click", () => {
      haptic("light");
      renderBankSheet();
      openModal("modal-bank");
    });

    document.querySelectorAll(".sheet-close").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });

    document.querySelectorAll(".sheet-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) closeModal(bd.id);
      });
    });

    $("btn-select-all-cats").addEventListener("click", () => {
      state.enabledCats = CATEGORIES.map((c) => c.id);
      saveState();
      haptic("light");
      renderBankSheet();
      renderHome();
    });

    $("btn-reset-used").addEventListener("click", () => {
      const btn = $("btn-reset-used");
      if (!btn.classList.contains("confirming")) {
        btn.classList.add("confirming");
        btn.textContent = "Biztos? Kattints újra a törléshez";
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          btn.classList.remove("confirming");
          btn.textContent = "Használt kérdések törlése";
        }, 3200);
        return;
      }
      clearTimeout(resetConfirmTimer);
      state.usedIds = [];
      saveState();
      haptic("medium");
      renderBankSheet();
      renderHome();
      showToast("Összes kérdés újra elérhető!");
    });

    // Game controls
    $("btn-game-home").addEventListener("click", () => {
      haptic("light");
      openModal("modal-exit");
    });
    $("btn-exit-stay").addEventListener("click", () => closeModal("modal-exit"));
    $("btn-exit-go").addEventListener("click", () => {
      closeModal("modal-exit");
      showScreen("home");
      renderHome();
    });
    $("btn-exit-restart").addEventListener("click", () => {
      closeModal("modal-exit");
      startNewGame();
    });

    $("btn-toggle-hide").addEventListener("click", () => {
      if (!state.game) return;
      state.game.answersHidden = !state.game.answersHidden;
      saveState();
      haptic("light");
      renderGame(false);
    });

    $("btn-toggle-sound").addEventListener("click", () => {
      state.muted = !state.muted;
      saveState();
      haptic("light");
      $("icon-sound-on").classList.toggle("hidden", state.muted);
      $("icon-sound-off").classList.toggle("hidden", !state.muted);
      showToast(state.muted ? "Hang kikapcsolva" : "Hang bekapcsolva");
    });

    $("btn-undo").addEventListener("click", performUndo);
    $("score-pill-a").addEventListener("click", () => setActiveTeam("a"));
    $("score-pill-b").addEventListener("click", () => setActiveTeam("b"));
    $("btn-swap-turn").addEventListener("click", swapActiveTeam);
    $("btn-skip").addEventListener("click", skipQuestion);
    $("btn-win-a").addEventListener("click", () => awardRound("a"));
    $("btn-win-b").addEventListener("click", () => awardRound("b"));

    // Result controls
    $("btn-sudden-death").addEventListener("click", startSuddenDeath);
    $("btn-play-again").addEventListener("click", startNewGame);
    $("btn-result-home").addEventListener("click", () => {
      showScreen("home");
      renderHome();
    });
  }

  initEvents();
  renderHome();
})();

/* ==========================================================================
   Change Through Pain — 6-Facet Life Compass PWA Application Logic
   Local-first persistence, live SVG radar, weekly goals, history & JSON backup
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "ctp_life_compass_v1";
  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
  const { FACETS, CHANGE_MODES, renderCompassSvg } = window.CTP_FRAMEWORK;

  function getWeekStartISO(dateObj = new Date()) {
    const d = new Date(dateObj);
    const day = d.getDay();
    const diff = (day === 0 ? -6 : 1) - day; // Monday as week start
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  function formatReadableDate(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-").map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function defaultState() {
    const scores = {};
    const notes = {};
    FACETS.forEach((f) => {
      scores[f.id] = 6;
      notes[f.id] = "";
    });
    return {
      version: 1,
      weekStart: getWeekStartISO(),
      currentScores: scores,
      currentNotes: notes,
      debrief: { held: "", slip: "", next: "" },
      goals: [],
      audits: [],
      updatedAt: null
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        currentScores: { ...base.currentScores, ...(parsed.currentScores || {}) },
        currentNotes: { ...base.currentNotes, ...(parsed.currentNotes || {}) },
        debrief: { ...base.debrief, ...(parsed.debrief || {}) },
        goals: Array.isArray(parsed.goals) ? parsed.goals : [],
        audits: Array.isArray(parsed.audits) ? parsed.audits : []
      };
    } catch (_) {
      return defaultState();
    }
  }

  let state = loadState();
  let activeTab = "compass";
  let highlightedFacetId = null;
  let toastTimer = null;

  function persist() {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      showToast("Storage is full — please download a JSON backup.");
    }
  }

  function showToast(message) {
    const el = document.getElementById("app-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2900);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function computeSummary(scores) {
    const entries = FACETS.map((f) => ({
      facet: f,
      score: Math.max(1, Math.min(10, Number(scores[f.id] || 5)))
    }));
    const sum = entries.reduce((acc, item) => acc + item.score, 0);
    const avg = sum / entries.length;
    const sorted = [...entries].sort((a, b) => a.score - b.score);
    return {
      avg,
      lowest: sorted[0],
      highest: sorted[sorted.length - 1],
      entries
    };
  }

  function getPreviousAudit() {
    if (!state.audits.length) return null;
    const currentWeek = getWeekStartISO();
    const older = state.audits.find((a) => a.weekStart !== currentWeek);
    return older || state.audits[0];
  }

  function scoreTier(val) {
    if (val <= 4) return { cls: "score-pill--low", label: "Needs focus" };
    if (val <= 7) return { cls: "score-pill--mid", label: "Building" };
    return { cls: "score-pill--high", label: "Strong" };
  }

  /* ========================================================================
     Tab Navigation
     ======================================================================== */
  function setActiveTab(tabName) {
    const valid = ["compass", "goals", "history", "data"];
    activeTab = valid.includes(tabName) ? tabName : "compass";

    document.querySelectorAll(".app-panel").forEach((panel) => {
      panel.classList.toggle("is-active", panel.id === `panel-${activeTab}`);
    });

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.getAttribute("data-tab") === activeTab));
    });

    if (window.location.hash !== `#${activeTab}`) {
      history.replaceState(null, "", `#${activeTab}`);
    }

    if (activeTab === "goals") renderGoalsPanel();
    if (activeTab === "history") renderHistoryPanel();
    if (activeTab === "data") renderCoachingBrief();
  }

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveTab(btn.getAttribute("data-tab"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  /* ========================================================================
     Panel 1: 6-Facet Compass Audit
     ======================================================================== */
  function renderCompassChartAndMetrics() {
    const summary = computeSummary(state.currentScores);
    const prevAudit = getPreviousAudit();
    const compareCheckbox = document.getElementById("compare-prev-checkbox");
    const compareWrap = document.getElementById("compare-toggle-wrap");
    const legendPrev = document.getElementById("legend-prev");

    const showPrev = Boolean(prevAudit && compareCheckbox && compareCheckbox.checked);
    if (compareWrap) compareWrap.hidden = !prevAudit;
    if (legendPrev) legendPrev.hidden = !showPrev;

    const svgBox = document.getElementById("app-compass-svg");
    if (svgBox) {
      svgBox.innerHTML = renderCompassSvg({
        scores: state.currentScores,
        previousScores: showPrev ? prevAudit.scores : null,
        activeFacetId: highlightedFacetId,
        theme: "light",
        size: 340,
        interactive: true
      });

      svgBox.querySelectorAll("[data-facet-dot], [data-facet-label]").forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.getAttribute("data-facet-dot") || el.getAttribute("data-facet-label");
          if (!id) return;
          highlightedFacetId = id;
          renderCompassChartAndMetrics();
          const card = document.getElementById(`facet-card-${id}`);
          if (card) {
            document.querySelectorAll(".facet-card").forEach((c) => c.classList.remove("is-highlighted"));
            card.classList.add("is-highlighted");
            card.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        });
      });
    }

    const weekLabel = document.getElementById("current-week-label");
    if (weekLabel) weekLabel.textContent = `Week of ${formatReadableDate(getWeekStartISO())}`;

    const avgEl = document.getElementById("metric-avg");
    const avgDeltaEl = document.getElementById("metric-avg-delta");
    const lowestEl = document.getElementById("metric-lowest");
    const lowestSubEl = document.getElementById("metric-lowest-sub");
    const highestEl = document.getElementById("metric-highest");
    const highestSubEl = document.getElementById("metric-highest-sub");
    const countEl = document.getElementById("metric-count");
    const countSubEl = document.getElementById("metric-count-sub");
    const lastSavedEl = document.getElementById("last-saved-label");

    if (avgEl) avgEl.textContent = `${summary.avg.toFixed(1)} / 10`;
    if (avgDeltaEl) {
      if (prevAudit) {
        const prevAvg = computeSummary(prevAudit.scores).avg;
        const diff = summary.avg - prevAvg;
        const sign = diff > 0 ? "+" : "";
        avgDeltaEl.textContent = `${sign}${diff.toFixed(1)} vs ${formatReadableDate(prevAudit.date)}`;
      } else {
        avgDeltaEl.textContent = "Across all 6 holistic facets";
      }
    }

    if (lowestEl) lowestEl.textContent = summary.lowest.facet.name;
    if (lowestSubEl) lowestSubEl.textContent = `${summary.lowest.score}/10 — start here`;
    if (highestEl) highestEl.textContent = summary.highest.facet.name;
    if (highestSubEl) highestSubEl.textContent = `${summary.highest.score}/10 — steady anchor`;
    if (countEl) countEl.textContent = String(state.audits.length);
    if (countSubEl) {
      countSubEl.textContent =
        state.audits.length === 1 ? "1 weekly baseline logged" : `${state.audits.length} baselines logged locally`;
    }

    if (lastSavedEl) {
      if (state.audits.length) {
        const latest = state.audits[0];
        lastSavedEl.textContent = `Last audit saved ${formatReadableDate(latest.date)} (${computeSummary(latest.scores).avg.toFixed(1)}/10).`;
      } else {
        lastSavedEl.textContent = "Not saved yet — log your first baseline today.";
      }
    }
  }

  function renderFacetAuditCards() {
    const listEl = document.getElementById("facet-audit-list");
    if (!listEl) return;

    listEl.innerHTML = FACETS.map((f) => {
      const score = Number(state.currentScores[f.id] || 6);
      const tier = scoreTier(score);
      const note = state.currentNotes[f.id] || "";
      return `
        <article class="facet-card" id="facet-card-${f.id}">
          <div class="facet-card__top">
            <h3 class="facet-card__title">${f.name}</h3>
            <span class="score-pill ${tier.cls}" id="score-pill-${f.id}">${score}/10 &middot; ${tier.label}</span>
          </div>
          <p class="facet-card__tagline">${f.tagline}</p>

          <div class="slider-row">
            <span>1</span>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value="${score}"
              class="facet-slider"
              data-facet-slider="${f.id}"
              aria-label="${f.name} score from 1 to 10"
            >
            <span>10</span>
          </div>

          <p class="facet-question">&ldquo;${f.question}&rdquo;</p>

          <label class="sr-only" for="facet-note-${f.id}">${f.name} weekly note</label>
          <textarea
            class="facet-note-input"
            id="facet-note-${f.id}"
            data-facet-note="${f.id}"
            rows="2"
            placeholder="What's honest about ${f.name.toLowerCase()} this week? (optional)"
          >${escapeHtml(note)}</textarea>

          <div class="facet-card__foot">
            <a class="facet-ep-link" href="${f.episode.url}" target="_blank" rel="noopener noreferrer">
              Listen: Ep ${f.episode.num} &mdash; ${f.episode.title} &rarr;
            </a>
            <button type="button" class="facet-goal-shortcut" data-jump-goal-facet="${f.id}">
              + Goal for ${f.name}
            </button>
          </div>
        </article>
      `;
    }).join("");

    listEl.querySelectorAll("[data-facet-slider]").forEach((slider) => {
      slider.addEventListener("input", () => {
        const id = slider.getAttribute("data-facet-slider");
        const val = Number(slider.value);
        state.currentScores[id] = val;
        highlightedFacetId = id;
        const pill = document.getElementById(`score-pill-${id}`);
        if (pill) {
          const t = scoreTier(val);
          pill.className = `score-pill ${t.cls}`;
          pill.innerHTML = `${val}/10 &middot; ${t.label}`;
        }
        persist();
        renderCompassChartAndMetrics();
      });
    });

    listEl.querySelectorAll("[data-facet-note]").forEach((textarea) => {
      textarea.addEventListener("input", () => {
        const id = textarea.getAttribute("data-facet-note");
        state.currentNotes[id] = textarea.value;
        persist();
      });
    });

    listEl.querySelectorAll("[data-jump-goal-facet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-jump-goal-facet");
        const select = document.getElementById("goal-facet-select");
        if (select && id) select.value = id;
        setActiveTab("goals");
        renderGoalTemplates();
        const input = document.getElementById("goal-title-input");
        if (input) input.focus();
      });
    });
  }

  const compareCheckbox = document.getElementById("compare-prev-checkbox");
  if (compareCheckbox) {
    compareCheckbox.addEventListener("change", renderCompassChartAndMetrics);
  }

  const saveAuditBtn = document.getElementById("save-audit-btn");
  if (saveAuditBtn) {
    saveAuditBtn.addEventListener("click", () => {
      const todayISO = new Date().toISOString().slice(0, 10);
      const weekStart = getWeekStartISO();
      const entry = {
        id: `audit_${Date.now()}`,
        date: todayISO,
        weekStart,
        scores: { ...state.currentScores },
        notes: { ...state.currentNotes },
        debrief: { ...state.debrief }
      };

      const existingIdx = state.audits.findIndex((a) => a.weekStart === weekStart);
      if (existingIdx >= 0) {
        state.audits[existingIdx] = { ...state.audits[existingIdx], ...entry, id: state.audits[existingIdx].id };
        showToast("Updated this week's 6-Facet Compass audit.");
      } else {
        state.audits.unshift(entry);
        showToast("Saved this week's 6-Facet Compass audit.");
      }

      persist();
      renderCompassChartAndMetrics();
      renderHistoryPanel();
      renderCoachingBrief();
    });
  }

  const goToGoalsBtn = document.getElementById("go-to-goals-btn");
  if (goToGoalsBtn) {
    goToGoalsBtn.addEventListener("click", () => {
      const lowestId = computeSummary(state.currentScores).lowest.facet.id;
      const select = document.getElementById("goal-facet-select");
      if (select) select.value = lowestId;
      setActiveTab("goals");
      renderGoalTemplates();
    });
  }

  /* ========================================================================
     Panel 2: Weekly Goals
     ======================================================================== */
  const goalFacetSelect = document.getElementById("goal-facet-select");
  if (goalFacetSelect) {
    goalFacetSelect.innerHTML = FACETS.map(
      (f) => `<option value="${f.id}">${f.name}</option>`
    ).join("");
    goalFacetSelect.value = computeSummary(state.currentScores).lowest.facet.id;
    goalFacetSelect.addEventListener("change", renderGoalTemplates);
  }

  function renderGoalTemplates() {
    const container = document.getElementById("goal-template-list");
    if (!container || !goalFacetSelect) return;
    const facet = FACETS.find((f) => f.id === goalFacetSelect.value) || FACETS[0];

    container.innerHTML = facet.templates
      .map(
        (tpl, idx) => `
          <button type="button" class="template-btn" data-add-tpl="${idx}">
            <span>
              <strong>${escapeHtml(tpl.title)}</strong><br>
              <span style="color:var(--muted);font-size:0.78rem;">${CHANGE_MODES[tpl.mode].label} &middot; ${tpl.targetDays} ${tpl.targetDays === 1 ? "day" : "days"}/week</span>
            </span>
            <span class="template-btn__plus" aria-hidden="true">+</span>
          </button>
        `
      )
      .join("");

    container.querySelectorAll("[data-add-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tpl = facet.templates[Number(btn.getAttribute("data-add-tpl"))];
        if (!tpl) return;
        addGoal({
          title: tpl.title,
          facetId: facet.id,
          mode: tpl.mode,
          targetDays: tpl.targetDays
        });
      });
    });
  }

  function addGoal({ title, facetId, mode, targetDays }) {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) return;
    state.goals.unshift({
      id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      facetId: facetId || "mental",
      mode: CHANGE_MODES[mode] ? mode : "rebuild",
      targetDays: Math.max(1, Math.min(7, Number(targetDays) || 5)),
      checks: [false, false, false, false, false, false, false],
      createdAt: new Date().toISOString()
    });
    persist();
    renderGoalsPanel();
    renderCoachingBrief();
    showToast("Weekly commitment added.");
  }

  function renderGoalsPanel() {
    const listEl = document.getElementById("active-goals-list");
    const progressLabel = document.getElementById("goals-progress-label");
    const progressFill = document.getElementById("goals-progress-fill");
    const weekHead = document.getElementById("goals-week-heading");
    const nudge = document.getElementById("goals-focus-nudge");

    if (weekHead) weekHead.textContent = `Week of ${formatReadableDate(getWeekStartISO())}`;
    if (nudge) nudge.hidden = state.goals.length <= 3;

    let totalTarget = 0;
    let totalHit = 0;
    state.goals.forEach((g) => {
      const hits = (g.checks || []).filter(Boolean).length;
      totalTarget += Number(g.targetDays || 1);
      totalHit += Math.min(hits, Number(g.targetDays || 1));
    });

    const pct = totalTarget > 0 ? Math.round((totalHit / totalTarget) * 100) : 0;
    if (progressLabel) progressLabel.textContent = `${totalHit} / ${totalTarget} target reps (${pct}%)`;
    if (progressFill) progressFill.style.width = `${pct}%`;

    if (!listEl) return;

    if (!state.goals.length) {
      const lowest = computeSummary(state.currentScores).lowest.facet;
      listEl.innerHTML = `
        <div class="empty-state">
          <p style="margin:0 0 8px;"><strong>No weekly commitments yet.</strong></p>
          <p style="margin:0;">Your lowest facet right now is <strong>${lowest.name}</strong>. Add one clear commitment on the right or tap a quick-start practice below it.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.goals
      .map((goal) => {
        const facet = FACETS.find((f) => f.id === goal.facetId) || FACETS[0];
        const modeObj = CHANGE_MODES[goal.mode] || CHANGE_MODES.rebuild;
        const checks = Array.isArray(goal.checks) && goal.checks.length === 7 ? goal.checks : [false, false, false, false, false, false, false];
        const hitCount = checks.filter(Boolean).length;
        const isHit = hitCount >= goal.targetDays;

        const dotsHtml = DAY_LABELS.map(
          (lbl, dayIdx) => `
            <button
              type="button"
              class="day-dot"
              data-goal-check="${goal.id}"
              data-day-idx="${dayIdx}"
              aria-pressed="${checks[dayIdx] ? "true" : "false"}"
              aria-label="${escapeHtml(goal.title)} — day ${dayIdx + 1} (${lbl})"
            >
              <span>${lbl}</span>
              <span>${checks[dayIdx] ? "&#10003;" : "&middot;"}</span>
            </button>
          `
        ).join("");

        return `
          <article class="goal-item ${isHit ? "is-hit" : ""}">
            <div class="goal-item__top">
              <div>
                <div class="goal-tags">
                  <span class="tag tag--facet">${facet.name}</span>
                  <span class="tag tag--mode">${modeObj.label}</span>
                </div>
                <h4 class="goal-item__title">${escapeHtml(goal.title)}</h4>
              </div>
              <span class="goal-item__meta">${hitCount}/${goal.targetDays} days${isHit ? " &middot; Target hit" : ""}</span>
            </div>

            <div class="day-dots">${dotsHtml}</div>

            <div class="goal-item__actions">
              <button type="button" class="text-action" data-delete-goal="${goal.id}">Remove</button>
            </div>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-goal-check]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const goalId = btn.getAttribute("data-goal-check");
        const dayIdx = Number(btn.getAttribute("data-day-idx"));
        const goal = state.goals.find((g) => g.id === goalId);
        if (!goal) return;
        goal.checks[dayIdx] = !goal.checks[dayIdx];
        persist();
        renderGoalsPanel();
        renderCoachingBrief();
      });
    });

    listEl.querySelectorAll("[data-delete-goal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const goalId = btn.getAttribute("data-delete-goal");
        state.goals = state.goals.filter((g) => g.id !== goalId);
        persist();
        renderGoalsPanel();
        renderCoachingBrief();
        showToast("Commitment removed.");
      });
    });
  }

  const addGoalForm = document.getElementById("add-goal-form");
  if (addGoalForm) {
    addGoalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const titleInput = document.getElementById("goal-title-input");
      const facetSel = document.getElementById("goal-facet-select");
      const modeSel = document.getElementById("goal-mode-select");
      const targetSel = document.getElementById("goal-target-select");
      if (!titleInput || !titleInput.value.trim()) return;

      addGoal({
        title: titleInput.value,
        facetId: facetSel ? facetSel.value : "mental",
        mode: modeSel ? modeSel.value : "rebuild",
        targetDays: targetSel ? Number(targetSel.value) : 5
      });
      titleInput.value = "";
    });
  }

  const resetWeekBtn = document.getElementById("reset-week-checks-btn");
  if (resetWeekBtn) {
    resetWeekBtn.addEventListener("click", () => {
      if (!state.goals.length) {
        showToast("No commitments to reset yet.");
        return;
      }
      state.goals.forEach((g) => {
        g.checks = [false, false, false, false, false, false, false];
      });
      state.weekStart = getWeekStartISO();
      persist();
      renderGoalsPanel();
      renderCoachingBrief();
      showToast("Cleared daily checkmarks for a fresh week.");
    });
  }

  /* ========================================================================
     Panel 3: Weekly Review & History
     ======================================================================== */
  const debriefHeld = document.getElementById("debrief-held");
  const debriefSlip = document.getElementById("debrief-slip");
  const debriefNext = document.getElementById("debrief-next");

  function syncDebriefFields() {
    if (debriefHeld) debriefHeld.value = state.debrief.held || "";
    if (debriefSlip) debriefSlip.value = state.debrief.slip || "";
    if (debriefNext) debriefNext.value = state.debrief.next || "";
  }

  const debriefForm = document.getElementById("debrief-form");
  if (debriefForm) {
    debriefForm.addEventListener("submit", (event) => {
      event.preventDefault();
      state.debrief = {
        held: debriefHeld ? debriefHeld.value.trim() : "",
        slip: debriefSlip ? debriefSlip.value.trim() : "",
        next: debriefNext ? debriefNext.value.trim() : ""
      };

      const weekStart = getWeekStartISO();
      const existing = state.audits.find((a) => a.weekStart === weekStart);
      if (existing) {
        existing.debrief = { ...state.debrief };
      } else {
        state.audits.unshift({
          id: `audit_${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          weekStart,
          scores: { ...state.currentScores },
          notes: { ...state.currentNotes },
          debrief: { ...state.debrief }
        });
      }

      persist();
      renderCompassChartAndMetrics();
      renderHistoryPanel();
      renderCoachingBrief();
      showToast("Weekly debrief saved.");
    });
  }

  function renderHistoryPanel() {
    syncDebriefFields();

    const trendsGrid = document.getElementById("facet-trends-grid");
    const historyList = document.getElementById("audit-history-list");

    const chronological = [...state.audits].reverse().slice(-8);

    if (trendsGrid) {
      if (!chronological.length) {
        trendsGrid.innerHTML = "";
      } else {
        trendsGrid.innerHTML = FACETS.map((f) => {
          const vals = chronological.map((a) => Number(a.scores[f.id] || 5));
          const latest = vals[vals.length - 1];
          const prev = vals.length > 1 ? vals[vals.length - 2] : null;
          let deltaHtml = `<span class="trend-delta">${latest}/10</span>`;
          if (prev !== null) {
            const diff = latest - prev;
            const cls = diff > 0 ? "trend-delta--up" : diff < 0 ? "trend-delta--down" : "";
            const sign = diff > 0 ? "+" : "";
            deltaHtml = `<span class="trend-delta ${cls}">${latest}/10 (${sign}${diff})</span>`;
          }
          const bars = vals
            .map((v) => `<div class="trend-bar" style="height:${Math.max(14, v * 10)}%" title="${f.name}: ${v}/10"></div>`)
            .join("");
          return `
            <div class="trend-tile">
              <div class="trend-tile__head">
                <span>${f.name}</span>
                ${deltaHtml}
              </div>
              <div class="trend-bars">${bars}</div>
            </div>
          `;
        }).join("");
      }
    }

    if (!historyList) return;

    if (!state.audits.length) {
      historyList.innerHTML = `
        <div class="empty-state">
          <p style="margin:0;">No saved audits yet. Adjust your 6 facets in the <strong>Compass</strong> tab and tap <strong>Save This Week's Audit</strong> to start your track record.</p>
        </div>
      `;
      return;
    }

    historyList.innerHTML = state.audits
      .map((audit, idx) => {
        const avg = computeSummary(audit.scores).avg;
        const prev = state.audits[idx + 1];
        let deltaText = "";
        if (prev) {
          const diff = avg - computeSummary(prev.scores).avg;
          const sign = diff > 0 ? "+" : "";
          deltaText = ` (${sign}${diff.toFixed(1)})`;
        }
        const chips = FACETS.map(
          (f) => `<span class="audit-chip">${f.short}: ${audit.scores[f.id] || 5}</span>`
        ).join("");
        const hasDebrief = audit.debrief && (audit.debrief.held || audit.debrief.slip || audit.debrief.next);
        const debriefHtml = hasDebrief
          ? `<div class="audit-debrief-note">
              ${audit.debrief.held ? `<div><strong>Held:</strong> ${escapeHtml(audit.debrief.held)}</div>` : ""}
              ${audit.debrief.slip ? `<div><strong>Slipped:</strong> ${escapeHtml(audit.debrief.slip)}</div>` : ""}
              ${audit.debrief.next ? `<div><strong>Next week:</strong> ${escapeHtml(audit.debrief.next)}</div>` : ""}
            </div>`
          : "";

        return `
          <article class="audit-entry">
            <div class="audit-entry__top">
              <span class="audit-entry__date">${formatReadableDate(audit.date)}</span>
              <span class="audit-entry__avg">Avg ${avg.toFixed(1)}/10${deltaText}</span>
            </div>
            <div class="audit-chips">${chips}</div>
            ${debriefHtml}
            <div class="goal-item__actions" style="margin-top:8px;">
              <button type="button" class="text-action" data-delete-audit="${audit.id}">Delete entry</button>
            </div>
          </article>
        `;
      })
      .join("");

    historyList.querySelectorAll("[data-delete-audit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-audit");
        state.audits = state.audits.filter((a) => a.id !== id);
        persist();
        renderCompassChartAndMetrics();
        renderHistoryPanel();
        renderCoachingBrief();
        showToast("Audit entry deleted.");
      });
    });
  }

  /* ========================================================================
     Panel 4: 1-on-1 Coaching Brief, Install & JSON Backup
     ======================================================================== */
  function generateCoachingBriefText() {
    const summary = computeSummary(state.currentScores);
    const lines = [
      `CHANGE THROUGH PAIN — 6-FACET LIFE COMPASS SNAPSHOT`,
      `Week of ${formatReadableDate(getWeekStartISO())}`,
      `Overall Baseline: ${summary.avg.toFixed(1)} / 10`,
      `Priority Focus: ${summary.lowest.facet.name} (${summary.lowest.score}/10)`,
      `Strongest Anchor: ${summary.highest.facet.name} (${summary.highest.score}/10)`,
      ``,
      `6-FACET SCORES:`
    ];

    FACETS.forEach((f) => {
      const score = state.currentScores[f.id] || 6;
      const note = (state.currentNotes[f.id] || "").trim();
      lines.push(`- ${f.name}: ${score}/10${note ? ` — ${note}` : ""}`);
    });

    if (state.goals.length) {
      lines.push(``, `ACTIVE WEEKLY COMMITMENTS:`);
      state.goals.forEach((g) => {
        const facet = FACETS.find((f) => f.id === g.facetId) || FACETS[0];
        const hits = (g.checks || []).filter(Boolean).length;
        lines.push(`- [${facet.name} · ${CHANGE_MODES[g.mode]?.label || "Rebuild"}] ${g.title} (${hits}/${g.targetDays} days)`);
      });
    }

    if (state.debrief && (state.debrief.held || state.debrief.slip || state.debrief.next)) {
      lines.push(``, `WEEKLY DEBRIEF:`);
      if (state.debrief.held) lines.push(`- What held: ${state.debrief.held}`);
      if (state.debrief.slip) lines.push(`- Where I slipped: ${state.debrief.slip}`);
      if (state.debrief.next) lines.push(`- Next adjustment: ${state.debrief.next}`);
    }

    return lines.join("\n");
  }

  function renderCoachingBrief() {
    const out = document.getElementById("coaching-brief-output");
    if (out) out.value = generateCoachingBriefText();
  }

  const copyBriefBtn = document.getElementById("copy-brief-btn");
  if (copyBriefBtn) {
    copyBriefBtn.addEventListener("click", async () => {
      const text = generateCoachingBriefText();
      try {
        await navigator.clipboard.writeText(text);
        showToast("Coaching brief copied to clipboard.");
      } catch (_) {
        const out = document.getElementById("coaching-brief-output");
        if (out) {
          out.select();
          document.execCommand("copy");
          showToast("Coaching brief copied.");
        }
      }
    });
  }

  const sendBriefBtn = document.getElementById("send-brief-to-coaching-btn");
  if (sendBriefBtn) {
    sendBriefBtn.addEventListener("click", () => {
      const lowestName = computeSummary(state.currentScores).lowest.facet.name;
      try {
        sessionStorage.setItem("ctp_pending_coaching_brief", generateCoachingBriefText());
        sessionStorage.setItem("ctp_pending_primary_facet", lowestName);
      } catch (_) {
        // Fallback: still navigate to apply
      }
      window.location.href = "/#apply";
    });
  }

  /* JSON Backup & Restore */
  const exportJsonBtn = document.getElementById("export-json-btn");
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", () => {
      const payload = JSON.stringify(state, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `change-through-pain-compass-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("JSON backup downloaded.");
    });
  }

  const importJsonInput = document.getElementById("import-json-input");
  if (importJsonInput) {
    importJsonInput.addEventListener("change", () => {
      const file = importJsonInput.files && importJsonInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ""));
          if (!parsed || typeof parsed !== "object" || !parsed.currentScores) {
            throw new Error("Invalid backup file");
          }
          const base = defaultState();
          state = {
            ...base,
            ...parsed,
            currentScores: { ...base.currentScores, ...parsed.currentScores },
            currentNotes: { ...base.currentNotes, ...(parsed.currentNotes || {}) },
            debrief: { ...base.debrief, ...(parsed.debrief || {}) },
            goals: Array.isArray(parsed.goals) ? parsed.goals : [],
            audits: Array.isArray(parsed.audits) ? parsed.audits : []
          };
          persist();
          renderAll();
          showToast("Backup restored successfully.");
        } catch (_) {
          showToast("Could not read that file. Make sure it is a Life Compass JSON backup.");
        } finally {
          importJsonInput.value = "";
        }
      };
      reader.readAsText(file);
    });
  }

  const resetAllBtn = document.getElementById("reset-all-data-btn");
  if (resetAllBtn) {
    let armed = false;
    let armTimer = null;
    resetAllBtn.addEventListener("click", () => {
      if (!armed) {
        armed = true;
        resetAllBtn.textContent = "Tap Again to Confirm Erase";
        clearTimeout(armTimer);
        armTimer = setTimeout(() => {
          armed = false;
          resetAllBtn.textContent = "Erase Local Data";
        }, 4500);
        return;
      }
      armed = false;
      resetAllBtn.textContent = "Erase Local Data";
      state = defaultState();
      persist();
      renderAll();
      showToast("All local Compass data erased.");
    });
  }

  /* PWA Install Control inside App */
  const appInstallBtn = document.getElementById("app-install-btn");
  const appInstallText = document.getElementById("app-install-status-text");

  if (appInstallBtn && window.CTP_PWA) {
    let pwaState = { canPrompt: false, isStandalone: false, isIOS: false };

    window.CTP_PWA.onInstallStateChange((s) => {
      pwaState = s;
      if (s.isStandalone) {
        appInstallBtn.disabled = true;
        appInstallBtn.textContent = "Installed on This Device";
        if (appInstallText) {
          appInstallText.textContent = "Life Compass is installed as a standalone app and works offline.";
        }
      } else if (s.canPrompt) {
        appInstallBtn.disabled = false;
        appInstallBtn.textContent = "Install App on This Device";
      } else if (s.isIOS) {
        appInstallBtn.disabled = false;
        appInstallBtn.textContent = "Show iPhone / iPad Install Steps";
      } else {
        appInstallBtn.disabled = false;
        appInstallBtn.textContent = "Show Browser Install Steps";
      }
    });

    appInstallBtn.addEventListener("click", async () => {
      if (pwaState.canPrompt) {
        const res = await window.CTP_PWA.triggerInstall();
        if (res.outcome === "accepted") showToast("Life Compass installed.");
        return;
      }
      if (appInstallText) {
        if (pwaState.isIOS) {
          appInstallText.innerHTML =
            "<strong>iPhone / iPad Safari:</strong> Tap the <strong>Share</strong> icon at the bottom of Safari, then tap <strong>Add to Home Screen</strong>.";
        } else {
          appInstallText.innerHTML =
            "<strong>Chrome / Edge / Android:</strong> Tap the <strong>Install</strong> icon in the address bar or open your browser menu and choose <strong>Install app</strong> / <strong>Add to Home Screen</strong>.";
        }
      }
    });
  }

  /* Online / Offline Status */
  const offlineIndicator = document.getElementById("offline-indicator");
  function updateOnlineBadge() {
    if (!offlineIndicator) return;
    offlineIndicator.classList.toggle("is-visible", !navigator.onLine);
  }
  window.addEventListener("online", updateOnlineBadge);
  window.addEventListener("offline", updateOnlineBadge);
  updateOnlineBadge();

  /* Initial Render */
  function renderAll() {
    renderCompassChartAndMetrics();
    renderFacetAuditCards();
    renderGoalTemplates();
    renderGoalsPanel();
    renderHistoryPanel();
    renderCoachingBrief();
  }

  renderAll();

  const initialHash = (window.location.hash || "").replace("#", "");
  if (initialHash) {
    setActiveTab(initialHash);
  }
})();

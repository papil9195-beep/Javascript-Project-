(function (App) {
  const utils = App.utils;
  let toastTimer = null;

  function setTheme(theme) {
    document.body.dataset.theme = theme;
    const toggle = document.querySelector("#theme-toggle");
    const label = document.querySelector(".theme-toggle__label");
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(theme === "dark"));
    }
    if (label) {
      label.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    }
  }

  function highlightActiveNav(page) {
    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.nav === page);
    });
  }

  function setDrawerOpen(isOpen) {
    const drawer = document.querySelector("#app-drawer");
    const backdrop = document.querySelector("#drawer-backdrop");
    const toggle = document.querySelector("#menu-toggle");
    document.body.classList.toggle("is-drawer-open", isOpen);
    if (drawer) drawer.setAttribute("aria-hidden", String(!isOpen));
    if (toggle) toggle.setAttribute("aria-expanded", String(isOpen));
    if (backdrop) backdrop.hidden = !isOpen;
  }

  function autoResizeTextarea(element) {
    if (!element) return;
    element.style.height = "auto";
    element.style.height = Math.max(element.scrollHeight, 110) + "px";
  }

  function showToast(message) {
    const toast = document.querySelector("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function renderDraftSummary(state) {
    const container = document.querySelector("#draft-summary");
    if (!container) return;

    const decision = state.draft.decision;
    const title = decision.title || (state.draft.analysis && state.draft.analysis.title) || "No draft yet";
    const optionCount = utils.getNamedOptions(decision).length;
    const criteriaCount = utils.getNamedCriteria(decision).length;
    const source = state.draft.analysis && state.draft.analysis.source === "gemini" ? "Gemini 2.5 Flash" : "Local logic";

    container.innerHTML = [
      "<div>",
      '<p class="summary-strip__eyebrow">Current draft</p>',
      '<h2 class="summary-strip__title">' + utils.escapeHtml(title) + "</h2>",
      "</div>",
      '<div class="summary-strip__meta">',
      '<span class="status-chip">' + optionCount + ' options</span>',
      '<span class="status-chip">' + criteriaCount + ' factors</span>',
      '<span class="status-chip">' + utils.escapeHtml(source) + "</span>",
      "</div>",
    ].join("");
  }

  function renderConversation(conversation) {
    const thread = document.querySelector("#conversation-thread");
    if (!thread) return;

    if (!conversation.length) {
      thread.innerHTML = "";
      return;
    }

    thread.innerHTML = conversation.map((message) => {
      const isAssistant = message.role === "assistant";
      return [
        '<article class="message message--' + (isAssistant ? "assistant" : "user") + '">',
        isAssistant ? '<div class="message__avatar">AI</div>' : "",
        '<div class="message__bubble">',
        '<p class="message__meta">' + utils.escapeHtml(isAssistant ? "Assistant" : "You") + "</p>",
        '<p class="message__body">' + utils.escapeHtml(message.text) + "</p>",
        "</div>",
        !isAssistant ? '<div class="message__avatar">You</div>' : "",
        "</article>",
      ].join("");
    }).join("");

    thread.scrollTop = thread.scrollHeight;
  }

  function renderAssistantPage(state) {
    const stage = document.querySelector("#assistant-stage");
    const helperCopy = document.querySelector("#assistant-state-copy");
    const continueLink = document.querySelector("#continue-link");
    const prompt = document.querySelector("#decision-prompt");
    const analysis = state.draft.analysis;
    const hasConversation = state.draft.conversation.length > 0;
    const scoringReady = Boolean(analysis && !analysis.needsClarification && utils.getNamedOptions(state.draft.decision).length >= 2 && utils.getNamedCriteria(state.draft.decision).length >= 2);

    if (stage) {
      stage.classList.toggle("is-home", !hasConversation);
      stage.classList.toggle("is-active", hasConversation);
    }

    if (prompt) {
      if (state.draft.prompt && !prompt.value && !hasConversation) {
        prompt.value = state.draft.prompt;
      }
      autoResizeTextarea(prompt);
    }

    renderConversation(state.draft.conversation);




    if (helperCopy) {
      if (!analysis) {
        helperCopy.textContent = "Tell the assistant what is on your mind, and it will either ask for missing details or recommend the best option.";
      } else if (analysis.needsClarification) {
        helperCopy.textContent = "Answer the follow-up questions in the chat. Once the decision is clear enough, scoring will unlock automatically.";
      } else {
        helperCopy.textContent = "Recommendation ready. Continue to scoring if you want to compare the options numerically before you decide.";
      }
    }

    if (continueLink) {
      continueLink.href = utils.getPagePath("scoring");
      continueLink.classList.toggle("is-disabled", !scoringReady);
      continueLink.setAttribute("aria-disabled", String(!scoringReady));
    }
  }
  function renderScoringPage(state) {
    renderDraftSummary(state);

    const emptyState = document.querySelector("#scoring-empty");
    const content = document.querySelector("#scoring-content");
    const matrixShell = document.querySelector("#matrix-shell");
    const matrixMeta = document.querySelector("#matrix-meta");
    const status = document.querySelector("#form-status");
    const decision = state.draft.decision;
    const options = utils.getNamedOptions(decision);
    const criteria = utils.getNamedCriteria(decision);
    const scoringReady = Boolean(state.draft.analysis && !state.draft.analysis.needsClarification && options.length >= 2 && criteria.length >= 2);

    if (emptyState) emptyState.hidden = scoringReady;
    if (content) content.hidden = !scoringReady;
    if (!scoringReady || !matrixShell) return;

    const filledCount = options.reduce((total, option) => total + criteria.filter((criterion) => utils.getRating(decision, option.id, criterion.id) >= 1).length, 0);
    const totalCells = options.length * criteria.length;

    if (matrixMeta) {
      matrixMeta.textContent = filledCount + " of " + totalCells + " scores filled";
    }
    if (status) {
      status.textContent = filledCount === totalCells ? "Everything is ready to calculate." : "Complete every score before calculating.";
      status.dataset.tone = filledCount === totalCells ? "success" : "warning";
    }

    const head = criteria.map((criterion) => {
      const direction = criterion.type === "cost" ? "Lower is better" : "Higher is better";
      return [
        "<th>",
        '<div class="criterion-head">',
        "<strong>" + utils.escapeHtml(criterion.name) + "</strong>",
        "<span>Importance " + criterion.weight + " | " + direction + "</span>",
        "</div>",
        "</th>",
      ].join("");
    }).join("");

    const rows = options.map((option) => {
      const cells = criteria.map((criterion) => {
        const value = utils.getRating(decision, option.id, criterion.id) || "";
        return [
          "<td>",
          '<input class="score-input" type="number" min="1" max="10" step="1" ',
          'data-score-input="true" ',
          'data-option-id="' + utils.escapeHtml(option.id) + '" ',
          'data-criterion-id="' + utils.escapeHtml(criterion.id) + '" ',
          'value="' + utils.escapeHtml(String(value)) + '" />',
          "</td>",
        ].join("");
      }).join("");

      return [
        "<tr>",
        '<td class="matrix-row-label">',
        '<div class="matrix-option">',
        "<strong>" + utils.escapeHtml(option.name) + "</strong>",
        '<span>Score this option across every factor.</span>',
        "</div>",
        "</td>",
        cells,
        "</tr>",
      ].join("");
    }).join("");

    matrixShell.innerHTML = [
      '<div class="matrix-scroll">',
      '<table class="matrix-table">',
      "<thead><tr><th>Option</th>" + head + "</tr></thead>",
      "<tbody>" + rows + "</tbody>",
      "</table>",
      "</div>",
    ].join("");
  }

  function renderResultsPage(state) {
    renderDraftSummary(state);

    const emptyState = document.querySelector("#results-empty");
    const container = document.querySelector("#results-content");
    if (!container) return;

    if (!state.draft.results || state.draft.results.error) {
      if (emptyState) emptyState.hidden = false;
      container.innerHTML = "";
      return;
    }

    if (emptyState) emptyState.hidden = true;

    const results = state.draft.results;
    const maxScore = results.ranking[0] ? results.ranking[0].totalScore : 1;
    const rankingHtml = results.ranking.map((item, index) => {
      const width = maxScore ? Math.max((item.totalScore / maxScore) * 100, 8) : 0;
      return [
        '<article class="rank-card">',
        '<div class="rank-card__top">',
        "<h3>#" + (index + 1) + " " + utils.escapeHtml(item.optionName) + "</h3>",
        '<span class="score-badge"><strong>' + item.displayScore + "</strong></span>",
        "</div>",
        '<div class="progress-track"><div class="progress-bar" style="width:' + width.toFixed(1) + '%"></div></div>',
        "<p>" + utils.escapeHtml(item.optionName) + " finished with a weighted score of " + item.displayScore + ".</p>",
        "</article>",
      ].join("");
    }).join("");

    const insightsHtml = results.insights.map((insight) => {
      return [
        '<article class="insight-card">',
        '<span class="insight-kicker">' + utils.escapeHtml(insight.kicker) + "</span>",
        "<h3>" + utils.escapeHtml(insight.title) + "</h3>",
        "<p>" + utils.escapeHtml(insight.text) + "</p>",
        "</article>",
      ].join("");
    }).join("");

    container.innerHTML = [
      '<section class="winner-card">',
      '<div class="result-hero">',
      "<div>",
      '<p class="panel__eyebrow">Winning option</p>',
      "<h2>" + utils.escapeHtml(results.winner.optionName) + "</h2>",
      '<p class="result-copy">' + utils.escapeHtml(results.explanation) + "</p>",
      "</div>",
      '<div class="score-stack">',
      '<span class="score-badge"><strong>' + results.winner.displayScore + '</strong></span>',
      '<span class="confidence-badge" data-level="' + results.confidence + '">' + utils.escapeHtml(results.confidenceLabel) + "</span>",
      "</div>",
      "</div>",
      "</section>",
      '<section class="results-layout">',
      '<div class="rank-list">' + rankingHtml + "</div>",
      '<div class="insights-grid">' + insightsHtml + "</div>",
      "</section>",
    ].join("");
  }

  function renderHistoryPage(state) {
    const list = document.querySelector("#history-list");
    if (!list) return;

    if (!state.history.length) {
      list.innerHTML = [
        '<div class="empty-state">',
        '<h3>No history yet</h3>',
        '<p>Run a decision through scoring first. Once you calculate a result, it will appear here automatically.</p>',
        '<a class="button button--primary" href="' + utils.getPagePath("assistant") + '">Go to assistant</a>',
        "</div>",
      ].join("");
      return;
    }

    list.innerHTML = state.history.map((entry, index) => {
      const winner = entry.results && entry.results.winner ? entry.results.winner.optionName : "No winner saved";
      const score = entry.results && entry.results.winner ? entry.results.winner.displayScore : "-";
      return [
        '<article class="history-card">',
        '<div class="history-card__meta">',
        '<span class="history-pill">' + utils.escapeHtml(utils.formatTimestamp(entry.timestamp)) + "</span>",
        '<span class="history-pill">Winner: ' + utils.escapeHtml(winner) + "</span>",
        '<span class="history-pill">Score: ' + utils.escapeHtml(score) + "</span>",
        "</div>",
        "<h3>" + utils.escapeHtml(entry.title || "Untitled decision") + "</h3>",
        '<p class="history-card__prompt">' + utils.escapeHtml(utils.shortenText(entry.prompt || "", 180)) + "</p>",
        '<div class="history-card__actions">',
        '<button class="button button--secondary" data-history-action="open-scoring" data-history-index="' + index + '">Reopen in scoring</button>',
        '<button class="button button--primary" data-history-action="open-results" data-history-index="' + index + '">Open results</button>',
        '<button class="button button--ghost" data-history-action="delete" data-history-index="' + index + '">Delete</button>',
        "</div>",
        "</article>",
      ].join("");
    }).join("");
  }

  App.ui = {
    setTheme: setTheme,
    highlightActiveNav: highlightActiveNav,
    setDrawerOpen: setDrawerOpen,
    autoResizeTextarea: autoResizeTextarea,
    showToast: showToast,
    renderDraftSummary: renderDraftSummary,
    renderAssistantPage: renderAssistantPage,
    renderScoringPage: renderScoringPage,
    renderResultsPage: renderResultsPage,
    renderHistoryPage: renderHistoryPage,
  };
})(window.DecisionApp = window.DecisionApp || {});



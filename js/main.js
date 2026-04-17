(function (App) {
  const utils = App.utils;
  const storage = App.storage;
  const ui = App.ui;
  const api = App.api;

  const state = {
    page: (document.body && document.body.dataset.page) || "assistant",
    theme: "dark",
    history: [],
    draft: utils.createEmptyDraft(),
    promptIndex: 0,
    busy: false,
  };

  function init() {
    state.theme = storage.loadTheme();
    state.history = storage.loadHistory();
    state.draft = storage.loadDraft();

    ui.setTheme(state.theme);
    ui.highlightActiveNav(state.page);
    bindGlobalEvents();
    renderCurrentPage();
  }

  function bindGlobalEvents() {
    document.querySelector("#theme-toggle")?.addEventListener("click", toggleTheme);
    document.querySelector("#reset-btn-drawer")?.addEventListener("click", resetDraft);
    
    const menuToggle = document.querySelector("#menu-toggle");
    if (menuToggle) {
      menuToggle.addEventListener("click", function(event) {
        event.preventDefault();
        event.stopPropagation();
        const isOpen = document.body.classList.contains("is-drawer-open");
        ui.setDrawerOpen(!isOpen);
      });
    }
    
    document.querySelectorAll("[data-drawer-close]").forEach((element) => {
      element.addEventListener("click", () => ui.setDrawerOpen(false));
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        ui.setDrawerOpen(false);
      }
    });

    const sampleButton = document.querySelector("#sample-prompt-btn-drawer");
    if (sampleButton) {
      sampleButton.addEventListener("click", useNextSamplePrompt);
    }

    const promptForm = document.querySelector("#prompt-form");
    const promptInput = document.querySelector("#decision-prompt");
    if (promptForm && promptInput) {
      promptForm.addEventListener("submit", handlePromptSubmit);
      promptInput.addEventListener("input", () => ui.autoResizeTextarea(promptInput));
      promptInput.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
          event.preventDefault();
          handlePromptSubmit(event);
        }
      });
    }

    const matrixShell = document.querySelector("#matrix-shell");
    if (matrixShell) {
      matrixShell.addEventListener("input", handleScoreInput);
    }

    document.querySelector("#calculate-btn")?.addEventListener("click", calculateResults);
    document.querySelector("#clear-history-btn")?.addEventListener("click", clearHistory);
    document.querySelector("#history-list")?.addEventListener("click", handleHistoryClick);
  }

  function renderCurrentPage() {
    if (state.page === "assistant") {
      ui.renderAssistantPage(state);
      return;
    }
    if (state.page === "scoring") {
      ui.renderScoringPage(state);
      return;
    }
    if (state.page === "results") {
      ui.renderResultsPage(state);
      return;
    }
    if (state.page === "history") {
      ui.renderHistoryPage(state);
    }
  }

  function saveDraft() {
    state.draft = storage.saveDraft(state.draft);
  }

  function saveHistory() {
    storage.saveHistory(state.history);
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    storage.saveTheme(state.theme);
    ui.setTheme(state.theme);
  }

  function resetDraft() {
    if (!window.confirm("Reset the current decision draft?")) {
      return;
    }

    state.draft = utils.createEmptyDraft();
    saveDraft();
    ui.showToast("Current draft reset.");

    if (state.page !== "assistant") {
      window.location.href = utils.getPagePath("assistant");
      return;
    }

    const promptInput = document.querySelector("#decision-prompt");
    if (promptInput) {
      promptInput.value = "";
      ui.autoResizeTextarea(promptInput);
    }
    renderCurrentPage();
  }

  function useNextSamplePrompt() {
    const promptInput = document.querySelector("#decision-prompt");
    if (!promptInput) return;

    const sample = utils.SAMPLE_PROMPTS[state.promptIndex % utils.SAMPLE_PROMPTS.length];
    state.promptIndex += 1;
    state.draft.activeSample = sample.id;
    promptInput.value = sample.text;
    ui.autoResizeTextarea(promptInput);
    promptInput.focus();
    ui.showToast("Loaded sample: " + sample.label + ".");
  }

  function setBusyState(isBusy) {
    state.busy = isBusy;
    const analyzeButton = document.querySelector("#analyze-btn");
    if (analyzeButton) {
      analyzeButton.disabled = isBusy;
      analyzeButton.textContent = isBusy ? "Thinking..." : "Analyze decision";
    }
  }

  function appendConversationMessage(role, text) {
    state.draft.conversation.push({
      id: utils.createId("message"),
      role: role,
      label: role === "assistant" ? "Assistant" : "You",
      text: text,
    });
  }

  async function handlePromptSubmit(event) {
    event.preventDefault();
    if (state.busy) return;

    const promptInput = document.querySelector("#decision-prompt");
    if (!promptInput) return;

    const text = utils.normalizeWhitespace(promptInput.value);
    if (!text) {
      ui.showToast("Describe the decision first.");
      return;
    }

    appendConversationMessage("user", text);
    state.draft.prompt = text;
    promptInput.value = "";
    ui.autoResizeTextarea(promptInput);
    saveDraft();
    renderCurrentPage();
    setBusyState(true);

    const combinedText = utils.buildConversationText(state.draft.conversation);
    let analysis;

    try {
      if (api.hasUsableGeminiKey()) {
        analysis = await api.analyzeWithGemini(combinedText);
      } else {
        analysis = utils.analyzeDecisionText(combinedText);
      }
    } catch (error) {
      analysis = utils.analyzeDecisionText(combinedText);
      ui.showToast("Gemini fallback used: " + error.message);
    }

    state.draft.analysis = analysis;
    state.draft.prompt = combinedText;
    state.draft.decision = utils.buildDecisionFromAnalysis(analysis, state.draft.decision);
    state.draft.results = null;
    appendConversationMessage("assistant", analysis.chatReply);
    saveDraft();
    setBusyState(false);
    renderCurrentPage();
  }

  function handleScoreInput(event) {
    const input = event.target.closest("[data-score-input]");
    if (!input) return;

    const optionId = input.dataset.optionId;
    const criterionId = input.dataset.criterionId;
    const value = input.value === "" ? 0 : utils.clamp(Number(input.value) || 0, 1, 10);

    if (!state.draft.decision.ratings[optionId]) {
      state.draft.decision.ratings[optionId] = {};
    }

    state.draft.decision.ratings[optionId][criterionId] = value;
    if (value) {
      input.value = String(value);
    }

    saveDraft();
    refreshScoringStatus();
  }

  function refreshScoringStatus() {
    const validation = utils.validateDecisionForScoring(state.draft.decision);
    const options = utils.getNamedOptions(state.draft.decision);
    const criteria = utils.getNamedCriteria(state.draft.decision);
    const filledCount = options.reduce((total, option) => total + criteria.filter((criterion) => utils.getRating(state.draft.decision, option.id, criterion.id) >= 1).length, 0);
    const totalCells = options.length * criteria.length;
    const meta = document.querySelector("#matrix-meta");

    if (meta) {
      meta.textContent = filledCount + " of " + totalCells + " scores filled";
    }

    updateStatusLine(validation.message, validation.ok ? "success" : "warning");
  }

  function updateStatusLine(message, tone) {
    const status = document.querySelector("#form-status");
    if (!status) return;
    status.textContent = message;
    status.dataset.tone = tone || "warning";
  }

  function calculateResults() {
    const validation = utils.validateDecisionForScoring(state.draft.decision);
    if (!validation.ok) {
      updateStatusLine(validation.message, "danger");
      ui.showToast(validation.message);
      return;
    }

    const results = utils.calculateDecisionResults(state.draft.decision);
    if (results.error) {
      updateStatusLine(results.error, "danger");
      ui.showToast(results.error);
      return;
    }

    state.draft.results = results;
    saveDraft();
    state.history = storage.pushHistoryEntry(state.history, state.draft);
    saveHistory();
    window.location.href = utils.getPagePath("results");
  }

  function restoreHistoryEntry(index, targetPage) {
    const entry = state.history[index];
    if (!entry) return;

    state.draft = utils.ensureDraftShape({
      prompt: entry.prompt,
      activeSample: "",
      conversation: entry.prompt
        ? [
            { id: utils.createId("message"), role: "user", label: "You", text: entry.prompt },
            { id: utils.createId("message"), role: "assistant", label: "Assistant", text: (entry.analysis && entry.analysis.chatReply) || "Saved decision restored." },
          ]
        : [],
      analysis: entry.analysis,
      decision: entry.decision,
      results: entry.results,
      updatedAt: entry.timestamp,
    });

    saveDraft();
    window.location.href = utils.getPagePath(targetPage);
  }

  function handleHistoryClick(event) {
    const trigger = event.target.closest("[data-history-action]");
    if (!trigger) return;

    const index = Number(trigger.dataset.historyIndex);
    const action = trigger.dataset.historyAction;

    if (action === "open-scoring") {
      restoreHistoryEntry(index, "scoring");
      return;
    }

    if (action === "open-results") {
      restoreHistoryEntry(index, "results");
      return;
    }

    if (action === "delete") {
      state.history.splice(index, 1);
      saveHistory();
      renderCurrentPage();
      ui.showToast("Saved decision deleted.");
    }
  }

  function clearHistory() {
    if (!state.history.length) {
      ui.showToast("History is already empty.");
      return;
    }

    if (!window.confirm("Clear all saved decision history?")) {
      return;
    }

    state.history = [];
    storage.clearHistory();
    renderCurrentPage();
    ui.showToast("History cleared.");
  }

  document.addEventListener("DOMContentLoaded", init);
  App.state = state;
})(window.DecisionApp = window.DecisionApp || {});


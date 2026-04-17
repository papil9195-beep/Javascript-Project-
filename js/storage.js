(function (App) {
  const utils = App.utils;

  function loadJSON(key, fallbackValue) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallbackValue;
    } catch (error) {
      return fallbackValue;
    }
  }

  function saveJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function loadTheme() {
    const savedTheme = localStorage.getItem(utils.STORAGE_KEYS.theme);
    return savedTheme === "dark" || savedTheme === "light" ? savedTheme : "dark";
  }

  function saveTheme(theme) {
    localStorage.setItem(utils.STORAGE_KEYS.theme, theme);
  }

  function loadDraft() {
    return utils.ensureDraftShape(loadJSON(utils.STORAGE_KEYS.draft, utils.createEmptyDraft()));
  }

  function saveDraft(draft) {
    const nextDraft = utils.cloneData(draft);
    nextDraft.updatedAt = new Date().toISOString();
    saveJSON(utils.STORAGE_KEYS.draft, nextDraft);
    return nextDraft;
  }

  function clearDraft() {
    localStorage.removeItem(utils.STORAGE_KEYS.draft);
  }

  function loadHistory() {
    const history = loadJSON(utils.STORAGE_KEYS.history, []);
    return Array.isArray(history) ? history : [];
  }

  function saveHistory(history) {
    saveJSON(utils.STORAGE_KEYS.history, history || []);
  }

  function clearHistory() {
    localStorage.removeItem(utils.STORAGE_KEYS.history);
  }

  function createHistorySnapshot(draft) {
    return {
      id: utils.createId("history"),
      timestamp: new Date().toISOString(),
      prompt: draft.prompt,
      analysis: utils.cloneData(draft.analysis),
      decision: utils.cloneData(draft.decision),
      results: utils.cloneData(draft.results),
      title: draft.decision.title || (draft.analysis && draft.analysis.title) || "Untitled decision",
    };
  }

  function pushHistoryEntry(history, draft) {
    const nextHistory = Array.isArray(history) ? history.slice() : [];
    nextHistory.unshift(createHistorySnapshot(draft));
    return nextHistory.slice(0, 20);
  }

  App.storage = {
    loadTheme: loadTheme,
    saveTheme: saveTheme,
    loadDraft: loadDraft,
    saveDraft: saveDraft,
    clearDraft: clearDraft,
    loadHistory: loadHistory,
    saveHistory: saveHistory,
    clearHistory: clearHistory,
    pushHistoryEntry: pushHistoryEntry,
  };
})(window.DecisionApp = window.DecisionApp || {});

(function (App) {
  const STORAGE_KEYS = {
    theme: "decision-stimulator-theme",
    history: "decision-stimulator-history",
    draft: "decision-stimulator-draft",
  };

  const SAMPLE_PROMPTS = [
    {
      id: "habit",
      label: "Habit focus",
      text: "I am trying to decide whether I should focus on coding practice, reading more, or sleeping earlier. I want something that helps my future, does not increase stress too much, and is realistic to stay consistent with.",
    },
    {
      id: "relationship",
      label: "Relationship",
      text: "I am trying to choose between staying single, continuing with this person, or focusing on myself for now. What matters to me is peace of mind, trust, emotional maturity, and long-term value.",
    },
    {
      id: "career",
      label: "Career path",
      text: "I want to choose between web design, content creation, and learning UI/UX. I need something with growth and income potential, but I also care about time required and enjoyment.",
    },
    {
      id: "business",
      label: "Business direction",
      text: "I am deciding between web design, mini importation, and content creation. I care about profit, startup cost, risk, and long-term growth.",
    },
  ];

  const DECISION_TYPES = {
    personal: {
      keywords: ["myself", "life", "future", "priority", "personal", "peace", "focus"],
      title: "Which option should I choose right now?",
      criteria: [
        { name: "Peace of mind", type: "benefit", weight: 5 },
        { name: "Long-term value", type: "benefit", weight: 5 },
        { name: "Stress", type: "cost", weight: 4 },
        { name: "Cost", type: "cost", weight: 3 },
        { name: "Growth potential", type: "benefit", weight: 4 },
      ],
      fallbackOptions: ["Option A", "Option B", "Option C"],
    },
    relationship: {
      keywords: ["relationship", "single", "dating", "person", "partner", "trust", "love", "talking stage", "emotional maturity"],
      title: "Which relationship path should I choose?",
      criteria: [
        { name: "Trust", type: "benefit", weight: 5 },
        { name: "Peace of mind", type: "benefit", weight: 5 },
        { name: "Emotional maturity", type: "benefit", weight: 4 },
        { name: "Stress", type: "cost", weight: 4 },
        { name: "Long-term potential", type: "benefit", weight: 4 },
      ],
      fallbackOptions: ["Stay single", "Keep talking to this person", "Focus on myself"],
    },
    habit: {
      keywords: ["habit", "routine", "gym", "sleep", "reading", "discipline", "coding", "practice", "consistent", "stress"],
      title: "Which habit should I focus on?",
      criteria: [
        { name: "Long-term value", type: "benefit", weight: 5 },
        { name: "Difficulty", type: "cost", weight: 3 },
        { name: "Cost", type: "cost", weight: 2 },
        { name: "Daily impact", type: "benefit", weight: 4 },
        { name: "Consistency", type: "benefit", weight: 4 },
      ],
      fallbackOptions: ["Coding practice", "Reading", "Sleeping earlier"],
    },
    study: {
      keywords: ["study", "career", "learn", "skill", "course", "job", "portfolio", "design", "ui", "ux", "content creation"],
      title: "Which study or career path should I choose?",
      criteria: [
        { name: "Growth potential", type: "benefit", weight: 5 },
        { name: "Income potential", type: "benefit", weight: 4 },
        { name: "Time required", type: "cost", weight: 3 },
        { name: "Career value", type: "benefit", weight: 4 },
        { name: "Enjoyment", type: "benefit", weight: 4 },
      ],
      fallbackOptions: ["Web design", "Content creation", "Learning UI/UX"],
    },
    money: {
      keywords: ["money", "save", "saving", "spend", "buy", "budget", "finance", "purchase", "loan", "investment"],
      title: "Which money move makes the most sense?",
      criteria: [
        { name: "Cost", type: "cost", weight: 4 },
        { name: "Risk", type: "cost", weight: 4 },
        { name: "Long-term benefit", type: "benefit", weight: 5 },
        { name: "Stability", type: "benefit", weight: 4 },
        { name: "Urgency", type: "benefit", weight: 3 },
      ],
      fallbackOptions: ["Save the money", "Invest it", "Spend it now"],
    },
    business: {
      keywords: ["business", "profit", "startup", "customer", "side hustle", "brand", "mini importation", "sales", "scalability"],
      title: "Which business option should I prioritize?",
      criteria: [
        { name: "Profit", type: "benefit", weight: 5 },
        { name: "Cost", type: "cost", weight: 4 },
        { name: "Risk", type: "cost", weight: 4 },
        { name: "Scalability", type: "benefit", weight: 4 },
        { name: "Time required", type: "cost", weight: 3 },
      ],
      fallbackOptions: ["Web design", "Mini importation", "Content creation"],
    },
    lifestyle: {
      keywords: ["lifestyle", "move", "city", "travel", "routine", "balance", "health", "freedom", "environment"],
      title: "Which lifestyle option fits me best?",
      criteria: [
        { name: "Health impact", type: "benefit", weight: 4 },
        { name: "Freedom", type: "benefit", weight: 4 },
        { name: "Cost", type: "cost", weight: 3 },
        { name: "Stress", type: "cost", weight: 4 },
        { name: "Long-term fit", type: "benefit", weight: 5 },
      ],
      fallbackOptions: ["Keep my current routine", "Make a moderate change", "Make a bigger shift"],
    },
  };

  const CRITERIA_LIBRARY = [
    { name: "Trust", aliases: ["trust", "honesty", "reliable", "reliability"], type: "benefit" },
    { name: "Peace of mind", aliases: ["peace of mind", "calm", "inner peace", "peace"], type: "benefit" },
    { name: "Emotional maturity", aliases: ["emotional maturity", "maturity"], type: "benefit" },
    { name: "Long-term value", aliases: ["long-term value", "future", "helps my future", "future value"], type: "benefit" },
    { name: "Long-term benefit", aliases: ["long-term benefit", "lasting benefit"], type: "benefit" },
    { name: "Long-term potential", aliases: ["long-term potential", "future potential"], type: "benefit" },
    { name: "Growth potential", aliases: ["growth", "growth potential", "long-term growth", "upside", "development"], type: "benefit" },
    { name: "Income potential", aliases: ["income potential", "earning potential", "income"], type: "benefit" },
    { name: "Career value", aliases: ["career value", "market value", "career benefit"], type: "benefit" },
    { name: "Enjoyment", aliases: ["enjoyment", "interesting", "interest", "fun", "passion"], type: "benefit" },
    { name: "Consistency", aliases: ["consistency", "consistent", "stay consistent", "sustainable", "realistic"], type: "benefit" },
    { name: "Daily impact", aliases: ["daily impact", "daily life", "day to day"], type: "benefit" },
    { name: "Health impact", aliases: ["health", "healthy", "energy", "wellbeing", "well-being"], type: "benefit" },
    { name: "Freedom", aliases: ["freedom", "flexibility", "independence"], type: "benefit" },
    { name: "Stability", aliases: ["stability", "stable", "security"], type: "benefit" },
    { name: "Profit", aliases: ["profit", "profitable", "return"], type: "benefit" },
    { name: "Scalability", aliases: ["scalability", "scale"], type: "benefit" },
    { name: "Urgency", aliases: ["urgency", "urgent", "important now"], type: "benefit" },
    { name: "Stress", aliases: ["stress", "pressure", "too much stress"], type: "cost" },
    { name: "Difficulty", aliases: ["difficulty", "difficult", "hard", "challenging"], type: "cost" },
    { name: "Cost", aliases: ["cost", "startup cost", "price", "expensive", "cheap", "budget"], type: "cost" },
    { name: "Risk", aliases: ["risk", "risky", "uncertainty", "unsafe"], type: "cost" },
    { name: "Time required", aliases: ["time required", "takes time", "time", "time commitment"], type: "cost" },
  ];

  const NEGATIVE_SIGNAL_WORDS = ["stress", "risk", "cost", "pressure", "difficulty", "hard", "time", "expensive", "worry"];

  const DEFAULT_OPTION_PROFILE = {
    growth: 6,
    income: 6,
    time: 5,
    enjoyment: 6,
    cost: 4,
    stress: 5,
    difficulty: 5,
    career: 6,
    longTerm: 6,
    consistency: 6,
    health: 6,
    freedom: 6,
    trust: 6,
    peace: 6,
    maturity: 6,
    stability: 6,
    profit: 6,
    risk: 5,
    scalability: 6,
    dailyImpact: 6,
    urgency: 5,
  };

  const OPTION_PROFILE_LIBRARY = [
    { keywords: ["web design", "website design", "web designer"], values: { growth: 8, income: 8, time: 6, enjoyment: 7, cost: 3, stress: 5, difficulty: 6, career: 8, longTerm: 8, consistency: 7, profit: 7, scalability: 7, dailyImpact: 7 } },
    { keywords: ["content creation", "content creator", "youtube", "tiktok", "instagram"], values: { growth: 7, income: 6, time: 7, enjoyment: 8, cost: 4, stress: 6, difficulty: 5, career: 6, longTerm: 7, consistency: 5, profit: 6, scalability: 8, dailyImpact: 6, freedom: 7 } },
    { keywords: ["ui/ux", "ui ux", "ux design", "ui design"], values: { growth: 8, income: 7, time: 7, enjoyment: 7, cost: 3, stress: 5, difficulty: 7, career: 9, longTerm: 8, consistency: 6, profit: 7, scalability: 7, dailyImpact: 7 } },
    { keywords: ["coding", "coding practice", "programming", "software development"], values: { growth: 9, income: 8, time: 7, enjoyment: 7, cost: 2, stress: 6, difficulty: 7, career: 9, longTerm: 9, consistency: 6, profit: 7, scalability: 8, dailyImpact: 7 } },
    { keywords: ["reading"], values: { growth: 6, income: 3, time: 3, enjoyment: 7, cost: 1, stress: 2, difficulty: 2, career: 5, longTerm: 7, consistency: 8, health: 6, dailyImpact: 6 } },
    { keywords: ["sleep", "sleeping", "better sleep", "rest"], values: { growth: 7, income: 2, time: 2, enjoyment: 8, cost: 1, stress: 1, difficulty: 3, career: 4, longTerm: 8, consistency: 8, health: 10, dailyImpact: 9 } },
    { keywords: ["gym", "exercise", "work out", "working out"], values: { growth: 7, income: 2, time: 5, enjoyment: 6, cost: 4, stress: 3, difficulty: 6, career: 4, longTerm: 9, consistency: 6, health: 9, dailyImpact: 8 } },
    { keywords: ["stay single"], values: { trust: 8, peace: 8, maturity: 7, stress: 2, longTerm: 7, freedom: 8, stability: 7 } },
    { keywords: ["focus on myself", "focus on me", "focus on self"], values: { trust: 8, peace: 9, maturity: 8, stress: 2, longTerm: 8, freedom: 8, stability: 8, consistency: 7 } },
    { keywords: ["keep talking", "continue with this person", "continue with this relationship"], values: { trust: 6, peace: 5, maturity: 6, stress: 6, longTerm: 7, freedom: 4, stability: 5 } },
    { keywords: ["save the money", "save money"], values: { cost: 2, risk: 2, longTerm: 7, stability: 8, urgency: 4 } },
    { keywords: ["invest"], values: { cost: 5, risk: 6, longTerm: 9, stability: 6, urgency: 5, profit: 8 } },
  ];

  function createId(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now();
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function normalizeWhitespace(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function sentenceCase(value) {
    const trimmed = String(value || "").trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "";
  }

  function formatList(items) {
    const filtered = (items || []).filter(Boolean);
    if (!filtered.length) return "";
    if (filtered.length === 1) return filtered[0];
    if (filtered.length === 2) return filtered[0] + " and " + filtered[1];
    return filtered.slice(0, -1).join(", ") + ", and " + filtered[filtered.length - 1];
  }

  function uniqueList(items) {
    return [...new Set((items || []).map((item) => String(item).trim()).filter(Boolean))];
  }

  function uniqueBy(items, getKey) {
    const seen = new Set();
    return (items || []).filter((item) => {
      const key = getKey(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cloneData(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function shortenText(text, maxLength) {
    const value = String(text || "");
    return value.length > maxLength ? value.slice(0, maxLength - 3) + "..." : value;
  }

  function getWordCount(text) {
    return normalizeWhitespace(text).split(" ").filter(Boolean).length;
  }

  function getPagePath(pageName) {
    const root = (typeof document !== "undefined" && document.body && document.body.dataset.root) || ".";
    if (root === ".") {
      return pageName === "assistant" ? "./index.html" : "./pages/" + pageName + ".html";
    }
    return pageName === "assistant" ? "../index.html" : "./" + pageName + ".html";
  }

  function createEmptyDraft() {
    return {
      prompt: "",
      activeSample: "",
      conversation: [],
      analysis: null,
      decision: {
        title: "",
        type: "personal",
        options: [],
        criteria: [],
        ratings: {},
      },
      results: null,
      updatedAt: null,
    };
  }

  function normalizeOption(option) {
    if (!option) return null;
    return {
      id: option.id || createId("option"),
      name: sentenceCase(option.name || option.label || option),
    };
  }

  function normalizeCriterion(criterion) {
    if (!criterion) return null;
    return {
      id: criterion.id || createId("criterion"),
      name: sentenceCase(criterion.name || criterion.label || ""),
      weight: clamp(Number(criterion.weight) || 3, 1, 5),
      type: criterion.type === "cost" ? "cost" : "benefit",
    };
  }

  function normalizeMessage(message) {
    if (!message || (message.role !== "user" && message.role !== "assistant")) return null;
    return {
      id: message.id || createId("message"),
      role: message.role,
      label: message.label || (message.role === "assistant" ? "Assistant" : "You"),
      text: String(message.text || ""),
    };
  }
  function hydrateLegacyConversation(prompt, analysis) {
    const conversation = [];
    if (prompt) {
      conversation.push({ id: createId("message"), role: "user", label: "You", text: prompt });
    }
    if (analysis && analysis.chatReply) {
      conversation.push({ id: createId("message"), role: "assistant", label: "Assistant", text: analysis.chatReply });
    }
    return conversation;
  }

  function ensureDraftShape(input) {
    const source = input || createEmptyDraft();
    const draft = {
      prompt: typeof source.prompt === "string" ? source.prompt : "",
      activeSample: typeof source.activeSample === "string" ? source.activeSample : "",
      conversation: Array.isArray(source.conversation) ? source.conversation.map(normalizeMessage).filter(Boolean) : [],
      analysis: source.analysis || null,
      decision: {
        title: source.decision && source.decision.title ? source.decision.title : "",
        type: source.decision && DECISION_TYPES[source.decision.type] ? source.decision.type : "personal",
        options: source.decision && Array.isArray(source.decision.options) ? source.decision.options.map(normalizeOption).filter(Boolean) : [],
        criteria: source.decision && Array.isArray(source.decision.criteria) ? source.decision.criteria.map(normalizeCriterion).filter(Boolean) : [],
        ratings: source.decision && source.decision.ratings && typeof source.decision.ratings === "object" ? source.decision.ratings : {},
      },
      results: source.results || null,
      updatedAt: source.updatedAt || null,
    };

    if (!draft.conversation.length) {
      draft.conversation = hydrateLegacyConversation(draft.prompt, draft.analysis);
    }

    return draft;
  }

  function normalizeConfidence(value) {
    return value === "high" || value === "medium" || value === "low" ? value : "medium";
  }

  function normalizeRecommendedOption(option, options) {
    if (!option) return "";
    const normalized = String(option).trim().toLowerCase();
    const match = (options || []).find((item) => {
      const candidate = String(item).toLowerCase();
      return candidate === normalized || candidate.includes(normalized) || normalized.includes(candidate);
    });
    return match || sentenceCase(option);
  }

  function detectDecisionType(text) {
    const lower = normalizeWhitespace(text).toLowerCase();
    const scores = {};

    Object.keys(DECISION_TYPES).forEach((key) => {
      scores[key] = DECISION_TYPES[key].keywords.reduce((total, keyword) => total + (lower.includes(keyword) ? keyword.split(" ").length : 0), 0);
    });

    const sorted = Object.entries(scores).sort((left, right) => right[1] - left[1]);
    return sorted[0] && sorted[0][1] > 0 ? sorted[0][0] : "personal";
  }

  function cutOffAtSignal(segment) {
    const signals = [/\bi want\b/i, /\bi need\b/i, /\bi care about\b/i, /\bwhat matters\b/i, /\bi worry\b/i, /\bbut\b/i, /\bso that\b/i];
    let shortest = segment.length;
    signals.forEach((signal) => {
      const match = signal.exec(segment);
      if (match && typeof match.index === "number") {
        shortest = Math.min(shortest, match.index);
      }
    });
    return segment.slice(0, shortest).trim();
  }

  function splitOptionSegment(segment) {
    return cutOffAtSignal(segment)
      .replace(/\bversus\b|\bvs\.?\b/gi, ",")
      .replace(/\bor\b/gi, ",")
      .replace(/\band\b/gi, ",")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 1);
  }

  function cleanOptionText(option) {
    return sentenceCase(
      String(option || "")
        .replace(/^(?:to|focus on|between|whether|should|keep|be|go with)\s+/i, "")
        .replace(/[."']/g, "")
        .replace(/\s+/g, " ")
        .trim()
    );
  }

  function extractOptions(text, type) {
    const normalized = normalizeWhitespace(text);
    const candidates = [];
    const patterns = [
      /\bbetween\s+([^.!?\n]+)/gi,
      /\bchoose between\s+([^.!?\n]+)/gi,
      /\bchoosing between\s+([^.!?\n]+)/gi,
      /\bdeciding between\s+([^.!?\n]+)/gi,
      /\btrying to decide whether(?:\s+i should)?\s+([^.!?\n]+)/gi,
      /\bwhether(?:\s+i should)?\s+([^.!?\n]+)/gi,
      /\bfocus on\s+([^.!?\n]+)/gi,
    ];

    patterns.forEach((pattern) => {
      let match;
      while ((match = pattern.exec(normalized))) {
        candidates.push(match[1]);
      }
    });

    if (!candidates.length) {
      const firstSentence = normalized.split(/[.!?]/)[0];
      if (firstSentence && /,|\bor\b|\band\b/i.test(firstSentence)) {
        candidates.push(firstSentence);
      }
    }

    const options = candidates.flatMap(splitOptionSegment).map(cleanOptionText).filter(Boolean);
    if (options.length >= 2) {
      return uniqueList(options).slice(0, 6);
    }

    return DECISION_TYPES[type].fallbackOptions.slice();
  }

  function splitPhraseList(segment) {
    return String(segment || "")
      .replace(/\bor\b/gi, ",")
      .replace(/\band\b/gi, ",")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function inferCriterionType(label) {
    const lower = String(label || "").toLowerCase();
    return NEGATIVE_SIGNAL_WORDS.some((word) => lower.includes(word)) ? "cost" : "benefit";
  }

  function mapPhraseToCriterion(phrase) {
    const lower = String(phrase || "").toLowerCase();
    const found = CRITERIA_LIBRARY.find((criterion) => criterion.aliases.some((alias) => lower.includes(alias)));
    if (found) {
      return { name: found.name, type: found.type };
    }
    if (lower.length > 2 && lower.length <= 40) {
      return { name: sentenceCase(phrase), type: inferCriterionType(phrase) };
    }
    return null;
  }

  function getDefaultWeight(name, type) {
    const match = DECISION_TYPES[type].criteria.find((criterion) => criterion.name === name);
    return match ? match.weight : 3;
  }

  function extractCriteria(text, type) {
    const lower = normalizeWhitespace(text).toLowerCase();
    const matches = [];
    const values = [];
    const risks = [];
    const desiredOutcomes = [];
    const weightsByName = {};

    CRITERIA_LIBRARY.forEach((criterion) => {
      if (criterion.aliases.some((alias) => lower.includes(alias))) {
        matches.push({ name: criterion.name, type: criterion.type, weight: 4 });
        weightsByName[criterion.name] = Math.max(weightsByName[criterion.name] || 3, 4);
      }
    });

    const phraseGroups = [
      { regex: /\b(?:i care about|what matters to me is|what matters most is|what matters is)\s+([^.!?\n]+)/gi, destination: values, weight: 5 },
      { regex: /\b(?:i want|i need|i am looking for|i'm looking for)\s+([^.!?\n]+)/gi, destination: desiredOutcomes, weight: 4 },
      { regex: /\b(?:i do not want|i don't want|i am worried about|i'm worried about|i worry about)\s+([^.!?\n]+)/gi, destination: risks, weight: 5 },
    ];

    phraseGroups.forEach((group) => {
      let match;
      while ((match = group.regex.exec(text))) {
        splitPhraseList(match[1]).forEach((phrase) => {
          const cleaned = sentenceCase(phrase);
          if (!cleaned) return;
          group.destination.push(cleaned);
          const mapped = mapPhraseToCriterion(cleaned);
          if (mapped) {
            matches.push({ name: mapped.name, type: mapped.type, weight: group.weight });
            weightsByName[mapped.name] = Math.max(weightsByName[mapped.name] || 3, group.weight);
          }
        });
      }
    });

    const uniqueMatches = uniqueBy(matches, (item) => item.name);
    DECISION_TYPES[type].criteria.forEach((criterion) => {
      if (uniqueMatches.length < 5 && !uniqueMatches.some((item) => item.name === criterion.name)) {
        uniqueMatches.push(cloneData(criterion));
      }
    });

    return {
      criteria: uniqueMatches.slice(0, 6).map((item) => ({
        name: item.name,
        type: item.type || inferCriterionType(item.name),
        weight: clamp(weightsByName[item.name] || item.weight || getDefaultWeight(item.name, type), 1, 5),
      })),
      values: values.length ? values : uniqueMatches.filter((item) => item.type === "benefit").map((item) => item.name),
      risks: risks.length ? risks : uniqueMatches.filter((item) => item.type === "cost").map((item) => item.name),
      desiredOutcomes: desiredOutcomes.length ? desiredOutcomes : uniqueMatches.filter((item) => item.type === "benefit").map((item) => item.name),
    };
  }

  function buildDecisionTitle(type) {
    return DECISION_TYPES[type].title;
  }

  function buildMainConcern(values, risks, desiredOutcomes, type) {
    if (risks.length && desiredOutcomes.length) {
      return "finding something that supports " + desiredOutcomes[0].toLowerCase() + " without creating too much " + risks[0].toLowerCase();
    }
    if (values.length && risks.length) {
      return "balancing " + values[0].toLowerCase() + " with lower " + risks[0].toLowerCase();
    }
    if (values.length) {
      return "choosing the option that best supports " + values[0].toLowerCase();
    }
    return "making a clear decision that feels sustainable and useful";
  }

  function assessDecisionReadiness(payload) {
    const wordCount = getWordCount(payload.text);
    const questions = [];

    if (payload.options.length < 2) {
      questions.push("What exact options are you choosing between?");
    }
    if (payload.criteria.length < 3) {
      questions.push("What 2 to 4 things matter most here, like income, stress, time, peace of mind, growth, or stability?");
    }
    if (!payload.risks.length) {
      questions.push("What is the main downside or risk you are trying to avoid?");
    }
    if (!payload.desiredOutcomes.length && !payload.values.length) {
      questions.push("What would a good outcome look like for you in the next 6 to 12 months?");
    }
    if (wordCount < 18) {
      questions.push("What makes this decision difficult for you personally right now?");
    }

    const signalCount = Number(payload.options.length >= 2) + Number(payload.criteria.length >= 3) + Number(payload.values.length + payload.desiredOutcomes.length >= 2) + Number(payload.risks.length >= 1) + Number(wordCount >= 20);
    return {
      needsClarification: questions.length > 0 && signalCount < 4,
      questions: questions.slice(0, 3),
    };
  }

  function buildClarificationReply(questions) {
    if (!questions.length) {
      return "I can help with this, but I still need a little more detail before I recommend one option confidently.";
    }

    return [
      "I do not want to jump to a weak recommendation yet.",
      "Please answer these so I can narrow it down properly:",
      ...questions.map((question, index) => (index + 1) + ". " + question),
    ].join("\n");
  }

  function buildRecommendationReply(option, reason) {
    if (!option) {
      return "You gave enough detail for a recommendation, and I structured the decision clearly for scoring.";
    }
    return "Based on what you shared, the best option for you right now is " + option + ". " + reason + " You can keep it as the answer, or move to scoring if you want to test the choice yourself.";
  }
  function inferOptionProfile(optionName, type) {
    const normalizedName = String(optionName || "").toLowerCase();
    const profile = cloneData(DEFAULT_OPTION_PROFILE);

    OPTION_PROFILE_LIBRARY.forEach((entry) => {
      if (entry.keywords.some((keyword) => normalizedName.includes(keyword))) {
        Object.assign(profile, entry.values);
      }
    });

    if (normalizedName.includes("learn") || normalizedName.includes("learning")) {
      profile.growth = Math.max(profile.growth, 8);
      profile.career = Math.max(profile.career, 8);
      profile.time = Math.max(profile.time, 7);
    }

    if (type === "study") {
      profile.career = Math.max(profile.career, 7);
      profile.longTerm = Math.max(profile.longTerm, 7);
    }

    if (type === "business") {
      profile.profit = Math.max(profile.profit, 7);
      profile.scalability = Math.max(profile.scalability, 7);
    }

    return profile;
  }

  function mapCriterionToDimension(name) {
    const lower = String(name || "").toLowerCase();
    if (lower.includes("income")) return "income";
    if (lower.includes("profit")) return "profit";
    if (lower.includes("growth")) return "growth";
    if (lower.includes("career")) return "career";
    if (lower.includes("time")) return "time";
    if (lower.includes("enjoy") || lower.includes("interest")) return "enjoyment";
    if (lower.includes("cost") || lower.includes("price") || lower.includes("budget")) return "cost";
    if (lower.includes("stress") || lower.includes("pressure")) return "stress";
    if (lower.includes("difficulty") || lower.includes("hard")) return "difficulty";
    if (lower.includes("trust")) return "trust";
    if (lower.includes("peace")) return "peace";
    if (lower.includes("maturity")) return "maturity";
    if (lower.includes("long-term") || lower.includes("long term") || lower.includes("future") || lower.includes("potential") || lower.includes("fit") || lower.includes("benefit")) return "longTerm";
    if (lower.includes("consisten") || lower.includes("sustain")) return "consistency";
    if (lower.includes("health") || lower.includes("energy")) return "health";
    if (lower.includes("freedom") || lower.includes("flexibility")) return "freedom";
    if (lower.includes("stability") || lower.includes("security")) return "stability";
    if (lower.includes("risk")) return "risk";
    if (lower.includes("scalability") || lower.includes("scale")) return "scalability";
    if (lower.includes("daily") || lower.includes("impact")) return "dailyImpact";
    if (lower.includes("urgency")) return "urgency";
    return "growth";
  }

  function getPreliminaryRecommendation(input) {
    const options = (input.options || []).filter(Boolean);
    const criteria = (input.criteria || []).filter(Boolean);
    if (options.length < 2 || criteria.length < 2) {
      return null;
    }

    const ranking = options
      .map((optionName) => {
        const profile = inferOptionProfile(optionName, input.type);
        let total = 0;
        const contributions = criteria.map((criterion) => {
          const dimension = mapCriterionToDimension(criterion.name);
          const raw = clamp(Number(profile[dimension] || DEFAULT_OPTION_PROFILE[dimension] || 6), 1, 10);
          const normalized = criterion.type === "cost" ? (11 - raw) / 10 : raw / 10;
          const weighted = normalized * Number(criterion.weight || 3);
          total += weighted;
          return { criterion: criterion.name, weighted: weighted, type: criterion.type };
        });
        return { option: optionName, total: total, contributions: contributions };
      })
      .sort((left, right) => right.total - left.total);

    const winner = ranking[0];
    const gap = winner.total - (ranking[1] ? ranking[1].total : 0);
    const topReasons = winner.contributions
      .slice()
      .sort((left, right) => right.weighted - left.weighted)
      .slice(0, 3)
      .map((item) => item.criterion);

    return {
      option: winner.option,
      reason: winner.option + " fits your priorities best because it scores strongly on " + formatList(topReasons) + ".",
      confidence: gap >= 1.5 ? "high" : gap >= 0.75 ? "medium" : "low",
      ranking: ranking,
    };
  }

  function analyzeDecisionText(text) {
    const type = detectDecisionType(text);
    const options = extractOptions(text, type);
    const criteriaPayload = extractCriteria(text, type);
    const title = buildDecisionTitle(type);
    const mainConcern = buildMainConcern(criteriaPayload.values, criteriaPayload.risks, criteriaPayload.desiredOutcomes, type);
    const readiness = assessDecisionReadiness({
      text: text,
      options: options,
      criteria: criteriaPayload.criteria,
      values: criteriaPayload.values,
      risks: criteriaPayload.risks,
      desiredOutcomes: criteriaPayload.desiredOutcomes,
    });
    const recommendation = readiness.needsClarification ? null : getPreliminaryRecommendation({ type: type, options: options, criteria: criteriaPayload.criteria });

    return {
      prompt: text,
      type: type,
      title: title,
      options: options,
      criteria: criteriaPayload.criteria,
      values: uniqueList(criteriaPayload.values).slice(0, 5),
      risks: uniqueList(criteriaPayload.risks).slice(0, 4),
      desiredOutcomes: uniqueList(criteriaPayload.desiredOutcomes).slice(0, 4),
      mainConcern: mainConcern,
      summaryLines: [
        "You are comparing: " + formatList(options) + ".",
        "What seems to matter most: " + formatList(criteriaPayload.criteria.map((item) => item.name).slice(0, 5)) + ".",
        "Main concern: " + mainConcern + ".",
      ],
      needsClarification: readiness.needsClarification,
      clarifyingQuestions: readiness.questions,
      recommendedOption: recommendation ? recommendation.option : "",
      recommendationReason: recommendation ? recommendation.reason : "",
      recommendationConfidence: recommendation ? recommendation.confidence : "low",
      recommendationConfidenceLabel: readiness.needsClarification ? "Needs more detail" : sentenceCase(recommendation.confidence) + " confidence",
      narrative: readiness.needsClarification
        ? "You gave a useful start, but some decision signals are still missing. The assistant should ask follow-up questions before pretending the recommendation is solid."
        : "You gave enough detail for a recommendation, and the assistant can now move from conversation to structured scoring.",
      nextStep: readiness.needsClarification
        ? "Answer the follow-up questions in the chat so the recommendation becomes more reliable."
        : "You can accept the recommendation now, or continue to scoring if you want to test it yourself.",
      chatReply: readiness.needsClarification ? buildClarificationReply(readiness.questions) : buildRecommendationReply(recommendation.option, recommendation.reason),
      source: "local",
    };
  }

  function sanitizeOptions(options, fallback) {
    const normalized = uniqueList((options || []).map((item) => sentenceCase(item))).slice(0, 6);
    return normalized.length >= 2 ? normalized : fallback.slice();
  }

  function sanitizeCriteria(criteria, type) {
    if (!Array.isArray(criteria) || !criteria.length) {
      return DECISION_TYPES[type].criteria.slice();
    }

    const normalized = uniqueBy(
      criteria
        .map((criterion) => ({
          name: sentenceCase(criterion.name || criterion.label || ""),
          weight: clamp(Number(criterion.weight) || getDefaultWeight(criterion.name, type), 1, 5),
          type: criterion.type === "cost" ? "cost" : inferCriterionType(criterion.name || ""),
        }))
        .filter((criterion) => criterion.name),
      (item) => item.name
    ).slice(0, 6);

    return normalized.length >= 2 ? normalized : DECISION_TYPES[type].criteria.slice();
  }

  function mergeExternalAnalysis(raw, text) {
    const base = analyzeDecisionText(text);
    const merged = cloneData(base);
    const external = raw || {};

    merged.type = DECISION_TYPES[external.type] ? external.type : base.type;
    merged.title = typeof external.title === "string" && external.title.trim() ? external.title.trim() : buildDecisionTitle(merged.type);
    merged.options = sanitizeOptions(external.options, base.options);
    merged.criteria = sanitizeCriteria(external.criteria, merged.type);
    merged.values = uniqueList(Array.isArray(external.values) ? external.values : base.values).slice(0, 5);
    merged.risks = uniqueList(Array.isArray(external.risks) ? external.risks : base.risks).slice(0, 4);
    merged.desiredOutcomes = uniqueList(Array.isArray(external.desiredOutcomes) ? external.desiredOutcomes : base.desiredOutcomes).slice(0, 4);
    merged.mainConcern = typeof external.mainConcern === "string" && external.mainConcern.trim()
      ? external.mainConcern.trim()
      : buildMainConcern(merged.values, merged.risks, merged.desiredOutcomes, merged.type);
    merged.needsClarification = Boolean(external.needsClarification);
    merged.clarifyingQuestions = uniqueList(Array.isArray(external.clarifyingQuestions) ? external.clarifyingQuestions : base.clarifyingQuestions).slice(0, 3);
    merged.recommendedOption = normalizeRecommendedOption(external.recommendedOption || base.recommendedOption, merged.options);
    merged.recommendationReason = typeof external.recommendationReason === "string" && external.recommendationReason.trim()
      ? external.recommendationReason.trim()
      : base.recommendationReason;
    merged.recommendationConfidence = normalizeConfidence(external.recommendationConfidence || base.recommendationConfidence);
    merged.recommendationConfidenceLabel = merged.needsClarification ? "Needs more detail" : sentenceCase(merged.recommendationConfidence) + " confidence";
    merged.narrative = typeof external.narrative === "string" && external.narrative.trim() ? external.narrative.trim() : base.narrative;
    merged.nextStep = typeof external.nextStep === "string" && external.nextStep.trim() ? external.nextStep.trim() : (merged.needsClarification ? "Answer the follow-up questions in the chat so the recommendation becomes more reliable." : "Continue to scoring if you want to compare the options numerically.");
    merged.chatReply = typeof external.chatReply === "string" && external.chatReply.trim()
      ? external.chatReply.trim()
      : (merged.needsClarification ? buildClarificationReply(merged.clarifyingQuestions) : buildRecommendationReply(merged.recommendedOption, merged.recommendationReason));
    merged.summaryLines = [
      "You are comparing: " + formatList(merged.options) + ".",
      "What seems to matter most: " + formatList(merged.criteria.map((item) => item.name).slice(0, 5)) + ".",
      "Main concern: " + merged.mainConcern + ".",
    ];
    merged.source = external.source || "gemini";

    if (!merged.needsClarification && !merged.recommendedOption) {
      const fallbackRecommendation = getPreliminaryRecommendation({ type: merged.type, options: merged.options, criteria: merged.criteria });
      if (fallbackRecommendation) {
        merged.recommendedOption = fallbackRecommendation.option;
        merged.recommendationReason = merged.recommendationReason || fallbackRecommendation.reason;
        merged.recommendationConfidence = normalizeConfidence(merged.recommendationConfidence || fallbackRecommendation.confidence);
        merged.recommendationConfidenceLabel = sentenceCase(merged.recommendationConfidence) + " confidence";
      }
    }

    return merged;
  }

  function buildConversationText(conversation) {
    return (conversation || [])
      .filter((message) => message.role === "user")
      .map((message, index) => (index === 0 ? "Initial situation: " : "Additional detail " + index + ": ") + message.text)
      .join("\n");
  }
  function getSuggestedRawRating(optionName, criterion, type) {
    const profile = inferOptionProfile(optionName, type);
    const dimension = mapCriterionToDimension(criterion.name);
    const raw = Number(profile[dimension] || DEFAULT_OPTION_PROFILE[dimension] || 6);
    return clamp(Math.round(raw), 1, 10);
  }

  function findExistingRating(previousDecision, optionName, criterionName) {
    if (!previousDecision || !Array.isArray(previousDecision.options) || !Array.isArray(previousDecision.criteria)) {
      return 0;
    }

    const option = previousDecision.options.find((item) => String(item.name || "").toLowerCase() === String(optionName || "").toLowerCase());
    const criterion = previousDecision.criteria.find((item) => String(item.name || "").toLowerCase() === String(criterionName || "").toLowerCase());
    if (!option || !criterion) return 0;
    return Number(previousDecision.ratings && previousDecision.ratings[option.id] && previousDecision.ratings[option.id][criterion.id]) || 0;
  }

  function buildDecisionFromAnalysis(analysis, previousDecision) {
    const options = (analysis.options || []).map((name) => ({ id: createId("option"), name: sentenceCase(name) }));
    const criteria = (analysis.criteria || []).map((criterion) => ({
      id: createId("criterion"),
      name: sentenceCase(criterion.name),
      weight: clamp(Number(criterion.weight) || 3, 1, 5),
      type: criterion.type === "cost" ? "cost" : "benefit",
    }));

    const ratings = {};
    options.forEach((option) => {
      ratings[option.id] = {};
      criteria.forEach((criterion) => {
        const preserved = findExistingRating(previousDecision, option.name, criterion.name);
        ratings[option.id][criterion.id] = preserved || getSuggestedRawRating(option.name, criterion, analysis.type);
      });
    });

    return {
      title: analysis.title,
      type: analysis.type,
      options: options,
      criteria: criteria,
      ratings: ratings,
    };
  }

  function getNamedOptions(decision) {
    return (decision && decision.options ? decision.options : []).filter((option) => String(option.name || "").trim());
  }

  function getNamedCriteria(decision) {
    return (decision && decision.criteria ? decision.criteria : []).filter((criterion) => String(criterion.name || "").trim());
  }

  function getRating(decision, optionId, criterionId) {
    return Number(decision && decision.ratings && decision.ratings[optionId] && decision.ratings[optionId][criterionId]) || 0;
  }

  function validateDecisionForScoring(decision) {
    const options = getNamedOptions(decision);
    const criteria = getNamedCriteria(decision);
    if (options.length < 2 || criteria.length < 2) {
      return { ok: false, message: "You need at least 2 options and 2 factors before scoring." };
    }

    const missing = [];
    options.forEach((option) => {
      criteria.forEach((criterion) => {
        const score = getRating(decision, option.id, criterion.id);
        if (!score || score < 1 || score > 10) {
          missing.push(option.name + " / " + criterion.name);
        }
      });
    });

    if (missing.length) {
      return { ok: false, message: "Fill every score from 1 to 10 before calculating." };
    }

    return { ok: true, message: "All scores are ready." };
  }

  function getCriterionRange(decision, criterionId) {
    const options = getNamedOptions(decision);
    const scores = options.map((option) => getRating(decision, option.id, criterionId)).filter(Boolean);
    return {
      min: scores.length ? Math.min.apply(null, scores) : 1,
      max: scores.length ? Math.max.apply(null, scores) : 10,
    };
  }

  function calculateDecisionResults(decision) {
    const validation = validateDecisionForScoring(decision);
    if (!validation.ok) {
      return { error: validation.message };
    }

    const options = getNamedOptions(decision);
    const criteria = getNamedCriteria(decision);
    const ranking = options.map((option) => {
      let total = 0;
      const contributions = criteria.map((criterion) => {
        const rawScore = getRating(decision, option.id, criterion.id);
        const range = getCriterionRange(decision, criterion.id);
        const normalized = criterion.type === "cost" ? range.min / rawScore : rawScore / range.max;
        const weighted = normalized * Number(criterion.weight || 3);
        total += weighted;
        return {
          criterionId: criterion.id,
          criterion: criterion.name,
          type: criterion.type,
          weight: criterion.weight,
          rawScore: rawScore,
          normalizedScore: normalized,
          weightedScore: weighted,
        };
      });
      return {
        optionId: option.id,
        optionName: option.name,
        totalScore: total,
        displayScore: total.toFixed(2),
        contributions: contributions,
      };
    }).sort((left, right) => right.totalScore - left.totalScore);

    const winner = ranking[0];
    const runnerUp = ranking[1] || null;
    const gap = winner.totalScore - (runnerUp ? runnerUp.totalScore : 0);
    const confidence = gap >= 1.25 ? "high" : gap >= 0.55 ? "medium" : "low";
    const topReasons = winner.contributions.slice().sort((left, right) => right.weightedScore - left.weightedScore).slice(0, 3).map((item) => item.criterion);
    const explanation = "Based on your scoring, " + winner.optionName + " ranked highest because it performed best on the factors you weighted most heavily, especially " + formatList(topReasons) + ".";

    return {
      calculatedAt: new Date().toISOString(),
      winner: winner,
      runnerUp: runnerUp,
      ranking: ranking,
      confidence: confidence,
      confidenceLabel: sentenceCase(confidence) + " confidence",
      scoreGap: gap,
      explanation: explanation,
      insights: buildInsights(decision, ranking, gap),
    };
  }

  function average(values) {
    if (!values.length) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  function standardDeviation(values) {
    if (values.length < 2) return 0;
    const avg = average(values);
    const variance = average(values.map((value) => Math.pow(value - avg, 2)));
    return Math.sqrt(variance);
  }

  function findCriteriaByWords(decision, words) {
    return getNamedCriteria(decision).filter((criterion) => {
      const lower = criterion.name.toLowerCase();
      return words.some((word) => lower.includes(word));
    });
  }

  function pickOptionByCriteria(decision, ranking, words, mode) {
    const matchingCriteria = findCriteriaByWords(decision, words);
    if (!matchingCriteria.length) return null;

    const optionScores = ranking.map((item) => {
      const values = matchingCriteria.map((criterion) => {
        const contribution = item.contributions.find((entry) => entry.criterionId === criterion.id);
        return contribution ? contribution.rawScore : 0;
      }).filter(Boolean);
      if (!values.length) return null;
      return {
        optionName: item.optionName,
        value: average(values),
      };
    }).filter(Boolean);

    if (!optionScores.length) return null;
    optionScores.sort((left, right) => mode === "min" ? left.value - right.value : right.value - left.value);
    return optionScores[0];
  }

  function buildInsights(decision, ranking, gap) {
    const insights = [];

    const balanced = ranking.map((item) => ({
      optionName: item.optionName,
      spread: standardDeviation(item.contributions.map((entry) => entry.rawScore)),
    })).sort((left, right) => left.spread - right.spread)[0];

    if (balanced) {
      insights.push({ title: "Most balanced option", kicker: "Balance", text: balanced.optionName + " has the most even score pattern across the full matrix, so it is not relying on only one strong factor." });
    }

    const lowestStress = pickOptionByCriteria(decision, ranking, ["stress", "difficulty", "risk", "time"], "min");
    if (lowestStress) {
      insights.push({ title: "Lowest pressure path", kicker: "Pressure", text: lowestStress.optionName + " came out as the lightest option on lower-is-better factors like stress, difficulty, risk, or time." });
    }

    const highestGrowth = pickOptionByCriteria(decision, ranking, ["growth", "profit", "income", "career"], "max");
    if (highestGrowth) {
      insights.push({ title: "Highest upside", kicker: "Growth", text: highestGrowth.optionName + " leads on the factors most connected to growth, profit, income, or career value." });
    }

    const cheapest = pickOptionByCriteria(decision, ranking, ["cost", "budget", "price"], "min");
    if (cheapest) {
      insights.push({ title: "Cheapest option", kicker: "Cost", text: cheapest.optionName + " is the strongest choice if keeping money commitment low matters most right now." });
    }

    const bestLongTerm = pickOptionByCriteria(decision, ranking, ["long-term", "future", "potential", "value", "stability"], "max");
    if (bestLongTerm) {
      insights.push({ title: "Best long-term choice", kicker: "Long-term", text: bestLongTerm.optionName + " stands out most on the future-focused factors in your matrix." });
    }

    if (gap < 0.2 && ranking[1]) {
      insights.push({ title: "Tie warning", kicker: "Close call", text: "The top two options are very close, so a small score change could flip the result. This is a decision to review carefully." });
    }

    insights.push({ title: "Recommendation note", kicker: "Interpretation", text: "The result is a structured recommendation, not a command. Use it as a clear summary of your own priorities, not as blind advice." });

    return insights.slice(0, 6);
  }

  function formatTimestamp(value) {
    return new Date(value).toLocaleString([], {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  App.utils = {
    STORAGE_KEYS: STORAGE_KEYS,
    SAMPLE_PROMPTS: SAMPLE_PROMPTS,
    DECISION_TYPES: DECISION_TYPES,
    createId: createId,
    clamp: clamp,
    normalizeWhitespace: normalizeWhitespace,
    sentenceCase: sentenceCase,
    formatList: formatList,
    uniqueList: uniqueList,
    uniqueBy: uniqueBy,
    escapeHtml: escapeHtml,
    cloneData: cloneData,
    shortenText: shortenText,
    getWordCount: getWordCount,
    getPagePath: getPagePath,
    createEmptyDraft: createEmptyDraft,
    ensureDraftShape: ensureDraftShape,
    normalizeMessage: normalizeMessage,
    analyzeDecisionText: analyzeDecisionText,
    mergeExternalAnalysis: mergeExternalAnalysis,
    buildConversationText: buildConversationText,
    buildDecisionFromAnalysis: buildDecisionFromAnalysis,
    getNamedOptions: getNamedOptions,
    getNamedCriteria: getNamedCriteria,
    getRating: getRating,
    validateDecisionForScoring: validateDecisionForScoring,
    calculateDecisionResults: calculateDecisionResults,
    formatTimestamp: formatTimestamp,
  };
})(window.DecisionApp = window.DecisionApp || {});

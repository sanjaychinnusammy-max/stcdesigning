(() => {
  "use strict";

  const STORAGE_KEY = "clearledger_offline_v1";

  const DEFAULT_CATEGORIES = [
    "Food & Dining",
    "Housing & Utilities",
    "Transport",
    "Shopping",
    "Entertainment",
    "Health & Fitness",
    "Subscriptions",
    "Travel",
    "Other",
  ];

  const CATEGORY_COLORS = {
    "Food & Dining": "#0f766e",
    "Housing & Utilities": "#2563eb",
    Transport: "#d97706",
    Shopping: "#db2777",
    Entertainment: "#7c3aed",
    "Health & Fitness": "#16a34a",
    Subscriptions: "#0891b2",
    Travel: "#ea580c",
    Other: "#64748b",
  };

  const DEFAULT_SETTINGS = {
    currency: "$",
    monthlyBudget: 2500,
    theme: "light",
    categoryBudgets: {
      "Food & Dining": 600,
      "Housing & Utilities": 1000,
      Transport: 250,
      Shopping: 300,
      Entertainment: 150,
      "Health & Fitness": 150,
      Subscriptions: 100,
      Travel: 200,
      Other: 150,
    },
  };

  const state = {
    expenses: [],
    settings: structuredClone(DEFAULT_SETTINGS),
    categories: [...DEFAULT_CATEGORIES],
    offlineMode: false,
    periodPreset: "this-month",
    customMonth: "",
    trendMode: "daily",
    filters: {
      search: "",
      category: "all",
      method: "all",
      sort: "date-desc",
    },
    pendingDangerAction: null,
    lastDeleted: null,
    toastTimer: null,
  };

  // Cached DOM references
  const els = {
    periodPreset: document.getElementById("periodPreset"),
    customMonthInput: document.getElementById("customMonthInput"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    openSettingsBtn: document.getElementById("openSettingsBtn"),
    addExpenseBtn: document.getElementById("addExpenseBtn"),
    storageBanner: document.getElementById("storageBanner"),

    periodLabelBadge: document.getElementById("periodLabelBadge"),
    kpiTotalSpent: document.getElementById("kpiTotalSpent"),
    kpiSpentDelta: document.getElementById("kpiSpentDelta"),
    quickBudgetEditBtn: document.getElementById("quickBudgetEditBtn"),
    kpiBudgetRemaining: document.getElementById("kpiBudgetRemaining"),
    kpiBudgetProgress: document.getElementById("kpiBudgetProgress"),
    kpiBudgetSubtext: document.getElementById("kpiBudgetSubtext"),
    kpiTopShare: document.getElementById("kpiTopShare"),
    kpiTopCategory: document.getElementById("kpiTopCategory"),
    kpiTopAmount: document.getElementById("kpiTopAmount"),
    kpiCountBadge: document.getElementById("kpiCountBadge"),
    kpiDailyAvg: document.getElementById("kpiDailyAvg"),
    kpiLargestSubtext: document.getElementById("kpiLargestSubtext"),

    clearCategoryFilterBtn: document.getElementById("clearCategoryFilterBtn"),
    donutChart: document.getElementById("donutChart"),
    donutCenterValue: document.getElementById("donutCenterValue"),
    categoryLegend: document.getElementById("categoryLegend"),

    trendSubtitle: document.getElementById("trendSubtitle"),
    trendChart: document.getElementById("trendChart"),
    trendTooltip: document.getElementById("trendTooltip"),
    trendButtons: document.querySelectorAll(".segmented-btn[data-trend]"),

    ledgerSummaryText: document.getElementById("ledgerSummaryText"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    searchInput: document.getElementById("searchInput"),
    categoryFilter: document.getElementById("categoryFilter"),
    methodFilter: document.getElementById("methodFilter"),
    sortSelect: document.getElementById("sortSelect"),
    activeFilterChips: document.getElementById("activeFilterChips"),
    transactionsBody: document.getElementById("transactionsBody"),
    emptyState: document.getElementById("emptyState"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    emptyAddBtn: document.getElementById("emptyAddBtn"),

    expenseModal: document.getElementById("expenseModal"),
    expenseModalTitle: document.getElementById("expenseModalTitle"),
    closeExpenseModalBtn: document.getElementById("closeExpenseModalBtn"),
    cancelExpenseBtn: document.getElementById("cancelExpenseBtn"),
    expenseForm: document.getElementById("expenseForm"),
    expenseIdInput: document.getElementById("expenseIdInput"),
    amountInput: document.getElementById("amountInput"),
    modalCurrencySymbol: document.getElementById("modalCurrencySymbol"),
    dateInput: document.getElementById("dateInput"),
    descriptionInput: document.getElementById("descriptionInput"),
    categoryInput: document.getElementById("categoryInput"),
    methodInput: document.getElementById("methodInput"),
    recurringInput: document.getElementById("recurringInput"),
    notesInput: document.getElementById("notesInput"),
    formError: document.getElementById("formError"),

    settingsModal: document.getElementById("settingsModal"),
    closeSettingsModalBtn: document.getElementById("closeSettingsModalBtn"),
    cancelSettingsBtn: document.getElementById("cancelSettingsBtn"),
    settingsForm: document.getElementById("settingsForm"),
    currencySelect: document.getElementById("currencySelect"),
    monthlyBudgetInput: document.getElementById("monthlyBudgetInput"),
    categoryBudgetsGrid: document.getElementById("categoryBudgetsGrid"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    seedDataBtn: document.getElementById("seedDataBtn"),
    clearAllBtn: document.getElementById("clearAllBtn"),
    confirmDangerBox: document.getElementById("confirmDangerBox"),
    confirmDangerText: document.getElementById("confirmDangerText"),
    confirmDangerCancelBtn: document.getElementById("confirmDangerCancelBtn"),
    confirmDangerProceedBtn: document.getElementById("confirmDangerProceedBtn"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toastMessage"),
    toastActionBtn: document.getElementById("toastActionBtn"),
  };

  // Date & Formatting Utilities
  function todayISO() {
    const now = new Date();
    return toISODate(now);
  }

  function toISODate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function currentMonthKey() {
    return todayISO().slice(0, 7);
  }

  function shiftMonthKey(monthKey, deltaMonths) {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1 + deltaMonths, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function formatMonthLabel(monthKey) {
    const [y, m] = monthKey.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  }

  function formatDisplayDate(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatMoney(value) {
    const num = Number(value) || 0;
    const absFormatted = Math.abs(num).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const prefix = num < 0 ? "-" : "";
    return `${prefix}${state.settings.currency}${absFormatted}`;
  }

  function getCategoryColor(cat) {
    return CATEGORY_COLORS[cat] || "#64748b";
  }

  function daysInMonth(monthKey) {
    const [y, m] = monthKey.split("-").map(Number);
    return new Date(y, m, 0).getDate();
  }

  // Persistence Layer (REST API with graceful localStorage fallback)
  async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        if (err && err.error) msg = err.error;
      } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  }

  function loadOfflineState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          settings: { ...structuredClone(DEFAULT_SETTINGS), ...(parsed.settings || {}) },
          categories: [...DEFAULT_CATEGORIES],
        };
      }
    } catch (_) {}
    return {
      expenses: [],
      settings: structuredClone(DEFAULT_SETTINGS),
      categories: [...DEFAULT_CATEGORIES],
    };
  }

  function saveOfflineState() {
    if (!state.offlineMode) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        expenses: state.expenses,
        settings: state.settings,
      })
    );
  }

  async function initData() {
    try {
      const data = await apiRequest("/api/state");
      state.expenses = data.expenses || [];
      state.settings = { ...structuredClone(DEFAULT_SETTINGS), ...(data.settings || {}) };
      state.categories = data.categories || [...DEFAULT_CATEGORIES];
      state.offlineMode = false;
      els.storageBanner.classList.add("hidden");
    } catch (_) {
      state.offlineMode = true;
      const offline = loadOfflineState();
      state.expenses = offline.expenses;
      state.settings = offline.settings;
      state.categories = offline.categories;
      els.storageBanner.classList.remove("hidden");
    }
  }

  async function createExpense(payload) {
    if (state.offlineMode) {
      const item = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        ...payload,
        createdAt: new Date().toISOString(),
      };
      state.expenses.unshift(item);
      saveOfflineState();
      return item;
    }
    const created = await apiRequest("/api/expenses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    state.expenses.unshift(created);
    return created;
  }

  async function updateExpense(id, payload) {
    if (state.offlineMode) {
      const idx = state.expenses.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error("Expense not found");
      const updated = { ...state.expenses[idx], ...payload };
      state.expenses[idx] = updated;
      saveOfflineState();
      return updated;
    }
    const updated = await apiRequest(`/api/expenses/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const idx = state.expenses.findIndex((e) => e.id === id);
    if (idx !== -1) state.expenses[idx] = updated;
    return updated;
  }

  async function deleteExpense(id) {
    const existing = state.expenses.find((e) => e.id === id);
    if (!existing) return;
    if (state.offlineMode) {
      state.expenses = state.expenses.filter((e) => e.id !== id);
      saveOfflineState();
      return existing;
    }
    await apiRequest(`/api/expenses/${encodeURIComponent(id)}`, { method: "DELETE" });
    state.expenses = state.expenses.filter((e) => e.id !== id);
    return existing;
  }

  async function persistSettings(newSettings) {
    if (state.offlineMode) {
      state.settings = { ...state.settings, ...newSettings };
      saveOfflineState();
      return state.settings;
    }
    const saved = await apiRequest("/api/settings", {
      method: "PUT",
      body: JSON.stringify(newSettings),
    });
    state.settings = saved;
    return saved;
  }

  async function bulkAction(action, items = null) {
    if (state.offlineMode) {
      if (action === "clear") {
        state.expenses = [];
      } else if (action === "import" && Array.isArray(items)) {
        state.expenses = items.map((item) => ({
          id: item.id || String(Date.now() + Math.random()),
          description: String(item.description || "").trim(),
          amount: Number(item.amount) || 0,
          category: item.category || "Other",
          date: item.date || todayISO(),
          paymentMethod: item.paymentMethod || "Card",
          notes: item.notes || "",
          recurring: item.recurring || "none",
          createdAt: item.createdAt || new Date().toISOString(),
        }));
      }
      saveOfflineState();
      return;
    }
    const nextState = await apiRequest("/api/expenses/bulk", {
      method: "POST",
      body: JSON.stringify({ action, items }),
    });
    state.expenses = nextState.expenses || [];
  }

  // Filtering & Period Computations
  function getActivePeriodInfo() {
    const curMonth = currentMonthKey();
    if (state.periodPreset === "this-month") {
      return {
        type: "single-month",
        monthKey: curMonth,
        label: formatMonthLabel(curMonth),
      };
    }
    if (state.periodPreset === "last-month") {
      const prev = shiftMonthKey(curMonth, -1);
      return {
        type: "single-month",
        monthKey: prev,
        label: formatMonthLabel(prev),
      };
    }
    if (state.periodPreset === "custom-month" && state.customMonth) {
      return {
        type: "single-month",
        monthKey: state.customMonth,
        label: formatMonthLabel(state.customMonth),
      };
    }
    if (state.periodPreset === "last-3-months") {
      const startMonth = shiftMonthKey(curMonth, -2);
      return {
        type: "range",
        startMonth,
        endMonth: curMonth,
        label: "Last 3 Months",
      };
    }
    return {
      type: "all",
      label: "All Time",
    };
  }

  function expensesInPeriod(periodInfo = getActivePeriodInfo()) {
    return state.expenses.filter((exp) => {
      const m = exp.date.slice(0, 7);
      if (periodInfo.type === "single-month") {
        return m === periodInfo.monthKey;
      }
      if (periodInfo.type === "range") {
        return m >= periodInfo.startMonth && m <= periodInfo.endMonth;
      }
      return true;
    });
  }

  function getFilteredTransactions(periodExpenses) {
    const q = state.filters.search.trim().toLowerCase();
    const filtered = periodExpenses.filter((exp) => {
      if (state.filters.category !== "all" && exp.category !== state.filters.category) {
        return false;
      }
      if (state.filters.method !== "all" && exp.paymentMethod !== state.filters.method) {
        return false;
      }
      if (q) {
        const hay = `${exp.description} ${exp.notes || ""} ${exp.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sortMode = state.filters.sort;
    filtered.sort((a, b) => {
      if (sortMode === "date-desc") {
        return b.date.localeCompare(a.date) || (b.createdAt || "").localeCompare(a.createdAt || "");
      }
      if (sortMode === "date-asc") {
        return a.date.localeCompare(b.date) || (a.createdAt || "").localeCompare(b.createdAt || "");
      }
      if (sortMode === "amount-desc") {
        return b.amount - a.amount;
      }
      if (sortMode === "amount-asc") {
        return a.amount - b.amount;
      }
      return 0;
    });

    return filtered;
  }

  // Rendering Functions
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      els.themeIconSun.classList.remove("hidden");
      els.themeIconMoon.classList.add("hidden");
    } else {
      els.themeIconSun.classList.add("hidden");
      els.themeIconMoon.classList.remove("hidden");
    }
  }

  function populateCategorySelects() {
    const prevFilter = els.categoryFilter.value;
    els.categoryFilter.innerHTML = '<option value="all">All Categories</option>';
    els.categoryInput.innerHTML = "";
    state.categories.forEach((cat) => {
      const opt1 = document.createElement("option");
      opt1.value = cat;
      opt1.textContent = cat;
      els.categoryFilter.appendChild(opt1);

      const opt2 = document.createElement("option");
      opt2.value = cat;
      opt2.textContent = cat;
      els.categoryInput.appendChild(opt2);
    });
    els.categoryFilter.value = state.categories.includes(prevFilter) ? prevFilter : "all";
  }

  function renderKPIs(periodExpenses, periodInfo) {
    const total = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
    els.periodLabelBadge.textContent = periodInfo.label;
    els.kpiTotalSpent.textContent = formatMoney(total);

    // Month-over-month comparison when viewing a single month
    els.kpiSpentDelta.className = "kpi-subtext";
    if (periodInfo.type === "single-month") {
      const prevKey = shiftMonthKey(periodInfo.monthKey, -1);
      const prevTotal = state.expenses
        .filter((e) => e.date.startsWith(prevKey))
        .reduce((s, e) => s + e.amount, 0);
      if (prevTotal > 0) {
        const diffPct = ((total - prevTotal) / prevTotal) * 100;
        const sign = diffPct > 0 ? "+" : "";
        const span = document.createElement("span");
        span.className = diffPct > 0 ? "delta-up" : "delta-down";
        span.textContent = `${sign}${diffPct.toFixed(1)}%`;
        els.kpiSpentDelta.textContent = "";
        els.kpiSpentDelta.appendChild(span);
        els.kpiSpentDelta.appendChild(document.createTextNode(` vs ${formatMonthLabel(prevKey)}`));
      } else {
        els.kpiSpentDelta.textContent = `No prior data in ${formatMonthLabel(prevKey)}`;
      }
    } else {
      els.kpiSpentDelta.textContent = `${periodExpenses.length} transactions recorded`;
    }

    // Monthly budget progress (always measured against a monthly scope)
    const budgetTargetMonth =
      periodInfo.type === "single-month" ? periodInfo.monthKey : currentMonthKey();
    const budgetMonthSpent = state.expenses
      .filter((e) => e.date.startsWith(budgetTargetMonth))
      .reduce((s, e) => s + e.amount, 0);
    const budget = Number(state.settings.monthlyBudget) || 0;
    const remaining = budget - budgetMonthSpent;
    const pct = budget > 0 ? Math.min((budgetMonthSpent / budget) * 100, 100) : 0;
    const rawPct = budget > 0 ? (budgetMonthSpent / budget) * 100 : 0;

    if (budget <= 0) {
      els.kpiBudgetRemaining.textContent = "No limit set";
      els.kpiBudgetProgress.style.width = "0%";
      els.kpiBudgetSubtext.textContent = "Set a monthly budget in settings";
    } else {
      els.kpiBudgetRemaining.textContent =
        remaining >= 0
          ? `${formatMoney(remaining)} left`
          : `${formatMoney(Math.abs(remaining))} over`;
      els.kpiBudgetProgress.style.width = `${pct.toFixed(1)}%`;
      els.kpiBudgetProgress.className = "progress-fill";
      if (rawPct >= 100) {
        els.kpiBudgetProgress.classList.add("over");
      } else if (rawPct >= 75) {
        els.kpiBudgetProgress.classList.add("warn");
      }
      const scopeSuffix =
        periodInfo.type === "single-month" ? "" : ` (${formatMonthLabel(budgetTargetMonth)})`;
      els.kpiBudgetSubtext.textContent = `${rawPct.toFixed(0)}% of ${formatMoney(budget)}${scopeSuffix}`;
    }

    // Top Category
    const byCat = new Map();
    periodExpenses.forEach((e) => {
      byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount);
    });
    if (byCat.size === 0) {
      els.kpiTopCategory.textContent = "—";
      els.kpiTopShare.textContent = "0%";
      els.kpiTopAmount.textContent = "No expenses in period";
    } else {
      const [topCat, topVal] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
      const share = total > 0 ? (topVal / total) * 100 : 0;
      els.kpiTopCategory.textContent = topCat;
      els.kpiTopShare.textContent = `${share.toFixed(0)}%`;
      els.kpiTopAmount.textContent = `${formatMoney(topVal)} spent`;
    }

    // Daily average & largest single expense
    els.kpiCountBadge.textContent = `${periodExpenses.length} ${
      periodExpenses.length === 1 ? "entry" : "entries"
    }`;
    if (periodExpenses.length === 0) {
      els.kpiDailyAvg.textContent = formatMoney(0);
      els.kpiLargestSubtext.textContent = "Largest: —";
    } else {
      let dayCount = 30;
      if (periodInfo.type === "single-month") {
        const curKey = currentMonthKey();
        dayCount =
          periodInfo.monthKey === curKey
            ? Math.max(1, new Date().getDate())
            : daysInMonth(periodInfo.monthKey);
      } else {
        const dates = periodExpenses.map((e) => new Date(`${e.date}T00:00:00`).getTime());
        const minT = Math.min(...dates);
        const maxT = Math.max(...dates);
        dayCount = Math.max(1, Math.round((maxT - minT) / 86400000) + 1);
      }
      els.kpiDailyAvg.textContent = formatMoney(total / dayCount);
      const largest = periodExpenses.reduce((max, e) => (e.amount > max.amount ? e : max));
      els.kpiLargestSubtext.textContent = `Largest: ${formatMoney(largest.amount)} (${largest.description})`;
    }
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function createDonutSectorPath(cx, cy, outerR, innerR, startAngle, endAngle) {
    const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
    const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
    const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
    const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
      `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }

  function renderCategoryDonut(periodExpenses, periodInfo) {
    const total = periodExpenses.reduce((s, e) => s + e.amount, 0);
    els.donutCenterValue.textContent = formatMoney(total);
    els.donutChart.innerHTML = "";
    els.categoryLegend.innerHTML = "";

    els.clearCategoryFilterBtn.classList.toggle("hidden", state.filters.category === "all");

    const totalsByCat = new Map();
    periodExpenses.forEach((e) => {
      totalsByCat.set(e.category, (totalsByCat.get(e.category) || 0) + e.amount);
    });
    const sorted = [...totalsByCat.entries()].sort((a, b) => b[1] - a[1]);

    const cx = 110;
    const cy = 110;
    const outerR = 94;
    const innerR = 64;
    const midR = (outerR + innerR) / 2;
    const ringThickness = outerR - innerR;

    if (sorted.length === 0 || total <= 0) {
      els.donutChart.appendChild(
        createSvgEl("circle", {
          cx,
          cy,
          r: midR,
          fill: "none",
          stroke: "var(--border)",
          "stroke-width": ringThickness,
        })
      );
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "card-subtitle";
      emptyMsg.textContent = "Add expenses in this period to view category breakdown.";
      els.categoryLegend.appendChild(emptyMsg);
      return;
    }

    let currentAngle = 0;

    sorted.forEach(([cat, amount]) => {
      const fraction = amount / total;
      const sweepAngle = fraction * 360;
      const color = getCategoryColor(cat);
      const isDimmed = state.filters.category !== "all" && state.filters.category !== cat;

      let sliceEl;
      if (sweepAngle >= 359.9) {
        sliceEl = createSvgEl("circle", {
          cx,
          cy,
          r: midR,
          fill: "none",
          stroke: color,
          "stroke-width": ringThickness,
          class: "donut-slice",
          opacity: isDimmed ? "0.28" : "1",
        });
      } else {
        const d = createDonutSectorPath(cx, cy, outerR, innerR, currentAngle, currentAngle + sweepAngle);
        sliceEl = createSvgEl("path", {
          d,
          fill: color,
          stroke: "var(--surface)",
          "stroke-width": "1.5",
          class: "donut-slice",
          opacity: isDimmed ? "0.28" : "1",
        });
      }

      const title = createSvgEl("title");
      title.textContent = `${cat}: ${formatMoney(amount)} (${(fraction * 100).toFixed(1)}%)`;
      sliceEl.appendChild(title);
      sliceEl.addEventListener("click", () => toggleCategoryFilter(cat));
      els.donutChart.appendChild(sliceEl);

      currentAngle += sweepAngle;

      // Legend Row
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `legend-item${state.filters.category === cat ? " active" : ""}`;
      btn.addEventListener("click", () => toggleCategoryFilter(cat));

      const top = document.createElement("div");
      top.className = "legend-top";

      const nameWrap = document.createElement("span");
      nameWrap.className = "legend-name-wrap";
      const swatch = document.createElement("span");
      swatch.className = "legend-swatch";
      swatch.style.backgroundColor = color;
      const nameSpan = document.createElement("span");
      nameSpan.className = "legend-name";
      nameSpan.textContent = cat;
      nameWrap.append(swatch, nameSpan);

      const metrics = document.createElement("span");
      metrics.className = "legend-metrics";
      metrics.textContent = `${formatMoney(amount)} (${(fraction * 100).toFixed(0)}%)`;
      top.append(nameWrap, metrics);

      const catLimit = Number((state.settings.categoryBudgets || {})[cat] || 0);
      const barTrack = document.createElement("div");
      barTrack.className = "mini-bar-track";
      const barFill = document.createElement("div");
      barFill.className = "mini-bar-fill";

      const sub = document.createElement("div");
      sub.className = "legend-sub";
      if (periodInfo.type === "single-month" && catLimit > 0) {
        const limitPct = Math.min((amount / catLimit) * 100, 100);
        barFill.style.width = `${limitPct.toFixed(1)}%`;
        barFill.style.backgroundColor = amount > catLimit ? "var(--danger)" : color;
        sub.textContent = `Budget: ${formatMoney(catLimit)}`;
      } else {
        barFill.style.width = `${(fraction * 100).toFixed(1)}%`;
        barFill.style.backgroundColor = color;
        sub.textContent = `${(fraction * 100).toFixed(1)}% of total`;
      }
      barTrack.appendChild(barFill);

      btn.append(top, barTrack, sub);
      els.categoryLegend.appendChild(btn);
    });
  }

  function renderTrendChart(periodInfo) {
    els.trendChart.innerHTML = "";
    els.trendTooltip.classList.add("hidden");

    const buckets = [];
    if (state.trendMode === "daily") {
      const targetMonth =
        periodInfo.type === "single-month" ? periodInfo.monthKey : currentMonthKey();
      els.trendSubtitle.textContent = `Daily spending in ${formatMonthLabel(targetMonth)}`;
      const totalDays = daysInMonth(targetMonth);
      const dailyMap = new Map();
      state.expenses.forEach((e) => {
        if (e.date.startsWith(targetMonth)) {
          const day = Number(e.date.slice(8, 10));
          dailyMap.set(day, (dailyMap.get(day) || 0) + e.amount);
        }
      });
      for (let d = 1; d <= totalDays; d++) {
        const label = d === 1 || d % 5 === 0 || d === totalDays ? String(d) : "";
        buckets.push({
          label,
          tooltipLabel: `${formatMonthLabel(targetMonth)} ${d}`,
          value: dailyMap.get(d) || 0,
        });
      }
    } else {
      const endMonth =
        periodInfo.type === "single-month" ? periodInfo.monthKey : currentMonthKey();
      els.trendSubtitle.textContent = `6-month spending ending ${formatMonthLabel(endMonth)}`;
      const monthlyMap = new Map();
      state.expenses.forEach((e) => {
        const m = e.date.slice(0, 7);
        monthlyMap.set(m, (monthlyMap.get(m) || 0) + e.amount);
      });
      for (let offset = -5; offset <= 0; offset++) {
        const mKey = shiftMonthKey(endMonth, offset);
        const [y, m] = mKey.split("-").map(Number);
        const shortName = new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short" });
        buckets.push({
          label: shortName,
          tooltipLabel: formatMonthLabel(mKey),
          value: monthlyMap.get(mKey) || 0,
        });
      }
    }

    const svgW = 560;
    const svgH = 230;
    const padLeft = 52;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 30;
    const plotW = svgW - padLeft - padRight;
    const plotH = svgH - padTop - padBottom;

    const maxVal = Math.max(...buckets.map((b) => b.value), 10);
    const gridSteps = 4;

    for (let i = 0; i <= gridSteps; i++) {
      const ratio = i / gridSteps;
      const y = padTop + plotH - ratio * plotH;
      const val = maxVal * ratio;

      els.trendChart.appendChild(
        createSvgEl("line", {
          x1: padLeft,
          x2: svgW - padRight,
          y1: y,
          y2: y,
          stroke: "var(--border)",
          "stroke-dasharray": i === 0 ? "none" : "3 3",
        })
      );

      const labelEl = createSvgEl("text", {
        x: padLeft - 8,
        y: y + 4,
        "text-anchor": "end",
        "font-size": "10.5",
        fill: "var(--text-muted)",
      });
      labelEl.textContent = `${state.settings.currency}${Math.round(val)}`;
      els.trendChart.appendChild(labelEl);
    }

    const slotW = plotW / buckets.length;
    const barW = Math.max(4, Math.min(38, slotW * 0.65));

    buckets.forEach((b, idx) => {
      const barH = maxVal > 0 ? (b.value / maxVal) * plotH : 0;
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + plotH - barH;

      const rect = createSvgEl("rect", {
        x,
        y: Math.max(padTop, y),
        width: barW,
        height: Math.max(b.value > 0 ? 3 : 0, barH),
        rx: Math.min(5, barW / 2),
        fill: "var(--primary)",
        class: "trend-bar",
      });

      rect.addEventListener("mouseenter", () => {
        els.trendTooltip.textContent = `${b.tooltipLabel}: ${formatMoney(b.value)}`;
        els.trendTooltip.classList.remove("hidden");
      });
      rect.addEventListener("mouseleave", () => {
        els.trendTooltip.classList.add("hidden");
      });

      els.trendChart.appendChild(rect);

      if (b.label) {
        const xLbl = createSvgEl("text", {
          x: padLeft + idx * slotW + slotW / 2,
          y: svgH - 8,
          "text-anchor": "middle",
          "font-size": "11",
          fill: "var(--text-muted)",
        });
        xLbl.textContent = b.label;
        els.trendChart.appendChild(xLbl);
      }
    });
  }

  function renderActiveFilterChips() {
    els.activeFilterChips.innerHTML = "";
    const chips = [];
    if (state.filters.category !== "all") {
      chips.push({
        label: `Category: ${state.filters.category}`,
        clear: () => {
          state.filters.category = "all";
          els.categoryFilter.value = "all";
          renderAll();
        },
      });
    }
    if (state.filters.method !== "all") {
      chips.push({
        label: `Method: ${state.filters.method}`,
        clear: () => {
          state.filters.method = "all";
          els.methodFilter.value = "all";
          renderAll();
        },
      });
    }
    if (state.filters.search.trim()) {
      chips.push({
        label: `Search: "${state.filters.search.trim()}"`,
        clear: () => {
          state.filters.search = "";
          els.searchInput.value = "";
          renderAll();
        },
      });
    }

    if (chips.length === 0) {
      els.activeFilterChips.classList.add("hidden");
      return;
    }

    els.activeFilterChips.classList.remove("hidden");
    chips.forEach((ch) => {
      const span = document.createElement("span");
      span.className = "filter-chip";
      span.textContent = ch.label;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", `Remove ${ch.label}`);
      btn.textContent = "×";
      btn.addEventListener("click", ch.clear);
      span.appendChild(btn);
      els.activeFilterChips.appendChild(span);
    });
  }

  function renderLedger(filtered) {
    els.transactionsBody.innerHTML = "";
    const filteredTotal = filtered.reduce((s, e) => s + e.amount, 0);
    els.ledgerSummaryText.textContent = `Showing ${filtered.length} ${
      filtered.length === 1 ? "expense" : "expenses"
    } totaling ${formatMoney(filteredTotal)}`;

    if (filtered.length === 0) {
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    filtered.forEach((exp) => {
      const tr = document.createElement("tr");

      const tdDate = document.createElement("td");
      tdDate.className = "cell-date";
      tdDate.textContent = formatDisplayDate(exp.date);

      const tdDesc = document.createElement("td");
      const mainDiv = document.createElement("div");
      mainDiv.className = "desc-main";
      const descText = document.createElement("span");
      descText.textContent = exp.description;
      mainDiv.appendChild(descText);
      if (exp.recurring && exp.recurring !== "none") {
        const tag = document.createElement("span");
        tag.className = "recurring-tag";
        tag.textContent = exp.recurring;
        mainDiv.appendChild(tag);
      }
      tdDesc.appendChild(mainDiv);
      if (exp.notes) {
        const notesDiv = document.createElement("div");
        notesDiv.className = "desc-notes";
        notesDiv.textContent = exp.notes;
        tdDesc.appendChild(notesDiv);
      }

      const tdCat = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "cat-badge";
      const dot = document.createElement("span");
      dot.className = "cat-dot";
      dot.style.backgroundColor = getCategoryColor(exp.category);
      const catText = document.createElement("span");
      catText.textContent = exp.category;
      badge.append(dot, catText);
      tdCat.appendChild(badge);

      const tdMethod = document.createElement("td");
      tdMethod.textContent = exp.paymentMethod;

      const tdAmount = document.createElement("td");
      tdAmount.className = "text-right cell-amount";
      tdAmount.textContent = formatMoney(exp.amount);

      const tdActions = document.createElement("td");
      tdActions.className = "text-right";
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.title = "Edit expense";
      editBtn.setAttribute("aria-label", `Edit ${exp.description}`);
      editBtn.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      editBtn.addEventListener("click", () => openExpenseModal(exp));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn";
      delBtn.title = "Delete expense";
      delBtn.setAttribute("aria-label", `Delete ${exp.description}`);
      delBtn.innerHTML =
        '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>';
      delBtn.addEventListener("click", () => handleDeleteExpense(exp));

      actionsWrap.append(editBtn, delBtn);
      tdActions.appendChild(actionsWrap);

      tr.append(tdDate, tdDesc, tdCat, tdMethod, tdAmount, tdActions);
      els.transactionsBody.appendChild(tr);
    });
  }

  function renderAll() {
    applyTheme(state.settings.theme || "light");
    els.modalCurrencySymbol.textContent = state.settings.currency;
    const periodInfo = getActivePeriodInfo();
    const periodExpenses = expensesInPeriod(periodInfo);
    const filtered = getFilteredTransactions(periodExpenses);

    renderKPIs(periodExpenses, periodInfo);
    renderCategoryDonut(periodExpenses, periodInfo);
    renderTrendChart(periodInfo);
    renderActiveFilterChips();
    renderLedger(filtered);
  }

  // Interactive Handlers
  function toggleCategoryFilter(cat) {
    state.filters.category = state.filters.category === cat ? "all" : cat;
    els.categoryFilter.value = state.filters.category;
    renderAll();
  }

  function resetAllFilters() {
    state.filters.search = "";
    state.filters.category = "all";
    state.filters.method = "all";
    els.searchInput.value = "";
    els.categoryFilter.value = "all";
    els.methodFilter.value = "all";
    renderAll();
  }

  function showToast(message, actionLabel = null, onAction = null) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    els.toastMessage.textContent = message;
    if (actionLabel && onAction) {
      els.toastActionBtn.textContent = actionLabel;
      els.toastActionBtn.classList.remove("hidden");
      els.toastActionBtn.onclick = () => {
        els.toast.classList.add("hidden");
        onAction();
      };
    } else {
      els.toastActionBtn.classList.add("hidden");
      els.toastActionBtn.onclick = null;
    }
    els.toast.classList.remove("hidden");
    state.toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 5500);
  }

  function openExpenseModal(existing = null) {
    els.formError.classList.add("hidden");
    if (existing) {
      els.expenseModalTitle.textContent = "Edit Expense";
      els.expenseIdInput.value = existing.id;
      els.amountInput.value = String(existing.amount);
      els.dateInput.value = existing.date;
      els.descriptionInput.value = existing.description;
      els.categoryInput.value = existing.category;
      els.methodInput.value = existing.paymentMethod;
      els.recurringInput.value = existing.recurring || "none";
      els.notesInput.value = existing.notes || "";
    } else {
      els.expenseModalTitle.textContent = "Add Expense";
      els.expenseIdInput.value = "";
      els.amountInput.value = "";
      els.dateInput.value = todayISO();
      els.descriptionInput.value = "";
      els.categoryInput.value =
        state.filters.category !== "all" ? state.filters.category : state.categories[0];
      els.methodInput.value = "Card";
      els.recurringInput.value = "none";
      els.notesInput.value = "";
    }
    els.expenseModal.classList.remove("hidden");
    els.amountInput.focus();
  }

  function closeExpenseModal() {
    els.expenseModal.classList.add("hidden");
  }

  async function handleSaveExpense(event) {
    event.preventDefault();
    els.formError.classList.add("hidden");

    const amount = Number(els.amountInput.value);
    const description = els.descriptionInput.value.trim();
    const expDate = els.dateInput.value;

    if (!Number.isFinite(amount) || amount <= 0) {
      els.formError.textContent = "Please enter an amount greater than 0.";
      els.formError.classList.remove("hidden");
      els.amountInput.focus();
      return;
    }
    if (!description) {
      els.formError.textContent = "Please enter a merchant or description.";
      els.formError.classList.remove("hidden");
      els.descriptionInput.focus();
      return;
    }
    if (!expDate) {
      els.formError.textContent = "Please select a date.";
      els.formError.classList.remove("hidden");
      els.dateInput.focus();
      return;
    }

    const payload = {
      amount: Math.round(amount * 100) / 100,
      description,
      category: els.categoryInput.value,
      date: expDate,
      paymentMethod: els.methodInput.value,
      recurring: els.recurringInput.value,
      notes: els.notesInput.value.trim(),
    };

    try {
      const existingId = els.expenseIdInput.value;
      if (existingId) {
        await updateExpense(existingId, payload);
        showToast("Expense updated.");
      } else {
        await createExpense(payload);
        showToast("Expense added.");
      }
      closeExpenseModal();
      renderAll();
    } catch (err) {
      els.formError.textContent = err.message || "Could not save expense.";
      els.formError.classList.remove("hidden");
    }
  }

  async function handleDeleteExpense(exp) {
    try {
      const removed = await deleteExpense(exp.id);
      renderAll();
      if (removed) {
        showToast(`Deleted "${removed.description}"`, "Undo", async () => {
          await createExpense({
            id: removed.id,
            description: removed.description,
            amount: removed.amount,
            category: removed.category,
            date: removed.date,
            paymentMethod: removed.paymentMethod,
            notes: removed.notes,
            recurring: removed.recurring,
          });
          renderAll();
          showToast("Expense restored.");
        });
      }
    } catch (err) {
      showToast(err.message || "Failed to delete expense.");
    }
  }

  function openSettingsModal() {
    els.confirmDangerBox.classList.add("hidden");
    state.pendingDangerAction = null;
    els.currencySelect.value = state.settings.currency || "$";
    els.monthlyBudgetInput.value = String(state.settings.monthlyBudget ?? 2500);

    els.categoryBudgetsGrid.innerHTML = "";
    state.categories.forEach((cat) => {
      const wrap = document.createElement("div");
      wrap.className = "form-field";
      const lbl = document.createElement("label");
      const inputId = `cat-budget-${cat.replace(/[^a-z0-9]/gi, "-").toLowerCase()}`;
      lbl.setAttribute("for", inputId);
      lbl.textContent = cat;
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.id = inputId;
      input.dataset.category = cat;
      input.value = String((state.settings.categoryBudgets || {})[cat] ?? 0);
      wrap.append(lbl, input);
      els.categoryBudgetsGrid.appendChild(wrap);
    });

    els.settingsModal.classList.remove("hidden");
  }

  function closeSettingsModal() {
    els.settingsModal.classList.add("hidden");
  }

  async function handleSaveSettings(event) {
    event.preventDefault();
    const categoryBudgets = {};
    els.categoryBudgetsGrid.querySelectorAll("input[data-category]").forEach((inp) => {
      categoryBudgets[inp.dataset.category] = Math.max(0, Number(inp.value) || 0);
    });
    const nextSettings = {
      currency: els.currencySelect.value,
      monthlyBudget: Math.max(0, Number(els.monthlyBudgetInput.value) || 0),
      categoryBudgets,
    };
    try {
      await persistSettings(nextSettings);
      closeSettingsModal();
      renderAll();
      showToast("Budget & settings saved.");
    } catch (err) {
      showToast(err.message || "Failed to save settings.");
    }
  }

  function exportCsv() {
    const periodExpenses = expensesInPeriod();
    const filtered = getFilteredTransactions(periodExpenses);
    if (filtered.length === 0) {
      showToast("No transactions to export.");
      return;
    }
    const headers = ["Date", "Description", "Category", "Payment Method", "Amount", "Frequency", "Notes"];
    const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = [
      headers.join(","),
      ...filtered.map((e) =>
        [
          e.date,
          e.description,
          e.category,
          e.paymentMethod,
          e.amount.toFixed(2),
          e.recurring || "none",
          e.notes || "",
        ]
          .map(escapeCell)
          .join(",")
      ),
    ];
    downloadFile(rows.join("\n"), `clearledger-expenses-${todayISO()}.csv`, "text/csv;charset=utf-8");
    showToast(`Exported ${filtered.length} transactions to CSV.`);
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      expenses: state.expenses,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `clearledger-backup-${todayISO()}.json`,
      "application/json"
    );
    showToast("Exported JSON backup.");
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const items = Array.isArray(parsed) ? parsed : parsed.expenses;
        if (!Array.isArray(items)) {
          throw new Error("JSON must contain an expenses array.");
        }
        await bulkAction("import", items);
        if (parsed.settings && typeof parsed.settings === "object") {
          await persistSettings(parsed.settings);
        }
        closeSettingsModal();
        renderAll();
        showToast(`Imported ${items.length} expenses.`);
      } catch (err) {
        showToast(err.message || "Invalid JSON backup file.");
      } finally {
        els.importJsonInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function askDangerConfirmation(action, message) {
    state.pendingDangerAction = action;
    els.confirmDangerText.textContent = message;
    els.confirmDangerBox.classList.remove("hidden");
  }

  async function executeDangerAction() {
    const action = state.pendingDangerAction;
    if (!action) return;
    els.confirmDangerBox.classList.add("hidden");
    state.pendingDangerAction = null;
    try {
      await bulkAction(action);
      closeSettingsModal();
      renderAll();
      showToast(action === "clear" ? "All expenses cleared." : "Sample data restored.");
    } catch (err) {
      showToast(err.message || "Action failed.");
    }
  }

  function bindEvents() {
    els.periodPreset.addEventListener("change", () => {
      state.periodPreset = els.periodPreset.value;
      if (state.periodPreset === "custom-month") {
        if (!state.customMonth) {
          state.customMonth = currentMonthKey();
          els.customMonthInput.value = state.customMonth;
        }
        els.customMonthInput.classList.remove("hidden");
      } else {
        els.customMonthInput.classList.add("hidden");
      }
      renderAll();
    });

    els.customMonthInput.addEventListener("change", () => {
      state.customMonth = els.customMonthInput.value || currentMonthKey();
      renderAll();
    });

    els.themeToggleBtn.addEventListener("click", async () => {
      const next = state.settings.theme === "dark" ? "light" : "dark";
      state.settings.theme = next;
      applyTheme(next);
      try {
        await persistSettings({ theme: next });
      } catch (_) {}
    });

    els.addExpenseBtn.addEventListener("click", () => openExpenseModal());
    els.emptyAddBtn.addEventListener("click", () => openExpenseModal());
    els.closeExpenseModalBtn.addEventListener("click", closeExpenseModal);
    els.cancelExpenseBtn.addEventListener("click", closeExpenseModal);
    els.expenseForm.addEventListener("submit", handleSaveExpense);

    document.querySelectorAll(".chip-btn[data-add-amount]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const delta = Number(btn.dataset.addAmount) || 0;
        const current = Number(els.amountInput.value) || 0;
        els.amountInput.value = (current + delta).toFixed(2);
        els.amountInput.focus();
      });
    });

    els.openSettingsBtn.addEventListener("click", openSettingsModal);
    els.quickBudgetEditBtn.addEventListener("click", openSettingsModal);
    els.closeSettingsModalBtn.addEventListener("click", closeSettingsModal);
    els.cancelSettingsBtn.addEventListener("click", closeSettingsModal);
    els.settingsForm.addEventListener("submit", handleSaveSettings);

    els.clearCategoryFilterBtn.addEventListener("click", () => {
      state.filters.category = "all";
      els.categoryFilter.value = "all";
      renderAll();
    });

    els.trendButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trendMode = btn.dataset.trend;
        els.trendButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderTrendChart(getActivePeriodInfo());
      });
    });

    els.searchInput.addEventListener("input", () => {
      state.filters.search = els.searchInput.value;
      renderAll();
    });

    els.categoryFilter.addEventListener("change", () => {
      state.filters.category = els.categoryFilter.value;
      renderAll();
    });

    els.methodFilter.addEventListener("change", () => {
      state.filters.method = els.methodFilter.value;
      renderAll();
    });

    els.sortSelect.addEventListener("change", () => {
      state.filters.sort = els.sortSelect.value;
      renderAll();
    });

    els.emptyResetBtn.addEventListener("click", resetAllFilters);
    els.exportCsvBtn.addEventListener("click", exportCsv);
    els.exportJsonBtn.addEventListener("click", exportJson);
    els.importJsonInput.addEventListener("change", handleImportJson);

    els.seedDataBtn.addEventListener("click", () =>
      askDangerConfirmation("seed", "Replace current expenses with sample data?")
    );
    els.clearAllBtn.addEventListener("click", () =>
      askDangerConfirmation("clear", "Delete all expenses permanently?")
    );
    els.confirmDangerCancelBtn.addEventListener("click", () => {
      els.confirmDangerBox.classList.add("hidden");
      state.pendingDangerAction = null;
    });
    els.confirmDangerProceedBtn.addEventListener("click", executeDangerAction);

    // Close modals on backdrop click
    [els.expenseModal, els.settingsModal].forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          backdrop.classList.add("hidden");
        }
      });
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeExpenseModal();
        closeSettingsModal();
        return;
      }
      const activeTag = document.activeElement ? document.activeElement.tagName : "";
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(activeTag);
      const modalOpen =
        !els.expenseModal.classList.contains("hidden") ||
        !els.settingsModal.classList.contains("hidden");
      if (typing || modalOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        els.searchInput.focus();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        openExpenseModal();
      }
    });
  }

  async function bootstrap() {
    bindEvents();
    await initData();
    populateCategorySelects();
    renderAll();
  }

  bootstrap();
})();

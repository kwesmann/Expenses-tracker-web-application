(() => {
    const CATEGORIES = window.__INITIAL_CATEGORIES__ || [
        "Food",
        "Transport",
        "Rent",
        "Bills",
        "Education",
        "Shopping",
        "Other",
    ];
    const TODAY = window.__TODAY__ || new Date().toISOString().slice(0, 10);

    const CATEGORY_META = {
        Food: {
            color: "#10b981",
            bg: "rgba(16, 185, 129, 0.16)",
            icon: '<path d="M7 3v6a2 2 0 004 0V3M9 3v14M14 3v6.5c0 1.4 1 2.5 2 2.5V17" stroke-linecap="round" stroke-linejoin="round"/>',
        },
        Transport: {
            color: "#38bdf8",
            bg: "rgba(56, 189, 248, 0.16)",
            icon: '<path d="M4 11l1.5-4.5A2 2 0 017.4 5h5.2a2 2 0 011.9 1.5L16 11M3.5 11h13a1 1 0 011 1v3h-1.5v-1.5h-12V15H2.5v-3a1 1 0 011-1z" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="13" r="0.8" fill="currentColor"/><circle cx="14" cy="13" r="0.8" fill="currentColor"/>',
        },
        Rent: {
            color: "#a78bfa",
            bg: "rgba(167, 139, 250, 0.16)",
            icon: '<path d="M3 9.5L10 3.5l7 6V16.5a1 1 0 01-1 1h-4v-4.5H8v4.5H4a1 1 0 01-1-1V9.5z" stroke-linecap="round" stroke-linejoin="round"/>',
        },
        Bills: {
            color: "#f59e0b",
            bg: "rgba(245, 158, 11, 0.16)",
            icon: '<path d="M11 2.5L5.5 10.5H10l-1 7 5.5-8H10l1-7z" stroke-linecap="round" stroke-linejoin="round"/>',
        },
        Education: {
            color: "#6366f1",
            bg: "rgba(99, 102, 241, 0.16)",
            icon: '<path d="M2.5 7.5L10 4l7.5 3.5L10 11 2.5 7.5zM5.5 9.2v4.3c0 1.4 2 2.5 4.5 2.5s4.5-1.1 4.5-2.5V9.2" stroke-linecap="round" stroke-linejoin="round"/>',
        },
        Shopping: {
            color: "#f43f5e",
            bg: "rgba(244, 63, 94, 0.16)",
            icon: '<path d="M5 6.5h10l1 10.5H4L5 6.5zM7.5 6.5V5a2.5 2.5 0 015 0v1.5" stroke-linecap="round" stroke-linejoin="round"/>',
        },
        Other: {
            color: "#94a3b8",
            bg: "rgba(148, 163, 184, 0.16)",
            icon: '<circle cx="5" cy="10" r="1.4" fill="currentColor"/><circle cx="10" cy="10" r="1.4" fill="currentColor"/><circle cx="15" cy="10" r="1.4" fill="currentColor"/>',
        },
    };

    const state = {
        month: TODAY.slice(0, 7),
        lastSpecificMonth: TODAY.slice(0, 7),
        category: "All",
        query: "",
        sort: "date_desc",
        dashboard: null,
        searchTimer: null,
        displayedValues: {},
    };

    // DOM Elements
    const el = {
        periodLabel: document.getElementById("period-label"),
        prevMonthBtn: document.getElementById("prev-month-btn"),
        nextMonthBtn: document.getElementById("next-month-btn"),
        periodToggleBtn: document.getElementById("period-toggle-btn"),
        allTimeBtn: document.getElementById("all-time-btn"),
        exportBtn: document.getElementById("export-btn"),
        themeToggleBtn: document.getElementById("theme-toggle-btn"),
        themeSun: document.getElementById("theme-icon-sun"),
        themeMoon: document.getElementById("theme-icon-moon"),
        focusAddBtn: document.getElementById("focus-add-btn"),

        kpiSpentLabel: document.getElementById("kpi-spent-label"),
        kpiDeltaBadge: document.getElementById("kpi-delta-badge"),
        kpiTotalSpent: document.getElementById("kpi-total-spent"),
        kpiSpentMeta: document.getElementById("kpi-spent-meta"),
        kpiRemainingBudget: document.getElementById("kpi-remaining-budget"),
        budgetProgressBar: document.getElementById("budget-progress-bar"),
        kpiBudgetMeta: document.getElementById("kpi-budget-meta"),
        editBudgetBtn: document.getElementById("edit-budget-btn"),
        kpiTopPct: document.getElementById("kpi-top-pct"),
        kpiTopCategory: document.getElementById("kpi-top-category"),
        kpiTopMeta: document.getElementById("kpi-top-meta"),
        kpiTxCount: document.getElementById("kpi-tx-count"),
        kpiDailyAvg: document.getElementById("kpi-daily-avg"),
        kpiDailyMeta: document.getElementById("kpi-daily-meta"),

        donutSvg: document.getElementById("donut-svg"),
        donutCenterLabel: document.getElementById("donut-center-label"),
        donutCenterValue: document.getElementById("donut-center-value"),
        donutCenterSub: document.getElementById("donut-center-sub"),
        categoryLegend: document.getElementById("category-legend"),
        clearCatFilterBtn: document.getElementById("clear-cat-filter-btn"),

        trendTitle: document.getElementById("trend-title"),
        trendSubtitle: document.getElementById("trend-subtitle"),
        trendWrap: document.getElementById("trend-wrap"),
        trendSvg: document.getElementById("trend-svg"),
        chartTooltip: document.getElementById("chart-tooltip"),

        expenseForm: document.getElementById("expense-form"),
        titleInput: document.getElementById("title"),
        amountInput: document.getElementById("amount"),
        categoryInput: document.getElementById("category"),
        dateInput: document.getElementById("date"),
        notesInput: document.getElementById("notes"),
        submitBtn: document.getElementById("submit-expense-btn"),
        formCategoryPicker: document.getElementById("form-category-picker"),

        ledgerSummarySub: document.getElementById("ledger-summary-sub"),
        filteredTotalPill: document.getElementById("filtered-total-pill"),
        searchInput: document.getElementById("search-input"),
        sortSelect: document.getElementById("sort-select"),
        filterPills: document.getElementById("filter-pills"),
        txList: document.getElementById("tx-list"),

        editModal: document.getElementById("edit-modal"),
        editForm: document.getElementById("edit-form"),
        editId: document.getElementById("edit-id"),
        editTitle: document.getElementById("edit-title"),
        editAmount: document.getElementById("edit-amount"),
        editDate: document.getElementById("edit-date"),
        editCategory: document.getElementById("edit-category"),
        editNotes: document.getElementById("edit-notes"),
        closeEditModal: document.getElementById("close-edit-modal"),
        cancelEditBtn: document.getElementById("cancel-edit-btn"),

        budgetModal: document.getElementById("budget-modal"),
        budgetForm: document.getElementById("budget-form"),
        budgetInput: document.getElementById("budget-input"),
        closeBudgetModal: document.getElementById("close-budget-modal"),
        cancelBudgetBtn: document.getElementById("cancel-budget-btn"),

        toastRegion: document.getElementById("toast-region"),
    };

    function formatCurrency(val) {
        const num = Number(val) || 0;
        return `GH₵ ${num.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    }

    function formatMonthLabel(ym) {
        if (ym === "all") return "All Time";
        const [y, m] = ym.split("-").map(Number);
        const dt = new Date(y, m - 1, 1);
        return dt.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }

    function formatDateNice(isoDate) {
        const [y, m, d] = isoDate.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        return dt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    }

    function shiftMonth(ym, delta) {
        const [y, m] = ym.split("-").map(Number);
        const dt = new Date(y, m - 1 + delta, 1);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    }

    function getCategoryMeta(cat) {
        return CATEGORY_META[cat] || CATEGORY_META.Other;
    }

    function createCategorySvg(cat) {
        const meta = getCategoryMeta(cat);
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 20 20");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.7");
        svg.innerHTML = meta.icon;
        return svg;
    }

    function animateCurrency(node, key, targetVal, prefix = "") {
        const startVal = state.displayedValues[key] ?? 0;
        const duration = 340;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = startVal + (targetVal - startVal) * eased;
            node.textContent = `${prefix}${formatCurrency(current)}`;
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                state.displayedValues[key] = targetVal;
                node.textContent = `${prefix}${formatCurrency(targetVal)}`;
            }
        }
        requestAnimationFrame(step);
    }

    function showToast(message, type = "info", actionLabel = null, onAction = null) {
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;

        const textSpan = document.createElement("span");
        textSpan.textContent = message;
        toast.appendChild(textSpan);

        let timer = setTimeout(() => toast.remove(), 4600);

        if (actionLabel && typeof onAction === "function") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "toast-action";
            btn.textContent = actionLabel;
            btn.addEventListener("click", () => {
                clearTimeout(timer);
                toast.remove();
                onAction();
            });
            toast.appendChild(btn);
        }

        el.toastRegion.appendChild(toast);
    }

    // Theme handling
    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("sbp_theme", theme);
        const isDark = theme === "dark";
        el.themeSun.classList.toggle("hidden", !isDark);
        el.themeMoon.classList.toggle("hidden", isDark);
    }

    function initTheme() {
        const saved = localStorage.getItem("sbp_theme");
        applyTheme(saved === "light" ? "light" : "dark");
    }

    // Render static category pickers
    function renderCategoryPicker() {
        el.formCategoryPicker.innerHTML = "";
        const selected = el.categoryInput.value || "Food";

        CATEGORIES.forEach((cat) => {
            const meta = getCategoryMeta(cat);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `cat-pill-option${cat === selected ? " selected" : ""}`;
            btn.style.setProperty("--cat-color", meta.color);
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", String(cat === selected));

            const dot = document.createElement("span");
            dot.className = "cat-icon-dot";
            dot.style.background = meta.bg;
            dot.style.color = meta.color;
            dot.appendChild(createCategorySvg(cat));

            const label = document.createElement("span");
            label.textContent = cat;

            btn.append(dot, label);
            btn.addEventListener("click", () => {
                el.categoryInput.value = cat;
                renderCategoryPicker();
            });
            el.formCategoryPicker.appendChild(btn);
        });
    }

    function renderFilterPills() {
        el.filterPills.innerHTML = "";
        const items = ["All", ...CATEGORIES];
        items.forEach((cat) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `filter-pill${state.category === cat ? " active" : ""}`;
            btn.textContent = cat;
            btn.addEventListener("click", () => {
                state.category = cat;
                refreshDashboard();
            });
            el.filterPills.appendChild(btn);
        });
        el.clearCatFilterBtn.classList.toggle("hidden", state.category === "All");
    }

    // Fetch Dashboard
    async function refreshDashboard() {
        const params = new URLSearchParams({
            month: state.month,
            category: state.category,
            q: state.query,
            sort: state.sort,
        });

        try {
            const res = await fetch(`/api/dashboard?${params.toString()}`);
            if (!res.ok) throw new Error("Failed to load expenses");
            const data = await res.json();
            state.dashboard = data;
            renderAll(data);
        } catch (err) {
            showToast(err.message || "Could not refresh dashboard.", "error");
        }
    }

    function renderAll(data) {
        renderPeriodControls();
        renderFilterPills();
        renderKpis(data.summary);
        renderDonut(data.breakdown, data.summary.period_total);
        renderTrend(data.trend, data.summary);
        renderTransactions(data);
    }

    function renderPeriodControls() {
        const isAll = state.month === "all";
        el.periodLabel.textContent = formatMonthLabel(state.month);
        el.allTimeBtn.classList.toggle("active", isAll);
        el.prevMonthBtn.disabled = isAll;
        el.nextMonthBtn.disabled = isAll;
    }

    function renderKpis(summary) {
        const isAll = summary.month === "all";
        el.kpiSpentLabel.textContent = isAll ? "All-Time Spend" : "Monthly Spend";
        animateCurrency(el.kpiTotalSpent, "period_total", summary.period_total);

        // Delta badge vs last month
        el.kpiDeltaBadge.className = "trend-badge";
        if (isAll) {
            el.kpiDeltaBadge.textContent = `${summary.tx_count} total`;
            el.kpiSpentMeta.textContent = "Combined across every recorded month";
        } else if (summary.delta_pct === null) {
            el.kpiDeltaBadge.textContent = "Baseline";
            el.kpiSpentMeta.textContent = "No previous month activity to compare";
        } else {
            const sign = summary.delta_pct > 0 ? "+" : "";
            el.kpiDeltaBadge.textContent = `${sign}${summary.delta_pct}% vs prev`;
            el.kpiDeltaBadge.classList.add(summary.delta_pct > 0 ? "up" : "down");
            el.kpiSpentMeta.textContent = `Prev month: ${formatCurrency(summary.prev_month_total)}`;
        }

        // Monthly Plan / Budget card
        const remaining = summary.remaining_budget;
        const pct = Math.min(summary.budget_used_pct, 100);
        el.budgetProgressBar.style.width = `${pct}%`;
        el.budgetProgressBar.className = "budget-fill";
        if (summary.budget_used_pct >= 100) {
            el.budgetProgressBar.classList.add("over");
        } else if (summary.budget_used_pct >= 75) {
            el.budgetProgressBar.classList.add("warn");
        }

        if (isAll) {
            el.kpiRemainingBudget.textContent = formatCurrency(summary.monthly_budget);
            el.kpiBudgetMeta.textContent = "Monthly ceiling target (switch to a month to track)";
        } else if (remaining >= 0) {
            animateCurrency(el.kpiRemainingBudget, "remaining_budget", remaining);
            el.kpiBudgetMeta.textContent = `${summary.budget_used_pct}% used of ${formatCurrency(summary.monthly_budget)} plan`;
        } else {
            animateCurrency(
                el.kpiRemainingBudget,
                "remaining_budget",
                Math.abs(remaining),
                "Over "
            );
            el.kpiBudgetMeta.textContent = `Exceeded ${formatCurrency(summary.monthly_budget)} plan (${summary.budget_used_pct}%)`;
        }

        // Top Category
        if (summary.top_category) {
            el.kpiTopCategory.textContent = summary.top_category.category;
            el.kpiTopPct.textContent = `${summary.top_category.percentage}%`;
            el.kpiTopMeta.textContent = `${formatCurrency(summary.top_category.amount)} across ${summary.top_category.count} item${summary.top_category.count === 1 ? "" : "s"}`;
        } else {
            el.kpiTopCategory.textContent = "No data yet";
            el.kpiTopPct.textContent = "—";
            el.kpiTopMeta.textContent = "Add an expense to see breakdown";
        }

        // Daily average & count
        el.kpiTxCount.textContent = `${summary.tx_count} item${summary.tx_count === 1 ? "" : "s"}`;
        animateCurrency(el.kpiDailyAvg, "daily_avg", summary.daily_avg);
        el.kpiDailyMeta.textContent = summary.active_days
            ? `Across ${summary.active_days} active spending day${summary.active_days === 1 ? "" : "s"}`
            : "No active spending days in period";
    }

    function setDonutCenter(label, value, sub) {
        el.donutCenterLabel.textContent = label;
        el.donutCenterValue.textContent = value;
        el.donutCenterSub.textContent = sub;
    }

    function renderDonut(breakdown, periodTotal) {
        el.donutSvg.innerHTML = "";
        el.categoryLegend.innerHTML = "";

        const cx = 110;
        const cy = 110;
        const r = 78;
        const circumference = 2 * Math.PI * r;

        // Background track ring
        const bgRing = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        bgRing.setAttribute("cx", cx);
        bgRing.setAttribute("cy", cy);
        bgRing.setAttribute("r", r);
        bgRing.setAttribute("fill", "none");
        bgRing.setAttribute("stroke", "var(--bg-subtle)");
        bgRing.setAttribute("stroke-width", "26");
        el.donutSvg.appendChild(bgRing);

        if (!breakdown.length || periodTotal <= 0) {
            setDonutCenter("Total", formatCurrency(0), "No expenses");
            const empty = document.createElement("div");
            empty.className = "legend-empty";
            empty.textContent = "Category breakdown appears here once you log expenses for this period.";
            el.categoryLegend.appendChild(empty);
            return;
        }

        const defaultSub = state.category === "All"
            ? `${breakdown.length} categor${breakdown.length === 1 ? "y" : "ies"}`
            : `Filtered: ${state.category}`;
        setDonutCenter("Total", formatCurrency(periodTotal), defaultSub);

        let offset = 0;
        const gap = breakdown.length > 1 ? 3 : 0;

        breakdown.forEach((item) => {
            const meta = getCategoryMeta(item.category);
            const rawLen = (item.amount / periodTotal) * circumference;
            const segLen = Math.max(rawLen - gap, 2);

            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle.setAttribute("cx", cx);
            circle.setAttribute("cy", cy);
            circle.setAttribute("r", r);
            circle.setAttribute("stroke", meta.color);
            circle.setAttribute("stroke-dasharray", `${segLen} ${circumference}`);
            circle.setAttribute("stroke-dashoffset", String(-offset));

            const isSelected = state.category === item.category;
            const isDimmed = state.category !== "All" && !isSelected;
            circle.setAttribute(
                "class",
                `donut-segment${isSelected ? " active" : ""}${isDimmed ? " dimmed" : ""}`
            );

            const focusSlice = () => {
                setDonutCenter(
                    item.category,
                    formatCurrency(item.amount),
                    `${item.percentage}% (${item.count})`
                );
            };
            const resetSlice = () => {
                setDonutCenter("Total", formatCurrency(periodTotal), defaultSub);
            };
            const toggleSlice = () => {
                state.category = state.category === item.category ? "All" : item.category;
                refreshDashboard();
            };

            circle.addEventListener("mouseenter", focusSlice);
            circle.addEventListener("mouseleave", resetSlice);
            circle.addEventListener("click", toggleSlice);
            el.donutSvg.appendChild(circle);

            // Legend button
            const row = document.createElement("button");
            row.type = "button";
            row.className = `legend-item${isSelected ? " active" : ""}`;

            const dot = document.createElement("span");
            dot.className = "legend-dot";
            dot.style.background = meta.color;

            const nameWrap = document.createElement("span");
            const name = document.createElement("span");
            name.className = "legend-name";
            name.textContent = item.category;
            const pct = document.createElement("span");
            pct.className = "legend-pct";
            pct.textContent = `${item.percentage}%`;
            nameWrap.append(name, pct);

            const amt = document.createElement("span");
            amt.className = "legend-amt";
            amt.textContent = formatCurrency(item.amount);

            row.append(dot, nameWrap, amt);
            row.addEventListener("mouseenter", focusSlice);
            row.addEventListener("mouseleave", resetSlice);
            row.addEventListener("click", toggleSlice);
            el.categoryLegend.appendChild(row);

            offset += rawLen;
        });
    }

    function renderTrend(trend, summary) {
        const svg = el.trendSvg;
        svg.innerHTML = "";
        el.chartTooltip.classList.add("hidden");

        const isAll = summary.month === "all";
        el.trendTitle.textContent = isAll ? "Monthly Spending History" : "Daily Spending Pulse";
        el.trendSubtitle.textContent = isAll
            ? "Hover bars to inspect monthly totals"
            : "Hover any day to inspect activity";

        const W = 620;
        const H = 200;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

        const padL = 12;
        const padR = 12;
        const padT = 18;
        const padB = 26;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        if (!trend.length || trend.every((d) => d.amount === 0)) {
            const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
            text.setAttribute("x", W / 2);
            text.setAttribute("y", H / 2);
            text.setAttribute("text-anchor", "middle");
            text.setAttribute("fill", "var(--text-muted)");
            text.setAttribute("font-size", "13");
            text.textContent = "No spending trend to plot for this period yet.";
            svg.appendChild(text);
            return;
        }

        // Gradient definition
        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
        grad.setAttribute("id", "barGrad");
        grad.setAttribute("x1", "0");
        grad.setAttribute("y1", "0");
        grad.setAttribute("x2", "0");
        grad.setAttribute("y2", "1");
        const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop1.setAttribute("offset", "0%");
        stop1.setAttribute("stop-color", "#34d399");
        const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
        stop2.setAttribute("offset", "100%");
        stop2.setAttribute("stop-color", "#059669");
        grad.append(stop1, stop2);
        defs.appendChild(grad);
        svg.appendChild(defs);

        const maxVal = Math.max(...trend.map((d) => d.amount), 1);

        // Subtle horizontal grid lines
        [0.25, 0.5, 0.75, 1].forEach((ratio) => {
            const y = padT + plotH * (1 - ratio);
            const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
            line.setAttribute("x1", padL);
            line.setAttribute("x2", W - padR);
            line.setAttribute("y1", y);
            line.setAttribute("y2", y);
            line.setAttribute("stroke", "var(--border)");
            line.setAttribute("stroke-width", "1");
            svg.appendChild(line);
        });

        // Average active day reference line
        const avgVal = summary.daily_avg;
        if (!isAll && avgVal > 0 && avgVal <= maxVal) {
            const avgY = padT + plotH * (1 - avgVal / maxVal);
            const avgLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
            avgLine.setAttribute("x1", padL);
            avgLine.setAttribute("x2", W - padR);
            avgLine.setAttribute("y1", avgY);
            avgLine.setAttribute("y2", avgY);
            avgLine.setAttribute("stroke", "var(--accent)");
            avgLine.setAttribute("stroke-width", "1.4");
            avgLine.setAttribute("stroke-dasharray", "4 4");
            avgLine.setAttribute("opacity", "0.75");
            svg.appendChild(avgLine);
        }

        const slotW = plotW / trend.length;
        const barW = Math.max(Math.min(slotW * 0.62, 30), 4);
        const labelStep = trend.length > 16 ? 5 : trend.length > 10 ? 2 : 1;

        trend.forEach((pt, idx) => {
            const xCenter = padL + slotW * idx + slotW / 2;
            const barH = pt.amount > 0 ? Math.max((pt.amount / maxVal) * plotH, 4) : 2;
            const x = xCenter - barW / 2;
            const y = padT + plotH - barH;

            const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            rect.setAttribute("x", x);
            rect.setAttribute("y", y);
            rect.setAttribute("width", barW);
            rect.setAttribute("height", barH);
            rect.setAttribute("rx", Math.min(barW / 2, 5));
            rect.setAttribute(
                "fill",
                pt.amount > 0 ? "url(#barGrad)" : "var(--bg-subtle)"
            );
            rect.setAttribute("class", "trend-bar");

            // Invisible taller hit target for easy hovering on zero/small days
            const hit = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            hit.setAttribute("x", padL + slotW * idx);
            hit.setAttribute("y", padT);
            hit.setAttribute("width", slotW);
            hit.setAttribute("height", plotH + padB);
            hit.setAttribute("fill", "transparent");
            hit.style.cursor = "pointer";

            const showTip = () => {
                const wrapRect = el.trendWrap.getBoundingClientRect();
                const leftPct = (xCenter / W) * 100;
                const topPx = Math.max((y / H) * wrapRect.height - 8, 28);
                el.chartTooltip.innerHTML = "";
                const dSpan = document.createElement("span");
                dSpan.textContent = pt.full_label;
                const vStrong = document.createElement("strong");
                vStrong.textContent = formatCurrency(pt.amount);
                el.chartTooltip.append(dSpan, vStrong);
                el.chartTooltip.style.left = `${Math.min(Math.max(leftPct, 10), 90)}%`;
                el.chartTooltip.style.top = `${topPx}px`;
                el.chartTooltip.classList.remove("hidden");
            };

            const hideTip = () => {
                el.chartTooltip.classList.add("hidden");
            };

            hit.addEventListener("mouseenter", showTip);
            hit.addEventListener("mouseleave", hideTip);

            svg.append(rect, hit);

            if (idx % labelStep === 0 || idx === trend.length - 1) {
                const lbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
                lbl.setAttribute("x", xCenter);
                lbl.setAttribute("y", H - 6);
                lbl.setAttribute("text-anchor", "middle");
                lbl.setAttribute("fill", "var(--text-dim)");
                lbl.setAttribute("font-size", "10.5");
                lbl.textContent = pt.label;
                svg.appendChild(lbl);
            }
        });
    }

    function renderTransactions(data) {
        const { expenses, summary, available_months } = data;
        el.ledgerSummarySub.textContent = `Showing ${expenses.length} transaction${expenses.length === 1 ? "" : "s"}`;
        el.filteredTotalPill.textContent = formatCurrency(summary.filtered_total);
        el.txList.innerHTML = "";

        if (!expenses.length) {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            empty.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <rect x="3" y="5" width="18" height="14" rx="3"/>
                    <path d="M3 10h18M7 15h4" stroke-linecap="round"/>
                </svg>
            `;
            const h3 = document.createElement("h3");
            const p = document.createElement("p");

            const hasAnyInDb = available_months && available_months.length > 0;
            if (!hasAnyInDb) {
                h3.textContent = "Your ledger is fresh";
                p.textContent = "Add your first expense on the left, or load sample Ghanaian Cedi data to explore the charts.";

                const seedBtn = document.createElement("button");
                seedBtn.type = "button";
                seedBtn.className = "primary-btn";
                seedBtn.textContent = "Load Sample Expenses";
                seedBtn.addEventListener("click", handleSeedSample);
                empty.append(h3, p, seedBtn);
            } else {
                h3.textContent = "No matching transactions";
                p.textContent = "Try clearing your search/category filter or switching to another month.";
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "ghost-btn";
                btn.textContent = "View All Time";
                btn.addEventListener("click", () => {
                    state.month = "all";
                    state.category = "All";
                    state.query = "";
                    el.searchInput.value = "";
                    refreshDashboard();
                });
                empty.append(h3, p, btn);
            }

            el.txList.appendChild(empty);
            return;
        }

        expenses.forEach((tx, idx) => {
            const meta = getCategoryMeta(tx.category);
            const row = document.createElement("article");
            row.className = "tx-row";
            row.style.animationDelay = `${Math.min(idx * 25, 220)}ms`;

            const iconBox = document.createElement("div");
            iconBox.className = "tx-icon";
            iconBox.style.background = meta.bg;
            iconBox.style.color = meta.color;
            iconBox.appendChild(createCategorySvg(tx.category));

            const main = document.createElement("div");
            main.className = "tx-main";

            const titleEl = document.createElement("div");
            titleEl.className = "tx-title";
            titleEl.textContent = tx.title;

            const sub = document.createElement("div");
            sub.className = "tx-sub";

            const catTag = document.createElement("span");
            catTag.className = "tx-cat-tag";
            catTag.style.color = meta.color;
            catTag.textContent = tx.category;

            const dateSpan = document.createElement("span");
            dateSpan.textContent = formatDateNice(tx.date);

            sub.append(catTag, dateSpan);
            if (tx.notes) {
                const noteSpan = document.createElement("span");
                noteSpan.className = "tx-note";
                noteSpan.textContent = `• ${tx.notes}`;
                noteSpan.title = tx.notes;
                sub.appendChild(noteSpan);
            }
            main.append(titleEl, sub);

            const amtEl = document.createElement("div");
            amtEl.className = "tx-amount";
            amtEl.textContent = formatCurrency(tx.amount);

            const actions = document.createElement("div");
            actions.className = "tx-actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "tx-action-btn";
            editBtn.title = "Edit expense";
            editBtn.setAttribute("aria-label", `Edit ${tx.title}`);
            editBtn.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M13.8 3.8a1.8 1.8 0 012.5 2.5L7 15.6l-3.5.9.9-3.5 9.4-9.2z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            editBtn.addEventListener("click", () => openEditModal(tx));

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "tx-action-btn delete";
            delBtn.title = "Delete expense";
            delBtn.setAttribute("aria-label", `Delete ${tx.title}`);
            delBtn.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4.5 6h11M8 6V4.5a1 1 0 011-1h2a1 1 0 011 1V6m-5.5 0l.7 10a1 1 0 001 .9h3.6a1 1 0 001-.9l.7-10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
            delBtn.addEventListener("click", () => handleDeleteExpense(tx));

            actions.append(editBtn, delBtn);
            row.append(iconBox, main, amtEl, actions);
            el.txList.appendChild(row);
        });
    }

    // Actions
    async function handleAddExpense(event) {
        event.preventDefault();
        const payload = {
            title: el.titleInput.value.trim(),
            amount: el.amountInput.value,
            category: el.categoryInput.value,
            date: el.dateInput.value,
            notes: el.notesInput.value.trim(),
        };

        const amtNum = Number(payload.amount);
        if (!payload.title || !Number.isFinite(amtNum) || amtNum <= 0) {
            showToast("Enter an expense name and an amount above GH₵ 0.", "error");
            el.titleInput.focus();
            return;
        }

        el.submitBtn.disabled = true;
        try {
            const res = await fetch("/api/expenses", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Could not add expense.");

            // Switch view to the recorded month if currently viewing another specific month
            const addedMonth = payload.date.slice(0, 7);
            if (state.month !== "all" && state.month !== addedMonth) {
                state.month = addedMonth;
                state.lastSpecificMonth = addedMonth;
            }

            el.titleInput.value = "";
            el.amountInput.value = "";
            el.notesInput.value = "";
            showToast(`Added "${data.expense.title}" (${formatCurrency(data.expense.amount)})`, "success");
            await refreshDashboard();
        } catch (err) {
            showToast(err.message, "error");
        } finally {
            el.submitBtn.disabled = false;
        }
    }

    async function handleDeleteExpense(tx) {
        try {
            const res = await fetch(`/api/expenses/${tx.id}`, { method: "DELETE" });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to delete expense.");

            await refreshDashboard();
            showToast(`Removed "${tx.title}"`, "info", "Undo", async () => {
                await fetch("/api/expenses", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        title: data.deleted.title,
                        amount: data.deleted.amount,
                        category: data.deleted.category,
                        date: data.deleted.date,
                        notes: data.deleted.notes,
                    }),
                });
                await refreshDashboard();
                showToast(`Restored "${data.deleted.title}"`, "success");
            });
        } catch (err) {
            showToast(err.message, "error");
        }
    }

    function openEditModal(tx) {
        el.editId.value = tx.id;
        el.editTitle.value = tx.title;
        el.editAmount.value = tx.amount;
        el.editDate.value = tx.date;
        el.editCategory.value = tx.category;
        el.editNotes.value = tx.notes || "";
        el.editModal.classList.remove("hidden");
        el.editTitle.focus();
    }

    function closeEditModal() {
        el.editModal.classList.add("hidden");
    }

    async function handleEditSubmit(event) {
        event.preventDefault();
        const id = el.editId.value;
        const payload = {
            title: el.editTitle.value.trim(),
            amount: el.editAmount.value,
            category: el.editCategory.value,
            date: el.editDate.value,
            notes: el.editNotes.value.trim(),
        };

        try {
            const res = await fetch(`/api/expenses/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Could not update expense.");
            closeEditModal();
            showToast(`Updated "${data.expense.title}"`, "success");
            await refreshDashboard();
        } catch (err) {
            showToast(err.message, "error");
        }
    }

    function openBudgetModal() {
        const currentBudget = state.dashboard?.summary?.monthly_budget ?? window.__INITIAL_BUDGET__ ?? 2500;
        el.budgetInput.value = currentBudget;
        el.budgetModal.classList.remove("hidden");
        el.budgetInput.focus();
        el.budgetInput.select();
    }

    function closeBudgetModal() {
        el.budgetModal.classList.add("hidden");
    }

    async function handleBudgetSubmit(event) {
        event.preventDefault();
        try {
            const res = await fetch("/api/budget", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ monthly_budget: el.budgetInput.value }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Invalid budget.");
            closeBudgetModal();
            showToast(`Monthly plan updated to ${formatCurrency(data.monthly_budget)}`, "success");
            await refreshDashboard();
        } catch (err) {
            showToast(err.message, "error");
        }
    }

    async function handleSeedSample() {
        try {
            const res = await fetch("/api/seed", { method: "POST" });
            if (!res.ok) throw new Error("Could not load sample data.");
            showToast("Loaded sample expenses!", "success");
            await refreshDashboard();
        } catch (err) {
            showToast(err.message, "error");
        }
    }

    function bindEvents() {
        el.themeToggleBtn.addEventListener("click", () => {
            const current = document.documentElement.getAttribute("data-theme");
            applyTheme(current === "dark" ? "light" : "dark");
        });

        el.prevMonthBtn.addEventListener("click", () => {
            if (state.month === "all") return;
            state.month = shiftMonth(state.month, -1);
            state.lastSpecificMonth = state.month;
            refreshDashboard();
        });

        el.nextMonthBtn.addEventListener("click", () => {
            if (state.month === "all") return;
            state.month = shiftMonth(state.month, 1);
            state.lastSpecificMonth = state.month;
            refreshDashboard();
        });

        el.allTimeBtn.addEventListener("click", () => {
            if (state.month === "all") {
                state.month = state.lastSpecificMonth;
            } else {
                state.lastSpecificMonth = state.month;
                state.month = "all";
            }
            refreshDashboard();
        });

        el.periodToggleBtn.addEventListener("click", () => {
            el.allTimeBtn.click();
        });

        el.exportBtn.addEventListener("click", () => {
            const params = new URLSearchParams({
                month: state.month,
                category: state.category,
                q: state.query,
                sort: state.sort,
            });
            window.location.href = `/api/export.csv?${params.toString()}`;
        });

        el.focusAddBtn.addEventListener("click", () => {
            el.titleInput.scrollIntoView({ behavior: "smooth", block: "center" });
            el.titleInput.focus();
        });

        el.clearCatFilterBtn.addEventListener("click", () => {
            state.category = "All";
            refreshDashboard();
        });

        // Quick amount chips
        document.querySelectorAll(".quick-amounts .amt-chip").forEach((btn) => {
            btn.addEventListener("click", () => {
                const inc = Number(btn.dataset.add || 0);
                const cur = Number(el.amountInput.value || 0);
                el.amountInput.value = (cur + inc).toFixed(2);
                el.amountInput.focus();
            });
        });

        // Budget preset chips
        document.querySelectorAll(".budget-presets .amt-chip").forEach((btn) => {
            btn.addEventListener("click", () => {
                el.budgetInput.value = btn.dataset.budget || "2500";
            });
        });

        el.expenseForm.addEventListener("submit", handleAddExpense);
        el.editForm.addEventListener("submit", handleEditSubmit);
        el.budgetForm.addEventListener("submit", handleBudgetSubmit);

        el.editBudgetBtn.addEventListener("click", openBudgetModal);
        el.closeEditModal.addEventListener("click", closeEditModal);
        el.cancelEditBtn.addEventListener("click", closeEditModal);
        el.closeBudgetModal.addEventListener("click", closeBudgetModal);
        el.cancelBudgetBtn.addEventListener("click", closeBudgetModal);

        [el.editModal, el.budgetModal].forEach((backdrop) => {
            backdrop.addEventListener("click", (e) => {
                if (e.target === backdrop) {
                    backdrop.classList.add("hidden");
                }
            });
        });

        el.searchInput.addEventListener("input", () => {
            clearTimeout(state.searchTimer);
            state.searchTimer = setTimeout(() => {
                state.query = el.searchInput.value.trim();
                refreshDashboard();
            }, 160);
        });

        el.sortSelect.addEventListener("change", () => {
            state.sort = el.sortSelect.value;
            refreshDashboard();
        });

        // Global shortcuts: N = new expense, / = search, Escape = close modals
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                closeEditModal();
                closeBudgetModal();
                return;
            }
            const tag = document.activeElement?.tagName;
            const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
            if (isTyping) return;

            if (e.key === "n" || e.key === "N") {
                e.preventDefault();
                el.titleInput.focus();
            } else if (e.key === "/") {
                e.preventDefault();
                el.searchInput.focus();
            }
        });
    }

    initTheme();
    renderCategoryPicker();
    bindEvents();
    refreshDashboard();
})();

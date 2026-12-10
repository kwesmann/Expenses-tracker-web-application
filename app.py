import csv
import io
import math
import sqlite3
from datetime import date, datetime, timedelta

from flask import Flask, Response, jsonify, redirect, render_template, request, url_for

app = Flask(__name__)
DATABASE = "expenses.db"

CATEGORIES = [
    "Food",
    "Transport",
    "Rent",
    "Bills",
    "Education",
    "Shopping",
    "Other",
]

DEFAULT_MONTHLY_BUDGET = 2500.00


def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                amount REAL NOT NULL CHECK(amount > 0),
                category TEXT NOT NULL,
                date TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT ''
            )
            """
        )

        # Safely migrate existing tables that predate the notes column.
        columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(expenses)").fetchall()
        }
        if "notes" not in columns:
            conn.execute(
                "ALTER TABLE expenses ADD COLUMN notes TEXT NOT NULL DEFAULT ''"
            )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO settings (key, value)
            VALUES ('monthly_budget', ?)
            """,
            (f"{DEFAULT_MONTHLY_BUDGET:.2f}",),
        )


def parse_expense_payload(data):
    title = str(data.get("title", "")).strip()
    category = str(data.get("category", "")).strip()
    expense_date = str(data.get("date", "")).strip()
    notes = str(data.get("notes", "")).strip()

    try:
        amount = float(data.get("amount", ""))
        if not math.isfinite(amount) or amount <= 0 or amount > 1_000_000_000:
            raise ValueError
        amount = round(amount, 2)
    except (ValueError, TypeError):
        return None, "Please enter a valid positive amount."

    if not title or len(title) > 120:
        return None, "Expense name must be between 1 and 120 characters."

    if category not in CATEGORIES:
        return None, "Please select a valid category."

    try:
        datetime.strptime(expense_date, "%Y-%m-%d")
    except ValueError:
        return None, "Please provide a valid date (YYYY-MM-DD)."

    if len(notes) > 240:
        return None, "Notes must be 240 characters or fewer."

    return {
        "title": title,
        "amount": amount,
        "category": category,
        "date": expense_date,
        "notes": notes,
    }, None


def get_monthly_budget(conn):
    row = conn.execute(
        "SELECT value FROM settings WHERE key = 'monthly_budget'"
    ).fetchone()
    if row is None:
        return DEFAULT_MONTHLY_BUDGET
    try:
        val = float(row["value"])
        return val if math.isfinite(val) and val > 0 else DEFAULT_MONTHLY_BUDGET
    except (ValueError, TypeError):
        return DEFAULT_MONTHLY_BUDGET


def previous_month_key(month_key):
    year, month = map(int, month_key.split("-"))
    if month == 1:
        return f"{year - 1:04d}-12"
    return f"{year:04d}-{month - 1:02d}"


def build_filter_clause(month, category, query):
    clauses = []
    params = []

    if month and month != "all":
        clauses.append("substr(date, 1, 7) = ?")
        params.append(month)

    if category and category != "All":
        clauses.append("category = ?")
        params.append(category)

    if query:
        like = f"%{query}%"
        clauses.append("(title LIKE ? OR notes LIKE ? OR category LIKE ?)")
        params.extend([like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params


SORT_OPTIONS = {
    "date_desc": "date DESC, id DESC",
    "date_asc": "date ASC, id ASC",
    "amount_desc": "amount DESC, date DESC, id DESC",
    "amount_asc": "amount ASC, date DESC, id DESC",
    "title_asc": "LOWER(title) ASC, date DESC, id DESC",
}


def row_to_dict(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "amount": round(float(row["amount"]), 2),
        "category": row["category"],
        "date": row["date"],
        "notes": row["notes"] or "",
    }


def build_dashboard_payload(month="all", category="All", query="", sort="date_desc"):
    init_db()
    order_by = SORT_OPTIONS.get(sort, SORT_OPTIONS["date_desc"])

    with get_db() as conn:
        budget = get_monthly_budget(conn)

        # Period-scoped rows (ignoring category/search filter so charts reflect the selected timeframe)
        period_where, period_params = build_filter_clause(month, "All", "")
        period_rows = conn.execute(
            f"SELECT * FROM expenses {period_where} ORDER BY date DESC, id DESC",
            period_params,
        ).fetchall()

        # Fully filtered rows for the ledger table
        list_where, list_params = build_filter_clause(month, category, query)
        filtered_rows = conn.execute(
            f"SELECT * FROM expenses {list_where} ORDER BY {order_by}",
            list_params,
        ).fetchall()

        available_months = [
            row["ym"]
            for row in conn.execute(
                "SELECT DISTINCT substr(date, 1, 7) AS ym FROM expenses ORDER BY ym DESC"
            ).fetchall()
            if row["ym"]
        ]

        # Previous month total for comparison when viewing a specific month
        prev_month_total = None
        if month and month != "all":
            prev_key = previous_month_key(month)
            prev_month_total = round(
                float(
                    conn.execute(
                        "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE substr(date, 1, 7) = ?",
                        (prev_key,),
                    ).fetchone()[0]
                ),
                2,
            )

        all_time_total = round(
            float(
                conn.execute("SELECT COALESCE(SUM(amount), 0) FROM expenses").fetchone()[0]
            ),
            2,
        )

    period_total = round(sum(float(r["amount"]) for r in period_rows), 2)
    filtered_total = round(sum(float(r["amount"]) for r in filtered_rows), 2)
    tx_count = len(period_rows)
    active_days = len({r["date"] for r in period_rows})
    daily_avg = round(period_total / active_days, 2) if active_days else 0.0

    # Category breakdown for the selected period
    cat_totals = {cat: 0.0 for cat in CATEGORIES}
    cat_counts = {cat: 0 for cat in CATEGORIES}
    for r in period_rows:
        cat = r["category"]
        if cat not in cat_totals:
            cat_totals[cat] = 0.0
            cat_counts[cat] = 0
        cat_totals[cat] += float(r["amount"])
        cat_counts[cat] += 1

    breakdown = []
    for cat, amt in cat_totals.items():
        if amt > 0:
            pct = round((amt / period_total) * 100, 1) if period_total > 0 else 0.0
            breakdown.append(
                {
                    "category": cat,
                    "amount": round(amt, 2),
                    "count": cat_counts[cat],
                    "percentage": pct,
                }
            )
    breakdown.sort(key=lambda item: item["amount"], reverse=True)
    top_category = breakdown[0] if breakdown else None

    # Trend series: daily bars for a selected month, monthly bars for "all"
    trend = []
    if month and month != "all":
        year, m = map(int, month.split("-"))
        if m == 12:
            days_in_month = 31
        else:
            days_in_month = (date(year, m + 1, 1) - timedelta(days=1)).day

        daily_map = {f"{month}-{d:02d}": 0.0 for d in range(1, days_in_month + 1)}
        for r in period_rows:
            if r["date"] in daily_map:
                daily_map[r["date"]] += float(r["amount"])

        for day_str, amt in daily_map.items():
            trend.append(
                {
                    "key": day_str,
                    "label": str(int(day_str.split("-")[2])),
                    "full_label": datetime.strptime(day_str, "%Y-%m-%d").strftime(
                        "%b %d, %Y"
                    ),
                    "amount": round(amt, 2),
                }
            )
    else:
        monthly_map = {}
        for r in period_rows:
            ym = r["date"][:7]
            monthly_map[ym] = monthly_map.get(ym, 0.0) + float(r["amount"])
        for ym in sorted(monthly_map.keys()):
            trend.append(
                {
                    "key": ym,
                    "label": datetime.strptime(ym + "-01", "%Y-%m-%d").strftime("%b %y"),
                    "full_label": datetime.strptime(ym + "-01", "%Y-%m-%d").strftime(
                        "%B %Y"
                    ),
                    "amount": round(monthly_map[ym], 2),
                }
            )

    delta_pct = None
    if prev_month_total is not None and prev_month_total > 0:
        delta_pct = round(((period_total - prev_month_total) / prev_month_total) * 100, 1)

    return {
        "expenses": [row_to_dict(r) for r in filtered_rows],
        "categories": CATEGORIES,
        "available_months": available_months,
        "summary": {
            "month": month,
            "period_total": period_total,
            "filtered_total": filtered_total,
            "all_time_total": all_time_total,
            "monthly_budget": round(budget, 2),
            "remaining_budget": round(budget - period_total, 2),
            "budget_used_pct": round((period_total / budget) * 100, 1)
            if budget > 0
            else 0.0,
            "tx_count": tx_count,
            "filtered_count": len(filtered_rows),
            "daily_avg": daily_avg,
            "active_days": active_days,
            "top_category": top_category,
            "prev_month_total": prev_month_total,
            "delta_pct": delta_pct,
        },
        "breakdown": breakdown,
        "trend": trend,
    }


@app.route("/")
def index():
    init_db()
    with get_db() as conn:
        expenses = conn.execute(
            "SELECT * FROM expenses ORDER BY date DESC, id DESC"
        ).fetchall()
        total = conn.execute(
            "SELECT COALESCE(SUM(amount), 0) FROM expenses"
        ).fetchone()[0]
        monthly_budget = get_monthly_budget(conn)

    return render_template(
        "index.html",
        expenses=expenses,
        total=total,
        monthly_budget=monthly_budget,
        categories=CATEGORIES,
        today=date.today().isoformat(),
    )


@app.route("/add", methods=["POST"])
def add_expense():
    init_db()
    parsed, err = parse_expense_payload(request.form)
    if err:
        return err, 400

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO expenses (title, amount, category, date, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                parsed["title"],
                parsed["amount"],
                parsed["category"],
                parsed["date"],
                parsed["notes"],
            ),
        )

    return redirect(url_for("index"))


@app.route("/delete/<int:expense_id>", methods=["POST"])
def delete_expense(expense_id):
    init_db()
    with get_db() as conn:
        conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))
    return redirect(url_for("index"))


@app.route("/api/dashboard", methods=["GET"])
def api_dashboard():
    month = request.args.get("month", "all").strip() or "all"
    category = request.args.get("category", "All").strip() or "All"
    query = request.args.get("q", "").strip()
    sort = request.args.get("sort", "date_desc").strip()
    return jsonify(build_dashboard_payload(month, category, query, sort))


@app.route("/api/expenses", methods=["POST"])
def api_add_expense():
    init_db()
    payload = request.get_json(silent=True) or {}
    parsed, err = parse_expense_payload(payload)
    if err:
        return jsonify({"error": err}), 400

    with get_db() as conn:
        cursor = conn.execute(
            """
            INSERT INTO expenses (title, amount, category, date, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                parsed["title"],
                parsed["amount"],
                parsed["category"],
                parsed["date"],
                parsed["notes"],
            ),
        )
        new_row = conn.execute(
            "SELECT * FROM expenses WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()

    return jsonify({"expense": row_to_dict(new_row)}), 201


@app.route("/api/expenses/<int:expense_id>", methods=["PUT"])
def api_update_expense(expense_id):
    init_db()
    payload = request.get_json(silent=True) or {}
    parsed, err = parse_expense_payload(payload)
    if err:
        return jsonify({"error": err}), 400

    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM expenses WHERE id = ?", (expense_id,)
        ).fetchone()
        if existing is None:
            return jsonify({"error": "Expense not found."}), 404

        conn.execute(
            """
            UPDATE expenses
            SET title = ?, amount = ?, category = ?, date = ?, notes = ?
            WHERE id = ?
            """,
            (
                parsed["title"],
                parsed["amount"],
                parsed["category"],
                parsed["date"],
                parsed["notes"],
                expense_id,
            ),
        )
        updated = conn.execute(
            "SELECT * FROM expenses WHERE id = ?", (expense_id,)
        ).fetchone()

    return jsonify({"expense": row_to_dict(updated)})


@app.route("/api/expenses/<int:expense_id>", methods=["DELETE"])
def api_delete_expense(expense_id):
    init_db()
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM expenses WHERE id = ?", (expense_id,)
        ).fetchone()
        if row is None:
            return jsonify({"error": "Expense not found."}), 404
        deleted = row_to_dict(row)
        conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))

    return jsonify({"deleted": deleted})


@app.route("/api/budget", methods=["PUT"])
def api_update_budget():
    init_db()
    payload = request.get_json(silent=True) or {}
    try:
        budget = float(payload.get("monthly_budget", ""))
        if not math.isfinite(budget) or budget <= 0 or budget > 1_000_000_000:
            raise ValueError
        budget = round(budget, 2)
    except (ValueError, TypeError):
        return jsonify({"error": "Please enter a valid positive budget amount."}), 400

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO settings (key, value) VALUES ('monthly_budget', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
            """,
            (f"{budget:.2f}",),
        )

    return jsonify({"monthly_budget": budget})


@app.route("/api/seed", methods=["POST"])
def api_seed():
    init_db()
    today = date.today()
    prev_month_end = today.replace(day=1) - timedelta(days=1)

    def safe_day(ref_date, day_num):
        max_day = ref_date.day if ref_date.month != today.month else today.day
        clamped = min(day_num, max(1, max_day))
        return ref_date.replace(day=clamped).isoformat()

    samples = [
        ("Monthly Apartment Rent", 950.00, "Rent", safe_day(today, 1), "Accra East Legon studio"),
        ("Makola Fresh Groceries", 185.50, "Food", safe_day(today, 2), "Produce, rice & spices"),
        ("ECG Prepaid Power", 140.00, "Bills", safe_day(today, 3), "Electricity top-up"),
        ("Bolt Rides & Trotro", 68.00, "Transport", safe_day(today, 5), "Weekly commute"),
        ("MTN Fibre Broadband", 220.00, "Bills", safe_day(today, 6), "Home internet plan"),
        ("Online Python Course", 160.00, "Education", safe_day(today, 7), "Advanced backend track"),
        ("Waakye & Grilled Tilapia", 74.50, "Food", safe_day(today, 8), "Lunch with team"),
        ("Sneakers & Casual Shirt", 245.00, "Shopping", safe_day(today, 9), "Weekend mall run"),
        ("Pharmacy & Essentials", 52.00, "Other", today.isoformat(), "Vitamins and supplies"),
        ("Previous Month Rent", 950.00, "Rent", prev_month_end.replace(day=1).isoformat(), "Last month housing"),
        ("Supermarket Restock", 210.00, "Food", prev_month_end.replace(day=12).isoformat(), "Monthly pantry"),
        ("Utility & Water Bills", 175.00, "Bills", prev_month_end.replace(day=18).isoformat(), "Water + power"),
        ("Fuel & Car Wash", 190.00, "Transport", prev_month_end.replace(day=22).isoformat(), "Full tank"),
    ]

    with get_db() as conn:
        conn.executemany(
            """
            INSERT INTO expenses (title, amount, category, date, notes)
            VALUES (?, ?, ?, ?, ?)
            """,
            samples,
        )

    return jsonify({"inserted": len(samples)}), 201


@app.route("/api/export.csv", methods=["GET"])
def api_export_csv():
    init_db()
    month = request.args.get("month", "all").strip() or "all"
    category = request.args.get("category", "All").strip() or "All"
    query = request.args.get("q", "").strip()
    sort = request.args.get("sort", "date_desc").strip()
    order_by = SORT_OPTIONS.get(sort, SORT_OPTIONS["date_desc"])

    where_sql, params = build_filter_clause(month, category, query)
    with get_db() as conn:
        rows = conn.execute(
            f"SELECT * FROM expenses {where_sql} ORDER BY {order_by}", params
        ).fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Title", "Category", "Date", "Amount (GHS)", "Notes"])
    for r in rows:
        writer.writerow(
            [
                r["id"],
                r["title"],
                r["category"],
                r["date"],
                f"{float(r['amount']):.2f}",
                r["notes"] or "",
            ]
        )

    filename = f"staybyplan-{month}.csv"
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


if __name__ == "__main__":
    init_db()
    app.run(debug=True)

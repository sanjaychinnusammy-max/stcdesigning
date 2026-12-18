"""ClearLedger — Personal Expense Tracker local server and SQLite API."""

from __future__ import annotations

import contextlib
import json
import mimetypes
import os
import sqlite3
import threading
import uuid
from datetime import date, datetime, timedelta
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
DEFAULT_DB_PATH = BASE_DIR / "expenses.db"

DEFAULT_CATEGORIES = [
    "Food & Dining",
    "Housing & Utilities",
    "Transport",
    "Shopping",
    "Entertainment",
    "Health & Fitness",
    "Subscriptions",
    "Travel",
    "Other",
]

DEFAULT_SETTINGS: dict[str, Any] = {
    "currency": "$",
    "monthlyBudget": 2500.0,
    "theme": "light",
    "categoryBudgets": {
        "Food & Dining": 600.0,
        "Housing & Utilities": 1000.0,
        "Transport": 250.0,
        "Shopping": 300.0,
        "Entertainment": 150.0,
        "Health & Fitness": 150.0,
        "Subscriptions": 100.0,
        "Travel": 200.0,
        "Other": 150.0,
    },
}


def build_sample_expenses(reference_date: date | None = None) -> list[dict[str, Any]]:
    """Generate realistic sample expenses anchored to the reference month."""
    today = reference_date or date.today()
    first_of_month = today.replace(day=1)
    prev_month_end = first_of_month - timedelta(days=1)

    def d_cur(day_offset: int) -> str:
        target = min(today, first_of_month + timedelta(days=day_offset))
        return target.isoformat()

    def d_prev(day_num: int) -> str:
        clamped = min(day_num, prev_month_end.day)
        return prev_month_end.replace(day=clamped).isoformat()

    samples = [
        ("Monthly Apartment Rent", 950.00, "Housing & Utilities", d_cur(0), "Bank Transfer", "December rent", "monthly"),
        ("Whole Foods Market", 84.35, "Food & Dining", d_cur(1), "Card", "Weekly groceries and produce", "none"),
        ("City Metro Pass", 48.00, "Transport", d_cur(1), "Digital Wallet", "Monthly transit reload", "monthly"),
        ("Blue Bottle Coffee", 6.75, "Food & Dining", d_cur(2), "Card", "Morning latte", "none"),
        ("Cloud Storage & Music", 16.99, "Subscriptions", d_cur(3), "Card", "Streaming + 200GB plan", "monthly"),
        ("Electric & Fiber Internet", 112.40, "Housing & Utilities", d_cur(3), "Bank Transfer", "Auto-pay utility bill", "monthly"),
        ("Running Shoes", 118.00, "Health & Fitness", d_cur(4), "Card", "Replacement trainers", "none"),
        ("Sushi Dinner with Friends", 56.80, "Food & Dining", d_cur(5), "Digital Wallet", "Split bill", "none"),
        ("Cinema Tickets", 28.50, "Entertainment", d_cur(5), "Card", "Evening screening", "none"),
        ("Rideshare Airport Trip", 34.20, "Transport", d_cur(6), "Digital Wallet", "Early morning ride", "none"),
        ("Monthly Apartment Rent", 950.00, "Housing & Utilities", d_prev(1), "Bank Transfer", "Previous month rent", "monthly"),
        ("Trader Joe's Groceries", 92.15, "Food & Dining", d_prev(6), "Card", "Pantry restock", "none"),
        ("Pharmacy & Vitamins", 31.40, "Health & Fitness", d_prev(11), "Card", "Prescription + supplements", "none"),
        ("Winter Jacket", 145.00, "Shopping", d_prev(15), "Card", "Seasonal outerwear", "none"),
        ("Weekend Train Ticket", 64.00, "Travel", d_prev(20), "Digital Wallet", "Day trip round-trip", "none"),
        ("Electric & Fiber Internet", 109.80, "Housing & Utilities", d_prev(24), "Bank Transfer", "Utility bill", "monthly"),
    ]

    now_iso = datetime.now().isoformat(timespec="seconds")
    return [
        {
            "id": str(uuid.uuid4()),
            "description": desc,
            "amount": amount,
            "category": cat,
            "date": exp_date,
            "paymentMethod": method,
            "notes": notes,
            "recurring": recurring,
            "createdAt": now_iso,
        }
        for desc, amount, cat, exp_date, method, notes, recurring in samples
    ]


class ExpenseStore:
    """Thread-safe SQLite persistence layer for ClearLedger."""

    def __init__(self, db_path: Path = DEFAULT_DB_PATH) -> None:
        self.db_path = Path(db_path)
        self._lock = threading.Lock()
        self._init_db()

    @contextlib.contextmanager
    def _session(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._lock, self._session() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS expenses (
                    id TEXT PRIMARY KEY,
                    description TEXT NOT NULL,
                    amount REAL NOT NULL,
                    category TEXT NOT NULL,
                    date TEXT NOT NULL,
                    payment_method TEXT NOT NULL,
                    notes TEXT NOT NULL DEFAULT '',
                    recurring TEXT NOT NULL DEFAULT 'none',
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
                """
            )
            existing_settings = conn.execute("SELECT COUNT(*) FROM settings").fetchone()[0]
            if existing_settings == 0:
                self._write_settings(conn, DEFAULT_SETTINGS)
                samples = build_sample_expenses()
                self._insert_many_expenses(conn, samples)
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
                    ("seeded", json.dumps(True)),
                )
            conn.commit()

    def _write_settings(self, conn: sqlite3.Connection, settings: dict[str, Any]) -> None:
        for key in ("currency", "monthlyBudget", "theme", "categoryBudgets"):
            if key in settings:
                conn.execute(
                    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
                    (key, json.dumps(settings[key])),
                )

    def _insert_many_expenses(self, conn: sqlite3.Connection, items: list[dict[str, Any]]) -> None:
        conn.executemany(
            """
            INSERT OR REPLACE INTO expenses
            (id, description, amount, category, date, payment_method, notes, recurring, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    item["id"],
                    item["description"],
                    float(item["amount"]),
                    item["category"],
                    item["date"],
                    item.get("paymentMethod", "Card"),
                    item.get("notes", ""),
                    item.get("recurring", "none"),
                    item.get("createdAt", datetime.now().isoformat(timespec="seconds")),
                )
                for item in items
            ],
        )

    @staticmethod
    def _row_to_expense(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "description": row["description"],
            "amount": round(float(row["amount"]), 2),
            "category": row["category"],
            "date": row["date"],
            "paymentMethod": row["payment_method"],
            "notes": row["notes"],
            "recurring": row["recurring"],
            "createdAt": row["created_at"],
        }

    def get_state(self) -> dict[str, Any]:
        with self._lock, self._session() as conn:
            rows = conn.execute(
                "SELECT * FROM expenses ORDER BY date DESC, created_at DESC"
            ).fetchall()
            expenses = [self._row_to_expense(r) for r in rows]

            settings = dict(DEFAULT_SETTINGS)
            settings["categoryBudgets"] = dict(DEFAULT_SETTINGS["categoryBudgets"])
            for row in conn.execute("SELECT key, value FROM settings").fetchall():
                key = row["key"]
                if key == "seeded":
                    continue
                settings[key] = json.loads(row["value"])

            return {
                "expenses": expenses,
                "settings": settings,
                "categories": DEFAULT_CATEGORIES,
            }

    @staticmethod
    def validate_expense_payload(payload: dict[str, Any]) -> dict[str, Any]:
        description = str(payload.get("description", "")).strip()
        if not description:
            raise ValueError("Description is required.")

        try:
            amount = round(float(payload.get("amount", 0)), 2)
        except (TypeError, ValueError) as exc:
            raise ValueError("Amount must be a valid number.") from exc
        if amount <= 0:
            raise ValueError("Amount must be greater than zero.")

        category = str(payload.get("category", "Other")).strip() or "Other"
        exp_date = str(payload.get("date", "")).strip()
        try:
            date.fromisoformat(exp_date)
        except ValueError as exc:
            raise ValueError("Date must be in YYYY-MM-DD format.") from exc

        payment_method = str(payload.get("paymentMethod", "Card")).strip() or "Card"
        notes = str(payload.get("notes", "")).strip()
        recurring = str(payload.get("recurring", "none")).strip().lower()
        if recurring not in {"none", "weekly", "monthly"}:
            recurring = "none"

        return {
            "description": description[:120],
            "amount": amount,
            "category": category,
            "date": exp_date,
            "paymentMethod": payment_method,
            "notes": notes[:400],
            "recurring": recurring,
        }

    def create_expense(self, payload: dict[str, Any]) -> dict[str, Any]:
        clean = self.validate_expense_payload(payload)
        expense = {
            "id": str(payload.get("id") or uuid.uuid4()),
            **clean,
            "createdAt": datetime.now().isoformat(timespec="seconds"),
        }
        with self._lock, self._session() as conn:
            self._insert_many_expenses(conn, [expense])
            conn.commit()
        return expense

    def update_expense(self, expense_id: str, payload: dict[str, Any]) -> dict[str, Any] | None:
        clean = self.validate_expense_payload(payload)
        with self._lock, self._session() as conn:
            existing = conn.execute(
                "SELECT created_at FROM expenses WHERE id = ?", (expense_id,)
            ).fetchone()
            if existing is None:
                return None
            conn.execute(
                """
                UPDATE expenses
                SET description = ?, amount = ?, category = ?, date = ?,
                    payment_method = ?, notes = ?, recurring = ?
                WHERE id = ?
                """,
                (
                    clean["description"],
                    clean["amount"],
                    clean["category"],
                    clean["date"],
                    clean["paymentMethod"],
                    clean["notes"],
                    clean["recurring"],
                    expense_id,
                ),
            )
            conn.commit()
            return {
                "id": expense_id,
                **clean,
                "createdAt": existing["created_at"],
            }

    def delete_expense(self, expense_id: str) -> bool:
        with self._lock, self._session() as conn:
            cur = conn.execute("DELETE FROM expenses WHERE id = ?", (expense_id,))
            conn.commit()
            return cur.rowcount > 0

    def bulk_action(self, action: str, items: list[dict[str, Any]] | None = None) -> dict[str, Any]:
        with self._lock, self._session() as conn:
            if action == "clear":
                conn.execute("DELETE FROM expenses")
                conn.commit()
            elif action == "seed":
                conn.execute("DELETE FROM expenses")
                self._insert_many_expenses(conn, build_sample_expenses())
                conn.commit()
            elif action == "import":
                if not isinstance(items, list):
                    raise ValueError("Expected a list of expenses to import.")
                normalized: list[dict[str, Any]] = []
                for raw in items:
                    clean = self.validate_expense_payload(raw)
                    normalized.append(
                        {
                            "id": str(raw.get("id") or uuid.uuid4()),
                            **clean,
                            "createdAt": str(
                                raw.get("createdAt") or datetime.now().isoformat(timespec="seconds")
                            ),
                        }
                    )
                self._insert_many_expenses(conn, normalized)
                conn.commit()
            else:
                raise ValueError(f"Unsupported bulk action: {action}")
        return self.get_state()

    def update_settings(self, payload: dict[str, Any]) -> dict[str, Any]:
        current = self.get_state()["settings"]

        if "currency" in payload and str(payload["currency"]).strip():
            current["currency"] = str(payload["currency"]).strip()[:4]

        if "monthlyBudget" in payload:
            try:
                budget = round(float(payload["monthlyBudget"]), 2)
            except (TypeError, ValueError) as exc:
                raise ValueError("Monthly budget must be a valid number.") from exc
            if budget < 0:
                raise ValueError("Monthly budget cannot be negative.")
            current["monthlyBudget"] = budget

        if "theme" in payload and payload["theme"] in {"light", "dark"}:
            current["theme"] = payload["theme"]

        if "categoryBudgets" in payload and isinstance(payload["categoryBudgets"], dict):
            updated_cats = dict(current.get("categoryBudgets", {}))
            for cat, val in payload["categoryBudgets"].items():
                try:
                    num = round(float(val), 2)
                except (TypeError, ValueError) as exc:
                    raise ValueError(f"Budget for {cat} must be numeric.") from exc
                if num < 0:
                    raise ValueError(f"Budget for {cat} cannot be negative.")
                updated_cats[str(cat)] = num
            current["categoryBudgets"] = updated_cats

        with self._lock, self._session() as conn:
            self._write_settings(conn, current)
            conn.commit()
        return current


def make_handler(store: ExpenseStore, static_dir: Path = STATIC_DIR) -> type[BaseHTTPRequestHandler]:
    """Create an HTTP request handler bound to a specific ExpenseStore instance."""

    class ClearLedgerHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args: Any) -> None:
            # Keep server stdout clean and predictable.
            return

        def _send_json(self, status: int, data: Any) -> None:
            body = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _read_json(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                parsed = json.loads(raw.decode("utf-8"))
            except json.JSONDecodeError as exc:
                raise ValueError("Invalid JSON request body.") from exc
            if not isinstance(parsed, dict):
                raise ValueError("Request body must be a JSON object.")
            return parsed

        def _serve_static(self, req_path: str) -> None:
            rel = "index.html" if req_path in {"", "/"} else req_path.lstrip("/")
            target = (static_dir / rel).resolve()
            if not str(target).startswith(str(static_dir.resolve())) or not target.is_file():
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Not found"})
                return
            mime_type, _ = mimetypes.guess_type(str(target))
            content = target.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", f"{mime_type or 'application/octet-stream'}; charset=utf-8")
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(content)

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            if path == "/api/health":
                self._send_json(HTTPStatus.OK, {"status": "ok"})
                return
            if path == "/api/state":
                self._send_json(HTTPStatus.OK, store.get_state())
                return
            self._serve_static(path)

        def do_POST(self) -> None:
            path = urlparse(self.path).path
            try:
                body = self._read_json()
                if path == "/api/expenses":
                    created = store.create_expense(body)
                    self._send_json(HTTPStatus.CREATED, created)
                    return
                if path == "/api/expenses/bulk":
                    action = str(body.get("action", "")).strip()
                    state = store.bulk_action(action, body.get("items"))
                    self._send_json(HTTPStatus.OK, state)
                    return
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})

        def do_PUT(self) -> None:
            path = urlparse(self.path).path
            try:
                body = self._read_json()
                if path == "/api/settings":
                    settings = store.update_settings(body)
                    self._send_json(HTTPStatus.OK, settings)
                    return
                if path.startswith("/api/expenses/"):
                    expense_id = path.removeprefix("/api/expenses/").strip("/")
                    updated = store.update_expense(expense_id, body)
                    if updated is None:
                        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Expense not found"})
                        return
                    self._send_json(HTTPStatus.OK, updated)
                    return
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})

        def do_DELETE(self) -> None:
            path = urlparse(self.path).path
            if path.startswith("/api/expenses/"):
                expense_id = path.removeprefix("/api/expenses/").strip("/")
                deleted = store.delete_expense(expense_id)
                if not deleted:
                    self._send_json(HTTPStatus.NOT_FOUND, {"error": "Expense not found"})
                    return
                self._send_json(HTTPStatus.OK, {"deleted": expense_id})
                return
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})

    return ClearLedgerHandler


def run_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    store = ExpenseStore(DEFAULT_DB_PATH)
    server = ThreadingHTTPServer((host, port), make_handler(store, STATIC_DIR))
    print(f"ClearLedger running at http://{host}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    env_port = int(os.environ.get("PORT", "8000"))
    run_server(port=env_port)

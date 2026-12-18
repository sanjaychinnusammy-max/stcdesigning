"""Unit and HTTP integration tests for ClearLedger server."""

from __future__ import annotations

import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import server


class ExpenseServerTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmpdir.name) / "test_expenses.db"
        self.store = server.ExpenseStore(self.db_path)
        handler = server.make_handler(self.store, server.STATIC_DIR)
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.port = self.httpd.server_address[1]
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=2)
        self.tmpdir.cleanup()

    def _request(self, method: str, path: str, payload: dict | None = None) -> tuple[int, dict]:
        url = f"http://127.0.0.1:{self.port}{path}"
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        headers = {"Content-Type": "application/json"} if payload is not None else {}
        req = Request(url, data=data, headers=headers, method=method)
        try:
            with urlopen(req) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8"))
        except HTTPError as err:
            return err.code, json.loads(err.read().decode("utf-8"))

    def test_health_and_initial_seeded_state(self) -> None:
        status, health = self._request("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(health["status"], "ok")

        status, state = self._request("GET", "/api/state")
        self.assertEqual(status, 200)
        self.assertGreater(len(state["expenses"]), 0)
        self.assertEqual(state["settings"]["currency"], "$")
        self.assertIn("Food & Dining", state["categories"])

    def test_create_update_delete_expense_lifecycle(self) -> None:
        status, created = self._request(
            "POST",
            "/api/expenses",
            {
                "description": "Artisan Bakery",
                "amount": 14.5,
                "category": "Food & Dining",
                "date": "2026-12-06",
                "paymentMethod": "Card",
                "notes": "Croissants",
                "recurring": "none",
            },
        )
        self.assertEqual(status, 201)
        exp_id = created["id"]
        self.assertEqual(created["amount"], 14.5)

        status, updated = self._request(
            "PUT",
            f"/api/expenses/{exp_id}",
            {
                "description": "Artisan Bakery & Coffee",
                "amount": 18.25,
                "category": "Food & Dining",
                "date": "2026-12-06",
                "paymentMethod": "Digital Wallet",
                "notes": "Updated receipt",
                "recurring": "weekly",
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(updated["amount"], 18.25)
        self.assertEqual(updated["recurring"], "weekly")

        status, deleted = self._request("DELETE", f"/api/expenses/{exp_id}")
        self.assertEqual(status, 200)
        self.assertEqual(deleted["deleted"], exp_id)

        status, missing = self._request("DELETE", f"/api/expenses/{exp_id}")
        self.assertEqual(status, 404)
        self.assertIn("error", missing)

    def test_validation_rejects_invalid_payloads(self) -> None:
        status, err = self._request(
            "POST",
            "/api/expenses",
            {
                "description": "Bad Expense",
                "amount": -10,
                "category": "Other",
                "date": "2026-12-06",
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("greater than zero", err["error"])

        status, err_date = self._request(
            "POST",
            "/api/expenses",
            {
                "description": "Bad Date",
                "amount": 10,
                "category": "Other",
                "date": "not-a-date",
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("YYYY-MM-DD", err_date["error"])

    def test_settings_and_bulk_operations(self) -> None:
        status, settings = self._request(
            "PUT",
            "/api/settings",
            {
                "currency": "€",
                "monthlyBudget": 3200,
                "theme": "dark",
                "categoryBudgets": {"Food & Dining": 700},
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(settings["currency"], "€")
        self.assertEqual(settings["monthlyBudget"], 3200.0)
        self.assertEqual(settings["theme"], "dark")
        self.assertEqual(settings["categoryBudgets"]["Food & Dining"], 700.0)

        status, cleared = self._request("POST", "/api/expenses/bulk", {"action": "clear"})
        self.assertEqual(status, 200)
        self.assertEqual(len(cleared["expenses"]), 0)

        status, imported = self._request(
            "POST",
            "/api/expenses/bulk",
            {
                "action": "import",
                "items": [
                    {
                        "description": "Imported Train",
                        "amount": 22.0,
                        "category": "Travel",
                        "date": "2026-12-01",
                        "paymentMethod": "Card",
                    }
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(imported["expenses"]), 1)
        self.assertEqual(imported["expenses"][0]["description"], "Imported Train")

    def test_static_files_served(self) -> None:
        for path in ("/", "/styles.css", "/app.js"):
            url = f"http://127.0.0.1:{self.port}{path}"
            with urlopen(url) as resp:
                self.assertEqual(resp.status, 200)
                self.assertGreater(len(resp.read()), 100)


if __name__ == "__main__":
    unittest.main()

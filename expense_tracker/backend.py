import sqlite3
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "expenses.db"

app = FastAPI(title="SpendWise Backend API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_type TEXT NOT NULL,
                title TEXT NOT NULL,
                amount REAL NOT NULL,
                category TEXT NOT NULL,
                tx_date TEXT NOT NULL
            )
            """
        )
        conn.commit()


class TransactionCreate(BaseModel):
    tx_type: str = Field(..., pattern="^(expense|income)$")
    title: str = Field(..., min_length=1, max_length=200)
    amount: float = Field(..., gt=0)
    category: str = Field(..., min_length=1, max_length=100)
    tx_date: str = Field(..., min_length=4, max_length=30)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/transactions")
def list_transactions(
    tx_type: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
):
    query = "SELECT id, tx_type, title, amount, category, tx_date FROM transactions WHERE 1=1"
    params: list = []

    if tx_type and tx_type.lower() in ("expense", "income"):
        query += " AND tx_type = ?"
        params.append(tx_type.lower())

    if category and category.lower() != "all":
        query += " AND category = ?"
        params.append(category)

    if search and search.strip():
        query += " AND (LOWER(title) LIKE ? OR LOWER(category) LIKE ?)"
        term = f"%{search.strip().lower()}%"
        params.extend([term, term])

    query += " ORDER BY id DESC"

    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
        items = [dict(r) for r in rows]

    total_income = sum(x["amount"] for x in items if x["tx_type"] == "income")
    total_expense = sum(x["amount"] for x in items if x["tx_type"] == "expense")

    return {
        "transactions": items,
        "summary": {
            "income": round(total_income, 2),
            "expense": round(total_expense, 2),
            "balance": round(total_income - total_expense, 2),
        },
    }


@app.post("/api/transactions", status_code=201)
def create_transaction(payload: TransactionCreate):
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO transactions (tx_type, title, amount, category, tx_date)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                payload.tx_type.lower(),
                payload.title.strip(),
                float(payload.amount),
                payload.category.strip(),
                payload.tx_date.strip(),
            ),
        )
        conn.commit()
        new_id = cur.lastrowid
        row = conn.execute(
            "SELECT id, tx_type, title, amount, category, tx_date FROM transactions WHERE id = ?",
            (new_id,),
        ).fetchone()
    return dict(row)


@app.delete("/api/transactions/{tx_id}")
def delete_transaction(tx_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM transactions WHERE id = ?", (tx_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Transaction not found")
    return {"status": "deleted", "id": tx_id}


# Serve existing frontend files (index.html, style.css, app.js) at http://127.0.0.1:8001
app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="frontend")
from fastapi.responses import FileResponse
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

@app.get("/")
def serve_index():
    return FileResponse(BASE_DIR / "index.html")
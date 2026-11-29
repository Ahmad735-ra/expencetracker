import os
import sqlite3
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent

# Vercel serverless filesystem mein sirf /tmp writable hota hai; local par project folder use hoga
if os.environ.get("VERCEL"):
    DB_PATH = Path("/tmp/expenses.db")
else:
    DB_PATH = BASE_DIR / "expenses.db"

app = FastAPI(title="Expense Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TransactionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    amount: float = Field(..., gt=0)
    type: Literal["income", "expense"]
    category: str = Field(..., min_length=1, max_length=100)
    date: str = Field(..., min_length=4, max_length=30)
    note: Optional[str] = Field(default="", max_length=500)


class TransactionOut(TransactionCreate):
    id: int


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                amount REAL NOT NULL,
                type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
                category TEXT NOT NULL,
                date TEXT NOT NULL,
                note TEXT DEFAULT ''
            )
            """
        )
        conn.commit()


@app.on_event("startup")
def on_startup() -> None:
    init_db()


# Serverless cold start par startup hook kabhi kabhi skip ho sakta hai, is liye helper ensure karega
def ensure_ready() -> None:
    init_db()


@app.get("/api/health")
def health_check():
    ensure_ready()
    return {"status": "ok", "db": str(DB_PATH)}


@app.get("/api/transactions", response_model=list[TransactionOut])
def list_transactions():
    ensure_ready()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, title, amount, type, category, date, note FROM transactions ORDER BY id DESC"
        ).fetchall()
    return [dict(row) for row in rows]


@app.post("/api/transactions", response_model=TransactionOut, status_code=201)
def create_transaction(payload: TransactionCreate):
    ensure_ready()
    note_val = payload.note or ""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO transactions (title, amount, type, category, date, note)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.amount,
                payload.type,
                payload.category.strip(),
                payload.date.strip(),
                note_val.strip(),
            ),
        )
        conn.commit()
        new_id = cursor.lastrowid
        row = conn.execute(
            "SELECT id, title, amount, type, category, date, note FROM transactions WHERE id = ?",
            (new_id,),
        ).fetchone()
    return dict(row)


@app.delete("/api/transactions/{transaction_id}")
def delete_transaction(transaction_id: int):
    ensure_ready()
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM transactions WHERE id = ?",
            (transaction_id,),
        )
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Transaction not found")
    return {"deleted": True, "id": transaction_id}


@app.get("/")
def serve_index():
    index_file = BASE_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail="index.html not found")
    return FileResponse(index_file)


# Static files (/style.css, /app.js waghera) ko root mount rakhein taake /api routes pehle match hon
app.mount("/", StaticFiles(directory=str(BASE_DIR), html=True), name="static")
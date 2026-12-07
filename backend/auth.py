import sqlite3
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from pwdlib import PasswordHash

router = APIRouter(prefix="/auth", tags=["Authentication"])

password_hash = PasswordHash.recommended()

SECRET_KEY = "viva-mind-development-secret"
ALGORITHM = "HS256"


def get_db():
    connection = sqlite3.connect("vivamind.db")
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    connection = get_db()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    connection.commit()
    connection.close()


class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


@router.post("/register")
def register_user(data: SignupRequest):
    connection = get_db()

    existing_user = connection.execute(
        "SELECT id FROM users WHERE email = ?",
        (data.email.lower(),)
    ).fetchone()

    if existing_user:
        connection.close()
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    hashed_password = password_hash.hash(data.password)

    connection.execute(
        """
        INSERT INTO users (name, email, password_hash, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (
            data.name,
            data.email.lower(),
            hashed_password,
            datetime.now(timezone.utc).isoformat(),
        ),
    )

    connection.commit()
    connection.close()

    return {
        "message": "Account created successfully",
        "user": {
            "name": data.name,
            "email": data.email.lower(),
        },
    }


@router.post("/login")
def login_user(data: LoginRequest):
    connection = get_db()

    user = connection.execute(
        "SELECT * FROM users WHERE email = ?",
        (data.email.lower(),)
    ).fetchone()

    connection.close()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if not password_hash.verify(data.password, user["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "exp": datetime.now(timezone.utc) + timedelta(hours=24),
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
        },
    }
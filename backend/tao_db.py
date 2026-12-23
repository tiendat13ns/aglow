"""Tạo database và tài khoản riêng cho aglow trên PostgreSQL của máy. Chạy lại nhiều lần cũng không sao."""

import os
import sys
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg import sql

for stream in (sys.stdout, sys.stderr):
    stream.reconfigure(encoding="utf-8")  # cửa sổ lệnh Windows mặc định không in được tiếng Việt

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

admin_password = os.environ.get("POSTGRES_ADMIN_PASSWORD")
if not admin_password:
    sys.exit("Chưa có mật khẩu: mở file .env, điền dòng POSTGRES_ADMIN_PASSWORD rồi chạy lại.")

name, user, password = (os.environ[k] for k in ("DB_NAME", "DB_USER", "DB_PASSWORD"))
try:
    conn = psycopg.connect(
        host=os.environ["DB_HOST"],
        port=os.environ["DB_PORT"],
        user="postgres",
        password=admin_password,
        dbname="postgres",
        autocommit=True,
        connect_timeout=5,
    )
except psycopg.OperationalError as error:
    sys.exit(f"Không vào được PostgreSQL. Kiểm tra lại mật khẩu trong .env.\n{error}")

with conn:
    exists = conn.execute("SELECT 1 FROM pg_roles WHERE rolname = %s", [user]).fetchone()
    # CREATEDB để Django tạo được database tạm khi chạy test
    conn.execute(
        sql.SQL("{} ROLE {} LOGIN CREATEDB PASSWORD {}").format(
            sql.SQL("ALTER" if exists else "CREATE"), sql.Identifier(user), sql.Literal(password)
        )
    )
    if not conn.execute("SELECT 1 FROM pg_database WHERE datname = %s", [name]).fetchone():
        conn.execute(sql.SQL("CREATE DATABASE {} OWNER {}").format(sql.Identifier(name), sql.Identifier(user)))
    conn.execute(sql.SQL("REVOKE ALL ON DATABASE {} FROM PUBLIC").format(sql.Identifier(name)))
print(f"Xong: database '{name}', tài khoản '{user}'.")

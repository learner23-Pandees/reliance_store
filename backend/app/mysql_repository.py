import os
from pathlib import Path

import mysql.connector
from dotenv import load_dotenv

from app.models import Product, TopSellingProduct

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

_MYSQL_ENV_VARS = (
    "MYSQL_HOST",
    "MYSQL_PORT",
    "MYSQL_USER",
    "MYSQL_PASSWORD",
    "MYSQL_DATABASE",
)


def is_configured() -> bool:
    if os.getenv("MYSQL_DATABASE"):
        return True
    if any(name in os.environ for name in _MYSQL_ENV_VARS):
        raise RuntimeError(
            "MYSQL_DATABASE is required when configuring the MySQL connection."
        )
    return False


def _connect():
    database = os.getenv("MYSQL_DATABASE")
    if not database:
        raise RuntimeError("MYSQL_DATABASE must be set to connect to MySQL.")

    return mysql.connector.connect(
        host=os.getenv("MYSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.getenv("MYSQL_PASSWORD", ""),
        database=database,
    )


def _fetch_all(query: str, parameters: tuple = ()) -> list[dict]:
    connection = _connect()
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(query, parameters)
        return cursor.fetchall()
    finally:
        cursor.close()
        connection.close()


def _fetch_one(query: str, parameters: tuple = ()) -> dict | None:
    connection = _connect()
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(query, parameters)
        return cursor.fetchone()
    finally:
        cursor.close()
        connection.close()


def list_products(search: str | None = None) -> list[Product]:
    query = (
        "SELECT id, name, category, price, stock_quantity, active "
        "FROM products WHERE active = TRUE"
    )
    parameters: tuple = ()
    if search:
        escaped_search = (
            search.strip()
            .casefold()
            .replace("!", "!!")
            .replace("%", "!%")
            .replace("_", "!_")
        )
        query += " AND LOWER(name) LIKE %s ESCAPE '!'"
        parameters = (f"%{escaped_search}%",)
    query += " ORDER BY id"
    return [Product.model_validate(row) for row in _fetch_all(query, parameters)]


def get_product(product_id: int) -> Product | None:
    row = _fetch_one(
        "SELECT id, name, category, price, stock_quantity, active "
        "FROM products WHERE id = %s AND active = TRUE",
        (product_id,),
    )
    return Product.model_validate(row) if row is not None else None


def update_stock_quantity(product_id: int, quantity: int) -> Product | None:
    connection = _connect()
    cursor = connection.cursor(dictionary=True)
    try:
        cursor.execute(
            "SELECT id, name, category, price, stock_quantity, active "
            "FROM products WHERE id = %s AND active = TRUE FOR UPDATE",
            (product_id,),
        )
        row = cursor.fetchone()
        if row is None:
            return None

        cursor.execute(
            "UPDATE products SET stock_quantity = %s WHERE id = %s",
            (quantity, product_id),
        )
        connection.commit()
        row["stock_quantity"] = quantity
        return Product.model_validate(row)
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()


def list_low_stock_products(threshold: int = 5) -> list[Product]:
    rows = _fetch_all(
        "SELECT id, name, category, price, stock_quantity, active "
        "FROM products WHERE active = TRUE AND stock_quantity <= %s "
        "ORDER BY stock_quantity, id",
        (threshold,),
    )
    return [Product.model_validate(row) for row in rows]


def get_top_selling_product() -> TopSellingProduct | None:
    row = _fetch_one(
        "SELECT p.id AS product_id, p.name AS product_name, "
        "SUM(si.quantity) AS units_sold, "
        "CASE WHEN COUNT(DISTINCT s.data_source) = 1 "
        "THEN MAX(CAST(s.data_source AS CHAR)) "
        "ELSE 'mixed' END AS data_source "
        "FROM sales AS s "
        "JOIN sale_items AS si ON si.sale_id = s.id "
        "JOIN products AS p ON p.id = si.product_id "
        "GROUP BY p.id, p.name "
        "ORDER BY units_sold DESC, p.id ASC LIMIT 1"
    )
    return TopSellingProduct.model_validate(row) if row is not None else None

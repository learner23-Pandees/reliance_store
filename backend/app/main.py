import logging
import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector import Error as MySQLDatabaseError

from app.models import Product, StockQuantityUpdate, TopSellingProduct
from app.services.product_service import (
    get_product,
    get_top_selling_product,
    list_low_stock_products,
    list_products,
    update_stock_quantity,
)

app = FastAPI(title="Reliance Digital Store Operations API", version="1.0.0")
logger = logging.getLogger(__name__)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS", "http://localhost:5173"
    ).split(",")
    if origin.strip()
]
if "*" in allowed_origins:
    raise RuntimeError(
        "CORS_ALLOWED_ORIGINS must not contain a wildcard"
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/products", response_model=list[Product])
def get_products(search: str | None = Query(default=None, max_length=100)):
    return list_products(search)


@app.get("/api/products/low-stock", response_model=list[Product])
def get_low_stock_products(
    threshold: int = Query(default=5, ge=0, le=100000),
):
    return list_low_stock_products(threshold)


@app.get(
    "/api/products/top-selling",
    response_model=TopSellingProduct | None,
)
def get_top_selling_product_report():
    return get_top_selling_product()


@app.get("/api/products/{product_id}", response_model=Product)
def get_product_by_id(product_id: int):
    product = get_product(product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@app.put("/api/products/{product_id}/stock", response_model=Product)
def update_product_stock(product_id: int, update: StockQuantityUpdate):
    try:
        return update_stock_quantity(product_id, update.quantity)
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except MySQLDatabaseError as error:
        logger.exception("Unable to save stock update for product %s", product_id)
        raise HTTPException(
            status_code=500,
            detail="Unable to save stock update. Please try again.",
        ) from error
    except Exception as error:
        logger.exception(
            "Unexpected error updating stock for product %s", product_id
        )
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while updating stock.",
        ) from error

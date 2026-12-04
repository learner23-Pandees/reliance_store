from app.models import Product, TopSellingProduct
from app import mysql_repository


_PRODUCTS = [
    Product(id=101, name="4K Smart Television", category="Televisions", price=42999, stock_quantity=12),
    Product(id=102, name="Wireless Headphones", category="Audio", price=2499, stock_quantity=4),
    Product(id=103, name="Front Load Washing Machine", category="Appliances", price=31990, stock_quantity=0),
    Product(id=104, name="Android Smartphone", category="Mobiles", price=18999, stock_quantity=25),
    Product(id=105, name="Discontinued Laptop", category="Mobiles", price=59999, stock_quantity=8, active=False),
]

_SAMPLE_UNITS_SOLD = {
    101: 5,
    102: 12,
    103: 1,
    104: 9,
    105: 1,
}


def list_products(search: str | None = None) -> list[Product]:
    if mysql_repository.is_configured():
        return mysql_repository.list_products(search)

    products = [product for product in _PRODUCTS if product.active]
    if search:
        term = search.strip().casefold()
        products = [product for product in products if term in product.name.casefold()]
    return products


def get_product(product_id: int) -> Product | None:
    if mysql_repository.is_configured():
        return mysql_repository.get_product(product_id)

    return next(
        (
            product
            for product in _PRODUCTS
            if product.id == product_id and product.active
        ),
        None,
    )


def update_stock_quantity(product_id: int, quantity: int) -> Product:
    if isinstance(quantity, bool) or not isinstance(quantity, int):
        raise ValueError("Quantity must be a whole number.")
    if quantity < 0:
        raise ValueError("Quantity must be zero or greater.")

    if mysql_repository.is_configured():
        product = mysql_repository.update_stock_quantity(product_id, quantity)
        if product is None:
            raise LookupError("Product not found")
        return product

    product = get_product(product_id)
    if product is None:
        raise LookupError("Product not found")

    product.stock_quantity = quantity
    return product


def list_low_stock_products(threshold: int = 5) -> list[Product]:
    if mysql_repository.is_configured():
        return mysql_repository.list_low_stock_products(threshold)

    return [
        product
        for product in _PRODUCTS
        if product.active and product.stock_quantity <= threshold
    ]


def get_top_selling_product() -> TopSellingProduct | None:
    if mysql_repository.is_configured():
        return mysql_repository.get_top_selling_product()

    product_id, units_sold = max(
        _SAMPLE_UNITS_SOLD.items(), key=lambda item: (item[1], -item[0])
    )
    product = next(item for item in _PRODUCTS if item.id == product_id)
    return TopSellingProduct(
        product_id=product.id,
        product_name=product.name,
        units_sold=units_sold,
        data_source="sample",
    )

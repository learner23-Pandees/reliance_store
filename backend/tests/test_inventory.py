import pytest
from fastapi.testclient import TestClient

from app import main as main_module
from app import mysql_repository
from app.main import app
from app.models import Product
from app.services import product_service

client = TestClient(app)


@pytest.fixture
def products(monkeypatch):
    catalogue = [
        Product(
            id=201,
            name="Test Television",
            category="Televisions",
            price=1000,
            stock_quantity=8,
        ),
        Product(
            id=202,
            name="Inactive Television",
            category="Televisions",
            price=1000,
            stock_quantity=8,
            active=False,
        ),
    ]
    monkeypatch.setattr(product_service, "_PRODUCTS", catalogue)
    return catalogue


def test_update_stock_quantity_updates_shared_product_state(products):
    updated = product_service.update_stock_quantity(201, 3)

    assert updated.stock_quantity == 3
    assert product_service.get_product(201).stock_quantity == 3
    assert product_service.list_products()[0].stock_quantity == 3
    assert [product.id for product in product_service.list_low_stock_products()] == [
        201
    ]


def test_update_stock_quantity_rejects_negative_quantity(products):
    with pytest.raises(
        ValueError, match="Quantity must be zero or greater"
    ):
        product_service.update_stock_quantity(201, -1)

    assert products[0].stock_quantity == 8


@pytest.mark.parametrize("quantity", ["3", 3.5, True])
def test_update_stock_quantity_rejects_non_integer_values(products, quantity):
    with pytest.raises(ValueError, match="Quantity must be a whole number"):
        product_service.update_stock_quantity(201, quantity)

    assert products[0].stock_quantity == 8


def test_update_stock_quantity_reports_missing_product(products):
    with pytest.raises(LookupError, match="Product not found"):
        product_service.update_stock_quantity(999, 4)


def test_top_selling_product_uses_labeled_sample_data():
    product = product_service.get_top_selling_product()

    assert product.product_name == "Wireless Headphones"
    assert product.units_sold == 12
    assert product.data_source == "sample"


def test_rest_exposes_top_selling_product():
    response = client.get("/api/products/top-selling")

    assert response.status_code == 200
    assert response.json()["product_name"] == "Wireless Headphones"
    assert response.json()["data_source"] == "sample"


def test_mysql_mode_uses_repository_for_product_reads(monkeypatch):
    product = Product(
        id=301,
        name="Database Product",
        category="Test",
        price=100,
        stock_quantity=7,
    )
    monkeypatch.setenv("MYSQL_DATABASE", "store_operations")
    monkeypatch.setattr(mysql_repository, "list_products", lambda search: [product])

    assert product_service.list_products("database") == [product]


def test_mysql_mode_updates_stock_through_repository(monkeypatch):
    product = Product(
        id=301,
        name="Database Product",
        category="Test",
        price=100,
        stock_quantity=2,
    )
    monkeypatch.setenv("MYSQL_DATABASE", "store_operations")
    monkeypatch.setattr(
        mysql_repository,
        "update_stock_quantity",
        lambda product_id, quantity: product,
    )

    updated = product_service.update_stock_quantity(301, 2)

    assert updated is product


def test_mysql_repository_rolls_back_when_stock_save_fails(monkeypatch):
    monkeypatch.setenv("MYSQL_DATABASE", "store_operations")

    class FakeCursor:
        def execute(self, query, parameters):
            pass

        def fetchone(self):
            return {
                "id": 301,
                "name": "Database Product",
                "category": "Test",
                "price": 100,
                "stock_quantity": 7,
                "active": True,
            }

        def close(self):
            pass

    class FakeConnection:
        def __init__(self):
            self.rolled_back = False

        def cursor(self, dictionary=False):
            assert dictionary
            return FakeCursor()

        def commit(self):
            raise mysql_repository.mysql.connector.Error("save failed")

        def rollback(self):
            self.rolled_back = True

        def close(self):
            pass

    connection = FakeConnection()
    monkeypatch.setattr(
        mysql_repository.mysql.connector,
        "connect",
        lambda **settings: connection,
    )

    with pytest.raises(mysql_repository.mysql.connector.Error, match="save failed"):
        mysql_repository.update_stock_quantity(301, 2)

    assert connection.rolled_back


def test_mysql_repository_search_escapes_like_wildcards(monkeypatch):
    monkeypatch.setenv("MYSQL_DATABASE", "store_operations")
    product_row = {
        "id": 301,
        "name": "Database Product",
        "category": "Test",
        "price": 100,
        "stock_quantity": 7,
        "active": True,
    }

    class FakeCursor:
        query = ""
        parameters = ()

        def execute(self, query, parameters):
            self.query = query
            self.parameters = parameters

        def fetchall(self):
            return [product_row]

        def close(self):
            pass

    class FakeConnection:
        def __init__(self):
            self.test_cursor = FakeCursor()
            self.closed = False

        def cursor(self, dictionary=False):
            assert dictionary
            return self.test_cursor

        def close(self):
            self.closed = True

    connection = FakeConnection()
    monkeypatch.setattr(
        mysql_repository.mysql.connector,
        "connect",
        lambda **settings: connection,
    )

    products = mysql_repository.list_products("50%_off!")

    assert products[0].id == 301
    assert "ESCAPE '!'" in connection.test_cursor.query
    assert connection.test_cursor.parameters == ("%50!%!_off!!%",)
    assert connection.closed


def test_rest_stock_update_refreshes_inventory(products):
    response = client.put("/api/products/201/stock", json={"quantity": 2})

    assert response.status_code == 200
    assert response.json()["stock_quantity"] == 2
    assert client.get("/api/products/201").json()["stock_quantity"] == 2
    search_results = client.get(
        "/api/products", params={"search": "Test Television"}
    ).json()
    assert search_results[0]["stock_quantity"] == 2
    low_stock = client.get("/api/products/low-stock").json()
    assert [item["id"] for item in low_stock] == [201]


def test_rest_stock_update_rejects_negative_quantity(products):
    response = client.put("/api/products/201/stock", json={"quantity": -1})

    assert response.status_code == 422
    assert response.json()["detail"][0]["msg"] == "Value error, Quantity must be zero or greater."
    assert products[0].stock_quantity == 8


@pytest.mark.parametrize("quantity", ["3", 3.5, True, None])
def test_rest_stock_update_rejects_non_integer_quantity(products, quantity):
    response = client.put("/api/products/201/stock", json={"quantity": quantity})

    assert response.status_code == 422
    assert "Quantity must be a whole number" in response.json()["detail"][0]["msg"]
    assert products[0].stock_quantity == 8


def test_rest_stock_update_reports_missing_and_inactive_products(products):
    missing_response = client.put(
        "/api/products/999/stock", json={"quantity": 1}
    )
    inactive_response = client.put(
        "/api/products/202/stock", json={"quantity": 1}
    )

    assert missing_response.status_code == 404
    assert missing_response.json()["detail"] == "Product not found"
    assert inactive_response.status_code == 404


def test_rest_stock_update_reports_database_save_failure(monkeypatch):
    def fail_update(_product_id, _quantity):
        raise mysql_repository.mysql.connector.Error("database detail")

    monkeypatch.setattr(main_module, "update_stock_quantity", fail_update)

    response = client.put("/api/products/201/stock", json={"quantity": 2})

    assert response.status_code == 500
    assert response.json()["detail"] == (
        "Unable to save stock update. Please try again."
    )


def test_rest_stock_update_reports_unexpected_failure(monkeypatch):
    def fail_update(_product_id, _quantity):
        raise RuntimeError("internal")

    monkeypatch.setattr(main_module, "update_stock_quantity", fail_update)

    response = client.put("/api/products/201/stock", json={"quantity": 2})

    assert response.status_code == 500
    assert response.json()["detail"] == (
        "An unexpected error occurred while updating stock."
    )

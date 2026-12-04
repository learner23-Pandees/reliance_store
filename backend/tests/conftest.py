import pytest


@pytest.fixture(autouse=True)
def clear_mysql_environment(monkeypatch):
    for name in (
        "MYSQL_HOST",
        "MYSQL_PORT",
        "MYSQL_USER",
        "MYSQL_PASSWORD",
        "MYSQL_DATABASE",
    ):
        monkeypatch.delenv(name, raising=False)

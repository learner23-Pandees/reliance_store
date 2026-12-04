from pydantic import BaseModel, Field, field_validator


class Product(BaseModel):
    id: int
    name: str
    category: str
    price: float = Field(gt=0)
    stock_quantity: int = Field(ge=0)
    active: bool = True


class StockQuantityUpdate(BaseModel):
    quantity: int

    @field_validator("quantity", mode="before")
    @classmethod
    def validate_quantity(cls, value):
        if isinstance(value, bool) or not isinstance(value, int):
            raise ValueError("Quantity must be a whole number.")
        if value < 0:
            raise ValueError("Quantity must be zero or greater.")
        return value


class TopSellingProduct(BaseModel):
    product_id: int
    product_name: str
    units_sold: int = Field(ge=0)
    data_source: str

import React, { useEffect, useState } from "react";
import { fetchProducts, updateStockQuantity } from "./api.js";

export default function App() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [stockInputs, setStockInputs] = useState({});
  const [stockUpdateError, setStockUpdateError] = useState("");
  const [stockUpdateSuccess, setStockUpdateSuccess] = useState("");
  const [updatingProductId, setUpdatingProductId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      try {
        setIsLoading(true);
        const result = await fetchProducts(searchTerm);
        if (isMounted) {
          setProducts(result);
          setErrorMessage("");
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProducts();
    return () => {
      isMounted = false;
    };
  }, [searchTerm]);

  async function handleStockUpdate(event, product) {
    event.preventDefault();
    const inputValue = stockInputs[product.id] ?? String(product.stock_quantity);
    const quantity = Number(inputValue);

    setStockUpdateError("");
    setStockUpdateSuccess("");
    if (
      inputValue.trim() === "" ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      setStockUpdateError("Enter a whole number that is zero or greater.");
      return;
    }

    try {
      setUpdatingProductId(product.id);
      const updatedProduct = await updateStockQuantity(product.id, quantity);
      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item.id === updatedProduct.id ? updatedProduct : item,
        ),
      );
      setStockInputs((currentInputs) => ({
        ...currentInputs,
        [product.id]: String(updatedProduct.stock_quantity),
      }));
      setStockUpdateSuccess(`Stock updated for ${updatedProduct.name}.`);
    } catch (error) {
      setStockUpdateError(error.message);
    } finally {
      setUpdatingProductId(null);
    }
  }

  return (
    <main style={{ fontFamily: "Arial, sans-serif", margin: "2rem auto", maxWidth: 900, padding: "0 1rem" }}>
      <h1>Reliance Digital – Store Operations</h1>
      <p>Product catalogue and inventory overview</p>

      <label htmlFor="product-search">Search products</label>
      <input
        id="product-search"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
        maxLength={100}
        placeholder="Search by product name"
        style={{ display: "block", margin: "0.5rem 0 1.5rem", padding: "0.6rem", width: "min(100%, 360px)" }}
      />

      {isLoading && <p>Loading products...</p>}
      {errorMessage && <p role="alert">{errorMessage}</p>}
      {stockUpdateError && <p role="alert">{stockUpdateError}</p>}
      {stockUpdateSuccess && <p role="status">{stockUpdateSuccess}</p>}

      {!isLoading && !errorMessage && (
        <table cellPadding="10" style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th align="left">Product</th>
              <th align="left">Category</th>
              <th align="right">Price (INR)</th>
              <th align="right">Available stock</th>
              <th align="left">Update stock</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} style={{ borderTop: "1px solid #ddd" }}>
                <td>{product.name}</td>
                <td>{product.category}</td>
                <td align="right">{product.price.toLocaleString("en-IN")}</td>
                <td align="right">
                  {product.stock_quantity}
                  {product.stock_quantity <= 5 && (
                    <span aria-label="Low stock"> (Low stock)</span>
                  )}
                </td>
                <td>
                  <form onSubmit={(event) => handleStockUpdate(event, product)}>
                    <label
                      htmlFor={`stock-${product.id}`}
                      style={{
                        position: "absolute",
                        width: 1,
                        height: 1,
                        padding: 0,
                        margin: -1,
                        overflow: "hidden",
                        clip: "rect(0, 0, 0, 0)",
                        whiteSpace: "nowrap",
                        border: 0,
                      }}
                    >
                      New stock quantity for {product.name}
                    </label>
                    <input
                      id={`stock-${product.id}`}
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={
                        stockInputs[product.id] ?? String(product.stock_quantity)
                      }
                      onChange={(event) =>
                        setStockInputs((currentInputs) => ({
                          ...currentInputs,
                          [product.id]: event.target.value,
                        }))
                      }
                      style={{ width: 90, padding: "0.4rem" }}
                    />
                    <button
                      type="submit"
                      disabled={updatingProductId === product.id}
                      style={{ marginLeft: "0.4rem", padding: "0.4rem" }}
                    >
                      {updatingProductId === product.id ? "Saving..." : "Save"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!isLoading && !errorMessage && products.length === 0 && <p>No products found.</p>}
    </main>
  );
}

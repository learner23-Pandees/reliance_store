# Copilot Instructions

## Project overview

This repository is a small full-stack store operations portal:

- `backend/` is a Python 3.11+ FastAPI application.
- `frontend/` is a React 18 application built with Vite.
- The backend is the source of product data and exposes REST endpoints to the React UI.
- Product data is currently held in an in-memory list in `backend/app/services/product_service.py`; it is not persisted in a database.

## Working directories and commands

Run backend commands from `backend/` and frontend commands from `frontend/`.

### Backend setup and run

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

- API base: `http://127.0.0.1:8000`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### Backend tests

Run the complete suite:

```powershell
cd backend
python -m pytest
```

Run one test file or one test function:

```powershell
python -m pytest tests/test_products.py
python -m pytest tests/test_products.py::test_search_products
```

Test API behavior through `fastapi.testclient.TestClient`; tests live beside the app under `backend/tests/`.

### Frontend setup and run

```powershell
cd frontend
npm install
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

Other frontend scripts:

```powershell
npm run build
npm run preview
```

There is currently no configured lint script or test runner in `frontend/package.json`.

## Architecture

The backend request flow is:

1. Route handlers in `backend/app/main.py` receive HTTP requests.
2. Route parameters and FastAPI query validation are applied at that boundary.
3. Product operations are delegated to functions in `backend/app/services/product_service.py`.
4. Pydantic serializes and validates `Product` instances defined in `backend/app/models.py`.

The frontend request flow is:

1. `frontend/src/main.jsx` mounts `App` in React Strict Mode.
2. `frontend/src/App.jsx` owns search, loading, error, and product state.
3. `frontend/src/api.js` translates frontend requests into calls to `http://127.0.0.1:8000`.
4. The UI re-fetches products whenever `searchTerm` changes.

The low-stock endpoint must remain before the dynamic `/api/products/{product_id}` route in `main.py` so FastAPI does not interpret `low-stock` as a product ID.

## Conventions and boundaries

- Keep HTTP concerns in `backend/app/main.py`: route definitions, status codes, CORS, and FastAPI query/response configuration.
- Keep product selection and filtering in `backend/app/services/product_service.py`; do not place catalogue logic directly in route handlers.
- Define shared API response shapes in `backend/app/models.py` with Pydantic.
- Preserve the existing `/api/products` and `/api/products/{product_id}` API paths unless a change intentionally updates both the backend and frontend contract.
- When a product is missing, the API returns `404` with `{"detail": "Product not found"}`.
- Search is case-insensitive and matches product names in `_PRODUCTS`.
- Low-stock filtering includes active products at or below the supplied threshold; the default threshold is `5`.
- The CORS configuration allows `http://localhost:5173` explicitly.
- The frontend API base is currently a constant in `frontend/src/api.js`; update it and CORS together if the backend origin changes.
- Keep React state and request lifecycle in `App.jsx` consistent with its `isMounted` guard to prevent updates after unmount.
- Preserve the existing JavaScript ES module style and JSX conventions.

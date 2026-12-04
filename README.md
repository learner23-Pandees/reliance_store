# Reliance Digital – Store Operations Portal

A small starter repository for the Reliance Digital case study. It provides a product catalogue and inventory view that can be extended by a development team using an AI coding assistant.

## Technology stack
- Backend: Python 3.11+, FastAPI
- Database: MySQL 8+ (optional in-memory mode for local tests)
- Frontend: React 18, Vite, JavaScript
- Tests: pytest and Playwright end-to-end checks

## Repository layout
```text
reliance-digital-store-portal/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── mysql_repository.py
│   │   └── services/
│   │       └── product_service.py
│   ├── sql/
│   │   └── schema.sql
│   ├── tests/
│   │   └── test_products.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
└── README.md
```

## Run the backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
- API: http://127.0.0.1:8000
- API docs: http://127.0.0.1:8000/docs

The backend accepts `CORS_ALLOWED_ORIGINS` as a comma-separated allowlist.
The frontend can use `VITE_API_BASE_URL` to override the default API origin.
Both values are optional and default to the local development setup.

## MySQL setup

The backend uses the existing in-memory catalogue when `MYSQL_DATABASE` is not
set. To persist product inventory,
server, install/start MySQL 8+, then run the idempotent schema and demo-data
script from `backend/`:

```powershell
mysql -u root -p
```

At the MySQL prompt, run the schema script from the `backend/` directory, then
exit the MySQL client:

```powershell
SOURCE sql/schema.sql;
exit;
```

From the project root, copy `backend/.env.example` to `backend/.env` and edit
the credentials:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
notepad .\backend\.env
```

The backend loads that file; `.env` is git-ignored.
The SQL script seeds the existing product catalogue and clearly
labels its three example sales as `sample`; replace them with actual sales
before using the top-selling result for business decisions. The endpoint
`GET /api/products/top-selling`
return the product name, units sold, and data source.

## Run the frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (normally http://localhost:5173).

## Run backend tests
```bash
cd backend
python -m pytest
```

## Run frontend checks
```bash
python -m pip install -r backend/requirements.txt
cd frontend
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
```

The Playwright configuration starts the local backend and frontend when they
are not already running. The CI workflow runs backend tests, the production
build, and browser tests on pushes and pull requests. Inventory mutation tests
remain skipped unless an isolated target and explicit mutation authorization
are provided.

Stock updates are also available through
`PUT /api/products/{product_id}/stock` with a JSON body such as
`{"quantity": 10}`. Quantities must be whole-number JSON values greater than or
equal to zero. Missing or inactive products return `404` with `Product not
found`; invalid quantities return `422`, and save failures return a clear `500`
error. After a successful update, product listing and search return the latest
stock, and low-stock results/indicators are recalculated from that quantity.

## Current functionality
- List products
- View a product by ID
- Search products by name
- View low-stock products
- Update an active product's stock quantity from the product catalogue
- Update an active product's stock quantity through the REST API
- View the top-selling product from the available sales data

## Case-study extension
The development team wants AI-assisted changes to follow consistent repository conventions, project-specific expectations, quality practices, and safe-change boundaries. Use this repository to inspect the existing application and establish a consistent approach before asking the coding assistant to implement a new feature.

Do not assume that every future project will use this technology stack. The practices you establish should be adaptable to other languages and frameworks.

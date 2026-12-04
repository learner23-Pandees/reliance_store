---
applyTo: "backend/**/*.py,frontend/src/**/*.js,frontend/src/**/*.jsx"
---

# Store Operations testing instructions

Use these repository-specific conventions when adding or changing tests or
application code that needs test coverage.

## Backend: Python and pytest

- Place backend tests in `backend/tests/` and name modules `test_*.py`.
- Use `pytest` and `fastapi.testclient.TestClient` for HTTP/API behavior.
  Import the application from `app.main`; exercise routes through the test
  client rather than calling route functions directly.
- Test business rules at the service layer in `app.services.product_service`;
  use API tests for status codes, response details, validation, and response
  shapes.
- Keep tests isolated. Use pytest's `monkeypatch`/fixtures for environment
  variables, repository calls, and the module-level in-memory product
  catalogue. Do not rely on test execution order or leave shared state mutated.
- Cover meaningful boundaries and failures, including invalid input, missing
  or inactive products, persistence failures, and unexpected errors where
  relevant. Use parameterization for related input variants.
- When stock changes, verify observable state through product listing/search
  and low-stock results as applicable. When testing MySQL behavior, use a
  controlled fake connection by default; do not require a live database for
  the standard suite.
- Assert user-visible behavior and stable contracts, not incidental local
  implementation details.

Run backend tests from `backend/`:

```powershell
python -m pytest
python -m pytest tests/test_products.py
python -m pytest tests/test_inventory.py::test_rest_stock_update_refreshes_inventory
```

Run the narrowest relevant test first, then the complete backend suite for
behavior changes that affect shared functionality.

## Frontend: React, Vite, and Playwright

- Keep frontend source in `frontend/src/`; use the existing React and ES module
  conventions.
- The frontend has Playwright configured in `frontend/playwright.config.js`,
  with end-to-end cases under `frontend/e2e/`. Run them with
  `npm run test:e2e` from `frontend/`; the config starts the local API and Vite
  servers when they are not already running.
- Keep browser tests focused on accessible, user-visible behavior and use the
  local in-memory backend by default. Inventory mutation tests are skipped
  unless both an explicitly isolated target and mutation authorization are set.
- Run `npm run build` from `frontend/` as a production-build check.

Run the frontend build from `frontend/`:

```powershell
npm run build
```

## Reporting test results

- State which commands ran and whether each passed, failed, or was not run.
- Include the number of passed/failed tests and the relevant failure details.
- Never describe a build or test as passed if it was not executed.
- Note environmental limitations (for example, unavailable Node.js/npm or a
  live MySQL server) separately from test failures.

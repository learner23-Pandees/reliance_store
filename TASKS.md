# Store Operations Tasks

- [x] Add shared stock-quantity validation and update the in-memory product state.
- [x] Expose product listing/search, low-stock listing, and stock updates through the application.
- [x] Add a REST stock-update endpoint with clear validation and not-found responses.
- [x] Add unit and regression tests for validation, errors, refreshed inventory, and existing product reads.
- [x] Document stock-update behavior.

## MySQL and sales reporting

- [x] Add MySQL product, sale, and sale-item tables with repeatable sample seed data.
- [x] Route product reads and stock updates through MySQL when configured.
- [x] Expose the top-selling product in the REST API.
- [x] Label demo sales and document MySQL setup and configuration.
- [x] Add tests for sample sales reporting and the MySQL repository path.

## Stock quantity update hardening

### Current product state management

- Product operations are centralized in `backend/app/services/product_service.py`.
- Without MySQL, the service reads and mutates the module-level `_PRODUCTS` list;
  listing and search filter that shared state, and low-stock results are
  recalculated from it on each request.
- With MySQL configured, reads and writes delegate to
  `backend/app/mysql_repository.py`; stock writes use a transaction and return
  the updated product. The REST API calls the shared service.
- The REST stock endpoint already exists, but its request model does not
  explicitly reject non-integer numeric/string values, errors from save failures
  are not translated into user-friendly responses, and the React catalogue has
  no stock editing UI or low-stock label.

### Execution tracking

- [x] Analyze and document existing product state management.
- [x] Add strict, user-friendly stock quantity validation and explicit error handling.
- [x] Add stock editing UI and refresh product/search/low-stock state after save.
- [x] Add unit and API integration coverage, including persistence failures.
- [x] Run regression tests for listing, search, and low-stock behavior.
- [x] Update user documentation and implementation status.
- [ ] Run the frontend production build when Node.js/npm is available.

### Latest verification results

- Backend: `python -m pytest -v` — **34 passed**, 0 failed (`test_inventory.py`: 24,
  `test_products.py`: 10).
- The latest verbose rerun confirmed all 34 collected test cases pass; detailed
  per-case results are in `test.Md`.
- Python syntax checks: passed for the changed backend source and test files.
- Frontend production build: not run; Node.js/npm is unavailable in this
  environment.
- The requested `inventory-management-skill` remains unavailable. For this
  revalidation, the repository-local `store-operations-testing` skill was read
  and followed; it is not installed in the active skill catalog.

### Modified files

- `backend/app/models.py` — strict stock quantity validation and clear messages.
- `backend/app/services/product_service.py` — shared validation and not-found result.
- `backend/app/main.py` — user-safe database/unexpected failure responses.
- `backend/app/mysql_repository.py` — roll back failed stock transactions.
- `backend/tests/test_inventory.py` — unit/API/error and regression coverage.
- `frontend/src/api.js` — REST stock update request and surfaced API messages.
- `frontend/src/App.jsx` — stock editing UI and refreshed low-stock indicator.
- `README.md` — documented catalogue editing and update behavior.
- `test.Md` — individual backend test case results from the latest pytest run.
- `TASKS.md` — state-management analysis, completion status, and remaining validation.

### Next actions

1. Run `npm run build` in `frontend/` once Node.js/npm is installed or available.
2. Optionally verify the transaction path against a configured MySQL instance;
   current repository failure coverage uses a transaction-capable fake.

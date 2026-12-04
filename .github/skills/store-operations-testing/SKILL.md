---
name: store-operations-testing
description: Add, run, and diagnose tests for this Store Operations repository using its Python/FastAPI pytest backend and React/JavaScript Vite frontend conventions.
---

# Store Operations Testing

Use this skill when the user asks to add tests, run tests, diagnose test
failures, or validate a change in this repository. Follow the repository's
testing conventions in `.github/instructions/testing.instructions.md` and
project guidance in `.github/copilot-instructions.md`.

## Workflow

1. Identify the repository root, requested behavior, and relevant changed
   files. Read the applicable source, tests, and project instructions before
   changing or running tests.
2. Select the workflow below based on the language and application area.
3. Run the narrowest relevant tests first. Run the complete backend suite for
   changes affecting shared backend behavior.
4. Diagnose failures from their actual output. Separate a code failure from an
   environment/setup problem; do not report an unrun check as passing.
5. Report commands and per-test outcomes. Make code changes only when requested
   or clearly included in the user's task.

## Python backend: FastAPI and pytest

- Backend code is under `backend/app/`; tests belong in `backend/tests/` and
  use `test_*.py` names.
- Test business rules at the service layer
  (`app.services.product_service`). Test HTTP status codes, request validation,
  response details, and serialization through `fastapi.testclient.TestClient`
  using the app from `app.main`.
- Keep tests isolated. Use pytest fixtures and `monkeypatch` for environment
  variables, repository methods, connector behavior, and the module-level
  in-memory catalogue. Never rely on test ordering or a live database in the
  standard suite.
- For MySQL code, use controlled fake connections by default. Check commit,
  rollback, not-found, and propagated-error behavior where relevant.
- Cover meaningful valid, invalid, boundary, and failure cases. Use
  `pytest.mark.parametrize` for related input variants.
- Verify externally visible effects when state changes. For inventory changes,
  check product listing/search and low-stock results where relevant.
- Prefer assertions on stable API behavior over private implementation details.

Run commands from `backend/`:

```powershell
python -m pytest -v
python -m pytest -v tests/test_products.py
python -m pytest -v tests/test_inventory.py::test_rest_stock_update_refreshes_inventory
```

Use the complete suite after targeted tests when a change can affect shared
routes, service state, or repository behavior.

## JavaScript frontend: React and Vite

- Frontend code is under `frontend/src/` and uses React with JavaScript ES
  modules and JSX.
- Before running frontend checks, inspect `frontend/package.json` for the
  scripts and test runner actually configured. This repository currently has
  no frontend test script or test runner; do not assume Jest, Vitest, or another
  framework is installed.
- Do not install dependencies or introduce a test framework unless the user
  authorizes that scope. If frontend tests are explicitly requested but no
  runner exists, explain the limitation and ask before adding tooling.
- If a runner is configured later, test observable UI behavior: accessible
  controls, validation and error messages, loading/saving states, and refreshed
  product data. Mock API calls; do not require a live backend for unit tests.
- A production build is useful validation but is not a substitute for frontend
  tests.

Run the configured build from `frontend/`:

```powershell
npm run build
```

If Node.js/npm or dependencies are unavailable, record the build as **not
run**, with the specific reason. Do not label it as a failure unless the build
command actually ran and failed.

## Result report

Use this structure:

### Summary

Report the overall outcome, including passed/failed counts where available.

### Test cases

List each collected test case by name with **PASSED**, **FAILED**, or
**SKIPPED**. Include parameterized variants individually when the runner
reports them. For failed tests, include the relevant failure reason.

### Other checks

List builds, syntax checks, or other validation as **PASSED**, **FAILED**, or
**NOT RUN**, with command and reason.

### Limitations

State relevant environment restrictions, missing test tooling, untested live
services, and any areas not covered. Keep limitations distinct from test
failures.

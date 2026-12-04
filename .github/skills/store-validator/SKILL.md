---
name: store-validator
description: Validate Reliance Digital Store Operations Portal product search, product details, and inventory availability. Report success, failure, observations, and defects.
---

# Store Validator Skill

Use this skill when asked to validate the Reliance Digital Store Operations
Portal or to review product search, product details, or inventory availability.

## Validation scope

Validate these areas:

1. Product Search
2. Product Details
3. Inventory Availability

Also validate only directly relevant cross-cutting behavior, such as inactive
or missing products, stock refresh after updates, and clear API or UI error
messages.

## Workflow

1. Inspect the repository and identify the backend, frontend, test suite, and
   documented run instructions.
2. Establish a baseline with the narrowest relevant tests.
3. Validate Product Search:
   - Search with a valid product name or category.
   - Search with blank input.
   - Search with an unknown value.
   - Validate overlong, special-character, and invalid input behavior.
   - Confirm active and inactive product rules.
4. Validate Product Details:
   - Open an active product by ID.
   - Verify ID, name, category, price, stock quantity, and active state.
   - Check missing and inactive product responses.
5. Validate Inventory Availability:
   - Confirm the displayed stock quantity is accurate.
   - Confirm low-stock results reflect the configured threshold.
   - Update stock when the change is allowed and verify listing, search,
     details, and low-stock results refresh correctly.
   - Check zero stock and invalid stock quantities.
6. Exercise HTTP endpoints with real requests when the backend can be started.
   Otherwise, state that live HTTP validation was not run.
7. Run the smallest relevant test command first, then the complete backend suite
   when shared service or state behavior is in scope.
8. Restore test data changed during validation to its original state.
9. Save progress after every validation step. Record commands, timestamps,
   actual responses, errors, and observations.

## Evidence rules

- Report an outcome only after it is observed through a test or request.
- Do not describe a test that was not run as passed.
- Separate environment limitations from application defects.
- Use stable externally visible behavior, not private implementation details.
- Capture both successful and failed attempts.
- Re-run a failed focused check before assigning a defect when the failure may
  be transient or environment-related.

## Defect format

Record each defect with:

- Defect ID
- Area: Product Search, Product Details, or Inventory Availability
- Summary
- Preconditions
- Steps
- Actual result
- Expected result
- Evidence
- Severity

If no defect is found, report "No defects identified."

## Required output

Always structure the validation report as:

### Success

List successful checks and observed results.

### Failure

List failed checks, including the test or request and actual result.

### Observations

Record environment constraints, unexpected behavior, warnings, coverage gaps,
and non-blocking concerns.

### Defects

List defects using the defect format above, or explicitly state:
`No defects identified.`

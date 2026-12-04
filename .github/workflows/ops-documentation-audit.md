---
name: Ops documentation audit
description: Audit operational documentation after every push to main.
on:
  push:
    branches:
      - main
permissions:
  contents: read
  copilot-requests: none
engine:
  id: copilot
  agent: ops-documentation-auditor
strict: true
network:
  allowed: []
tools:
  bash: []
  cli-proxy: false
  edit: false
safe-outputs:
  create-issue: false
  report-failed-jobs: false
  report-failure-as-issue: false
  report-missing-tool: false
  report-missing-data: false
  report-incomplete:
    create-issue: false
  noop:
    report-as-issue: false
  threat-detection:
    report-as-issue: false
---

Run the Ops Documentation Auditor against commit `${{ github.event.after }}` in `${{ github.repository }}`. Use read-only repository access and do not substitute a later tip of `main`.

This workflow is read-only. Report findings in the run output; do not make repository changes or create GitHub issues, pull requests, or comments. Do not access or print secret values. If the repository contains no project documentation, report that explicitly as a documentation gap rather than assuming documentation exists.

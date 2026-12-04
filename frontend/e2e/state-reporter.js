import fs from "node:fs";
import path from "node:path";

export default class StateReporter {
  onBegin(_config, suite) {
    const runId = process.env.VALIDATION_RUN_ID;
    const previousState = process.env.VALIDATION_RESUME_STATE
      ? JSON.parse(
          fs.readFileSync(process.env.VALIDATION_RESUME_STATE, "utf8"),
        )
      : undefined;
    this.runDirectory =
      process.env.VALIDATION_ARTIFACT_DIR ??
      path.resolve(process.cwd(), "..", "validation", "runs", runId);
    this.statePath = path.join(this.runDirectory, "state.json");
    this.state = {
      run_id: runId,
      status: "in_progress",
      started_at: new Date().toISOString(),
      resumed_from: process.env.VALIDATION_RESUME_STATE,
      last_checkpoint: previousState?.last_checkpoint ?? "execution_started",
      cases: previousState?.cases ?? {},
    };

    fs.mkdirSync(this.runDirectory, { recursive: true });
    for (const test of suite.allTests()) {
      const caseId = test.titlePath().join(" > ");
      const previous = this.state.cases[caseId];
      if (previous?.status !== "passed") {
        this.state.cases[caseId] = {
          status: "pending",
          attempts: previous?.attempts ?? 0,
          evidence: previous?.evidence ?? [],
        };
      }
    }
    this.save();
  }

  onTestBegin(test) {
    const caseId = test.titlePath().join(" > ");
    const current = this.state.cases[caseId];
    current.status = "in_progress";
    current.attempts += 1;
    current.started_at = new Date().toISOString();
    this.state.last_checkpoint = caseId;
    this.save();
  }

  onTestEnd(test, result) {
    const caseId = test.titlePath().join(" > ");
    const current = this.state.cases[caseId];
    current.status =
      result.status === "passed"
        ? "passed"
        : result.status === "skipped"
          ? "skipped"
          : "failed";
    current.completed_at = new Date().toISOString();
    current.error = result.error?.message;
    current.evidence = result.attachments
      .filter((attachment) => attachment.path)
      .map((attachment) => attachment.path);
    this.state.last_checkpoint = caseId;
    this.save();
  }

  onEnd(result) {
    this.state.status =
      result.status === "passed"
        ? "completed"
        : result.status === "failed"
          ? "failed"
          : result.status;
    this.state.completed_at = new Date().toISOString();
    this.save();
  }

  save() {
    fs.writeFileSync(this.statePath, `${JSON.stringify(this.state, null, 2)}\n`);
  }
}

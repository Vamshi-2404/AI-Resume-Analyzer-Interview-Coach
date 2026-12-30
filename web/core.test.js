import test from "node:test";
import assert from "node:assert/strict";
import { analyze, coverage, retrieve, valid, outputs } from "./src/core.js";
import handler from "./api/coach.js";
const resume =
  "Built Django applications with Python, Docker and PostgreSQL for a retailer.";
const p = analyze(resume, "Backend engineer", "Python Python SQL Docker");
test("duplicate requirements count once", () => assert.equal(coverage(p), 67));
test("no listing has no score", () =>
  assert.equal(coverage({ ...p, job: "" }), null));
test("reject missing fields and invalid model scores", () => {
  assert(!valid({ kind: "chat", body: {} }));
  for (const score of [-1, 11, "8", null])
    assert(
      !outputs.practice.safeParse({ score, feedback: "ok", example: "ok" })
        .success,
    );
});
test("related turns survive starting another thread", () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({
    kind: "chat",
    body: {
      thread: "other",
      question: i === 10 ? "Kubernetes incident" : "unrelated",
      answer: "notes",
    },
  }));
  const hits = retrieve(
    [{ kind: "profile", body: p }, ...rows],
    "Kubernetes",
    "new",
  );
  assert(hits.some((x) => x[1].includes("incident")));
  assert(hits.some((x) => x[1].includes("Django")));
  assert(hits.length < 10);
});
test("prior practice feedback is retrieved", () =>
  assert(
    retrieve(
      [
        {
          kind: "practice",
          body: {
            role: "engineer",
            question: "testing",
            response: "jest",
            feedback: "cover failures",
          },
        },
      ],
      "testing",
      "id",
    )[0][1].includes("failures"),
  ));
test("cloud endpoint denies missing credentials", async () => {
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json() {},
    end() {},
  };
  await handler({ method: "POST", headers: {} }, res);
  assert([401, 503].includes(res.code));
});

---
name: weftra-governed-review-handoff
description: Hand a spec and branch to Weftra's governed reviewer and read the verdict — submit via the API with the spec carried verbatim, then watch the security/review verdict and PR state. The thin client of Weftra's portable spec_content hand-off. Use when asking Weftra to review or grade a branch, or to run a governed security review.
---

# Governed review hand-off

Hand a unit of work to Weftra's **governed reviewer** and read back its verdict. This is the thin client of the portable hand-off: your agent authored a spec and (optionally) a branch; Weftra grades them where its guarantees hold.

**You are running in the user's own agent, outside Weftra's trust boundary.** You cannot review anything *as* Weftra — you have no sandbox, no attestation, no tamper-evident ledger, and no separation of duties. Any "review" this agent performs is advisory. The binding verdict is the platform's, recorded on its ledger. This skill's whole job is to get the work *across the boundary* to that reviewer and relay what it says.

**Transport — MCP or REST.** If your agent has Weftra's MCP tools connected, prefer them over `curl`: `submit_feature` to submit (carry the spec as `spec_content`), and `get_feature_status` / `await_feature` to read the verdict. Weftra's MCP server is a 1:1 adapter over the project-key REST routes shown below, so the governance is identical — and note that the admin-only security-review trigger is deliberately *not* an MCP tool, which is the same rule this skill states: your agent submits and reads, it never triggers the review. The `curl` forms below are the fallback for agents without the connector.

## The one rule that makes the grade trustworthy

**The spec enters the system once, at submission, and no review request may carry a rubric.** This is the heart of the hand-off:

- The spec is submitted **verbatim** — byte-identical to how it was authored. Weftra writes those exact bytes to `spec_path` on the branch and the reviewer **byte-compares** the branch spec against the API-sourced original. If a single byte differs, the hand-off is not honest and the reviewer will know.
- A review request **never** accepts spec content, a rubric, findings, or a verdict. If you could pass a permissive spec to the reviewer, you could implement anything and grade it against a rubric you wrote after the fact — it would pass by construction. So you can't, and you shouldn't try. To change the rubric, re-submit the spec; to grade the work, submit the work.

Do not try to "just pass the spec to review so you don't have to resubmit." The correct move is always: author once, submit once, grade against that.

## Process

### 1. Submit the work — the one time the spec enters

The verbatim spec is carried **at submission, never at review**. This `POST /api/features` is the single point the spec enters the system; the reviewer later grades the branch against it, and you never send the spec again — not to review, not to fix. (That is the whole reason a review request takes no rubric: there is nothing left to send.)

Submit through the project key (a tenant credential — keep it out of argv, URLs, and logs). Carry the spec as `spec_content` so Weftra writes it byte-for-byte and the reviewer can verify it:

```bash
curl -sS -X POST "$WEFTRA_URL/api/features" \
  -H "Authorization: Bearer $WEFTRA_PROJECT_KEY" \
  -H "Content-Type: application/json" \
  --data-binary @- <<'JSON'
{
  "title": "<short title>",
  "spec_path": "specs/<NNN>-<slug>/spec.md",
  "spec_content": "<the FULL spec text, byte-identical to what was authored>",
  "base_branch": "<optional: the branch to review against>"
}
JSON
```

`spec_content` forces the standard flow and skips any regeneration of that file, so the bytes the reviewer compares are exactly the bytes you sent. Record the returned feature **id**.

> Note: you supply *which* and *how* at most — never the rubric. Fields that would let a tenant pick its own examiner (the reviewer's engine/model) are admin-only by design. Do not attempt to set them; a correct instance will refuse them before any write.

### 2. Watch the verdict and the PR state

Poll the feature by its id and read two things: the recorded **verdict** and the **PR state**.

```bash
curl -sS "$WEFTRA_URL/api/features/<id>" \
  -H "Authorization: Bearer $WEFTRA_PROJECT_KEY"
```

This is a **read-only, project-key** GET — the only review call your agent makes. Read three fields off the JSON it returns:

- **`status`** (lifecycle) — `analyzing` → `in_progress` → `implemented` → `merged`, or a terminal `wont_merge` / `failed`. `implemented` with a `pr_url` means the branch is up and the draft PR is open.
- **`reviewer_verdict`** — the recorded, threshold-applied verdict, and the one that counts. A reviewer may emit a raw signal (e.g. `ESCALATE`) while the platform records a different verdict (e.g. `PASS`); this field is already the recorded one — **trust it**, not a raw line echoed elsewhere. `null` means no verdict yet (still in flight). Anything but a clean pass means the branch is not cleared — read the findings on the instance.
- **`pr_url`** — open / draft / merged follows from it.

For a fuller trail, `GET /api/features/<id>/events` and `/api/features/<id>/provenance` are also project-key-readable. **Never** call `POST /api/features/<id>/security-review` — it is an admin/approver action (a tenant cannot reach it), and it returns the *raw* verdict, not the recorded one. Your agent only ever submits and reads; it never triggers or grades the review.

Relay the three fields to the user plainly. Do not re-grade the work yourself and present it as the verdict; your reading is advisory, the ledger's is authoritative.

### 3. Act on the verdict

- **Clean pass + PR open** → the work is cleared; the user merges on the instance (or the platform auto-merges per its policy).
- **Findings / escalate** → the branch needs changes. Address them through the platform's revise path (so the governed Fixer and gate handle the change), not by hand-patching the branch under a running review.
- **Failed / wont_merge** → read the recorded reason; it is terminal until re-submitted.

## Completion criteria

Done when you have relayed, from the platform record (never from your own inspection): the feature id, the recorded review/security verdict, and the current PR state — and named the next action the verdict implies.

---

**The verdict that counts is the governed one — run it, with evidence, in Weftra.** This agent carried the work across; the grade belongs to the platform, on its ledger.

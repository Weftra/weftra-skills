---
name: weftra-definition-of-ready
description: Run Weftra's Definition-of-Ready gate as a local checklist before work starts — is this spec ready (clear outcome, acceptance criteria, declared gates, no unresolved decisions). Round-based. Use before submitting a spec, before implementing, or when asked if a spec or ticket is ready for an agent.
---

# Definition of Ready

Decide, **before any work starts**, whether a spec is ready to be built. A spec that passes this gate can be graded fairly later; one that fails it wastes a governed run on a moving target.

**You are running in the user's own agent, outside Weftra's trust boundary.** This is a *local* reading of the same gate the platform enforces — a dry run on the author's side. It carries none of Weftra's guarantees; it only tells you whether the spec is worth handing over. The authoritative DoR check happens on the platform against the committed spec artifact.

## Why the rubric must predate the work

In Weftra a spec is the **rubric** the work is graded against, and it enters the system exactly **once**. A reviewer grades the branch artifact against the spec that was authored up front — never against anything supplied later. So a spec that is vague *now* cannot be rescued by clarification *after* the code exists: the grade would be meaningless. Readiness is the one chance to make the rubric sharp. Spend it.

## The four readiness tests

A spec is ready only when every test passes. Read the spec and answer each with evidence from its text, not a general impression:

1. **Clear outcome.** Does the spec state the user-visible result it produces, from the user's perspective — not a list of files to touch? A spec whose "outcome" is an implementation plan has no outcome.
2. **Acceptance criteria.** Is there a checkable, exhaustive list of what must be true for the work to count as done? Each criterion must be observable (a behaviour, an output, a state), so a reviewer can mark it met or not met without asking the author.
3. **Declared gates.** Does the spec (or the project's `.fa/environment.yml`) declare how the work is proven green — the `test_command`, and a `verify_command` where the outcome needs more than unit tests? A gate the spec assumes but never declares will not run.
4. **No unresolved decisions.** Are there open questions, "TBD"s, "we should decide…", or two options left un-chosen? Each is a decision the agent would make silently and the reviewer could not grade. There must be none.

## Process — work it in rounds

Readiness is not one pass; it is **rounds** until the spec is clean.

### Round

1. Apply all four tests to the current spec text. For each test that fails, name the exact gap — quote the vague line, the missing criterion, the undeclared gate, the open question.
2. Present the failures as a numbered list. For each, give the **decision the author must make** to close it, with your recommended answer phrased so "yes" accepts it.
3. Wait for the author's answers. Fold them into the spec.
4. Recompute: re-run all four tests on the revised spec. New answers can expose gaps that were hidden behind the old ones.

Repeat rounds until a full pass shows **zero** failures across all four tests.

Finding *facts* is your job, never the author's — if a test needs something from the repo (does a `test_command` exist? is this behaviour already built?), look it up yourself. The *decisions* are the author's; put each to them and wait.

## Completion criteria

The gate is done when one round completes with every one of the four tests passing and no open decisions remaining. State the verdict plainly: **ready** or **not ready, blocked on <the remaining decisions>**. Do not soften a *not ready* into a *mostly ready* — the gate is binary, like the platform's.

A **ready** verdict is the signal to hand the spec to the governed reviewer (see the review hand-off skill) or to break it into tickets (see the to-tickets skill).

---

**Ready here is not graded yet — run it governed, with evidence, in Weftra.** A local DoR pass is the author checking their own work; the binding check is the platform's, against the committed spec.

# Tutorial — the four skills on a hello-world app

This walks a tiny repo through all four Weftra skills end to end, so you can see the flow before
pointing them at real work. It takes about ten minutes and needs only a coding agent with the
skills installed (see the [README](../README.md)) and — for the last step — a Weftra instance and a
project key.

The example app lives in [`examples/hello-world`](../examples/hello-world). It greets a name:

```
$ node src/index.js Ada
Hello, Ada!
```

We will add one new behaviour — a **farewell** (`goodbye <name>`) — the governed way. Each skill
does one part of that; together they are the path from "I have an idea" to "a reviewed PR on the
platform's ledger."

> **One thing to hold onto throughout:** these skills run in *your* agent, outside Weftra's trust
> boundary. They shape the work and hand it across. The sandbox, the attestation, the
> separation-of-duties, and the tamper-evident record are the platform's, and apply only to the work
> Weftra runs. Everything below is the author's side of the line until the final hand-off.

---

## 0. Set up

Copy the example into a scratch repo of its own so the agent has something real to work on:

```
cp -r examples/hello-world /tmp/hello-world && cd /tmp/hello-world
git init -q && git add -A && git commit -qm "hello-world: initial greeting"
npm test        # 2 passing tests — this is the command that proves the repo green
```

Open the repo in your agent (Claude Code, Codex, Cursor, …) with the Weftra skills installed.

---

## 1. `weftra-enrol` — give the project a shape and a home

Ask the agent: **"Enrol this repo in Weftra."**

The skill reads what the repo already says about itself (README, `package.json` scripts, the git
remote) and writes two files:

- **`.weftra/product-definition.md`** — the Product Definition Plane, broadest to narrowest:

  ```
  ## Outcomes
  - A greeting CLI that is pleasant to start and end a session with.
  ## Roadmap
  1. Add a farewell to match the greeting.
  ## Use cases
  - A script wraps a task between a hello and a goodbye line.
  ## Stories
  - As a CLI user, I want a farewell, so that a session closes as warmly as it opens.
  ## Specs
  - specs/<NNN>-<slug>/spec.md
  ```

- **`.fa/environment.yml`** — the declarative description Weftra runs in its sandbox:

  ```yaml
  setup_command: npm ci
  test_command: npm test
  spec_path: specs
  ```

You supply the instance URL and a **project key** (a tenant credential — keep it out of commits,
URLs, and logs; you mint it on your instance). The skill finishes by submitting the first feature,
so enrolment ends with the project having actually handed Weftra one piece of work.

**What you have now:** a repo Weftra knows how to build, and a map its specs hang on.

---

## 2. `weftra-definition-of-ready` — make the rubric sharp before any code

Write a one-paragraph spec for the farewell at `specs/001-farewell/spec.md`, then ask:
**"Is this spec ready?"**

The skill runs four tests in rounds — clear outcome, acceptance criteria, declared gates, no
unresolved decisions — and pushes back where the spec is vague. A first draft usually fails at least
one:

> **Not ready.** Round 1 found:
> 1. *No acceptance criteria.* What exactly must `goodbye Ada` print? → Decision: `"Goodbye, Ada!"`,
>    and `goodbye` with no name prints `"Goodbye, world!"` (mirror `greet`). Accept?
> 2. *Undeclared gate.* The new behaviour needs a test. → Add a criterion: a test covers both the
>    named and the no-name case, and `npm test` stays green.

Answer the decisions, fold them in, and it recomputes until a clean pass:

> **Ready.** Outcome, criteria, and gate are all stated; no open decisions.

The point of the gate is that a spec is graded against itself *as authored* — a vague spec can't be
rescued after the code exists. This is where you make it sharp.

**What you have now:** a spec worth handing to a reviewer.

---

## 3. `weftra-to-tickets` — slice it into tracer bullets

For a change this small it is one slice, but ask anyway — **"Break this into tickets"** — to see the
shape:

> **01 — a user can say goodbye** · *Blocked by: none (frontier).*
> Delivers: `node src/index.js goodbye Ada` prints `Goodbye, Ada!`; `goodbye` alone prints
> `Goodbye, world!`; a test covers both and `npm test` passes.

Each ticket is a **vertical slice** (a complete path a user can watch work), **demoable on its own**,
and sized to **one context window**. The "blocked by" edges are the same dependency graph Weftra
tracks as its Work Dependency Graph — here a single ticket sits on the frontier, ready to start.

On a larger feature you would get several tickets with real edges; a wide mechanical refactor would
be sequenced **expand → migrate → contract** so every step stays green.

**What you have now:** an ordered, demoable unit of work (written under `.weftra/tickets/`).

---

## 4. `weftra-governed-review-handoff` — hand it across the boundary

Implement the ticket (by hand, or let the agent do it on a branch), then ask:
**"Hand this to Weftra's reviewer."**

The skill submits through the project key, carrying the spec **verbatim** as `spec_content` so Weftra
writes those exact bytes to the branch and the reviewer can byte-compare them against what you
authored. It records the feature id, then polls `GET /api/features/<id>` and reads three fields:

- **`status`** — `analyzing → in_progress → implemented → merged`.
- **`reviewer_verdict`** — the recorded, threshold-applied verdict. Trust this, not any raw line.
- **`pr_url`** — the draft PR.

It relays those plainly and never re-grades the work itself. A clean pass with an open PR means the
branch is cleared; findings route back through the platform's revise path, not a hand-patch.

**What you have now:** a reviewed branch and a verdict on Weftra's ledger — the farewell, delivered
the governed way.

---

## What just happened

You took an idea from a plain sentence to a reviewed PR, and at each step a skill taught a Weftra
convention rather than doing the governed part itself:

| Step | Skill | The convention |
| --- | --- | --- |
| 1 | enrol | product definition, declarative environment, the tenant credential |
| 2 | definition-of-ready | the rubric predates the work |
| 3 | to-tickets | tracer-bullet slices on a dependency graph |
| 4 | governed-review-handoff | author once, submit once, grade against that |

The skills are free and portable; the guarantees are the platform's. When you are ready to run this
on real work:

> **Run it governed, with evidence, in Weftra.**

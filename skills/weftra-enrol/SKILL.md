---
name: weftra-enrol
description: Capture a project's Product Definition Plane (outcomes → roadmap → use cases → stories → specs) and wire the repo to a Weftra instance — project key, .fa/environment.yml, the spec_path convention — then submit the first feature. Use when connecting a repo to Weftra, enrolling a project, or setting up governed feature work.
---

# Enrol a project in Weftra

Wire this repo to a Weftra instance so work can be handed to the **governed platform**, and capture the project's **Product Definition Plane** so the specs you later submit have somewhere to hang.

**You are running in the user's own agent, with the user's permissions — outside Weftra's trust boundary.** Nothing you do here is sandboxed, attested, or governed. This skill only *configures the hand-off*. The sandbox, the attestation, the separation-of-duties and the tamper-evident ledger live on the Weftra side and apply only to work the platform runs. Enrolment is the moment a repo gains access to those guarantees; it does not grant them to this agent.

## What the Product Definition Plane is

Weftra organises every project as a single descent, broadest to narrowest:

**outcomes → roadmap → use cases → stories → specs**

- **Outcomes**: the handful of results the project commits to this cycle (business or user value, not features).
- **Roadmap**: the ordered path of work toward those outcomes — the queue.
- **Use cases**: concrete situations a real user is in that the project must serve.
- **Stories**: `As an <actor>, I want <capability>, so that <benefit>` — one demoable behaviour each.
- **Specs**: the rubric a single unit of work is graded against. A spec is authored **once** and never edited through a review request (see the review hand-off skill).

You are capturing *shape*, not filling a database. Record what the project already knows under each heading; leave a heading empty rather than inventing it.

## Process

### 1. Read the repo's own sense of itself

Gather, don't assume:

- `README.md`, `CLAUDE.md` / `AGENTS.md`, any `docs/` roadmap or ADRs — the stated outcomes and direction.
- The test and build setup (`package.json` scripts, `Makefile`, CI config, `pyproject.toml`): what command proves the project green, and what command verifies it beyond unit tests.
- `git remote -v`: the repo this project lives in, which Weftra will clone.
- Any existing `specs/` layout and numbering convention.

### 2. Draft the Product Definition Plane

Write one short block per heading to `.weftra/product-definition.md` (create the dir). Keep it to what the repo evidences:

```
# Product Definition — <project>

## Outcomes
- <result the project commits to>

## Roadmap
1. <next unblocked, bounded piece of work>

## Use cases
- <a real situation a user is in>

## Stories
- As a <actor>, I want <capability>, so that <benefit>

## Specs
- Specs live under `specs/<NNN>-<slug>/spec.md` (the spec_path convention).
```

Present it to the user and let them correct it. This file is the project's map; it is cheap to keep right and expensive to let drift.

### 3. Wire the repo to the instance

Weftra needs three things set: where the instance is, a tenant credential, and a declarative description of the runtime the platform will build.

**The project key is a tenant credential — the lowest-privilege thing Weftra issues.** Treat it like any secret: it goes in the environment or a secret store, never committed, never in a URL or a log. The user mints it on their instance (Projects → enrol) and gives it to you; you do not generate it.

```bash
# the user supplies these; do not invent them
export WEFTRA_URL="https://<instance-host>"
export WEFTRA_PROJECT_KEY="wf_..."   # or an older fa_... key — both work
```

Write `.fa/environment.yml` at the repo root (create `.fa/`). This is the project's **declarative, project-agnostic** description of what it needs — Weftra runs what you declare and never needs to know what the commands *do*:

```yaml
# .fa/environment.yml — everything here is declarative; Weftra runs it in its sandbox
runtime_image: <base image, or omit to let Weftra auto-detect>
setup_command: <install deps, e.g. npm ci>
test_command: <the command that proves the project green>
verify_command: <optional deeper check beyond unit tests>
data_dirs: []      # external read-only data the agent needs, by absolute source path
services: []       # ephemeral service deps (e.g. a Postgres the sandbox starts)
env: {}            # non-secret env the commands need
spec_path: specs   # where authored specs live on the branch
runtime_egress_allowlist: []   # hosts your build/tests fetch from (see note below)
```

Declare only what the project genuinely needs. Every command you list runs **inside Weftra's sandbox**, not here — that is the point: the risky part happens where the boundary holds.

> **Egress is default-deny — allowlist your dependency hosts.** Weftra's sandbox blocks all
> outbound network except the hosts you list in `runtime_egress_allowlist` (plus the repo's git
> host). A `setup_command` like `go mod download`, `npm ci`, `pip install` or `cargo fetch` will
> **fail at the provision stage** if its registry host is not allowlisted. List the hosts your
> toolchain actually reaches, for example:
>
> - **Go:** `proxy.golang.org`, `sum.golang.org`, `storage.googleapis.com`, `github.com`, `objects.githubusercontent.com`
> - **npm:** `registry.npmjs.org`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`
> - **pip:** `pypi.org`, `files.pythonhosted.org`
> - **cargo:** `crates.io`, `static.crates.io`, `index.crates.io`, `github.com`
>
> The operator sets this with the same `PATCH` call as the other fields (it is self-configurable),
> and the operator's **env check** (`POST /api/projects/:id/env/check`) is the cheapest way to
> prove it is right before any feature runs — see
> [`docs/setup-existing-repo.md`](../../docs/setup-existing-repo.md) for the full onboarding order.

### 4. Submit the first feature

Enrolment is not done until the project has handed Weftra one piece of work. Pick the top roadmap item, point at (or write) its spec under `specs/`, and submit.

> **Transport — MCP or REST.** If your agent has Weftra's MCP tools connected, submit with the `submit_feature` tool instead of `curl`; Weftra's MCP server is a 1:1 adapter over these same project-key routes, so it is the same governed submission with a validated schema. The `curl` form below is the fallback for any agent without the connector. The conventions in this skill are identical either way.

```bash
curl -sS -X POST "$WEFTRA_URL/api/features" \
  -H "Authorization: Bearer $WEFTRA_PROJECT_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "title": "<short title>",
        "spec_path": "specs/<NNN>-<slug>/spec.md",
        "description": "Read the spec of record at that path; this text is a summary of the same, not a second set of instructions."
      }'
```

The feature enters the platform **once**, here. On a `po_approval` project it lands in `awaiting_approval` and a human approves it on the instance; on `auto_safe` / `full_auto` it proceeds on its own. From this point the work is the platform's: it clones, branches, implements in the sandbox, runs the declared gates, and opens a draft PR.

## Completion criteria

Enrolment is done when **all** of these hold:

- [ ] `.weftra/product-definition.md` captures outcomes → roadmap → use cases → stories → specs, reviewed by the user.
- [ ] `.fa/environment.yml` declares setup/test/verify commands and the spec_path, with no secrets in it.
- [ ] The project key is in the environment or a secret store — never committed.
- [ ] One feature has been submitted and its id recorded.

---

**Now run it governed, with evidence, in Weftra.** This skill set up the hand-off; the sandbox, attestation, and tamper-evident record only apply once the platform runs the work.

# Set up a Weftra project from an existing repo

A short, ordered runbook for onboarding a repository that already has code. It names which steps
are the **operator's** (admin credential, on the instance) and which are the **project's** (the
tenant project key — what the [`weftra-enrol`](../skills/weftra-enrol/SKILL.md) skill automates).

> The golden order is **propose → review → create → env-check → enrol → submit.** Skipping the
> env-check is the usual way a project's first features die at setup — see *Why env-check* below.

```
export WEFTRA_URL="https://<instance-host>"
export WEFTRA_ADMIN_KEY="wf_...admin..."     # operator steps (propose, create, env-check)
# WEFTRA_PROJECT_KEY is returned by `create` and used for the tenant steps
```

## 1. Propose — let Weftra read the repo and suggest config (operator)

`POST /api/projects/propose` clones the **not-yet-enrolled** repo read-only and runs one bounded,
analysis-mode model pass. It proposes values for a closed set of fields — `runtime_image`,
`setup_command`, `test_command`, `verify_command`, `data_dirs`, `spec_path`,
`runtime_egress_allowlist` — each with a citation to the repo line that justifies it. A field it
cannot justify is listed in `not_proposed[]` with a reason, never guessed.

```bash
curl -sS -X POST "$WEFTRA_URL/api/projects/propose" \
  -H "Authorization: Bearer $WEFTRA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{"repo_url":"git@github.com:<owner>/<repo>.git"}'
# → { "survey_id": "...", "log_url": "/api/projects/propose/<id>/logs" }
curl -sS "$WEFTRA_URL/api/projects/propose/<survey_id>" -H "Authorization: Bearer $WEFTRA_ADMIN_KEY"
```

Treat the proposal as a **draft you review**, not a verdict. It reliably nails `default_branch`,
`runtime_image` and the `setup_command` shape; it often leaves `runtime_egress_allowlist` and
`test_command` in `not_proposed[]` because those cannot be derived from the files alone — you fill
those in from what you know the build needs (see step 3 and the egress note below).

## 2. Create the project (operator)

`POST /api/projects`. Weftra clones over **SSH using the host key**, so give the repo as
`git@host:owner/repo.git` (an `https://` remote is refused). `po_approval` mode requires a
`po_email`.

```bash
curl -sS -X POST "$WEFTRA_URL/api/projects" \
  -H "Authorization: Bearer $WEFTRA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{
    "name": "<name>",
    "repo_url": "git@github.com:<owner>/<repo>.git",
    "default_branch": "<branch>",
    "autonomy_mode": "po_approval",
    "po_email": "<you@example.com>",
    "runtime_image": "<from propose>",
    "setup_command": "<from propose>",
    "test_command": "<the command that proves the repo green>"
  }'
```

The response carries the project `id` and its `api_key` (the tenant project key). Record both.

### Allowlist the dependency hosts (self-configurable)

Weftra's sandbox is **default-deny egress**: only the repo's git host is reachable unless you add
hosts to `runtime_egress_allowlist`. A `setup_command` that fetches dependencies fails at the
provision stage otherwise. Set it per toolchain:

| Toolchain | `runtime_egress_allowlist` |
| --- | --- |
| Go | `proxy.golang.org`, `sum.golang.org`, `storage.googleapis.com`, `github.com`, `objects.githubusercontent.com` |
| npm | `registry.npmjs.org`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com` |
| pip | `pypi.org`, `files.pythonhosted.org` |
| cargo | `crates.io`, `static.crates.io`, `index.crates.io`, `github.com` |

```bash
curl -sS -X PATCH "$WEFTRA_URL/api/projects/<id>" \
  -H "Authorization: Bearer $WEFTRA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{"runtime_egress_allowlist":["proxy.golang.org","sum.golang.org","storage.googleapis.com","github.com","objects.githubusercontent.com"]}'
```

## 3. Env-check — prove the environment actually provisions (operator)

`POST /api/projects/:id/env/check` builds the declared environment **in a real container**: it
probes each allowlisted host, clones the repo, runs `setup_command`, and runs `test_command` — and
reports the exit codes. This is the cheapest place to catch an egress gap, a missing toolchain, or
a baseline that does not pass its own gate, **before** a single feature spends a run.

```bash
curl -sS -X POST "$WEFTRA_URL/api/projects/<id>/env/check" \
  -H "Authorization: Bearer $WEFTRA_ADMIN_KEY" -H "Content-Type: application/json" -d '{}'
curl -sS "$WEFTRA_URL/api/projects/<id>/env/check/logs" -H "Authorization: Bearer $WEFTRA_ADMIN_KEY"
```

**Why env-check (the lesson this guide exists for):** a project enrolled without an egress
allowlist clones fine (the git host is always allowed) but every feature that reaches
implementation dies at `setup_command` — `go mod download` / `npm ci` cannot reach their registry.
Env-check reproduces exactly that in seconds and shows `run setup → exitCode: 1` with the denied
host, so you fix the allowlist once instead of watching features fail. Re-run it until `run setup`
is `exitCode: 0`. A non-zero `run tests` here often just means the **baseline** repo does not pass
its own gate yet (e.g. pre-existing `go vet` findings) — fine if your first features clean that up,
but worth knowing before you read a later failure as a regression.

## 4. Enrol — capture the Product Definition Plane + wire the repo (project)

Now switch to the tenant project key and run the [`weftra-enrol`](../skills/weftra-enrol/SKILL.md)
skill (or do it by hand): capture `.weftra/product-definition.md`, commit `.fa/environment.yml`
(the same fields you set above, now version-controlled with the repo), and keep the project key in
the environment — never committed.

## 5. Submit the first feature (project)

`POST /api/features` with a `spec_path` and a short description. On `po_approval` it lands in
`awaiting_approval` for a human to approve; then Weftra clones, branches, implements in the sandbox,
runs the declared gates, and opens a draft PR. See the enrol skill and
[`governed-review-handoff`](../skills/weftra-governed-review-handoff/SKILL.md).

### Building a train of features in order

If you submit several features that touch the same files (a modernization train, a refactor across
increments), tell Weftra the order — otherwise, at concurrency ≥ 1, they all build in parallel off
the same baseline and collide when each merges. Two levers:

- **Dependency edges (the sequencer).** After submitting, declare `depends_on`/`blocked_by` edges:
  ```bash
  curl -sS -X POST "$WEFTRA_URL/api/features/<B_id>/relationships" \
    -H "Authorization: Bearer $WEFTRA_PROJECT_KEY" -H "Content-Type: application/json" \
    -d '{"relationship":"depends_on","to_type":"feature","to_id":"<A_id>"}'
  ```
  B parks `blocked` until A is **merged**, then wakes and rebuilds on the real merged base — so no
  stale-base and no mutual conflicts. A linear chain (C→B→A) serializes a train that all edits the
  same files; branch the edges where slices are genuinely independent. Edges are a **post-submit**
  REST call (no dependency field on `POST /api/features`, and the MCP has no dependency tool yet).
- **`base_branch` stacking.** Submit B with `base_branch` set to A's feature branch to build B's
  diff *on top of* A rather than gating behind a merge — useful for a tightly coupled stack.

The [`weftra-to-tickets`](../skills/weftra-to-tickets/SKILL.md) skill produces exactly this graph
from a plan.

---

### Operator vs project, at a glance

| Step | Credential | Reachable over the MCP / a skill? |
| --- | --- | --- |
| propose, create, env-check, approve | **admin** | No — these are operator actions, outside the tenant boundary (same reason the governed security-review trigger is not an MCP tool). Run them on the instance / admin API / dashboard. |
| enrol (product-definition, environment.yml), submit, read status | **project key** | Yes — the `weftra-*` skills and the Weftra MCP cover these. |

So there is intentionally **no tenant skill and no MCP tool for propose/env-check** — a project key
must not be able to make Weftra clone-and-analyze or provision arbitrary repos. They stay with the
operator; this guide is their documentation.

> **Decision (why not an operator MCP either, for now).** These *could* live on a separate
> operator-credentialed MCP profile — the route guards would still refuse a project key — but
> onboarding is a once-per-project action, and exposing it would mean a standing admin/approver
> credential in a client config for a rare convenience. It is deliberately kept to the dashboard /
> admin API with a human in the loop. An operator MCP profile (env-check first) becomes worthwhile
> only if **bulk, agent-driven enrollment** is built; until then it is intentionally out of scope.

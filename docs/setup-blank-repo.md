# Set up a Weftra project from a blank repo

Onboarding a brand-new, empty (or near-empty) repository. The difference from the
[existing-repo guide](./setup-existing-repo.md) is that there is **nothing to analyze yet**, so the
`propose` step has no evidence to read and `env-check` has nothing to build — you *declare* the
environment up front and let the **first feature** lay down the project's skeleton.

```
export WEFTRA_URL="https://<instance-host>"
export WEFTRA_ADMIN_KEY="wf_...admin..."
```

## 1. Create the empty repo

Create the repository on your host (GitHub, …) with at least a default branch and a `README`, so
Weftra has a branch to clone and open PRs against. Note its SSH URL `git@host:owner/repo.git`.

## 2. Create the project (operator)

Same `POST /api/projects` as the existing-repo guide, but you supply the environment fields
yourself (no `propose` to draft them), based on the stack you intend to build:

```bash
curl -sS -X POST "$WEFTRA_URL/api/projects" \
  -H "Authorization: Bearer $WEFTRA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{
    "name": "<name>",
    "repo_url": "git@github.com:<owner>/<repo>.git",
    "default_branch": "main",
    "autonomy_mode": "po_approval",
    "po_email": "<you@example.com>",
    "runtime_image": "<the image for your intended stack, e.g. a Node/Python/Go runtime>",
    "setup_command": "<the install step you will have once deps exist, or omit for now>",
    "test_command": "<the command that will prove it green, e.g. npm test>"
  }'
```

Set `runtime_egress_allowlist` for your intended toolchain now (see the table in the existing-repo
guide) — you will need it the moment the first feature installs dependencies.

## 3. (Optional) Scaffold with spec-kit

If you want the governed spec-driven layout from day one, enable spec-kit:
`POST /api/projects/:id/spec-kit/enable`. Weftra clones the empty repo, runs the spec-kit
initializer, generates a constitution, and opens a **bootstrap draft PR**. Merge it and call
`.../spec-kit/mark-enabled`. Now `specs/<NNN>-<slug>/spec.md` is the home for authored specs.

## 4. First feature = the skeleton (project)

With a blank repo there is no code for a feature to modify, so make the **first feature build the
foundation**: the project layout, a minimal entry point, the test harness, and CI. Submit it with
the tenant project key exactly like any other feature — a clear `spec_path` and a description such
as *"Create the initial project structure: <layout>, a minimal <entrypoint>, a test runner wired to
`test_command`, and a CI workflow."* On `po_approval` you approve it, then Weftra implements it in
the sandbox and opens a draft PR.

## 5. From here it is a normal project

Once that first PR lands, the repo has code — so from the next feature on, everything in the
[existing-repo guide](./setup-existing-repo.md) applies, and **`env-check` becomes meaningful**
(there is now a `setup_command` and `test_command` to actually run). Run it after the skeleton
merges to confirm the declared environment provisions green.

---

**Note:** project creation and spec-kit enrolment are **operator** (admin) actions — there is no
tenant skill or MCP tool for them, for the same trust-boundary reason given in the existing-repo
guide. The tenant `weftra-*` skills pick up at step 4, submitting and handing off work.

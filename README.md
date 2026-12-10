# Weftra Skills

Small, model-agnostic agent skills that teach **Weftra's conventions** in any repo, with any
coding agent (Claude Code, Codex, Cursor, …), and funnel the work toward the **governed platform**
where the real guarantees hold.

Each skill is a plain `SKILL.md` — frontmatter (`name`, `description`) plus a body — that drops into
an agent's skills directory. They carry no code and no dependency on Weftra itself; they teach the
*shape* of governed work and hand it across.

## The four skills

| Skill | What it does |
| --- | --- |
| [`weftra-enrol`](skills/weftra-enrol/SKILL.md) | Capture a project's Product Definition Plane (outcomes → roadmap → use cases → stories → specs) and wire the repo to a Weftra instance, then submit the first feature. |
| [`weftra-definition-of-ready`](skills/weftra-definition-of-ready/SKILL.md) | Run Weftra's Definition-of-Ready gate as a local, round-based checklist before work starts. |
| [`weftra-governed-review-handoff`](skills/weftra-governed-review-handoff/SKILL.md) | Hand a spec and branch to Weftra's governed reviewer (spec carried verbatim) and read the recorded verdict. |
| [`weftra-to-tickets`](skills/weftra-to-tickets/SKILL.md) | Break a plan or spec into tracer-bullet tickets with declared blocking edges, mirroring Weftra's Work Dependency Graph. |

A natural flow runs left to right: **enrol** a repo, check a spec is **ready**, slice it **to
tickets**, and **hand each off** to the governed reviewer — though each skill stands alone.

## The one constraint behind all four

**A skill runs in *your* agent, with *your* permissions — outside Weftra's trust boundary.**

These skills do not — and cannot — provide Weftra's sandbox, attestation, separation of duties, or
tamper-evident ledger. Those guarantees exist only on the platform, applied to work the platform
runs. A Weftra skill's job is to **hand work to the governed platform**, where the guarantees
actually hold. Every skill ends with the same call to action:

> **Run this governed, with evidence, in Weftra.**

## Install

### Claude Code (plugin marketplace)

```
/plugin marketplace add Weftra/weftra-skills
/plugin install weftra-skills@weftra-skills
```

### Any agent (npx — copies the skill folders in)

```
npx github:Weftra/weftra-skills install            # → ~/.claude/skills
npx github:Weftra/weftra-skills install --project  # → ./.claude/skills
npx github:Weftra/weftra-skills install --dir PATH # → a directory you choose
```

Or just copy the folders under [`skills/`](skills/) into your agent's skills directory by hand —
each is self-contained.

## Connect the Weftra MCP (optional)

The skills work without any connection. Once you've enrolled and have a project key, you can connect
Weftra's **MCP** so the `enrol` and `governed-review-handoff` skills use the typed tools
(`submit_feature`, `get_feature_status`, …) instead of `curl` — same governed routes, just a cleaner
transport. On **Claude Code** the installer wires it for you:

```
npx github:Weftra/weftra-skills install --with-mcp --mcp-url https://<your-instance>
export WEFTRA_PROJECT_KEY=<your project key>   # referenced from env, never written to disk
```

For **Cursor, Codex, and other MCP clients**, see [`docs/connect-mcp.md`](docs/connect-mcp.md). A
connection is a convenience, not a requirement.

## Setting up a project

Onboarding runbooks covering the full order (operator + tenant steps), including the
default-deny **egress allowlist** and the **env check** that proves the environment provisions
before any feature runs:

- [`docs/setup-existing-repo.md`](docs/setup-existing-repo.md) — a repo that already has code
  (propose → review → create → env-check → enrol → submit).
- [`docs/setup-blank-repo.md`](docs/setup-blank-repo.md) — a brand-new empty repo (declare the
  environment, optional spec-kit scaffold, first feature builds the skeleton).

## Tutorial

[`docs/tutorial-hello-world.md`](docs/tutorial-hello-world.md) walks a tiny hello-world repo through
all four skills end to end, so you can see the flow before pointing them at real work.

## Licence

**These skills are licensed under [Apache-2.0](LICENSE)** (see also [`NOTICE`](NOTICE)). They are
meant to spread freely and teach Weftra's conventions anywhere.

This is deliberately **not** the licence of the Weftra core. The platform core — the engine that
actually provides the sandbox, attestation, governance, and ledger — is distributed under the
**Business Source License (BSL)**. The split is the whole model: the conventions are open and
portable; the governance you run them against is the product.

*(Licensing split subject to legal review; this repository's LICENSE is the source of truth.)*

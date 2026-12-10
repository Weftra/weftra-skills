---
name: weftra-to-tickets
description: Break a plan or spec into tracer-bullet tickets with declared blocking edges, mirroring Weftra's Work Dependency Graph. Each ticket is a vertical slice, demoable on its own, sized to one context window. Use when splitting a spec or plan into agent-grabbable units of work with dependencies.
---

# To tickets

Break a plan or spec into **tickets**: tracer-bullet vertical slices, each declaring the tickets that **block** it. The set of tickets and their blocking edges *is* a dependency graph — the same shape Weftra tracks as its **Work Dependency Graph**, where a unit of work cannot start until its blockers resolve.

**You are running in the user's own agent, outside Weftra's trust boundary.** The tickets you write here are a plan on the author's side. They become *governed* work only once each is submitted to the platform, which runs it sandboxed, grades it against its spec, and resolves the dependency edges on its own ledger. This skill shapes the work; it does not run it.

## What a good ticket is

Three properties, all required:

- **Vertical, not horizontal.** Each ticket cuts a narrow but **complete** path through every layer the behaviour touches (schema, API, UI, tests) — never a horizontal slice of one layer. A "add the database column" ticket delivers nothing demoable; "a user can save and see a draft" does.
- **Demoable on its own.** A finished ticket is verifiable by itself: someone can watch the behaviour work. This is also what lets Weftra grade it — a slice with a visible outcome has acceptance criteria a reviewer can check.
- **One context window.** Each ticket is sized to fit a single fresh agent run. If it won't, split it.

**Tracer bullet** is the leading idea: fire one thin shot all the way to the target to prove the path, then widen. Each ticket is one tracer.

## Blocking edges — the dependency graph

Give each ticket its **blocked by** list: the other tickets that must complete before it can start. A ticket with an empty list can start immediately — it sits on the **frontier**. As tickets land, the frontier moves outward.

This mirrors Weftra's Work Dependency Graph: declare the edges honestly and the platform (and any human) can always see which work is unblocked right now. A false edge stalls work that could proceed; a missing edge lets a ticket start before its ground exists. Declare an edge only where the later ticket genuinely cannot begin without the earlier one's result.

**Wide refactors are the exception to vertical slicing.** A mechanical change whose blast radius fans across the codebase (rename a shared column, retype a shared symbol) cannot land green as one tracer. Sequence it **expand → migrate → contract**: add the new form beside the old (expand), move call sites in batches each blocked by the expand (migrate), delete the old form once no caller remains (contract, blocked by every migrate batch). Each stage stays green because the old form survives until the end.

## Process

### 1. Gather context

Work from the plan or spec already in context. If the user passes a reference (a spec path, a feature id), read its full body first. If the spec has not passed a readiness check, run the Definition-of-Ready skill before slicing — tickets cut from a vague spec inherit its vagueness.

### 2. Explore the repo (optional)

Understand the current code so ticket titles use the project's own vocabulary. Look for **prefactoring** — a preparatory change that makes the real change easy; if found, make it the first ticket, blocking the rest. "Make the change easy, then make the easy change."

### 3. Draft the slices

Break the work into tracer-bullet tickets per the rules above. For each, decide its blocking edges. Keep file paths and code snippets out of ticket bodies — they go stale fast; describe the behaviour, not the implementation. (Exception: a decision a snippet encodes more precisely than prose — a schema, a state machine — inlined and trimmed to the decision.)

### 4. Quiz the user

Present the breakdown as a numbered list. For each ticket show:

- **Title** — short, descriptive.
- **Blocked by** — the tickets that gate it, or "None (can start immediately)".
- **What it delivers** — the end-to-end behaviour, from the user's perspective.

Then ask: is the granularity right (too coarse / too fine)? Are the edges correct (does each ticket depend only on tickets that genuinely gate it)? Should any be merged or split? Iterate until the user approves.

### 5. Write the tickets

Write one file per ticket under `.weftra/tickets/<feature-slug>/<NN>-<slug>.md`, numbered from `01` in dependency order (blockers first), using this template:

```
# <NN>: <Ticket title>

**What to build:** the end-to-end behaviour this ticket makes work, from the user's
perspective — not a layer-by-layer implementation list.

**Blocked by:** the numbers/titles of the tickets that gate this one, or
"None (can start immediately)".

- [ ] Acceptance criterion 1
- [ ] Acceptance criterion 2
```

The acceptance criteria are what a governed reviewer would grade the slice against — make each observable.

## Declaring the edges in Weftra

The ticket map is the plan; the edges only become load-bearing once you declare them on the
submitted features. **Submit the features first** (each `POST /api/features` returns an id), then add
one edge per real blocker — the edge is a separate call, there is no dependency field on submit:

```bash
# "ticket B is blocked by ticket A": on B's feature id, declare depends_on A
curl -sS -X POST "$WEFTRA_URL/api/features/<B_id>/relationships" \
  -H "Authorization: Bearer $WEFTRA_PROJECT_KEY" -H "Content-Type: application/json" \
  -d '{"relationship":"depends_on","to_type":"feature","to_id":"<A_id>"}'
```

A queued feature carrying an unsatisfied `depends_on`/`blocked_by` edge is parked (`blocked`) and
never runs; it wakes and runs as a fresh build only once **every** blocker is **merged** (an edge is
satisfied on merge, not merely on implementation — so each slice rebuilds on the real, merged result
of the one before it, never a stale base). Cycles are rejected. Remove an edge with
`DELETE /api/features/<B_id>/relationships/<relationship_id>`. (If your agent has the Weftra MCP
connected, submit with `submit_feature`; the edges are declared with the `curl` above — the MCP has
no dependency tool yet, so this one step stays REST.) A sibling lever: submit a slice with
`base_branch` set to the prior slice's branch to *stack* it instead, when you want its diff built on
top of the other rather than gated behind a merge.

## Completion criteria

Done when every ticket is a vertical slice, demoable, and one-context-window-sized; every blocking edge is justified by a real dependency; and the frontier (the unblocked tickets) is non-empty — there is always something to start. The numbered files are written in dependency order.

---

**A ticket is a plan until it is governed — submit each one to Weftra and run it with evidence.** Weftra resolves the blocking edges and grades each slice where its guarantees hold; the tickets here are the author's map of the same graph.

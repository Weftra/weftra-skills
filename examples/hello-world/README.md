# hello-world

A tiny app used by the [Weftra skills tutorial](../../docs/tutorial-hello-world.md). It greets a
name:

```
$ node src/index.js Ada
Hello, Ada!
```

That is the whole app at the start of the tutorial — one function, one test. The tutorial then uses
the four Weftra skills to add a second behaviour (a farewell) the governed way: enrol the repo,
check the spec is ready, slice it into tickets, and hand the work to Weftra's reviewer.

- `src/greet.js` — the greeting function.
- `src/index.js` — the CLI entry point.
- `test/greet.test.js` — the test that proves it green (`npm test`).

# React Coding Challenges

React coding and design challenges, for practice: hooks, components, design
patterns, and re-implementations of library and React internals.

Each challenge has its own folder with a `README.md`, a solution file and tests.
A solution is done when the tests pass and typecheck and lint are clean.

## Challenges

|  #  | Challenge                                  | Difficulty | Topics                    |
| :-: | ------------------------------------------ | :--------: | ------------------------- |
|  1  | [useDebounce](use-debounce/README.md)      |    Easy    | Hooks, Timers             |
|  2  | [Proxy State](proxy-state/README.md)       |    Hard    | Proxy, Pub/Sub, Hooks     |
|  3  | [Reactive Store](reactive-store/README.md) |   Medium   | Pub/Sub, Hooks, Selectors |

## Getting started

You need [pnpm](https://pnpm.io) and Node.js `^24.21.0`. The Node version is set
in `devEngines` in `package.json`, and pnpm downloads it if yours doesn't match.

```sh
pnpm install
```

## Solving a challenge

1. Open the challenge's `README.md`.
2. Write your solution in the file the README names. Don't change what the tests
   check.
3. Run that challenge's tests in watch mode while you work:

   ```sh
   pnpm test use-debounce
   ```

4. Check the whole repo:

   ```sh
   pnpm test --run && pnpm typecheck && pnpm lint
   ```

## Scripts

| Command              | What it does                                                                   |
| -------------------- | ------------------------------------------------------------------------------ |
| `pnpm test [filter]` | Runs Vitest with jsdom in watch mode. `filter` keeps only matching test files. |
| `pnpm test --run`    | Runs the tests once and exits.                                                 |
| `pnpm typecheck`     | Type-checks every TypeScript project with `tsc -b`.                            |
| `pnpm lint`          | Lints with oxlint, including type-aware rules.                                 |
| `pnpm fmt`           | Formats the code with oxfmt.                                                   |

## Adding a challenge

1. Create a folder named after the challenge, in kebab-case.
2. Write the tests first, one `describe` block per rule.
3. Add the solution file next to them, exporting the function to implement.
4. Add a `README.md` based on the template below.
5. Add a row to the [Challenges](#challenges) table.

<details>
<summary>Challenge README template</summary>

````md
# Title

**Easy | Medium | Hard** · Topic, Topic

What to build, in one or two sentences.

```ts
function name(arg: Type): ReturnType;
```

Solve in [`file.ts`](./file.ts).

## Example

```ts
// input → output
```

## Notes

- Only what the example doesn't make obvious. The tests cover the rest.

## Run

```sh
pnpm test folder-name
```

**Follow-up:** one harder variant.

<details>
<summary>Hint</summary>

A nudge, not the answer.

</details>
````

</details>

## Project layout

```text
.
├── <challenge>/
│   ├── README.md              # task
│   ├── *.ts(x)                # solution
│   └── *.test.ts(x)           # tests
├── vitest.config.ts           # Vitest with jsdom and the React plugin
├── tsconfig.json              # references tsconfig.app.json and tsconfig.node.json
├── .oxlintrc.json             # lint rules
└── .oxfmtrc.json              # formatting rules
```

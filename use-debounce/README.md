# useDebounce

**Easy** · Hooks, Timers

Implement a hook that returns `value` only after it has stopped changing for
`delay` ms. Each change restarts the wait.

```ts
function useDebounce<T>(value: T, delay: number): T;
```

Solve in [`use-debounce.ts`](./use-debounce.ts).

## Example

```ts
const query = useDebounce(term, 300);
```

| Time (ms) | `term` | `query` |
| --------: | :----: | :-----: |
|         0 | `"a"`  |  `"a"`  |
|         0 | `"b"`  |  `"a"`  |
|       100 | `"c"`  |  `"a"`  |
|       400 | `"c"`  |  `"c"`  |

`"b"` is never returned: `"c"` replaced it before 300 ms passed.

## Notes

- The first render returns `value` right away.
- Values are compared with `Object.is`. Re-rendering with the same value doesn't
  restart the wait.
- If `delay` changes mid-wait, restart the wait with the new delay.
- `value` is never a function. No debounce libraries.

## Run

```sh
pnpm test use-debounce
```

**Follow-up:** add a `{ leading: true }` option.

<details>
<summary>Hint</summary>

Schedule the update in an effect that depends on `value` and `delay`. Its
cleanup is where the pending timer gets cancelled.

</details>

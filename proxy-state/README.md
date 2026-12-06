# Proxy State

**Hard** · Proxy, Pub/Sub, Hooks

Build a tiny [Valtio](https://github.com/pmndrs/valtio): write to a mutable
proxy, read frozen snapshots, and re-render a component only when a key it read
has changed.

```ts
// proxy.ts
function proxy<T extends object>(initial: T): T;
function snapshot<T extends object>(p: T): Snapshot<T>;
function subscribe(p: object, callback: () => void): () => void;

// use-snapshot.ts
function useSnapshot<T extends object>(p: T): Snapshot<T>;
```

Solve it in three parts, in order:

| Part | Goal                                            | Tests                   |
| :--: | ----------------------------------------------- | ----------------------- |
|  1   | `proxy`, `snapshot`, `subscribe`                | `proxy.test.ts`         |
|  2   | `useSnapshot` re-renders when the state changes | `use-snapshot.test.tsx` |
|  3   | `useSnapshot` re-renders only for keys it read  | `use-snapshot.test.tsx` |

Part 3's tests are off. Change `describe.todo` to `describe` to turn them on.

## Example

```tsx
const state = proxy({ count: 0, text: "hi" });

const snap = snapshot(state); // { count: 0, text: "hi" }, frozen
snapshot(state) === snap; // true: nothing changed
state.count = 1;
snapshot(state) === snap; // false
snap.count; // 0: old snapshots never change

function Counter() {
  const snap = useSnapshot(state);
  return <button onClick={() => (state.count += 1)}>{snap.count}</button>;
}
// state.count = 2   → Counter re-renders
// state.text = "x"  → Counter doesn't: it never read `text` (Part 3)
```

## Notes

- A change is adding a key (even as `undefined`), setting a value that isn't
  `Object.is`-equal, or deleting a key that exists. Nothing else counts.
- `subscribe` calls back asynchronously, once per tick, no matter how many
  writes happened.
- `useSnapshot` must not miss a write made between render and subscribe.
- In Part 3, tracking resets every render. `Object.keys(snap)` tracks the set of
  keys, not their values.
- Only top-level keys are reactive. `Proxy` and React only: no state libraries.

## Run

```sh
pnpm test proxy-state
```

**Follow-up:** make nested objects reactive too.

<details>
<summary>Hint: Part 1</summary>

Keep each proxy's subscribers and cached snapshot in `WeakMap`s keyed by the
proxy. Batch with `queueMicrotask` and a "scheduled" flag.

</details>

<details>
<summary>Hint: Part 2</summary>

`useSyncExternalStore` handles the render/subscribe gap for you, as long as
`getSnapshot` returns the same object until something changes.

</details>

<details>
<summary>Hint: Part 3</summary>

Hand the component a second `Proxy` around the snapshot whose `get`, `has` and
`ownKeys` traps record what was read. On notify, compare only those keys.

</details>

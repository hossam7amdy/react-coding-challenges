# Reactive Store

**Medium** · Pub/Sub, Hooks, Selectors

Build a tiny external store and its React bindings: store immutable state,
notify subscribers on change, and re-render a component only when the slice it
selects changes.

```ts
// store.ts
type Listener = () => void;
type Unsubscribe = () => void;
type Updater<T> = T | ((prev: T) => T);

interface ReadableStore<T> {
  getState(): T;
  subscribe(listener: Listener): Unsubscribe;
}

interface Store<T> extends ReadableStore<T> {
  setState(updater: Updater<T>): void;
}

function createStore<T>(initial: T): Store<T>;

// react.ts
type Selector<T, S> = (state: T) => S;
type EqualityFn<T> = (a: T, b: T) => boolean;
type UseStoreOptions<S> = { isEqual?: EqualityFn<S> };

function useStore<T>(store: ReadableStore<T>, options?: UseStoreOptions<T>): T;
function useStore<T, S>(
  store: ReadableStore<T>,
  selector: Selector<T, S>,
  options?: UseStoreOptions<S>,
): S;

type SubscribeProps<T, S> = {
  selector: Selector<T, S>;
  isEqual?: EqualityFn<S>;
  children: (slice: S) => ReactNode;
};

interface ReactStore<T> extends Store<T> {
  Subscribe: <S>(props: SubscribeProps<T, S>) => ReactNode;
}

function createReactStore<T>(initial: T): ReactStore<T>;
```

Solve it in four parts, in order:

| Part | Goal                                                   | Tests                  |
| :--: | ------------------------------------------------------ | ---------------------- |
|  1   | `createStore`                                          | `store.test.ts`        |
|  2   | `useStore` returns the state or a slice and re-renders | `use-store.test.tsx`   |
|  3   | `useStore` skips equal selections                      | `use-store.test.tsx`   |
|  4   | `createReactStore` and `<store.Subscribe>`             | `react-store.test.tsx` |

Part 3's tests are off. Change `describe.todo` to `describe` to turn them on.

## Example

```tsx
const counterStore = createReactStore({ count: 0, name: "a" });

counterStore.getState(); // { count: 0, name: "a" }
counterStore.setState((prev) => ({ ...prev, count: prev.count + 1 }));

function Counter() {
  const slice = useStore(counterStore, (s) => ({ count: s.count }), {
    isEqual: (a, b) => a.count === b.count,
  });

  return (
    <button
      onClick={() =>
        counterStore.setState((s) => ({ ...s, count: s.count + 1 }))
      }
    >
      {slice.count}
    </button>
  );
}
// setState(s => ({ ...s, name: "b" })) → Counter doesn't re-render (Part 3)

function Header() {
  return (
    <header>
      <counterStore.Subscribe selector={(s) => s.name}>
        {(name) => <span>{name}</span>}
      </counterStore.Subscribe>
    </header>
  );
}
// setState(s => ({ ...s, name: "b" })) → only the <span> re-renders, not Header
```

## Notes

- Listeners run synchronously, only when the next state isn't `Object.is`-equal
  to the previous one.
- State is never a function: a function passed to `setState` is always an
  updater.
- A selection counts as a change unless `isEqual` (default `Object.is`) says
  equal; when equal, `useStore` keeps returning the previous selection.
- Selectors may be inline and return new objects on each call; that must not
  cause a render loop.
- The selector and `isEqual` may change between renders; always use the latest.
- React only: no state libraries and no `use-sync-external-store` package.

## Run

```sh
pnpm test reactive-store
```

**Follow-up:** implement `derived(store, compute)`, a `ReadableStore` that
recomputes from another store and works with `useStore` as-is.

<details>
<summary>Hint: Part 1</summary>

Keep listeners in a `Set`, but notify from a copy of it. A `Set` iterator visits
entries added mid-loop, so a listener that unsubscribes and re-subscribes itself
would run forever. Skip any listener that's no longer in the `Set`, so one
unsubscribed mid-notify isn't called.

</details>

<details>
<summary>Hint: Part 2</summary>

`useSyncExternalStore` handles the render/subscribe gap for you, as long as
`getSnapshot` returns the same value until something changes.

</details>

<details>
<summary>Hint: Part 3</summary>

Remember the last store, state, selector, and selection in a ref; reuse the
previous selection when the store, state, and selector are unchanged, or when
`isEqual` says the new selection is equal.

</details>

<details>
<summary>Hint: Part 4</summary>

`Subscribe` is a component that calls `useStore`; create it once per store so
React keeps its identity across parent re-renders.

</details>

## Prior art

Read after you've tried:

- [Zustand](https://github.com/pmndrs/zustand)
- [TanStack Store](https://github.com/TanStack/store)

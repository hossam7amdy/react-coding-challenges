import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  createStore,
  type Listener,
  type ReadableStore,
  type Store,
  type Unsubscribe,
} from "./store";

export type Selector<T, S> = (state: T) => S;
export type EqualityFn<T> = (a: T, b: T) => boolean;

export type UseStoreOptions<S> = {
  isEqual?: EqualityFn<S>;
};

export type SubscribeProps<T, S> = {
  selector: Selector<T, S>;
  isEqual?: EqualityFn<S>;
  children: (slice: S) => ReactNode;
};

export interface ReactStore<T> extends Store<T> {
  Subscribe: <S>(props: SubscribeProps<T, S>) => ReactNode;
}

type SnapshotGetter<T> = () => T;

type CommittedCache<T, S> = {
  hasValue: boolean;
  getSnapshot: SnapshotGetter<T> | null;
  value: S;
};

type MemoCache<T, S> = {
  getSnapshot: SnapshotGetter<T>;
  selector: Selector<T, S>;
  isEqual: EqualityFn<S>;
  snapshot: T;
  selection: S;
};

function identity<T>(state: T): T {
  return state;
}

function useSyncExternalStoreWithSelector<T, S>(
  subscribe: (listener: Listener) => Unsubscribe,
  getSnapshot: SnapshotGetter<T>,
  getServerSnapshot: SnapshotGetter<T>,
  selector: Selector<T, S>,
  isEqual: EqualityFn<S>,
): S {
  const instRef = useRef<CommittedCache<T, S>>({
    hasValue: false,
    getSnapshot: null,
    value: undefined as S,
  });

  const memoRef = useRef<MemoCache<T, S> | null>(null);

  const [getSelection, getServerSelection] = useMemo(() => {
    const memoizedSelector = (nextSnapshot: T): S => {
      const memo = memoRef.current;
      const isSameKey =
        memo !== null &&
        memo.getSnapshot === getSnapshot &&
        memo.selector === selector &&
        memo.isEqual === isEqual;

      if (isSameKey && Object.is(memo.snapshot, nextSnapshot)) {
        return memo.selection;
      }

      const nextSelection = selector(nextSnapshot);
      const inst = instRef.current;
      let selection = nextSelection;

      if (isSameKey) {
        if (isEqual(memo.selection, nextSelection)) {
          selection = memo.selection;
        }
      } else if (
        inst.hasValue &&
        inst.getSnapshot === getSnapshot &&
        isEqual(inst.value, nextSelection)
      ) {
        selection = inst.value;
      }

      memoRef.current = {
        getSnapshot,
        selector,
        isEqual,
        snapshot: nextSnapshot,
        selection,
      };
      return selection;
    };

    const getSnapshotWithSelector = () => memoizedSelector(getSnapshot());
    const getServerSnapshotWithSelector = () =>
      memoizedSelector(getServerSnapshot());

    return [getSnapshotWithSelector, getServerSnapshotWithSelector];
  }, [getSnapshot, getServerSnapshot, selector, isEqual]);

  const value = useSyncExternalStore(
    subscribe,
    getSelection,
    getServerSelection,
  );

  useEffect(() => {
    instRef.current = { hasValue: true, getSnapshot, value };
  }, [getSnapshot, value]);

  return value;
}

export function useStore<T>(
  store: ReadableStore<T>,
  options?: UseStoreOptions<T>,
): T;
export function useStore<T, S>(
  store: ReadableStore<T>,
  selector: Selector<T, S>,
  options?: UseStoreOptions<S>,
): S;
export function useStore<T, S>(
  store: ReadableStore<T>,
  selectorOrOptions?: Selector<T, S> | UseStoreOptions<T>,
  options?: UseStoreOptions<S>,
): T | S {
  const hasSelector = typeof selectorOrOptions === "function";
  const selector: Selector<T, S> = hasSelector
    ? selectorOrOptions
    : (identity as unknown as Selector<T, S>);
  const isEqual: EqualityFn<S> =
    (hasSelector
      ? options?.isEqual
      : (selectorOrOptions?.isEqual as EqualityFn<S> | undefined)) ?? Object.is;

  const subscribe = useCallback(
    (listener: Listener) => store.subscribe(listener),
    [store],
  );
  const getSnapshot = useCallback(() => store.getState(), [store]);

  return useSyncExternalStoreWithSelector(
    subscribe,
    getSnapshot,
    getSnapshot,
    selector,
    isEqual,
  );
}

export function createReactStore<T>(initial: T): ReactStore<T> {
  const store = createStore(initial);

  const Subscribe = <S>(props: SubscribeProps<T, S>): ReactNode => {
    const slice = useStore(store, props.selector, {
      isEqual: props.isEqual,
    });
    return props.children(slice);
  };

  return Object.assign(store, {
    Subscribe,
  });
}

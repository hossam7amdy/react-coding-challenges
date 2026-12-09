import type { ReactNode } from "react";

import type { ReadableStore, Store } from "./store";

export type UseStoreOptions<S> = { isEqual?: (a: S, b: S) => boolean };

export function useStore<T>(
  store: ReadableStore<T>,
  options?: UseStoreOptions<T>,
): T;
export function useStore<T, S>(
  store: ReadableStore<T>,
  selector: (state: T) => S,
  options?: UseStoreOptions<S>,
): S;
export function useStore<T, S>(
  _store: ReadableStore<T>,
  _selectorOrOptions?: ((state: T) => S) | UseStoreOptions<T>,
  _options?: UseStoreOptions<S>,
): T | S {
  throw new Error("not implemented: useStore");
}

export type SubscribeProps<T, S> = {
  selector: (state: T) => S;
  isEqual?: (a: S, b: S) => boolean;
  children: (slice: S) => ReactNode;
};

export type ReactStore<T> = Store<T> & {
  Subscribe: <S>(props: SubscribeProps<T, S>) => ReactNode;
};

export function createReactStore<T>(_initial: T): ReactStore<T> {
  throw new Error("not implemented: createReactStore");
}

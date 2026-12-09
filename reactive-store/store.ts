export type Listener = () => void;
export type Unsubscribe = () => void;
export type Updater<T> = T | ((prev: T) => T);

export interface ReadableStore<T> {
  getState(): T;
  subscribe(listener: Listener): Unsubscribe;
}

export interface Store<T> extends ReadableStore<T> {
  setState(updater: Updater<T>): void;
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial;
  const listeners: Set<Listener> = new Set();

  const getState: Store<T>["getState"] = () => state;

  const setState: Store<T>["setState"] = (updater) => {
    const cur = state;
    const next =
      typeof updater === "function"
        ? (updater as (prev: T) => T)(cur)
        : updater;

    if (Object.is(cur, next)) return;

    state = next;
    const errors: unknown[] = [];
    for (const listener of [...listeners]) {
      if (!listeners.has(listener)) continue;

      try {
        listener();
      } catch (e) {
        errors.push(e);
      }
    }

    if (errors.length === 1) {
      throw errors[0];
    }
    if (errors.length > 1) {
      throw new AggregateError(
        errors,
        `${errors.length} store listeners threw`,
      );
    }
  };

  const subscribe: Store<T>["subscribe"] = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    getState,
    setState,
    subscribe,
  };
}

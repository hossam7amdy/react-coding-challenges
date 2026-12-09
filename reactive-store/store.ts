export type Listener = () => void;
export type Unsubscribe = () => void;
export type Updater<T> = T | ((prev: T) => T);

export interface ReadableStore<T> {
  getState(): T;
  subscribe(listener: Listener): Unsubscribe;
}

export interface Store<T> extends ReadableStore<T> {
  setState(next: Updater<T>): void;
}

export function createStore<T>(_initial: T): Store<T> {
  throw new Error("not implemented: createStore");
}

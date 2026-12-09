import { describe, it, expect, vi } from "vitest";

import { createStore } from "./store";

describe("createStore: state", () => {
  it("starts with the initial value, by reference", () => {
    const initial = { count: 0 };
    const store = createStore(initial);
    expect(store.getState()).toBe(initial);
  });

  it("replaces the state with a value", () => {
    const store = createStore({ count: 0 });
    store.setState({ count: 1 });
    expect(store.getState()).toEqual({ count: 1 });
  });

  it("calls an updater with the current state and stores its result", () => {
    const store = createStore({ count: 0 });
    const updater = vi.fn((s: { count: number }) => ({ count: s.count + 1 }));

    store.setState(updater);

    expect(updater).toHaveBeenCalledTimes(1);
    expect(updater).toHaveBeenCalledWith({ count: 0 });
    expect(store.getState().count).toBe(1);
  });

  it("chains consecutive updaters", () => {
    const store = createStore({ count: 0 });
    store.setState((s) => ({ count: s.count + 1 }));
    store.setState((s) => ({ count: s.count + 1 }));
    expect(store.getState().count).toBe(2);
  });
});

describe("createStore: subscribe", () => {
  it("calls a listener once per change, before setState returns", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState({ count: 1 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("lets a listener read the new state", () => {
    const store = createStore({ count: 0 });
    const seen: number[] = [];
    store.subscribe(() => {
      seen.push(store.getState().count);
    });

    store.setState({ count: 5 });
    expect(seen).toEqual([5]);
  });

  it("does not notify when the next state is Object.is-equal", () => {
    const initial = { count: 0 };
    const objStore = createStore(initial);
    const objListener = vi.fn();
    objStore.subscribe(objListener);

    objStore.setState(initial);
    objStore.setState((prev) => prev);
    expect(objListener).not.toHaveBeenCalled();

    const nanStore = createStore(Number.NaN);
    const nanListener = vi.fn();
    nanStore.subscribe(nanListener);

    nanStore.setState(Number.NaN);
    expect(nanListener).not.toHaveBeenCalled();
  });

  it("treats a new object with the same contents as a change", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState({ count: 0 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("notifies every listener", () => {
    const store = createStore(0);
    const a = vi.fn();
    const b = vi.fn();
    const c = vi.fn();

    store.subscribe(a);
    store.subscribe(b);
    store.subscribe(c);

    store.setState(1);

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    expect(c).toHaveBeenCalledTimes(1);
  });

  it("stops calling a listener after it unsubscribes", () => {
    const store = createStore(0);
    const a = vi.fn();
    const b = vi.fn();

    const unsubscribeA = store.subscribe(a);
    store.subscribe(b);

    unsubscribeA();
    expect(() => unsubscribeA()).not.toThrow();

    store.setState(1);

    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });

  it("does not skip the next listener when one unsubscribes during a notify", () => {
    const store = createStore(0);
    const second = vi.fn();

    const unsubscribeFirst = store.subscribe(() => {
      unsubscribeFirst();
    });
    store.subscribe(second);

    store.setState(1);

    expect(second).toHaveBeenCalledTimes(1);
  });

  it("keeps stores independent", () => {
    const storeA = createStore({ count: 0 });
    const storeB = createStore({ count: 0 });
    const listenerA = vi.fn();

    storeA.subscribe(listenerA);
    storeB.setState({ count: 1 });

    expect(listenerA).not.toHaveBeenCalled();
    expect(storeA.getState()).toEqual({ count: 0 });
  });
});

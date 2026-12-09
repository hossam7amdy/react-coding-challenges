import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useStore } from "./react";
import { createStore, type Listener, type ReadableStore } from "./store";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function manualStore<T>(initial: T): ReadableStore<T> & {
  set(next: T): void;
  readonly listenerCount: number;
} {
  let state = initial;
  const listeners = new Set<Listener>();

  return {
    getState() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(next) {
      state = next;
      for (const listener of listeners) {
        listener();
      }
    },
    get listenerCount() {
      return listeners.size;
    },
  };
}

describe("useStore: reactivity", () => {
  it("returns the whole state, by reference", () => {
    const store = createStore({ count: 0 });
    let received: { count: number } | undefined;

    function View() {
      received = useStore(store);
      return <div data-testid="v">{received.count}</div>;
    }

    render(<View />);
    expect(received).toBe(store.getState());
  });

  it("re-renders once when the state changes", () => {
    const store = createStore({ count: 0 });
    let renders = 0;

    function View() {
      renders += 1;
      const state = useStore(store);
      return <div data-testid="v">{state.count}</div>;
    }

    render(<View />);
    expect(screen.getByTestId("v").textContent).toBe("0");
    expect(renders).toBe(1);

    act(() => {
      store.setState({ count: 1 });
    });

    expect(screen.getByTestId("v").textContent).toBe("1");
    expect(renders).toBe(2);
  });

  it("collapses several setState calls in one act into one render", () => {
    const store = createStore({ count: 0 });
    let renders = 0;

    function View() {
      renders += 1;
      const state = useStore(store);
      return <div data-testid="v">{state.count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ count: s.count + 1 }));
      store.setState((s) => ({ count: s.count + 1 }));
      store.setState((s) => ({ count: s.count + 1 }));
    });

    expect(screen.getByTestId("v").textContent).toBe("3");
    expect(renders).toBe(2);
  });

  it("returns the selected slice and follows it", () => {
    const store = createStore({ count: 0, name: "a" });

    function View() {
      const count = useStore(store, (s) => s.count);
      return <div data-testid="v">{count}</div>;
    }

    render(<View />);
    expect(screen.getByTestId("v").textContent).toBe("0");

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });

    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("updates from a setState in an event handler", () => {
    const store = createStore({ count: 0 });

    function Counter() {
      const count = useStore(store, (s) => s.count);
      return (
        <button
          type="button"
          onClick={() => store.setState((s) => ({ count: s.count + 1 }))}
        >
          {count}
        </button>
      );
    }

    render(<Counter />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").textContent).toBe("1");
  });

  it("recomputes when the selector closes over a changed prop", () => {
    const store = createStore<{ items: Record<string, string> }>({
      items: { a: "alpha", b: "beta" },
    });

    function Item({ id }: { id: string }) {
      const label = useStore(store, (s) => s.items[id]);
      return <div data-testid="v">{label}</div>;
    }

    const { rerender } = render(<Item id="a" />);
    expect(screen.getByTestId("v").textContent).toBe("alpha");

    rerender(<Item id="b" />);
    expect(screen.getByTestId("v").textContent).toBe("beta");
  });

  it("works with any ReadableStore", () => {
    const store = manualStore({ n: 0 });

    function View() {
      const n = useStore(store, (s) => s.n);
      return <div data-testid="v">{n}</div>;
    }

    render(<View />);
    expect(screen.getByTestId("v").textContent).toBe("0");

    act(() => {
      store.set({ n: 1 });
    });

    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("works with null and primitive state", () => {
    const store = createStore<number | null>(null);

    function View() {
      const value = useStore(store);
      return <div data-testid="v">{value ?? "none"}</div>;
    }

    render(<View />);
    expect(screen.getByTestId("v").textContent).toBe("none");

    act(() => {
      store.setState(0);
    });
    expect(screen.getByTestId("v").textContent).toBe("0");

    act(() => {
      store.setState(null);
    });
    expect(screen.getByTestId("v").textContent).toBe("none");
  });

  it("follows a new store passed on re-render", () => {
    const storeA = createStore({ count: 1 });
    const storeB = createStore({ count: 10 });
    let renders = 0;

    function View({ store }: { store: ReadableStore<{ count: number }> }) {
      renders += 1;
      const count = useStore(store, (s) => s.count);
      return <div data-testid="v">{count}</div>;
    }

    const { rerender } = render(<View store={storeA} />);
    expect(screen.getByTestId("v").textContent).toBe("1");

    rerender(<View store={storeB} />);
    expect(screen.getByTestId("v").textContent).toBe("10");

    const rendersAfterSwitch = renders;
    act(() => {
      storeA.setState({ count: 2 });
    });
    expect(renders).toBe(rendersAfterSwitch);
    expect(screen.getByTestId("v").textContent).toBe("10");

    act(() => {
      storeB.setState({ count: 20 });
    });
    expect(renders).toBe(rendersAfterSwitch + 1);
    expect(screen.getByTestId("v").textContent).toBe("20");
  });

  it("unsubscribes on unmount", () => {
    const store = manualStore({ count: 0 });

    function View() {
      const count = useStore(store, (s) => s.count);
      return <div>{count}</div>;
    }

    const { unmount } = render(<View />);
    expect(store.listenerCount).toBe(1);

    unmount();
    expect(store.listenerCount).toBe(0);
  });

  it("picks up a change made between render and subscribe", () => {
    const store = createStore({ count: 0 });

    function View() {
      const count = useStore(store, (s) => s.count);
      return <div data-testid="v">{count}</div>;
    }

    function Mutator() {
      useLayoutEffect(() => {
        store.setState({ count: 7 });
      }, []);
      return null;
    }

    render(
      <>
        <View />
        <Mutator />
      </>,
    );

    expect(screen.getByTestId("v").textContent).toBe("7");
  });

  it("does not tear across components mounted at different times", () => {
    const store = createStore({ count: 0 });

    function View({ testId }: { testId: string }) {
      const count = useStore(store, (s) => s.count);
      return <div data-testid={testId}>{count}</div>;
    }

    function App({ showSecond }: { showSecond: boolean }) {
      return (
        <>
          <View testId="first" />
          {showSecond && <View testId="second" />}
        </>
      );
    }

    const { rerender } = render(<App showSecond={false} />);
    act(() => {
      store.setState({ count: 1 });
    });
    rerender(<App showSecond />);
    act(() => {
      store.setState({ count: 2 });
    });

    expect(screen.getByTestId("first").textContent).toBe("2");
    expect(screen.getByTestId("second").textContent).toBe("2");
  });
});

describe.todo("useStore: equality", () => {
  it("does not re-render when an unselected part changes", () => {
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const count = useStore(store, (s) => s.count);
      return <div data-testid="v">{count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });
    expect(renders).toBe(2);
    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("does not re-render when the selected value is unchanged in a new state", () => {
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const count = useStore(store, (s) => s.count);
      return <div>{count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s }));
    });
    expect(renders).toBe(1);
  });

  it("handles a selector that returns a new object each call", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const slice = useStore(store, (s) => ({ count: s.count }), {
        isEqual: (a, b) => a.count === b.count,
      });
      return <div data-testid="v">{slice.count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });
    expect(renders).toBe(2);
    expect(screen.getByTestId("v").textContent).toBe("1");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("treats a new object as a change when there is no isEqual", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const slice = useStore(store, (s) => ({ count: s.count }));
      return <div data-testid="v">{slice.count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);
    expect(errorSpy).not.toHaveBeenCalled();

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(2);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("keeps returning the previous selection when isEqual says equal", () => {
    const store = createStore({ count: 0, name: "a" });
    const seen: { count: number }[] = [];

    function View() {
      const [, bump] = useState(0);
      const slice = useStore(store, (s) => ({ count: s.count }), {
        isEqual: (a, b) => a.count === b.count,
      });
      seen.push(slice);
      return (
        <button type="button" onClick={() => bump((n) => n + 1)}>
          {slice.count}
        </button>
      );
    }

    render(<View />);
    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    fireEvent.click(screen.getByRole("button"));

    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(seen.at(-1)).toBe(seen[0]);
  });

  it("applies isEqual to the whole state when there is no selector", () => {
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const state = useStore(store, {
        isEqual: (a, b) => a.count === b.count,
      });
      return <div data-testid="v">{state.count}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });
    expect(renders).toBe(2);
    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("follows a selector that changed with a prop", () => {
    const store = createStore({ items: { a: 0, b: 0 } });
    let renders = 0;

    function Item({ id }: { id: "a" | "b" }) {
      renders += 1;
      const value = useStore(store, (s) => s.items[id]);
      return <div data-testid="v">{value}</div>;
    }

    const { rerender } = render(<Item id="a" />);
    rerender(<Item id="b" />);
    const rendersAfterSwitch = renders;

    act(() => {
      store.setState((s) => ({ items: { ...s.items, a: 1 } }));
    });
    expect(renders).toBe(rendersAfterSwitch);

    act(() => {
      store.setState((s) => ({ items: { ...s.items, b: 2 } }));
    });
    expect(renders).toBe(rendersAfterSwitch + 1);
    expect(screen.getByTestId("v").textContent).toBe("2");
  });

  it("keeps skipping unrelated changes after a local re-render", () => {
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View() {
      renders += 1;
      const [local, setLocal] = useState(0);
      const count = useStore(store, (s) => s.count);
      return (
        <button type="button" onClick={() => setLocal((n) => n + 1)}>
          {local}:{count}
        </button>
      );
    }

    render(<View />);
    fireEvent.click(screen.getByRole("button"));
    const rendersAfterLocal = renders;

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(rendersAfterLocal);
  });

  it("caches an undefined selection like any other", () => {
    const store = createStore<{ x?: number; y: number }>({ y: 0 });
    let renders = 0;

    function View() {
      renders += 1;
      const x = useStore(store, (s) => s.x);
      return <div data-testid="v">{x ?? "empty"}</div>;
    }

    render(<View />);
    expect(renders).toBe(1);

    act(() => {
      store.setState({ y: 1 });
    });
    act(() => {
      store.setState({ y: 2 });
    });
    expect(renders).toBe(1);
  });

  it("uses the latest isEqual", () => {
    const store = createStore({ count: 0, name: "a" });
    let renders = 0;

    function View({
      isEqual,
    }: {
      isEqual: (a: { count: number }, b: { count: number }) => boolean;
    }) {
      renders += 1;
      const slice = useStore(store, (s) => ({ count: s.count }), { isEqual });
      return <div data-testid="v">{slice.count}</div>;
    }

    const { rerender } = render(
      <View isEqual={(a, b) => a.count === b.count} />,
    );
    expect(renders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(renders).toBe(1);

    rerender(<View isEqual={() => false} />);
    const rendersAfterRerender = renders;

    act(() => {
      store.setState((s) => ({ ...s, name: "c" }));
    });
    expect(renders).toBe(rendersAfterRerender + 1);
  });
});

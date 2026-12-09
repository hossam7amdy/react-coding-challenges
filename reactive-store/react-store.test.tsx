import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createReactStore, useStore } from "./react";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("createReactStore: store", () => {
  it("behaves like createStore", () => {
    const store = createReactStore({ count: 0 });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setState({ count: 1 });
    expect(store.getState()).toEqual({ count: 1 });
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setState({ count: 2 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("works with useStore", () => {
    const store = createReactStore({ count: 0 });

    function View() {
      const count = useStore(store, (s) => s.count);
      return <div data-testid="v">{count}</div>;
    }

    render(<View />);
    expect(screen.getByTestId("v").textContent).toBe("0");

    act(() => {
      store.setState({ count: 3 });
    });
    expect(screen.getByTestId("v").textContent).toBe("3");
  });
});

describe("createReactStore: Subscribe", () => {
  it("renders children with the selected slice", () => {
    const store = createReactStore({ count: 0, name: "a" });

    render(
      <store.Subscribe selector={(s) => s.count}>
        {(count) => <b data-testid="v">{count}</b>}
      </store.Subscribe>,
    );

    expect(screen.getByTestId("v").textContent).toBe("0");
  });

  it("re-renders with the new slice", () => {
    const store = createReactStore({ count: 0, name: "a" });

    render(
      <store.Subscribe selector={(s) => s.count}>
        {(count) => <div data-testid="v">{count}</div>}
      </store.Subscribe>,
    );

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });

    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("does not re-render the parent", () => {
    const store = createReactStore({ count: 0, name: "a" });
    let parentRenders = 0;

    function Parent() {
      parentRenders += 1;
      return (
        <store.Subscribe selector={(s) => s.count}>
          {(count) => <div data-testid="v">{count}</div>}
        </store.Subscribe>
      );
    }

    render(<Parent />);
    expect(parentRenders).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });

    expect(parentRenders).toBe(1);
    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("does not call children when an unselected part changes", () => {
    const store = createReactStore({ count: 0, name: "a" });
    let calls = 0;

    render(
      <store.Subscribe selector={(s) => s.count}>
        {(count) => {
          calls += 1;
          return <div data-testid="v">{count}</div>;
        }}
      </store.Subscribe>,
    );
    expect(calls).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(calls).toBe(1);
  });

  it("honors isEqual", () => {
    const store = createReactStore({ count: 0, name: "a" });
    let calls = 0;

    render(
      <store.Subscribe
        selector={(s) => ({ count: s.count })}
        isEqual={(a, b) => a.count === b.count}
      >
        {(slice) => {
          calls += 1;
          return <div data-testid="v">{slice.count}</div>;
        }}
      </store.Subscribe>,
    );
    expect(calls).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, name: "b" }));
    });
    expect(calls).toBe(1);

    act(() => {
      store.setState((s) => ({ ...s, count: 1 }));
    });
    expect(calls).toBe(2);
    expect(screen.getByTestId("v").textContent).toBe("1");
  });

  it("keeps the same component across parent re-renders", () => {
    const store = createReactStore({ count: 0, name: "a" });

    function Field() {
      const [text, setText] = useState("");
      return (
        <input
          aria-label="note"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      );
    }

    function Parent() {
      const [, bump] = useState(0);
      return (
        <>
          <button type="button" onClick={() => bump((n) => n + 1)}>
            bump
          </button>
          <store.Subscribe selector={(s) => s.count}>
            {() => <Field />}
          </store.Subscribe>
        </>
      );
    }

    render(<Parent />);
    const input = screen.getByLabelText("note") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "hi" } });
    expect(input.value).toBe("hi");

    fireEvent.click(screen.getByRole("button", { name: "bump" }));
    expect((screen.getByLabelText("note") as HTMLInputElement).value).toBe(
      "hi",
    );
  });

  it("keeps two stores' Subscribe components independent", () => {
    const storeA = createReactStore({ count: 0 });
    const storeB = createReactStore({ count: 0 });
    let callsB = 0;

    render(
      <>
        <storeA.Subscribe selector={(s) => s.count}>
          {(count) => <div data-testid="a">{count}</div>}
        </storeA.Subscribe>
        <storeB.Subscribe selector={(s) => s.count}>
          {(count) => {
            callsB += 1;
            return <div data-testid="b">{count}</div>;
          }}
        </storeB.Subscribe>
      </>,
    );
    expect(callsB).toBe(1);

    act(() => {
      storeA.setState({ count: 1 });
    });

    expect(screen.getByTestId("a").textContent).toBe("1");
    expect(callsB).toBe(1);
  });
});

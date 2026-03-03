import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as apiModule from "../lib/api";
import { AuthProvider, readUserCookie, useAuth } from "./AuthContext";

function AuthConsumer() {
  const { user, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="user">{user ? user.email : "null"}</span>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <button onClick={() => login("a@b.com", "pw")}>login</button>
      <button onClick={() => logout()}>logout</button>
    </div>
  );
}

function renderWithAuth() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("readUserCookie", () => {
  const originalCookie = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "cookie",
  )!;

  afterEach(() => {
    Object.defineProperty(document, "cookie", originalCookie);
  });

  function setCookieValue(value: string) {
    Object.defineProperty(document, "cookie", {
      get: () => value,
      configurable: true,
    });
  }

  it("returns User when cookie is present and valid", () => {
    const user = { sub: "u1", email: "test@example.com", name: "Test" };
    setCookieValue(`user_info=${encodeURIComponent(JSON.stringify(user))}`);
    expect(readUserCookie()).toEqual(user);
  });

  it("returns null when cookie is absent", () => {
    setCookieValue("");
    expect(readUserCookie()).toBeNull();
  });

  it("returns null when cookie JSON is invalid", () => {
    setCookieValue("user_info=not-valid-json");
    expect(readUserCookie()).toBeNull();
  });

  it("decodes URL-encoded cookie value correctly", () => {
    const user = { sub: "u1", email: "a+b@example.com", name: "A B" };
    setCookieValue(`user_info=${encodeURIComponent(JSON.stringify(user))}`);
    expect(readUserCookie()).toEqual(user);
  });
});

describe("AuthProvider", () => {
  const originalCookie = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "cookie",
  )!;

  afterEach(() => {
    Object.defineProperty(document, "cookie", originalCookie);
    vi.restoreAllMocks();
  });

  it("initial state uses readUserCookie — null when no cookie", () => {
    Object.defineProperty(document, "cookie", {
      get: () => "",
      configurable: true,
    });
    renderWithAuth();
    expect(screen.getByTestId("user").textContent).toBe("null");
    expect(screen.getByTestId("auth").textContent).toBe("false");
  });

  it("initial state uses readUserCookie — user when cookie present", () => {
    const user = { sub: "u1", email: "admin@example.com", name: "Admin" };
    Object.defineProperty(document, "cookie", {
      get: () => `user_info=${encodeURIComponent(JSON.stringify(user))}`,
      configurable: true,
    });
    renderWithAuth();
    expect(screen.getByTestId("user").textContent).toBe("admin@example.com");
    expect(screen.getByTestId("auth").textContent).toBe("true");
  });

  it("login() calls api.post and updates user", async () => {
    const user = { sub: "u1", email: "a@b.com", name: "A" };
    vi.spyOn(apiModule.api, "post").mockResolvedValue(undefined);
    // After login, readUserCookie is called — set cookie to return user
    Object.defineProperty(document, "cookie", {
      get: () => `user_info=${encodeURIComponent(JSON.stringify(user))}`,
      configurable: true,
    });
    renderWithAuth();
    const loginBtn = screen.getByText("login");
    await act(() => loginBtn.click());
    expect(apiModule.api.post).toHaveBeenCalledWith("/auth/login", {
      email: "a@b.com",
      password: "pw",
    });
    expect(screen.getByTestId("user").textContent).toBe("a@b.com");
  });

  it("login() with API error throws", async () => {
    vi.spyOn(apiModule.api, "post").mockRejectedValue(
      new Error("Invalid credentials"),
    );
    Object.defineProperty(document, "cookie", {
      get: () => "",
      configurable: true,
    });

    // Access the auth context directly to verify error propagation
    let loginFn: (email: string, password: string) => Promise<void>;
    function Grabber() {
      const { login } = useAuth();
      loginFn = login;
      return null;
    }
    render(
      <MemoryRouter>
        <AuthProvider>
          <Grabber />
        </AuthProvider>
      </MemoryRouter>,
    );

    await expect(loginFn!("a@b.com", "pw")).rejects.toThrow(
      "Invalid credentials",
    );
    expect(apiModule.api.post).toHaveBeenCalledWith("/auth/login", {
      email: "a@b.com",
      password: "pw",
    });
  });

  it("logout() calls api.post and sets user to null", async () => {
    const user = { sub: "u1", email: "a@b.com", name: "A" };
    vi.spyOn(apiModule.api, "post").mockResolvedValue(undefined);
    // Start with a logged-in user
    const cookieGetter = vi
      .fn()
      .mockReturnValueOnce(
        `user_info=${encodeURIComponent(JSON.stringify(user))}`,
      ) // initial state
      .mockReturnValue(""); // after logout
    Object.defineProperty(document, "cookie", {
      get: cookieGetter,
      configurable: true,
    });
    renderWithAuth();
    // Should be logged in initially
    expect(screen.getByTestId("auth").textContent).toBe("true");
    const logoutBtn = screen.getByText("logout");
    await act(() => logoutBtn.click());
    expect(apiModule.api.post).toHaveBeenCalledWith("/auth/logout", {});
    expect(screen.getByTestId("user").textContent).toBe("null");
  });
});

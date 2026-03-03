import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Login from "./Login";
import * as AuthContextModule from "../contexts/AuthContext";

function setup() {
  const loginMock = vi.fn();
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: null,
    isAuthenticated: false,
    login: loginMock,
    logout: vi.fn(),
  });
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<div>Dashboard</div>} />
      </Routes>
    </MemoryRouter>
  );
  return { loginMock };
}

afterEach(() => vi.restoreAllMocks());

describe("Login page", () => {
  it("renders email and password fields", () => {
    setup();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument();
  });

  it("button is disabled while loading", async () => {
    const user = userEvent.setup();
    // login resolves slowly — we check disabled state mid-flight
    const { loginMock } = setup();
    loginMock.mockImplementation(() => new Promise(() => {})); // never resolves

    await user.type(screen.getByLabelText(/e-mail/i), "a@b.com");
    await user.type(screen.getByLabelText(/senha/i), "pw");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows error message when login throws", async () => {
    const user = userEvent.setup();
    const { loginMock } = setup();
    loginMock.mockRejectedValue(new Error("Credenciais inválidas"));

    await user.type(screen.getByLabelText(/e-mail/i), "bad@b.com");
    await user.type(screen.getByLabelText(/senha/i), "wrong");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() =>
      expect(screen.getByText("Credenciais inválidas")).toBeInTheDocument()
    );
  });

  it("navigates to /dashboard on successful login", async () => {
    const user = userEvent.setup();
    const { loginMock } = setup();
    loginMock.mockResolvedValue(undefined);

    await user.type(screen.getByLabelText(/e-mail/i), "admin@example.com");
    await user.type(screen.getByLabelText(/senha/i), "admin123");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() =>
      expect(screen.getByText("Dashboard")).toBeInTheDocument()
    );
  });
});

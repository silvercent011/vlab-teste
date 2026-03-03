import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import * as AuthContextModule from "../contexts/AuthContext";

function setup(isAuthenticated: boolean) {
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: isAuthenticated ? { sub: "u1", email: "a@b.com", name: "A" } : null,
    isAuthenticated,
    login: vi.fn(),
    logout: vi.fn(),
  });

  render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Protected Content</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  it("renders children when user is authenticated", () => {
    setup(true);
    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });

  it("navigates to /login when user is not authenticated", () => {
    setup(false);
    expect(screen.getByText("Login Page")).toBeInTheDocument();
    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
  });
});

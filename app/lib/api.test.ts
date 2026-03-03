import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

const originalFetch = global.fetch;

function mockFetch(response: Partial<Response> & { jsonData?: unknown }) {
  const { jsonData, ...rest } = response;
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve(jsonData),
    ...rest,
  });
}

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("api.get", () => {
  it("returns parsed JSON on success", async () => {
    mockFetch({ jsonData: { id: "1", name: "Event" } });
    const result = await api.get("/eventos");
    expect(result).toEqual({ id: "1", name: "Event" });
  });

  it("includes credentials: include", async () => {
    mockFetch({ jsonData: {} });
    await api.get("/test");
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      "/api/test",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("sends GET method", async () => {
    mockFetch({ jsonData: [] });
    await api.get("/test");
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      "/api/test",
      expect.objectContaining({ method: "GET" }),
    );
  });
});

describe("api.post", () => {
  it("serializes body as JSON and sets Content-Type", async () => {
    mockFetch({ jsonData: { ok: true } });
    await api.post("/auth/login", { email: "a@b.com", password: "pw" });
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      "/api/auth/login",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({ email: "a@b.com", password: "pw" }),
      }),
    );
  });

  it("includes credentials: include", async () => {
    mockFetch({ jsonData: {} });
    await api.post("/test", {});
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      "/api/test",
      expect.objectContaining({ credentials: "include" }),
    );
  });
});

describe("error handling", () => {
  it("throws Error with message from JSON on 4xx", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: "Unauthorized" }),
    });
    await expect(api.get("/protected")).rejects.toThrow("Unauthorized");
  });

  it("throws Error with HTTP status when JSON is not available", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error("not json")),
    });
    await expect(api.get("/broken")).rejects.toThrow("HTTP 500");
  });

  it("throws Error when JSON has no message field", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.resolve({}),
    });
    await expect(api.get("/test")).rejects.toThrow("HTTP 422");
  });
});

describe("api.put", () => {
  it("sends PUT with body", async () => {
    mockFetch({ jsonData: { updated: true } });
    await api.put("/eventos/1/regras-checkin", [{ id: "r1" }]);
    expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
      "/api/eventos/1/regras-checkin",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify([{ id: "r1" }]),
      }),
    );
  });
});

describe("api.delete", () => {
  it("sends DELETE without body", async () => {
    mockFetch({ jsonData: { deleted: true } });
    await api.delete("/eventos/1");
    const [, options] = vi.mocked(global.fetch).mock.calls[0]!;
    expect((options as RequestInit).method).toBe("DELETE");
    expect((options as RequestInit).body).toBeUndefined();
  });
});

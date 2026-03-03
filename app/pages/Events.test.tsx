import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as apiModule from "../lib/api";
import type { Event } from "../types";
import Events from "./Events";

const EVENTS: Event[] = [
  {
    id: "1",
    name: "React Summit",
    date: "2026-06-01T10:00:00Z",
    location: "São Paulo",
    status: "active",
  },
  {
    id: "2",
    name: "Node.js Conf",
    date: "2025-12-01T10:00:00Z",
    location: "Rio",
    status: "closed",
  },
  {
    id: "3",
    name: "Vue World",
    date: "2026-08-01T10:00:00Z",
    location: "Curitiba",
    status: "active",
  },
];

function setup(events = EVENTS) {
  vi.spyOn(apiModule.api, "get").mockResolvedValue(events);
  return render(
    <MemoryRouter>
      <Events />
    </MemoryRouter>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe("Events page", () => {
  it("shows loading state initially", () => {
    vi.spyOn(apiModule.api, "get").mockReturnValue(new Promise(() => {})); // never resolves
    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>,
    );
    expect(screen.getByText(/carregando/i)).toBeInTheDocument();
  });

  it("renders list of events after fetch", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );
    expect(screen.getByText("Node.js Conf")).toBeInTheDocument();
    expect(screen.getByText("Vue World")).toBeInTheDocument();
  });

  it("filters list by name search", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    await user.type(screen.getByPlaceholderText(/buscar por nome/i), "React");
    expect(screen.getByText("React Summit")).toBeInTheDocument();
    expect(screen.queryByText("Node.js Conf")).not.toBeInTheDocument();
    expect(screen.queryByText("Vue World")).not.toBeInTheDocument();
  });

  it("filters list by location search", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    await user.type(screen.getByPlaceholderText(/buscar por nome/i), "Rio");
    expect(screen.getByText("Node.js Conf")).toBeInTheDocument();
    expect(screen.queryByText("React Summit")).not.toBeInTheDocument();
  });

  it("filters by status Ativo", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    await user.selectOptions(screen.getByRole("combobox"), "active");
    expect(screen.getByText("React Summit")).toBeInTheDocument();
    expect(screen.getByText("Vue World")).toBeInTheDocument();
    expect(screen.queryByText("Node.js Conf")).not.toBeInTheDocument();
  });

  it("filters by status Encerrado", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    await user.selectOptions(screen.getByRole("combobox"), "closed");
    expect(screen.getByText("Node.js Conf")).toBeInTheDocument();
    expect(screen.queryByText("React Summit")).not.toBeInTheDocument();
    expect(screen.queryByText("Vue World")).not.toBeInTheDocument();
  });

  it("removes event from list after confirm + DELETE", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "get").mockResolvedValue(EVENTS);
    vi.spyOn(apiModule.api, "delete").mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    // Find the row with "React Summit" and click its Remover button
    const rows = screen.getAllByRole("row");
    const summitRow = rows.find((r) => within(r).queryByText("React Summit"));
    const removeBtn = within(summitRow!).getByRole("button", {
      name: /remover/i,
    });
    await user.click(removeBtn);

    expect(window.confirm).toHaveBeenCalled();
    expect(apiModule.api.delete).toHaveBeenCalledWith("/eventos/1");
    await waitFor(() =>
      expect(screen.queryByText("React Summit")).not.toBeInTheDocument(),
    );
  });

  it("filters by date range", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    const dateFrom = screen.getByLabelText("Data início");
    const dateTo = screen.getByLabelText("Data fim");

    // Filter to only 2026 events (June-August)
    await user.type(dateFrom, "2026-06-01");
    await user.type(dateTo, "2026-08-31");

    expect(screen.getByText("React Summit")).toBeInTheDocument(); // June 2026
    expect(screen.getByText("Vue World")).toBeInTheDocument(); // Aug 2026
    expect(screen.queryByText("Node.js Conf")).not.toBeInTheDocument(); // Dec 2025
  });

  it("renders Ver detalhes link for each event", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );
    const detailLinks = screen.getAllByText("Ver detalhes");
    expect(detailLinks).toHaveLength(EVENTS.length);
  });

  it("does not remove event when confirm is cancelled", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "get").mockResolvedValue(EVENTS);
    vi.spyOn(apiModule.api, "delete").mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(false);

    render(
      <MemoryRouter>
        <Events />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByText("React Summit")).toBeInTheDocument(),
    );

    const rows = screen.getAllByRole("row");
    const summitRow = rows.find((r) => within(r).queryByText("React Summit"));
    const removeBtn = within(summitRow!).getByRole("button", {
      name: /remover/i,
    });
    await user.click(removeBtn);

    expect(apiModule.api.delete).not.toHaveBeenCalled();
    expect(screen.getByText("React Summit")).toBeInTheDocument();
  });
});

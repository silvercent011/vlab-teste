import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as apiModule from "../lib/api";
import type { Event, Participant } from "../types";
import Participants from "./Participants";

const EVENTS: Event[] = [
  {
    id: "evt1",
    name: "React Summit",
    date: "2026-06-01T10:00:00Z",
    location: "SP",
    status: "active",
  },
  {
    id: "evt2",
    name: "Node Conf",
    date: "2026-07-01T10:00:00Z",
    location: "RJ",
    status: "active",
  },
];

const PARTICIPANTS: Participant[] = [
  {
    id: "p1",
    name: "Alice Silva",
    email: "alice@example.com",
    eventId: "evt1",
    checkedIn: true,
  },
  {
    id: "p2",
    name: "Bob Santos",
    email: "bob@example.com",
    eventId: "evt2",
    checkedIn: false,
  },
  {
    id: "p3",
    name: "Carol Lima",
    email: "carol@example.com",
    eventId: "evt1",
    checkedIn: false,
  },
];

function setup(participants = PARTICIPANTS, events = EVENTS) {
  vi.spyOn(apiModule.api, "get").mockImplementation((path: string) => {
    if (path === "/participantes") return Promise.resolve(participants);
    if (path === "/eventos") return Promise.resolve(events);
    return Promise.resolve([]);
  });
  return render(
    <MemoryRouter>
      <Participants />
    </MemoryRouter>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe("Participants page", () => {
  it("renders list of participants", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );
    expect(screen.getByText("Bob Santos")).toBeInTheDocument();
    expect(screen.getByText("Carol Lima")).toBeInTheDocument();
  });

  it("filters by name search", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    await user.type(screen.getByPlaceholderText(/buscar por nome/i), "Alice");
    expect(screen.getByText("Alice Silva")).toBeInTheDocument();
    expect(screen.queryByText("Bob Santos")).not.toBeInTheDocument();
  });

  it("filters by email search", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    await user.type(screen.getByPlaceholderText(/buscar por nome/i), "bob@");
    expect(screen.getByText("Bob Santos")).toBeInTheDocument();
    expect(screen.queryByText("Alice Silva")).not.toBeInTheDocument();
  });

  it("filters by event", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    const eventSelect = screen.getByDisplayValue("Todos os eventos");
    await user.selectOptions(eventSelect, "evt1");
    expect(screen.getByText("Alice Silva")).toBeInTheDocument();
    expect(screen.getByText("Carol Lima")).toBeInTheDocument();
    expect(screen.queryByText("Bob Santos")).not.toBeInTheDocument();
  });

  it("filters by check-in done", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    const checkinSelect = screen.getByDisplayValue("Todos");
    await user.selectOptions(checkinSelect, "done");
    expect(screen.getByText("Alice Silva")).toBeInTheDocument();
    expect(screen.queryByText("Bob Santos")).not.toBeInTheDocument();
    expect(screen.queryByText("Carol Lima")).not.toBeInTheDocument();
  });

  it("filters by check-in pending", async () => {
    const user = userEvent.setup();
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    const checkinSelect = screen.getByDisplayValue("Todos");
    await user.selectOptions(checkinSelect, "pending");
    expect(screen.queryByText("Alice Silva")).not.toBeInTheDocument();
    expect(screen.getByText("Bob Santos")).toBeInTheDocument();
    expect(screen.getByText("Carol Lima")).toBeInTheDocument();
  });

  it("removes participant after confirm + DELETE", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "delete").mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    const rows = screen.getAllByRole("row");
    const aliceRow = rows.find((r) => within(r).queryByText("Alice Silva"));
    const removeBtn = within(aliceRow!).getByRole("button", {
      name: /remover/i,
    });
    await user.click(removeBtn);

    expect(window.confirm).toHaveBeenCalled();
    expect(apiModule.api.delete).toHaveBeenCalledWith("/participantes/p1");
    await waitFor(() =>
      expect(screen.queryByText("Alice Silva")).not.toBeInTheDocument(),
    );
  });

  it("does not remove when confirm cancelled", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "delete").mockResolvedValue(undefined);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    setup();
    await waitFor(() =>
      expect(screen.getByText("Alice Silva")).toBeInTheDocument(),
    );

    const rows = screen.getAllByRole("row");
    const aliceRow = rows.find((r) => within(r).queryByText("Alice Silva"));
    const removeBtn = within(aliceRow!).getByRole("button", {
      name: /remover/i,
    });
    await user.click(removeBtn);

    expect(apiModule.api.delete).not.toHaveBeenCalled();
    expect(screen.getByText("Alice Silva")).toBeInTheDocument();
  });
});

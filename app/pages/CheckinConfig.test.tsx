import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import CheckinConfig from "./CheckinConfig";
import * as apiModule from "../lib/api";
import type { Event, CheckinRule } from "../types";

const EVENT: Event = {
  id: "evt1",
  name: "React Summit",
  date: "2026-06-01T10:00:00Z",
  location: "São Paulo",
  status: "active",
};

const RULES: CheckinRule[] = [
  { id: "r1", eventId: "evt1", name: "QR Code", openMinutesBefore: 30, closeMinutesAfter: 60, required: true, active: true },
  { id: "r2", eventId: "evt1", name: "Documento", openMinutesBefore: 15, closeMinutesAfter: 30, required: false, active: true },
];

function setupMocks(rules = RULES) {
  vi.spyOn(apiModule.api, "get").mockImplementation((path: string) => {
    if (path === "/eventos") return Promise.resolve([EVENT]);
    if (path === `/eventos/evt1/regras-checkin`) return Promise.resolve(rules);
    return Promise.resolve([]);
  });
}

function renderPage(rules = RULES) {
  setupMocks(rules);
  return render(
    <MemoryRouter initialEntries={["/eventos/evt1/checkin"]}>
      <Routes>
        <Route path="/eventos/:id/checkin" element={<CheckinConfig />} />
      </Routes>
    </MemoryRouter>
  );
}

/** Find the inline rule form container */
function getFormContainer() {
  const heading = screen.getByText(/nova regra|editar regra/i);
  return heading.closest("div[class*='rounded-xl']") as HTMLElement;
}

afterEach(() => vi.restoreAllMocks());

describe("CheckinConfig page", () => {
  it("renders existing rules for the event", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());
    expect(screen.getByText("Documento")).toBeInTheDocument();
  });

  it("shows alert when no rules are active", async () => {
    const inactiveRules = RULES.map((r) => ({ ...r, active: false }));
    renderPage(inactiveRules);
    await waitFor(() =>
      expect(screen.getByText(/ao menos 1 regra ativa/i)).toBeInTheDocument()
    );
  });

  it("shows conflict alert when two required+active rules have incompatible windows", async () => {
    const conflicting: CheckinRule[] = [
      { id: "r1", eventId: "evt1", name: "A", openMinutesBefore: 60, closeMinutesAfter: -10, required: true, active: true },
      { id: "r2", eventId: "evt1", name: "B", openMinutesBefore: 0, closeMinutesAfter: 30, required: true, active: true },
    ];
    renderPage(conflicting);
    await waitFor(() => {
      const matches = screen.getAllByText(/conflito/i);
      expect(matches.length).toBeGreaterThan(0);
    });
  });

  it("clicking '+ Adicionar Regra' opens inline form", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /adicionar regra/i }));
    expect(screen.getByText("Nova Regra")).toBeInTheDocument();
    expect(screen.getByLabelText(/nome da regra/i)).toBeInTheDocument();
  });

  it("saving a new rule adds it to the list without navigating away", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /adicionar regra/i }));
    await user.clear(screen.getByLabelText(/nome da regra/i));
    await user.type(screen.getByLabelText(/nome da regra/i), "Lista Impressa");

    // Click the form's Salvar button (inside the form container)
    const formBox = getFormContainer();
    await user.click(within(formBox).getByRole("button", { name: /^salvar$/i }));

    // Form closes and new rule appears
    await waitFor(() => expect(screen.getByText("Lista Impressa")).toBeInTheDocument());
    expect(screen.queryByText("Nova Regra")).not.toBeInTheDocument();
    // Original rules still present
    expect(screen.getByText("QR Code")).toBeInTheDocument();
  });

  it("shows error and does not save when rule name is empty", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /adicionar regra/i }));
    const nameInput = screen.getByLabelText(/nome da regra/i);
    await user.clear(nameInput);

    const formBox = getFormContainer();
    await user.click(within(formBox).getByRole("button", { name: /^salvar$/i }));

    expect(screen.getByText(/nome da regra é obrigatório/i)).toBeInTheDocument();
    expect(screen.getByText("Nova Regra")).toBeInTheDocument(); // form still open
  });

  it("shows error when openMinutesBefore is negative", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /adicionar regra/i }));
    await user.type(screen.getByLabelText(/nome da regra/i), "Test Rule");

    const openInput = screen.getByLabelText(/liberar/i) as HTMLInputElement;
    // Directly set value to negative (type="number" min=0 prevents typing "-" via userEvent)
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(openInput, "-5");
    openInput.dispatchEvent(new window.Event("input", { bubbles: true }));
    openInput.dispatchEvent(new window.Event("change", { bubbles: true }));

    const formBox = getFormContainer();
    await user.click(within(formBox).getByRole("button", { name: /^salvar$/i }));
    expect(screen.getByText(/"liberar antes" deve ser maior/i)).toBeInTheDocument();
  });

  it("clicking Editar fills the form with current rule values", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    // Click the first Editar button (associated with QR Code rule card)
    const editBtns = screen.getAllByRole("button", { name: /^editar$/i });
    await user.click(editBtns[0]!);

    expect(screen.getByText("Editar Regra")).toBeInTheDocument();
    expect(screen.getByLabelText(/nome da regra/i)).toHaveValue("QR Code");
  });

  it("toggling a rule changes its active state", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    // QR Code starts as active — toggle it off
    const toggleBtns = screen.getAllByTitle(/desativar|ativar/i);
    await user.click(toggleBtns[0]!);

    // Should now show Inativa badge
    await waitFor(() =>
      expect(screen.getAllByText("Inativa").length).toBeGreaterThan(0)
    );
  });

  it("removing a rule with confirm removes it from the list", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    const removeBtns = screen.getAllByRole("button", { name: /^remover$/i });
    await user.click(removeBtns[0]!);

    expect(window.confirm).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("QR Code")).not.toBeInTheDocument());
  });

  it("cancelling remove confirm keeps the rule", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    const removeBtns = screen.getAllByRole("button", { name: /^remover$/i });
    await user.click(removeBtns[0]!);

    expect(screen.getByText("QR Code")).toBeInTheDocument();
  });

  it("clicking Salvar calls PUT /eventos/:id/regras-checkin with all rules", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "put").mockResolvedValue(undefined);
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    // The main page "Salvar" button (not the form one, which isn't open)
    await user.click(screen.getByRole("button", { name: /^salvar$/i }));

    await waitFor(() =>
      expect(apiModule.api.put).toHaveBeenCalledWith(
        "/eventos/evt1/regras-checkin",
        expect.arrayContaining([
          expect.objectContaining({ id: "r1", name: "QR Code" }),
          expect.objectContaining({ id: "r2", name: "Documento" }),
        ])
      )
    );
  });

  it("shows success message after save", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "put").mockResolvedValue(undefined);
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /^salvar$/i }));

    await waitFor(() =>
      expect(screen.getByText(/configuração salva com sucesso/i)).toBeInTheDocument()
    );
  });

  it("shows error message when PUT fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiModule.api, "put").mockRejectedValue(new Error("Erro de servidor"));
    renderPage();
    await waitFor(() => expect(screen.getByText("QR Code")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /^salvar$/i }));

    await waitFor(() =>
      expect(screen.getByText("Erro de servidor")).toBeInTheDocument()
    );
  });
});

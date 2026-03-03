import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { DataTable, type Column } from "../components/ui/DataTable";
import { FilterInput } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { api } from "../lib/api";
import type { Event } from "../types";

const columns: Column<Event>[] = [
  {
    header: "Nome",
    className: "px-4 py-3 text-sm font-medium text-slate-900",
    render: (ev) => ev.name,
  },
  {
    header: "Data",
    render: (ev) =>
      new Date(ev.date).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      }),
  },
  {
    header: "Local",
    render: (ev) => ev.location,
  },
  {
    header: "Status",
    className: "px-4 py-3",
    render: (ev) => (
      <Badge variant={ev.status === "active" ? "active" : "inactive"}>
        {ev.status === "active" ? "Ativo" : "Encerrado"}
      </Badge>
    ),
  },
  {
    header: "Ações",
    className: "px-4 py-3",
    render: (ev) => <EventActions event={ev} />,
  },
];

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    api
      .get<Event[]>("/eventos")
      .then(setEvents)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter((e) => {
    const matchSearch =
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.location.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || e.status === statusFilter;
    const eventDate = e.date.slice(0, 10);
    const matchFrom = !dateFrom || eventDate >= dateFrom;
    const matchTo = !dateTo || eventDate <= dateTo;
    return matchSearch && matchStatus && matchFrom && matchTo;
  });

  async function remove(id: string) {
    if (!confirm("Remover este evento?")) return;
    try {
      await api.delete(`/eventos/${id}`);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao remover");
    }
  }

  const columnsWithActions: Column<Event>[] = columns.map((col) =>
    col.header === "Ações"
      ? {
          ...col,
          render: (ev) => <EventActions event={ev} onRemove={remove} />,
        }
      : col,
  );

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Eventos</h1>
        <ButtonLink to="/eventos/novo">Novo Evento</ButtonLink>
      </div>

      <div className="flex gap-3 flex-wrap">
        <FilterInput
          type="text"
          placeholder="Buscar por nome ou local..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48"
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="closed">Encerrado</option>
        </Select>
        <FilterInput
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Data início"
        />
        <FilterInput
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Data fim"
        />
      </div>

      <Card className="overflow-hidden">
        <DataTable
          columns={columnsWithActions}
          data={filtered}
          keyFn={(ev) => ev.id}
          loading={loading}
          error={error}
          emptyMessage="Nenhum evento encontrado."
        />
      </Card>
    </div>
  );
}

function EventActions({
  event: ev,
  onRemove,
}: {
  event: Event;
  onRemove?: (id: string) => void;
}) {
  return (
    <div className="flex gap-3">
      <Link
        to={`/eventos/${ev.id}`}
        className="text-xs text-slate-600 hover:text-slate-900 font-medium"
      >
        Ver detalhes
      </Link>
      <Link
        to={`/eventos/${ev.id}/editar`}
        className="text-xs text-slate-700 hover:text-slate-900 font-medium"
      >
        Editar
      </Link>
      <Link
        to={`/eventos/${ev.id}/checkin`}
        className="text-xs text-slate-600 hover:text-slate-900 font-medium"
      >
        Check-in
      </Link>
      <button
        onClick={() => onRemove?.(ev.id)}
        className="text-xs text-slate-500 hover:text-slate-800 font-medium"
      >
        Remover
      </button>
    </div>
  );
}

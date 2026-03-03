import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Badge } from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { type Column, DataTable } from "../components/ui/DataTable";
import { FilterInput } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { api } from "../lib/api";
import type { Event, Participant } from "../types";

const baseColumns: Column<Participant>[] = [
  {
    header: "Nome",
    className: "px-4 py-3 text-sm font-medium text-slate-900",
    render: (p) => p.name,
  },
  {
    header: "E-mail",
    render: (p) => p.email,
  },
];

function ParticipantActions({
  participant,
  onRemove,
}: {
  participant: Participant;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="flex gap-3">
      <Link
        to={`/participantes/${participant.id}/editar`}
        className="text-xs text-slate-700 hover:text-slate-900 font-medium"
      >
        Editar
      </Link>
      <button
        onClick={() => onRemove(participant.id)}
        className="text-xs text-slate-500 hover:text-slate-800 font-medium"
      >
        Remover
      </button>
    </div>
  );
}

export default function Participants() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [checkinFilter, setCheckinFilter] = useState("");

  useEffect(() => {
    Promise.all([
      api.get<Participant[]>("/participantes"),
      api.get<Event[]>("/eventos"),
    ])
      .then(([ps, es]) => {
        setParticipants(ps);
        setEvents(es);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = participants.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase());
    const matchEvent = !eventFilter || p.eventId === eventFilter;
    const matchCheckin =
      !checkinFilter || (checkinFilter === "done" ? p.checkedIn : !p.checkedIn);
    return matchSearch && matchEvent && matchCheckin;
  });

  async function remove(id: string) {
    if (!confirm("Remover este participante?")) return;
    try {
      await api.delete(`/participantes/${id}`);
      setParticipants((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao remover");
    }
  }

  function eventName(eventId: string) {
    return events.find((e) => e.id === eventId)?.name ?? "—";
  }

  const columns: Column<Participant>[] = [
    ...baseColumns,
    {
      header: "Evento",
      render: (p) => eventName(p.eventId),
    },
    {
      header: "Check-in",
      render: (p) => (
        <Badge variant={p.checkedIn ? "active" : "inactive"}>
          {p.checkedIn ? "Feito" : "Não feito"}
        </Badge>
      ),
    },
    {
      header: "Ações",
      render: (p) => <ParticipantActions participant={p} onRemove={remove} />,
    },
  ];

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Participantes</h1>
        <ButtonLink to="/participantes/novo">Novo Participante</ButtonLink>
      </div>

      <div className="flex gap-3 flex-wrap">
        <FilterInput
          className="flex-1 min-w-48"
          type="text"
          placeholder="Buscar por nome ou e-mail..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
        >
          <option value="">Todos os eventos</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </Select>
        <Select
          value={checkinFilter}
          onChange={(e) => setCheckinFilter(e.target.value)}
        >
          <option value="">Todos</option>
          <option value="done">Check-in feito</option>
          <option value="pending">Sem check-in</option>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <DataTable<Participant>
          columns={columns}
          data={filtered}
          keyFn={(p) => p.id}
          loading={loading}
          error={error}
          emptyMessage="Nenhum participante encontrado."
        />
      </Card>
    </div>
  );
}

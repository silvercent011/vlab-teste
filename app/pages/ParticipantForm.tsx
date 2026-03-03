import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { Event, Participant } from "../types";

export default function ParticipantForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [eventId, setEventId] = useState("");
  const [checkedIn, setCheckedIn] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const requests: [Promise<Participant | null>, Promise<Event[]>] = [
      isEdit
        ? api.get<Participant>(`/participantes/${id}`)
        : Promise.resolve(null),
      api.get<Event[]>("/eventos"),
    ];

    Promise.all(requests)
      .then(([p, es]) => {
        if (p) {
          setName(p.name);
          setEmail(p.email);
          setEventId(p.eventId);
          setCheckedIn(p.checkedIn);
        }
        setEvents(es);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function save() {
    if (!name || !email || !eventId) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      if (isEdit) {
        await api.put<Participant>(`/participantes/${id}`, {
          name,
          email,
          eventId,
          checkedIn,
        });
      } else {
        await api.post<Participant>("/participantes", {
          name,
          email,
          eventId,
          checkedIn,
        });
      }
      navigate("/participantes");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-slate-500">Carregando...</p>;

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <Link
          to="/participantes"
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          Voltar para Participantes
        </Link>
        <h1 className="text-xl font-bold text-slate-900 mt-1">
          {isEdit ? "Editar Participante" : "Novo Participante"}
        </h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nome
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            E-mail
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {isEdit ? "Transferir para evento" : "Evento"}
          </label>
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
          >
            <option value="">Selecione um evento</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="checkedIn"
            checked={checkedIn}
            onChange={(e) => setCheckedIn(e.target.checked)}
            className="w-4 h-4 text-slate-600 rounded"
          />
          <label htmlFor="checkedIn" className="text-sm text-slate-700">
            Check-in realizado
          </label>
        </div>

        {error && (
          <p className="text-sm text-slate-700 bg-slate-100 border border-slate-300 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/participantes"
            className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
          >
            Cancelar
          </Link>
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}

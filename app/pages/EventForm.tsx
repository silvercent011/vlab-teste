import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { Event } from "../types";

export default function EventForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<"active" | "closed">("active");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit) return;
    api
      .get<Event>(`/eventos/${id}`)
      .then((ev) => {
        setName(ev.name);
        setDate(ev.date.slice(0, 16));
        setLocation(ev.location);
        setStatus(ev.status);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function save() {
    if (!name || !date || !location) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      if (isEdit) {
        await api.put<Event>(`/eventos/${id}`, {
          name,
          date,
          location,
          status,
        });
      } else {
        await api.post<Event>("/eventos", { name, date, location, status });
      }
      navigate("/eventos");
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
          to="/eventos"
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          Voltar para Eventos
        </Link>
        <h1 className="text-xl font-bold text-slate-900 mt-1">
          {isEdit ? "Editar Evento" : "Novo Evento"}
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
            placeholder="Nome do evento"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Data e Hora
          </label>
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Local
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Cidade, Estado"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "closed")}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
          >
            <option value="active">Ativo</option>
            <option value="closed">Encerrado</option>
          </select>
        </div>

        {error && (
          <p className="text-sm text-slate-700 bg-slate-100 border border-slate-300 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/eventos"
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

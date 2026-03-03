import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { Event } from "../types";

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

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Eventos</h1>
        <Link
          to="/eventos/novo"
          className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          Novo Evento
        </Link>
      </div>

      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar por nome ou local..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
        >
          <option value="">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="closed">Encerrado</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="Data início"
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="Data fim"
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            Carregando...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-slate-600 text-sm">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            Nenhum evento encontrado.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Nome", "Data", "Local", "Status", "Ações"].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-slate-900">
                    {ev.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {new Date(ev.date).toLocaleString("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {ev.location}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        ev.status === "active"
                          ? "bg-slate-200 text-slate-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {ev.status === "active" ? "Ativo" : "Encerrado"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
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
                        onClick={() => remove(ev.id)}
                        className="text-xs text-slate-500 hover:text-slate-800 font-medium"
                      >
                        Remover
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

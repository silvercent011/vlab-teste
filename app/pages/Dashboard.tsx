import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import type { DashboardData } from "../types";

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<DashboardData>("/dashboard")
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-slate-600">{error}</p>;
  if (!data) return null;

  return (
    <div className="space-y-6 max-w-5xl">
      <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total de Eventos" value={data.totalEvents} />
        <StatCard
          label="Total de Participantes"
          value={data.totalParticipants}
        />
        <StatCard label="Próximos Eventos" value={data.upcomingEvents.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-4 text-sm">
            Próximos Eventos
          </h2>
          {data.upcomingEvents.length === 0 ? (
            <p className="text-slate-500 text-sm">Nenhum evento próximo.</p>
          ) : (
            <ul className="space-y-3">
              {data.upcomingEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex justify-between items-center text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-800">{ev.name}</p>
                    <p className="text-slate-500 text-xs">{ev.location}</p>
                  </div>
                  <span className="text-slate-500 text-xs shrink-0">
                    {new Date(ev.date).toLocaleDateString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/eventos"
            className="block mt-4 text-slate-700 text-xs hover:underline"
          >
            Ver todos →
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-900 mb-4 text-sm">
            Check-ins Recentes
          </h2>
          {data.recentCheckins.length === 0 ? (
            <p className="text-slate-500 text-sm">Nenhum check-in realizado.</p>
          ) : (
            <ul className="space-y-3">
              {data.recentCheckins.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <span className="w-2 h-2 rounded-full bg-slate-500 shrink-0" />
                  <div>
                    <p className="font-medium text-slate-800">{p.name}</p>
                    <p className="text-slate-500 text-xs">{p.email}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/participantes"
            className="block mt-4 text-slate-700 text-xs hover:underline"
          >
            Ver todos →
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-slate-500 text-xs">{label}</p>
      <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}

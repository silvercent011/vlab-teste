import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { CheckinRule, Event, Participant } from "../types";

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [rules, setRules] = useState<CheckinRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get<Event>(`/eventos/${id}`),
      api.get<Participant[]>("/participantes"),
      api.get<CheckinRule[]>(`/eventos/${id}/regras-checkin`),
    ])
      .then(([ev, allParticipants, r]) => {
        setEvent(ev);
        setParticipants(allParticipants.filter((p) => p.eventId === id));
        setRules(r);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-slate-600">{error}</p>;
  if (!event) return <p className="text-slate-500">Evento não encontrado.</p>;

  const checkedInCount = participants.filter((p) => p.checkedIn).length;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link
          to="/eventos"
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          Voltar para Eventos
        </Link>
        <h1 className="text-xl font-bold text-slate-900 mt-1">{event.name}</h1>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-slate-500 font-medium">Data</dt>
            <dd className="text-slate-900 mt-0.5">
              {new Date(event.date).toLocaleString("pt-BR", {
                dateStyle: "long",
                timeStyle: "short",
              })}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Local</dt>
            <dd className="text-slate-900 mt-0.5">{event.location}</dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Status</dt>
            <dd className="mt-0.5">
              <span
                className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                  event.status === "active"
                    ? "bg-slate-200 text-slate-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {event.status === "active" ? "Ativo" : "Encerrado"}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Participantes</dt>
            <dd className="text-slate-900 mt-0.5">
              {participants.length} inscritos · {checkedInCount} check-ins
            </dd>
          </div>
        </dl>

        <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100">
          <Link
            to={`/eventos/${id}/editar`}
            className="text-sm text-slate-700 hover:text-slate-900 font-medium"
          >
            Editar
          </Link>
          <Link
            to={`/eventos/${id}/checkin`}
            className="text-sm text-slate-600 hover:text-slate-900 font-medium"
          >
            Configurar Check-in
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">
            Participantes do Evento
          </h2>
        </div>
        {participants.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            Nenhum participante inscrito neste evento.
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {["Nome", "E-mail", "Check-in"].map((h) => (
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
              {participants.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-slate-900">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {p.email}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                        p.checkedIn
                          ? "bg-slate-200 text-slate-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {p.checkedIn ? "Feito" : "Não feito"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {rules.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Regras de Check-in
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="px-5 py-3 flex items-center justify-between"
              >
                <div>
                  <p
                    className={`text-sm font-medium text-slate-900 ${!rule.active ? "opacity-40" : ""}`}
                  >
                    {rule.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Abre {rule.openMinutesBefore}min antes ·{" "}
                    {rule.closeMinutesAfter >= 0
                      ? `Fecha ${rule.closeMinutesAfter}min após`
                      : `Fecha ${Math.abs(rule.closeMinutesAfter)}min antes`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {rule.required && (
                    <span className="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                      Obrigatória
                    </span>
                  )}
                  {!rule.active && (
                    <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                      Inativa
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { FormError } from "../components/ui/FormError";
import { FormField } from "../components/ui/FormField";
import { Input } from "../components/ui/Input";
import { PageHeader } from "../components/ui/PageHeader";
import { PageLoading } from "../components/ui/PageStatus";
import { Select } from "../components/ui/Select";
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

  if (loading) return <PageLoading />;

  return (
    <div className="max-w-lg space-y-5">
      <PageHeader
        title={isEdit ? "Editar Participante" : "Novo Participante"}
        backTo="/participantes"
        backLabel="Voltar para Participantes"
      />

      <Card className="p-6 space-y-4">
        <FormField label="Nome">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>

        <FormField label="E-mail">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField label={isEdit ? "Transferir para evento" : "Evento"}>
          <Select
            className="w-full"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
          >
            <option value="">Selecione um evento</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </Select>
        </FormField>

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

        <FormError message={error} />

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/participantes"
            className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
          >
            Cancelar
          </Link>
          <Button onClick={save} loading={saving} loadingText="Salvando...">
            Salvar
          </Button>
        </div>
      </Card>
    </div>
  );
}

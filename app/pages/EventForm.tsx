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

  if (loading) return <PageLoading />;

  return (
    <div className="max-w-lg space-y-5">
      <PageHeader
        title={isEdit ? "Editar Evento" : "Novo Evento"}
        backTo="/eventos"
        backLabel="Voltar para Eventos"
      />

      <Card className="p-6 space-y-4">
        <FormField label="Nome">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome do evento"
          />
        </FormField>

        <FormField label="Data e Hora">
          <Input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </FormField>

        <FormField label="Local">
          <Input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Cidade, Estado"
          />
        </FormField>

        <FormField label="Status">
          <Select
            className="w-full"
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "closed")}
          >
            <option value="active">Ativo</option>
            <option value="closed">Encerrado</option>
          </Select>
        </FormField>

        <FormError message={error} />

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/eventos"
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

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import type { CheckinRule, Event } from "../types";
import { getAlerts, windowsOverlap } from "../utils/checkin";

export default function CheckinConfig() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [rules, setRules] = useState<CheckinRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CheckinRule | null>(null);
  const [ruleName, setRuleName] = useState("");
  const [openMinutesBefore, setOpenMinutesBefore] = useState(30);
  const [closeMinutesAfter, setCloseMinutesAfter] = useState(60);
  const [ruleRequired, setRuleRequired] = useState(true);
  const [ruleActive, setRuleActive] = useState(true);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get<Event[]>("/eventos"),
      api.get<CheckinRule[]>(`/eventos/${id}/regras-checkin`),
    ])
      .then(([events, r]) => {
        setEvent(events.find((e) => e.id === id) ?? null);
        setRules(r);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const alerts = getAlerts(rules);

  function isConflicted(rule: CheckinRule): boolean {
    if (!rule.active || !rule.required) return false;
    const others = rules.filter(
      (r) => r.id !== rule.id && r.active && r.required,
    );
    return others.some((other) => !windowsOverlap(rule, other));
  }

  function openCreate() {
    setEditingRule(null);
    setRuleName("");
    setOpenMinutesBefore(30);
    setCloseMinutesAfter(60);
    setRuleRequired(true);
    setRuleActive(true);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(rule: CheckinRule) {
    setEditingRule(rule);
    setRuleName(rule.name);
    setOpenMinutesBefore(rule.openMinutesBefore);
    setCloseMinutesAfter(rule.closeMinutesAfter);
    setRuleRequired(rule.required);
    setRuleActive(rule.active);
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingRule(null);
  }

  function saveRule() {
    if (!ruleName.trim()) {
      setFormError("Nome da regra é obrigatório.");
      return;
    }
    if (openMinutesBefore < 0) {
      setFormError('"Liberar antes" deve ser maior ou igual a 0.');
      return;
    }

    const ruleData = {
      name: ruleName,
      openMinutesBefore,
      closeMinutesAfter,
      required: ruleRequired,
      active: ruleActive,
    };

    if (editingRule) {
      setRules((prev) =>
        prev.map((r) => (r.id === editingRule.id ? { ...r, ...ruleData } : r)),
      );
    } else {
      setRules((prev) => [
        ...prev,
        { ...ruleData, id: String(Date.now()), eventId: id! },
      ]);
    }
    closeForm();
  }

  function remove(ruleId: string) {
    if (!confirm("Remover esta regra?")) return;
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  }

  function toggle(ruleId: string) {
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, active: !r.active } : r)),
    );
  }

  async function saveAll() {
    setSaveMsg(null);
    setSaving(true);
    try {
      await api.put(`/eventos/${id}/regras-checkin`, rules);
      setSaveMsg({ type: "ok", text: "Configuração salva com sucesso!" });
      setTimeout(() => setSaveMsg(null), 4000);
    } catch (err) {
      setSaveMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao salvar",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-slate-600">{error}</p>;

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <Link
          to="/eventos"
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          Voltar para Eventos
        </Link>
        <h1 className="text-xl font-bold text-slate-900 mt-1">
          Regras de Check-in
        </h1>
        {event && (
          <p className="text-sm text-slate-500 mt-0.5">
            {event.name} · {event.location}
          </p>
        )}
      </div>

      {alerts.length > 0 && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl p-4 space-y-1">
          <p className="text-sm font-semibold text-slate-700">Atenção</p>
          {alerts.map((alert, i) => (
            <p key={i} className="text-sm text-slate-600">
              {alert}
            </p>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {rules.filter((r) => r.active).length} de {rules.length} regras ativas
        </p>
        <div className="flex gap-3">
          <button
            onClick={openCreate}
            className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            + Adicionar Regra
          </button>
          <button
            onClick={saveAll}
            disabled={saving}
            className="bg-slate-700 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {saving ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>

      {saveMsg && (
        <p
          className={`text-sm px-3 py-2 rounded-lg ${
            saveMsg.type === "ok"
              ? "text-slate-700 bg-slate-50 border border-slate-200"
              : "text-slate-700 bg-slate-100 border border-slate-300"
          }`}
        >
          {saveMsg.text}
        </p>
      )}

      {formOpen && (
        <div className="bg-white rounded-xl border border-slate-300 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            {editingRule ? "Editar Regra" : "Nova Regra"}
          </h2>

          <div>
            <label
              htmlFor="rule-name"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Nome da regra
            </label>
            <input
              id="rule-name"
              type="text"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="Ex: QR Code, Documento, Lista Impressa..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="rule-open"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Liberar (min antes do início)
              </label>
              <input
                id="rule-open"
                type="number"
                min={0}
                value={openMinutesBefore}
                onChange={(e) => setOpenMinutesBefore(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
              />
            </div>
            <div>
              <label
                htmlFor="rule-close"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Encerrar (min após início)
              </label>
              <input
                id="rule-close"
                type="number"
                value={closeMinutesAfter}
                onChange={(e) => setCloseMinutesAfter(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
              />
              <p className="text-xs text-slate-400 mt-1">
                Negativo = fecha antes do início
              </p>
            </div>
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={ruleRequired}
                onChange={(e) => setRuleRequired(e.target.checked)}
                className="w-4 h-4 text-slate-600 rounded"
              />
              Obrigatória
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={ruleActive}
                onChange={(e) => setRuleActive(e.target.checked)}
                className="w-4 h-4 text-slate-600 rounded"
              />
              Ativa
            </label>
          </div>

          {formError && (
            <p className="text-sm text-slate-700 bg-slate-100 border border-slate-300 px-3 py-2 rounded-lg">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={closeForm}
              className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
            >
              Cancelar
            </button>
            <button
              onClick={saveRule}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {rules.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
          Nenhuma regra configurada. Clique em "Adicionar Regra" para começar.
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              conflicted={isConflicted(rule)}
              onEdit={() => openEdit(rule)}
              onDelete={() => remove(rule.id)}
              onToggle={() => toggle(rule.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function RuleCard({
  rule,
  conflicted,
  onEdit,
  onDelete,
  onToggle,
}: {
  rule: CheckinRule;
  conflicted: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}) {
  const windowDesc =
    `Abre ${rule.openMinutesBefore}min antes · ` +
    (rule.closeMinutesAfter >= 0
      ? `Fecha ${rule.closeMinutesAfter}min após o início`
      : `Fecha ${Math.abs(rule.closeMinutesAfter)}min antes do início`);

  return (
    <div
      className={`bg-white rounded-xl border p-4 transition-colors ${
        conflicted ? "border-slate-400 bg-slate-50/50" : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm font-medium text-slate-900 ${!rule.active ? "opacity-40" : ""}`}
            >
              {rule.name}
            </span>
            {rule.required ? (
              <span className="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                Obrigatória
              </span>
            ) : (
              <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                Opcional
              </span>
            )}
            {!rule.active && (
              <span className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                Inativa
              </span>
            )}
            {conflicted && (
              <span className="text-xs bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                Conflito
              </span>
            )}
          </div>
          <p
            className={`text-xs text-slate-500 mt-1 ${!rule.active ? "opacity-40" : ""}`}
          >
            {windowDesc}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Toggle switch */}
          <button
            onClick={onToggle}
            title={rule.active ? "Desativar" : "Ativar"}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              rule.active ? "bg-slate-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                rule.active ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </button>
          <button
            onClick={onEdit}
            className="text-xs text-slate-700 hover:text-slate-900 font-medium"
          >
            Editar
          </button>
          <button
            onClick={onDelete}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium"
          >
            Remover
          </button>
        </div>
      </div>
    </div>
  );
}

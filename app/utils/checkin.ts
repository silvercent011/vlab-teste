import type { CheckinRule } from "../types";

/**
 * Duas janelas de check-in se sobrepõem quando existe algum
 * momento em comum entre elas (relativo ao horário do evento).
 *
 * Exemplo: regra A abre 60min antes e fecha 30min depois,
 *          regra B abre 45min antes e fecha 15min depois.
 *          → sobreposição de -45min até +15min ✓
 */
export function windowsOverlap(
  ruleA: CheckinRule,
  ruleB: CheckinRule,
): boolean {
  const latestOpen = Math.min(ruleA.openMinutesBefore, ruleB.openMinutesBefore);
  const earliestClose = Math.min(
    ruleA.closeMinutesAfter,
    ruleB.closeMinutesAfter,
  );
  // Se a janela que abre mais tarde ainda começa antes (ou junto)
  // do fechamento mais cedo, há sobreposição.
  return latestOpen + earliestClose >= 0;
}

export function getAlerts(rules: CheckinRule[]): string[] {
  const alerts: string[] = [];

  const activeRules = rules.filter((rule) => rule.active);

  if (activeRules.length === 0) {
    alerts.push(
      "Nenhuma regra ativa. É obrigatório ter ao menos 1 regra ativa.",
    );
  }

  const requiredRules = activeRules.filter((rule) => rule.required);

  for (let i = 0; i < requiredRules.length; i++) {
    for (let j = i + 1; j < requiredRules.length; j++) {
      const ruleA = requiredRules[i]!;
      const ruleB = requiredRules[j]!;

      if (!windowsOverlap(ruleA, ruleB)) {
        alerts.push(
          `Conflito: "${ruleA.name}" e "${ruleB.name}" têm janelas de validação incompatíveis.`,
        );
      }
    }
  }

  return alerts;
}

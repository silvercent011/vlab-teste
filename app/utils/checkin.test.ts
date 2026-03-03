import { describe, it, expect } from "vitest";
import { windowsOverlap, getAlerts } from "./checkin";
import type { CheckinRule } from "../types";

function makeRule(overrides: Partial<CheckinRule> = {}): CheckinRule {
  return {
    id: "1",
    eventId: "evt1",
    name: "Regra",
    openMinutesBefore: 30,
    closeMinutesAfter: 60,
    required: true,
    active: true,
    ...overrides,
  };
}

describe("windowsOverlap", () => {
  it("overlaps when windows intersect normally", () => {
    const a = makeRule({ openMinutesBefore: 30, closeMinutesAfter: 60 });
    const b = makeRule({ openMinutesBefore: 20, closeMinutesAfter: 45 });
    // a: [-30, 60], b: [-20, 45] → max(-30,-20)=-20, min(60,45)=45 → -20<=45 ✓
    expect(windowsOverlap(a, b)).toBe(true);
  });

  it("overlaps when windows are identical", () => {
    const a = makeRule({ openMinutesBefore: 30, closeMinutesAfter: 60 });
    const b = makeRule({ openMinutesBefore: 30, closeMinutesAfter: 60 });
    expect(windowsOverlap(a, b)).toBe(true);
  });

  it("does not overlap when windows are disjoint", () => {
    // a: [-60, -10], b: [10, 30] (a closes 10min before, b opens 10min after)
    // But openMinutesBefore>=0 in the form; closeMinutesAfter can be negative.
    // a: open=60, close=-10 → window [-60, -10]
    // b: open=0, close=30 → window [0, 30]
    // max(-60, 0)=0, min(-10, 30)=-10 → 0 > -10 → no overlap
    const a = makeRule({ openMinutesBefore: 60, closeMinutesAfter: -10 });
    const b = makeRule({ openMinutesBefore: 0, closeMinutesAfter: 30 });
    expect(windowsOverlap(a, b)).toBe(false);
  });

  it("overlaps when windows touch exactly at the boundary", () => {
    // a: [-30, 0], b: [0, 60] → touch at 0 → max(-30,0)=0, min(0,60)=0 → 0<=0 ✓
    const a = makeRule({ openMinutesBefore: 30, closeMinutesAfter: 0 });
    const b = makeRule({ openMinutesBefore: 0, closeMinutesAfter: 60 });
    expect(windowsOverlap(a, b)).toBe(true);
  });

  it("overlaps with negative closeMinutesAfter when windows share range", () => {
    // a: open=60, close=-5 → [-60, -5]
    // b: open=60, close=-5 → [-60, -5]
    const a = makeRule({ openMinutesBefore: 60, closeMinutesAfter: -5 });
    const b = makeRule({ openMinutesBefore: 60, closeMinutesAfter: -5 });
    expect(windowsOverlap(a, b)).toBe(true);
  });

  it("does not overlap with negative closeMinutesAfter when windows are separated", () => {
    // a: open=60, close=-20 → [-60, -20]
    // b: open=10, close=60 → [-10, 60]
    // max(-60, -10)=-10, min(-20, 60)=-20 → -10 > -20 → no overlap
    const a = makeRule({ openMinutesBefore: 60, closeMinutesAfter: -20 });
    const b = makeRule({ openMinutesBefore: 10, closeMinutesAfter: 60 });
    expect(windowsOverlap(a, b)).toBe(false);
  });

  it("handles zero-width window (openMinutesBefore=0, closeMinutesAfter=0)", () => {
    // a: [0, 0], b: [-30, 60] → max(0,-30)=0, min(0,60)=0 → 0<=0 ✓
    const a = makeRule({ openMinutesBefore: 0, closeMinutesAfter: 0 });
    const b = makeRule({ openMinutesBefore: 30, closeMinutesAfter: 60 });
    expect(windowsOverlap(a, b)).toBe(true);
  });
});

describe("getAlerts", () => {
  it("returns alert when no rules are active", () => {
    const rules = [
      makeRule({ id: "1", active: false }),
      makeRule({ id: "2", active: false }),
    ];
    const alerts = getAlerts(rules);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatch(/ao menos 1 regra ativa/i);
  });

  it("returns alert when rules array is empty", () => {
    const alerts = getAlerts([]);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatch(/ao menos 1 regra ativa/i);
  });

  it("returns no alerts for one active rule with no conflicts", () => {
    const rules = [makeRule({ id: "1", active: true, required: true })];
    expect(getAlerts(rules)).toHaveLength(0);
  });

  it("returns no alerts for two active required rules with compatible windows", () => {
    const rules = [
      makeRule({ id: "1", openMinutesBefore: 30, closeMinutesAfter: 60, active: true, required: true }),
      makeRule({ id: "2", openMinutesBefore: 20, closeMinutesAfter: 45, active: true, required: true }),
    ];
    expect(getAlerts(rules)).toHaveLength(0);
  });

  it("returns conflict alert for two active required rules with incompatible windows", () => {
    const rules = [
      makeRule({ id: "1", name: "QR Code", openMinutesBefore: 60, closeMinutesAfter: -10, active: true, required: true }),
      makeRule({ id: "2", name: "Documento", openMinutesBefore: 0, closeMinutesAfter: 30, active: true, required: true }),
    ];
    const alerts = getAlerts(rules);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toContain("QR Code");
    expect(alerts[0]).toContain("Documento");
    expect(alerts[0]).toMatch(/conflito/i);
  });

  it("does not flag optional rules in conflict check", () => {
    const rules = [
      makeRule({ id: "1", openMinutesBefore: 60, closeMinutesAfter: -10, active: true, required: false }),
      makeRule({ id: "2", openMinutesBefore: 0, closeMinutesAfter: 30, active: true, required: true }),
    ];
    // Only one required rule → no pair to conflict
    expect(getAlerts(rules)).toHaveLength(0);
  });

  it("does not flag inactive rules in conflict check", () => {
    const rules = [
      makeRule({ id: "1", openMinutesBefore: 60, closeMinutesAfter: -10, active: false, required: true }),
      makeRule({ id: "2", openMinutesBefore: 0, closeMinutesAfter: 30, active: true, required: true }),
    ];
    // Only one active+required rule → no conflict
    expect(getAlerts(rules)).toHaveLength(0);
  });

  it("returns multiple conflict alerts for multiple incompatible pairs", () => {
    const rules = [
      makeRule({ id: "1", name: "A", openMinutesBefore: 60, closeMinutesAfter: -10, active: true, required: true }),
      makeRule({ id: "2", name: "B", openMinutesBefore: 0, closeMinutesAfter: 30, active: true, required: true }),
      makeRule({ id: "3", name: "C", openMinutesBefore: 0, closeMinutesAfter: 30, active: true, required: true }),
    ];
    // A conflicts with B, A conflicts with C → 2 conflict alerts
    const alerts = getAlerts(rules);
    const conflictAlerts = alerts.filter((a) => /conflito/i.test(a));
    expect(conflictAlerts).toHaveLength(2);
  });
});

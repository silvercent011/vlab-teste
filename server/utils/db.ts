import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { hashPassword } from "./auth";

export interface DbEvent {
  id: string;
  name: string;
  date: string;
  location: string;
  status: "active" | "closed";
}

export interface DbParticipant {
  id: string;
  name: string;
  email: string;
  eventId: string;
  checkedIn: boolean;
}

export interface DbCheckinRule {
  id: string;
  eventId: string;
  name: string;
  openMinutesBefore: number;
  closeMinutesAfter: number;
  required: boolean;
  active: boolean;
}

export interface DbUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    date     TEXT NOT NULL,
    location TEXT NOT NULL,
    status   TEXT NOT NULL DEFAULT 'active'
  );

  CREATE TABLE IF NOT EXISTS participants (
    id        TEXT PRIMARY KEY,
    name      TEXT NOT NULL,
    email     TEXT NOT NULL,
    eventId   TEXT NOT NULL,
    checkedIn INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS checkin_rules (
    id                TEXT PRIMARY KEY,
    eventId           TEXT NOT NULL,
    name              TEXT NOT NULL,
    openMinutesBefore INTEGER NOT NULL DEFAULT 30,
    closeMinutesAfter INTEGER NOT NULL DEFAULT 60,
    required          INTEGER NOT NULL DEFAULT 1,
    active            INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,
    email        TEXT NOT NULL UNIQUE,
    name         TEXT NOT NULL,
    passwordHash TEXT NOT NULL
  );
`);

const { n: userCount } = sqlite
  .prepare("SELECT COUNT(*) as n FROM users")
  .get() as { n: number };
if (userCount === 0) {
  sqlite
    .prepare(
      "INSERT INTO users (id, email, name, passwordHash) VALUES (?, ?, ?, ?)",
    )
    .run("1", "admin@vlab.com", "Admin", hashPassword("admin123"));
}

const { n } = sqlite.prepare("SELECT COUNT(*) as n FROM events").get() as {
  n: number;
};
if (n === 0) {
  const insertEvent = sqlite.prepare(
    "INSERT INTO events (id, name, date, location, status) VALUES (?, ?, ?, ?, ?)",
  );
  const insertParticipant = sqlite.prepare(
    "INSERT INTO participants (id, name, email, eventId, checkedIn) VALUES (?, ?, ?, ?, ?)",
  );
  const insertRule = sqlite.prepare(
    "INSERT INTO checkin_rules (id, eventId, name, openMinutesBefore, closeMinutesAfter, required, active) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );

  const seed = sqlite.transaction(() => {
    insertEvent.run(
      "1",
      "React Conf 2025",
      "2025-06-15T09:00:00",
      "São Paulo, SP",
      "active",
    );
    insertEvent.run(
      "2",
      "Node Summit",
      "2025-07-22T14:00:00",
      "Rio de Janeiro, RJ",
      "active",
    );
    insertEvent.run(
      "3",
      "DevFest Nordeste",
      "2025-03-10T10:00:00",
      "Recife, PE",
      "closed",
    );
    insertEvent.run(
      "4",
      "Frontend Week",
      "2025-08-05T09:00:00",
      "Belo Horizonte, MG",
      "active",
    );
    insertEvent.run(
      "5",
      "Cloud Day",
      "2025-02-20T08:00:00",
      "Curitiba, PR",
      "closed",
    );

    insertParticipant.run("1", "Ana Silva", "ana@example.com", "1", 1);
    insertParticipant.run("2", "Bruno Costa", "bruno@example.com", "1", 0);
    insertParticipant.run("3", "Carla Mendes", "carla@example.com", "2", 0);
    insertParticipant.run("4", "Diego Alves", "diego@example.com", "2", 1);
    insertParticipant.run("5", "Elena Ribeiro", "elena@example.com", "3", 1);
    insertParticipant.run("6", "Fernando Lima", "fernando@example.com", "1", 0);
    insertParticipant.run("7", "Gabriela Nunes", "gabi@example.com", "4", 0);
    insertParticipant.run("8", "Hugo Ferreira", "hugo@example.com", "3", 0);
    insertParticipant.run("9", "Isabela Torres", "isa@example.com", "4", 1);
    insertParticipant.run("10", "João Paulo", "joao@example.com", "5", 1);

    insertRule.run("1", "1", "QR Code", 60, 30, 1, 1);
    insertRule.run("2", "1", "Documento", 30, 60, 0, 1);
    insertRule.run("3", "2", "Lista Impressa", 45, 15, 1, 1);
    insertRule.run("4", "3", "Confirmação por E-mail", 120, 0, 1, 0);
    insertRule.run("5", "4", "QR Code", 30, 30, 1, 1);
  });

  seed();
}

export const db = sqlite;

export function newId(): string {
  return randomUUID();
}

export function toParticipant(row: Record<string, unknown>): DbParticipant {
  // @ts-expect-error
  return { ...(row as DbParticipant), checkedIn: row.checkedIn === 1 };
}

export function toRule(row: Record<string, unknown>): DbCheckinRule {
  return {
    // @ts-expect-error
    ...(row as DbCheckinRule),
    required: row.required === 1,
    active: row.active === 1,
  };
}

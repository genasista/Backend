import crypto from "crypto";
import { getDb } from "@core/db";

export type ConnectionRow = {
  id: string;
  name: string;
  enabled: boolean;
  last_seen: string | null;
  config: any;
  created_at: string;
  updated_at: string;
};

export class ConnectionsService {
  async list(): Promise<ConnectionRow[]> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT id, name, enabled, last_seen, config, created_at, updated_at
       FROM app.connections
       ORDER BY created_at DESC`
    );
    return rows;
  }

  async create(opts: { name: string; enabled: boolean; config: any }): Promise<ConnectionRow> {
    const db = getDb();
    const id = crypto.randomUUID();
    const { rows } = await db.query(
      `INSERT INTO app.connections (id, name, enabled, last_seen, config)
       VALUES ($1,$2,$3, now(), $4)
       RETURNING id, name, enabled, last_seen, config, created_at, updated_at`,
      [id, opts.name, opts.enabled, JSON.stringify(opts.config ?? {})]
    );
    return rows[0];
  }

  async remove(id: string): Promise<boolean> {
    const db = getDb();
    const { rowCount } = await db.query(`DELETE FROM app.connections WHERE id = $1`, [id]);
    return (rowCount ?? 0) > 0;
  }
}

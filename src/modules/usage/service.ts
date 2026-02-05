// src/modules/usage/service.ts
import { getDb } from "@core/db";

export type UsageDailyRow = {
  day: string;        // "YYYY-MM-DD"
  school_id: string;  // 'unknown' or a real id
  requests: number;
};

export async function findUsageDaily(opts: {
  schoolId?: string;
  from: string; // YYYY-MM-DD (inclusive)
  to: string;   // YYYY-MM-DD (inclusive)
}): Promise<UsageDailyRow[]> {
  const db = getDb();

  const values: any[] = [];
  const where: string[] = [];

  // Inclusive bounds
  values.push(opts.from);
  where.push(`day >= $${values.length}`);

  values.push(opts.to);
  where.push(`day <= $${values.length}`);

  if (opts.schoolId) {
    values.push(opts.schoolId);
    where.push(`school_id = $${values.length}`);
  }

  const sql = `
    SELECT to_char(day, 'YYYY-MM-DD') AS day, school_id, requests
    FROM app.usage_daily
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY day ASC, school_id ASC
  `;

  const { rows } = await db.query<UsageDailyRow>(sql, values);
  return rows;
}
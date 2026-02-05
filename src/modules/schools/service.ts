import { getDb } from "@core/db";

export async function listSchools() {
  const db = getDb();
  const result = await db.query(
    `SELECT id, name FROM app.school ORDER BY name ASC`
  );
  return result.rows;
}
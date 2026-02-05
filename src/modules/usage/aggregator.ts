// src/modules/usage/aggregator.ts
import { getDb } from "@core/db";

const ENABLE = (process.env.ENABLE_USAGE_AGG ?? "false").toLowerCase() === "true"; // Disabled by default
const INTERVAL_MS = Number(process.env.USAGE_AGG_INTERVAL_MS ?? 60_000);

/**
 * DEPRECATED: This aggregator is no longer needed.
 * The usageLogMiddleware writes directly to usage_daily.
 * 
 * Keeping this function for backwards compatibility but disabling by default.
 * Set ENABLE_USAGE_AGG=true if you want to use request_log table (not implemented yet).
 */
export async function aggregateUsageOnce(): Promise<void> {
  console.warn("[usage-agg] aggregateUsageOnce called but functionality is deprecated");
  // Original implementation commented out since request_log table doesn't exist
  /*
  const db = getDb();
  await db.query(`
    WITH batch AS (
      UPDATE app.request_log
         SET processed = true
       WHERE processed = false
       RETURNING ts, school_id
    )
    INSERT INTO app.usage_daily (day, school_id, requests)
    SELECT date_trunc('day', ts AT TIME ZONE 'UTC')::date AS day,
           school_id,
           count(*)::int
      FROM batch
     GROUP BY 1, 2
    ON CONFLICT (day, school_id)
      DO UPDATE SET requests = app.usage_daily.requests + EXCLUDED.requests
  `);
  */
}

export function startUsageAggregator() {
  if (!ENABLE) {
    console.log("[usage-agg] Disabled (usageLogMiddleware writes directly to usage_daily)");
    return;
  }
  
  console.log("[usage-agg] Starting aggregator (interval:", INTERVAL_MS, "ms)");
  setInterval(() => {
    aggregateUsageOnce().catch((e) => {
      console.error("[usage-agg] aggregate failed:", e?.message || e);
    });
  }, INTERVAL_MS);
}

// import { getDb } from "@core/db";

// const ENABLE = (process.env.ENABLE_USAGE_AGG ?? "true").toLowerCase() !== "false";
// const INTERVAL_MS = Number(process.env.USAGE_AGG_INTERVAL_MS ?? 60_000);

// /**
//  * Atomically marks unprocessed request_log rows as processed and folds them into usage_daily.
//  * Safe for restarts; no external state.
//  */
// export async function aggregateUsageOnce(): Promise<void> {
//   const db = getDb();
//   await db.query(`
//     WITH batch AS (
//       UPDATE app.request_log
//          SET processed = true
//        WHERE processed = false
//        RETURNING ts, school_id
//     )
//     INSERT INTO app.usage_daily (day, school_id, requests)
//     SELECT date_trunc('day', ts AT TIME ZONE 'UTC')::date AS day,
//            school_id,
//            count(*)::int
//       FROM batch
//      GROUP BY 1, 2
//     ON CONFLICT (day, school_id)
//       DO UPDATE SET requests = app.usage_daily.requests + EXCLUDED.requests
//   `);
// }

// export function startUsageAggregator() {
//   if (!ENABLE) return;
//   setInterval(() => {
//     aggregateUsageOnce().catch((e) => {
//       console.error("[usage-agg] aggregate failed:", e?.message || e);
//     });
//   }, INTERVAL_MS);
// }

import { EventEmitter } from "events";
import { getDb } from "../db";

export type RTEvent = {
  id: string;
  type: string;
  ts: string;
  correlationId: string;
  data?: Record<string, any>;
};

const emitter = new EventEmitter();
const BUFFER_CAP = 200;
const buffer: RTEvent[] = [];

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export async function publish(
  type: string, 
  data: Record<string, any> | undefined, 
  correlationId: string
): Promise<RTEvent> {
  const evt: RTEvent = {
    id: nextId(),
    type,
    ts: new Date().toISOString(),
    correlationId: correlationId || "",
    data,
  };
  
  console.log("[publish] Creating event:", evt.id, evt.type);
  
  // Save to database (fire and forget)
  try {
    const db = getDb();
    await db.query(
      `INSERT INTO app.realtime_events (id, type, ts, correlation_id, data) 
       VALUES ($1, $2, $3, $4, $5)`,
      [evt.id, evt.type, evt.ts, evt.correlationId, JSON.stringify(evt.data || {})]
    );
    console.log("[publish] Saved to DB:", evt.id);
  } catch (err) {
    console.error("[publish] DB insert failed:", err);
  }
  
  // In-memory buffer for quick access
  buffer.push(evt);
  if (buffer.length > BUFFER_CAP) buffer.shift();
  
  // Emit for live listeners
  emitter.emit("event", evt);
  return evt;
}

export function onEvent(fn: (evt: RTEvent) => void) {
  emitter.on("event", fn);
  return () => emitter.off("event", fn);
}

export async function getRecent(limit = 5): Promise<RTEvent[]> {
  console.log("[getRecent] Called with limit:", limit);
  
  // Try database first (persists across restarts)
  try {
    const db = getDb();
    console.log("[getRecent] Querying database...");
    
    const result = await db.query<{
      id: string;
      type: string;
      ts: string;
      correlation_id: string;
      data: any;
    }>(
      `SELECT id, type, ts, correlation_id, data 
       FROM app.realtime_events 
       ORDER BY ts DESC 
       LIMIT $1`,
      [limit]
    );
    
    console.log("[getRecent] DB returned rows:", result.rows.length);
    
    if (result.rows.length > 0) {
      console.log("[getRecent] First row:", JSON.stringify(result.rows[0]));
      
      // Convert snake_case to camelCase
      const events = result.rows.map(row => ({
        id: row.id,
        type: row.type,
        ts: row.ts,
        correlationId: row.correlation_id || "",
        data: row.data || undefined,
      }));
      
      console.log("[getRecent] Returning", events.length, "events from DB");
      return events;
    }
    
    console.log("[getRecent] No rows in DB, checking buffer...");
  } catch (err) {
    console.error("[getRecent] DB query failed:", err);
    console.error("[getRecent] Error details:", (err as any)?.message);
  }
  
  // Fallback to in-memory buffer
  console.log("[getRecent] Buffer length:", buffer.length);
  const n = Math.max(0, Math.min(limit, buffer.length));
  const bufferEvents = buffer.slice(buffer.length - n).reverse(); // newest first
  console.log("[getRecent] Returning", bufferEvents.length, "events from buffer");
  return bufferEvents;
}

export function getAfterId(lastId: string): RTEvent[] {
  if (!lastId) return [];
  const idx = buffer.findIndex(e => e.id === lastId);
  if (idx < 0) return [];
  return buffer.slice(idx + 1); // oldest→newest after the id
}
import { Router } from "express";
import { getRecent, getAfterId, onEvent, type RTEvent } from "../../realtime/bus";

export const realtimeRouter = Router();

function writeSSEEvent(res: any, evt: RTEvent) {
  res.write(`id: ${evt.id}\n`);
  res.write(`event: ${evt.type}\n`);
  res.write(`data: ${JSON.stringify(evt)}\n\n`);
}

realtimeRouter.get("/recent", async (req, res) => {  // ← FIXED: Added async
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 5)));
  res.json({ items: await getRecent(limit) });  // ← FIXED: Added await
});

realtimeRouter.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.write(`: hello\n\n`);

  const lastEventId = (req.header("Last-Event-ID") || req.query.lastEventId || "") as string;

  const missed = getAfterId(lastEventId);
  for (const m of missed) writeSSEEvent(res, m);

  const hb = setInterval(() => res.write(`: hb ${Date.now()}\n\n`), 15000);

  const off = onEvent((evt) => writeSSEEvent(res, evt));

  req.on("close", () => {
    clearInterval(hb);
    off();
    res.end();
  });
});

export default realtimeRouter;
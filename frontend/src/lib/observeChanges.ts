import { backend } from "./backend";

type Row = Record<string, any>;
type Change = { eventType: "INSERT" | "UPDATE" | "DELETE"; new: Row; old: Row };
type Options = { table: string; schema?: string; event: Change["eventType"] | "*"; filter?: string };
type Listener = { options: Options; callback: (change: Change) => void | Promise<void>; rows?: Map<string, Row> };

// AWS's PostgREST data API has no database-change websocket. Poll RLS-filtered
// rows instead. Only successful complete snapshots can generate delete events.
export function observeChanges(_name: string, intervalMs = 3000) {
  const listeners: Listener[] = [];
  let stopped = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  const keyOf = (row: Row) => String(row.id ?? row.ride_id);
  const notify = async (listener: Listener, change: Change) => {
    if (!stopped && (listener.options.event === "*" || listener.options.event === change.eventType)) {
      await listener.callback(change);
    }
  };
  const tick = async () => {
    if (stopped) return;
    try {
      if (document.visibilityState === "hidden") return;
      controller = new AbortController();
      for (const listener of listeners) {
        const rows = new Map<string, Row>();
        let offset = 0;
        for (;;) {
          let query = backend.from(listener.options.table).select("*").order(
            listener.options.table === "ride_tracking_sessions" ? "ride_id" : "id"
          ).range(offset, offset + 499).abortSignal(controller.signal);
          if (listener.options.filter) {
            const match = /^([^=]+)=eq\.(.+)$/.exec(listener.options.filter);
            if (!match) throw new Error("Unsupported change filter");
            query = query.eq(match[1], match[2]);
          }
          const { data, error } = await query;
          if (stopped) return;
          if (error) throw error;
          for (const row of data ?? []) rows.set(keyOf(row), row);
          if (!data || data.length < 500) break;
          offset += 500;
        }
        const previous = listener.rows;
        listener.rows = rows;
        if (!previous) continue;
        for (const [id, row] of rows) {
          const old = previous.get(id);
          if (!old) await notify(listener, { eventType: "INSERT", new: row, old: {} });
          else if (JSON.stringify(old) !== JSON.stringify(row)) {
            await notify(listener, { eventType: "UPDATE", new: row, old });
          }
        }
        for (const [id, row] of previous) {
          if (!rows.has(id)) await notify(listener, { eventType: "DELETE", new: {}, old: row });
        }
      }
    } catch (error) {
      if (!stopped) console.error("AWS live refresh failed:", error);
    } finally {
      if (!stopped) timer = setTimeout(tick, intervalMs);
    }
  };
  const observer = {
    on(options: Options, callback: Listener["callback"]) {
      listeners.push({ options, callback });
      return observer;
    },
    start() {
      if (stopped) { stopped = false; void tick(); }
      return observer;
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    },
  };
  return observer;
}

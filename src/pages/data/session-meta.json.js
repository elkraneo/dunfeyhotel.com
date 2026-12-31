// Slim session metadata map (year, topics, title) for /resources/ filtering.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObservatoryIndexSchema } from "../../lib/schema.js";

export function GET() {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "data", "normalized", "observatory-index.json"), "utf8")
  );
  const data = ObservatoryIndexSchema.parse(raw);
  const meta = Object.fromEntries(
    data.sessions.map((s) => [s.id, { y: s.y, k: s.k, t: s.t }])
  );
  return new Response(JSON.stringify(meta), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

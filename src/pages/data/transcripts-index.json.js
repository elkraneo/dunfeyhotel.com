// Slim transcripts index: sessions with transcripts only, without unused
// resource arrays or thumbnails.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObservatoryIndexSchema } from "../../lib/schema.js";

export function GET() {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "data", "normalized", "observatory-index.json"), "utf8")
  );
  const data = ObservatoryIndexSchema.parse(raw);
  const sessions = data.sessions
    .filter((s) => s.tr && Object.keys(s.trs ?? {}).length)
    .map(({ id, t, y, k, p, d, trs }) => ({ id, t, y, k, p, d, trs }));
  return new Response(JSON.stringify(sessions), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

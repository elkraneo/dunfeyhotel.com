// Lost & Found dataset served as static JSON so /lost-and-found/ does not
// inline the full archive inside its JS bundle.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LostAndFoundSchema } from "../../lib/schema.js";

export function GET() {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "data", "normalized", "lost-and-found.json"), "utf8")
  );
  const data = LostAndFoundSchema.parse(raw);
  return new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

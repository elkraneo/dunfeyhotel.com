// Full Observatory cross-section index served as static JSON so client bundles
// stay small instead of inlining >1 MB of JSON.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ObservatoryIndexSchema } from "../../lib/schema.js";

export function GET() {
  const raw = JSON.parse(
    readFileSync(join(process.cwd(), "data", "normalized", "observatory-index.json"), "utf8")
  );
  const data = ObservatoryIndexSchema.parse(raw);
  return new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

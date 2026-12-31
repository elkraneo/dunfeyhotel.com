// Compact machine-readable resource index with sosumi.ai Markdown URLs.
import { resources, aggregates } from "../../lib/data.js";
import { sosumiUrl } from "../../lib/sosumi.js";

export function GET() {
  const body = {
    snapshotId: aggregates.snapshotId,
    snapshotUpdated: aggregates.snapshotUpdated,
    note: "All content © Apple Inc., linked at developer.apple.com. Supported documentation, HIG, and external Swift-DocC entries include a sosumi.ai Markdown URL (MCP: https://sosumi.ai/mcp).",
    resources: resources.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description,
      apple: r.url,
      sosumi: sosumiUrl(r.url),
      sessionIds: r.sessionIds,
      ...(r.delisted ? { delisted: r.delisted, lastSeen: r.lastSeen } : {}),
    })),
  };
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

// Markdown dossier for every WWDC session — agent-friendly twin of
// /sessions/[id]/. Links to Apple and sosumi.ai; never embeds transcript text.
import {
  sessions,
  sessionById,
  resourceById,
  formatTimestamp,
  timeLink,
} from "../../lib/data.js";
import { TYPE_LABELS } from "../../lib/resource-icons.js";
import {
  SOSUMI_MCP_URL,
  sosumiMcpHint,
  sosumiSessionUrl,
  sosumiUrl,
} from "../../lib/sosumi.js";

const SITE = "https://dunfeyhotel.com";
const yamlStr = (v) => JSON.stringify(String(v));

function codeFence(code) {
  let maxRun = 2;
  for (const m of code.matchAll(/`+/g)) {
    if (m[0].length > maxRun) maxRun = m[0].length;
  }
  return "`".repeat(maxRun + 1);
}

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeEntities(text) {
  return text.replace(/&(?:(#x[0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (m, hex, dec, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex.slice(2), 16));
    if (dec) return String.fromCodePoint(parseInt(dec, 10));
    return NAMED_ENTITIES[name.toLowerCase()] ?? m;
  });
}

export function getStaticPaths() {
  return sessions.map((s) => ({ params: { id: s.id }, props: { session: s } }));
}

export function GET({ props }) {
  const s = props.session;
  const dunfeyUrl = `${SITE}/sessions/${s.id}/`;
  const markdownUrl = `${SITE}/sessions/${s.id}.md`;
  const sosumiTranscript = sosumiUrl(s.webPermalink) ?? sosumiSessionUrl(s.id);
  const transcriptHint = sosumiMcpHint(s.webPermalink ?? sosumiTranscript);

  const related = s.related
    .map((id) => sessionById.get(id))
    .filter(Boolean);
  const res = s.resourceIds
    .map((id) => resourceById.get(id))
    .filter(Boolean);

  const fm = [
    "---",
    `id: ${yamlStr(s.id)}`,
    `title: ${yamlStr(s.title)}`,
    `year: ${s.year}`,
    `topics: [${s.topics.map(yamlStr).join(", ")}]`,
  ];
  if (s.duration != null) fm.push(`duration_seconds: ${s.duration}`);
  if (s.webPermalink) fm.push(`apple_url: ${yamlStr(s.webPermalink)}`);
  if (sosumiTranscript) fm.push(`sosumi_transcript: ${yamlStr(sosumiTranscript)}`);
  fm.push(`dunfey_url: ${yamlStr(dunfeyUrl)}`);
  fm.push("---", "");

  const out = [...fm, `# ${s.title}`, ""];

  if (s.description) {
    out.push(s.description.trim(), "");
  }

  out.push("## Links", "");
  if (s.webPermalink) {
    out.push(`- Apple video: ${s.webPermalink}`);
  }
  if (sosumiTranscript) {
    const hint = transcriptHint
      ? ` (MCP \`${transcriptHint.tool}\` path: \`${transcriptHint.arg.path}\`)`
      : "";
    out.push(`- Sosumi transcript (Markdown): ${sosumiTranscript}${hint}`);
  }
  out.push(`- Dunfey Hotel page: ${dunfeyUrl}`);
  out.push(`- This dossier: ${markdownUrl}`);
  if (s.youtubeId) {
    out.push(`- YouTube: https://www.youtube.com/watch?v=${s.youtubeId}`);
  }
  if (Object.keys(s.transcripts).length > 0) {
    const langs = Object.keys(s.transcripts).sort().join(", ");
    out.push(
      "",
      `Transcripts (${langs}) are not rehosted here — fetch Markdown via sosumi.ai above or download client-side from ${dunfeyUrl}.`
    );
  }
  out.push("");

  if (s.chapters.length > 0) {
    out.push("## Chapters", "");
    for (const c of s.chapters) {
      const link = timeLink(s, c.start);
      const stamp = link ? `[${formatTimestamp(c.start)}](${link})` : formatTimestamp(c.start);
      const summary = c.summary ? ` — ${c.summary.trim()}` : "";
      out.push(`- ${stamp} ${c.title}${summary}`);
    }
    out.push("");
  }

  if (res.length > 0) {
    const hasExternal = res.some((r) => sosumiMcpHint(r.url)?.tool === "fetchExternalDocumentation");
    const tools = hasExternal
      ? "`fetchAppleDocumentation` or `fetchExternalDocumentation`"
      : "`fetchAppleDocumentation`";
    out.push("## Referenced documents & sample code", "");
    out.push(
      `Supported links also resolve as Markdown via sosumi.ai (MCP endpoint: ${SOSUMI_MCP_URL}, tools: ${tools}).`,
      ""
    );
    for (const r of res) {
      const label = TYPE_LABELS[r.type ?? ""] ?? r.type ?? "Resource";
      const sm = sosumiUrl(r.url);
      const title = r.title ?? r.url ?? "Untitled";
      const desc = r.description ? ` — ${r.description.trim()}` : "";
      const delisted = r.delisted ? ` [delisted ${r.lastSeen}]` : "";
      const links = [];
      if (r.url) links.push(`[Apple](${r.url})`);
      if (sm) links.push(`[sosumi.ai](${sm})`);
      out.push(
        `- **${label}:** ${title}${delisted}${desc}${links.length ? ` — ${links.join(" · ")}` : ""}`
      );
    }
    out.push("");
  }

  if (s.codeSnippets.length > 0) {
    out.push("## Code shown on screen", "");
    for (const snip of s.codeSnippets) {
      const link = timeLink(s, snip.startTimeSeconds);
      const at =
        snip.startTimeSeconds != null
          ? link
            ? ` ([at ${formatTimestamp(snip.startTimeSeconds)}](${link}))`
            : ` (at ${formatTimestamp(snip.startTimeSeconds)})`
          : "";
      out.push(`### ${snip.title}${at}`, "");
      const code = decodeEntities(snip.code ?? "").replace(/\r\n/g, "\n").trimEnd();
      const fence = codeFence(code);
      const lang = (snip.language ?? "").toLowerCase().replace(/[^a-z0-9+#_-]/g, "");
      out.push(`${fence}${lang}`, code, fence, "");
    }
  }

  if (related.length > 0) {
    out.push("## Related sessions", "");
    for (const r of related) {
      out.push(
        `- ${r.title} (WWDC${String(r.year).slice(2)}) — [.md](${SITE}/sessions/${r.id}.md) · [HTML](${SITE}/sessions/${r.id}/)`
      );
    }
    out.push("");
  }

  return new Response(out.join("\n"), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

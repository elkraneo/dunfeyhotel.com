// Shared helpers for linking Apple developer URLs to sosumi.ai Markdown
// renders and copying Markdown briefs in the browser. Zero dependencies so it
// works in Astro build-time routes, Vite client bundles, and Node scripts.

export const SOSUMI_ORIGIN = "https://sosumi.ai";
export const SOSUMI_MCP_URL = "https://sosumi.ai/mcp";

// Verified canonical URL redirects for external DocC sites whose old host
// only serves an HTML meta-refresh page (which sosumi.ai returns 404 for).
const EXTERNAL_URL_ALIASES = {
  "https://apple.github.io/swift-docc-plugin/documentation/swiftdoccplugin":
    "https://swiftlang.github.io/swift-docc-plugin/documentation/swiftdoccplugin",
};

const APPLE_DOC_PREFIX = "/documentation/";
const APPLE_HIG_BASE = "/design/human-interface-guidelines";
const APPLE_VIDEO_RE = /^\/videos\/play\/[a-z0-9-]+\/[a-z0-9-]+$/;
const SESSION_ID_RE = /^([a-z0-9]+)-([a-z0-9]+)$/i;

/**
 * Strip trailing slashes from a URL pathname while keeping root "/".
 * @param {string} pathname
 * @returns {string}
 */
function stripTrailingSlash(pathname) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
}

/**
 * Classify a raw URL into a sosumi.ai Markdown target and MCP tool hint.
 * Rules are empirically verified against live https://sosumi.ai endpoints.
 * @param {string | null | undefined} raw
 * @returns {{ url: string; tool: string; arg: { path: string } | { url: string } } | null}
 */
function classifySosumi(raw) {
  if (!raw || typeof raw !== "string") return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;

  const host = u.hostname.toLowerCase();
  const path = stripTrailingSlash(u.pathname);
  const lowerPath = path.toLowerCase();

  if (host === "developer.apple.com") {
    if (APPLE_VIDEO_RE.test(lowerPath)) {
      return {
        url: `${SOSUMI_ORIGIN}${lowerPath}`,
        tool: "fetchAppleVideoTranscript",
        arg: { path: lowerPath },
      };
    }
    if (lowerPath === APPLE_HIG_BASE || lowerPath.startsWith(`${APPLE_HIG_BASE}/`)) {
      // sosumi.ai returns 404 for mixed-case HIG paths; always lowercase.
      return {
        url: `${SOSUMI_ORIGIN}${lowerPath}`,
        tool: "fetchAppleDocumentation",
        arg: { path: lowerPath },
      };
    }
    if (
      lowerPath.startsWith(APPLE_DOC_PREFIX) &&
      path.length > APPLE_DOC_PREFIX.length &&
      !lowerPath.endsWith(".zip")
    ) {
      return {
        url: `${SOSUMI_ORIGIN}${path}`,
        tool: "fetchAppleDocumentation",
        arg: { path },
      };
    }
    return null;
  }

  if (
    (host === "swiftpackageindex.com" || host.endsWith(".github.io")) &&
    lowerPath.includes(APPLE_DOC_PREFIX) &&
    !lowerPath.endsWith(".zip")
  ) {
    const rawTarget = `${u.origin}${path}`;
    const target = EXTERNAL_URL_ALIASES[rawTarget] ?? rawTarget;
    return {
      url: `${SOSUMI_ORIGIN}/external/${target}`,
      tool: "fetchExternalDocumentation",
      arg: { url: target },
    };
  }

  return null;
}

/**
 * Map a supported Apple Developer or external Swift-DocC URL to its
 * corresponding sosumi.ai Markdown URL, or null if unsupported.
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
export function sosumiUrl(raw) {
  return classifySosumi(raw)?.url ?? null;
}

/**
 * Map a WWDC session id (e.g. "wwdc2026-279") to its sosumi.ai transcript URL.
 * @param {string | null | undefined} sessionId
 * @returns {string | null}
 */
export function sosumiSessionUrl(sessionId) {
  if (!sessionId || typeof sessionId !== "string") return null;
  const m = SESSION_ID_RE.exec(sessionId.trim());
  if (!m) return null;
  return `${SOSUMI_ORIGIN}/videos/play/${m[1].toLowerCase()}/${m[2].toLowerCase()}`;
}

/**
 * Return the matching sosumi.ai MCP tool name and argument object for a URL,
 * or null if the URL is unsupported.
 * @param {string | null | undefined} raw
 * @returns {{ tool: string; arg: { path: string } | { url: string } } | null}
 */
export function sosumiMcpHint(raw) {
  const c = classifySosumi(raw);
  return c ? { tool: c.tool, arg: c.arg } : null;
}

/**
 * Copy text to the clipboard, briefly flipping a button label to "Copied" on
 * success.
 * @param {string} text
 * @param {HTMLElement | null | undefined} button
 * @returns {Promise<boolean>}
 */
export async function copyText(text, button) {
  let ok = false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (ok && button) {
    if (!button.dataset.copyLabel) {
      button.dataset.copyLabel = button.textContent ?? "";
    }
    const prevTimer = Number(button.dataset.copyTimer || 0);
    if (prevTimer) clearTimeout(prevTimer);
    button.textContent = "Copied";
    const timer = setTimeout(() => {
      button.textContent = button.dataset.copyLabel ?? "";
      delete button.dataset.copyTimer;
    }, 1400);
    button.dataset.copyTimer = String(timer);
    if (typeof document !== "undefined" && document.body) {
      let live = document.getElementById("dh-copy-status");
      if (!live) {
        live = document.createElement("span");
        live.id = "dh-copy-status";
        live.setAttribute("role", "status");
        live.setAttribute("aria-live", "polite");
        live.className = "visually-hidden";
        document.body.appendChild(live);
      }
      live.textContent = "";
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          live.textContent = "Copied Markdown to clipboard";
        });
      } else {
        live.textContent = "Copied Markdown to clipboard";
      }
    }
  }
  return ok;
}

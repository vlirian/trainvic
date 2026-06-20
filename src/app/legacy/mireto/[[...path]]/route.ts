import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

const LEGACY_BASE_PATH = "/legacy/mireto/";

const EMBED_THEME_SCRIPT = String.raw`<script>
(() => {
  const root = document.documentElement;

  function readParentValue(style, name, fallback) {
    const value = style.getPropertyValue(name).trim();
    return value || fallback;
  }

  function applyParentTheme() {
    try {
      const parentRoot =
        window.parent && window.parent !== window
          ? window.parent.document.documentElement
          : document.documentElement;
      const parentBody =
        window.parent && window.parent !== window
          ? window.parent.document.body
          : document.body;
      const rootStyle = getComputedStyle(parentRoot);
      const bodyStyle = getComputedStyle(parentBody);

      root.style.setProperty("--trainvic-brand-1", readParentValue(rootStyle, "--brand-1", "#db2777"));
      root.style.setProperty("--trainvic-brand-2", readParentValue(rootStyle, "--brand-2", "#fb7185"));
      root.style.setProperty("--trainvic-page-bg", readParentValue(rootStyle, "--brand-page-bg", "#120915"));
      root.style.setProperty("--trainvic-surface-1", readParentValue(rootStyle, "--surface-1", "rgba(23, 11, 23, 0.78)"));
      root.style.setProperty("--trainvic-surface-2", readParentValue(rootStyle, "--surface-2", "rgba(20, 10, 21, 0.72)"));
      root.style.setProperty("--trainvic-surface-3", readParentValue(rootStyle, "--surface-3", "rgba(255, 255, 255, 0.04)"));
      root.style.setProperty("--trainvic-border-soft", readParentValue(rootStyle, "--border-soft", "rgba(244, 114, 182, 0.2)"));
      root.style.setProperty("--trainvic-foreground", readParentValue(rootStyle, "--foreground", "#fff7fb"));
      root.style.setProperty("--trainvic-muted", readParentValue(rootStyle, "--muted-text", "rgba(255, 224, 239, 0.76)"));
      root.style.setProperty("--trainvic-danger-1", readParentValue(rootStyle, "--danger-1", "#be123c"));
      root.style.setProperty("--trainvic-danger-2", readParentValue(rootStyle, "--danger-2", "#ef4444"));
      root.style.setProperty("--trainvic-font-sans", readParentValue(bodyStyle, "font-family", "Sora, sans-serif"));
      root.style.setProperty("--trainvic-font-size", readParentValue(bodyStyle, "font-size", "0.94rem"));
      root.style.setProperty("--trainvic-watermark-image", readParentValue(rootStyle, "--brand-watermark-image", "none"));
      root.style.setProperty("--trainvic-watermark-opacity", readParentValue(rootStyle, "--brand-watermark-opacity", "0.08"));
      root.dataset.trainvicTheme = parentRoot.getAttribute("data-theme") || "dark";
    } catch {}
  }

  function applyEmbeddedBranding() {
    const heroTitle = document.querySelector(".hero h1");
    if (heroTitle) {
      heroTitle.textContent = "Reto sin alcohol";
    }

    const heroEyebrow = document.querySelector(".hero .eyebrow");
    if (heroEyebrow) {
      heroEyebrow.textContent = "I love leo · bienestar";
    }

    const subtitle = document.querySelector(".hero .subtitle");
    if (subtitle && !subtitle.dataset.trainvicPrefixed) {
      subtitle.dataset.trainvicPrefixed = "true";
      subtitle.textContent = subtitle.textContent
        ? "Seguimiento premium integrado · " + subtitle.textContent
        : "Seguimiento premium integrado";
    }

    document.title = "I love leo · Reto sin alcohol";
  }

  applyParentTheme();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyEmbeddedBranding, { once: true });
  } else {
    applyEmbeddedBranding();
  }

  try {
    const parentRoot =
      window.parent && window.parent !== window
        ? window.parent.document.documentElement
        : null;

    if (parentRoot) {
      const observer = new MutationObserver(() => applyParentTheme());
      observer.observe(parentRoot, {
        attributes: true,
        attributeFilter: ["data-theme", "style"],
      });
      window.addEventListener("beforeunload", () => observer.disconnect(), { once: true });
    }
  } catch {}
})();
</script>`;

function getSafeFilePath(segments: string[] | undefined): string | null {
  const requested = segments && segments.length > 0 ? segments : ["index.html"];
  if (requested.some((segment) => segment.includes(".."))) {
    return null;
  }

  return path.join(/* turbopackIgnore: true */ process.cwd(), "mireto", ...requested);
}

function decorateLegacyHtml(html: string): string {
  const withBodyClass = html.replace("<body>", '<body class="trainvic-embed">');
  const injection = [
    `<base href="${LEGACY_BASE_PATH}" />`,
    `<link rel="stylesheet" href="${LEGACY_BASE_PATH}trainvic-embed.css" />`,
    EMBED_THEME_SCRIPT,
  ].join("");

  if (withBodyClass.includes("</head>")) {
    return withBodyClass.replace("</head>", `${injection}</head>`);
  }

  return `${injection}${withBodyClass}`;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path: pathSegments } = await context.params;
  const filePath = getSafeFilePath(pathSegments);

  if (!filePath) {
    return new Response("Ruta no valida.", { status: 400 });
  }

  try {
    const file = await readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    const mimeType = MIME_TYPES[extension] ?? "application/octet-stream";
    const payload =
      extension === ".html" ? decorateLegacyHtml(file.toString("utf8")) : file;

    return new Response(payload, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": extension === ".html" ? "no-store" : "public, max-age=3600",
      },
    });
  } catch {
    return new Response("Archivo no encontrado.", { status: 404 });
  }
}

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const p = path.posix;

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

function writeText(relPath, content) {
  const absPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function relHref(fromDir, targetRel) {
  const rel = p.relative(fromDir || ".", targetRel);
  return rel || ".";
}

function fileHref(fromDir, targetRel) {
  return encodeURI(relHref(fromDir, targetRel));
}

function absoluteGithubPath(relPath) {
  return `/${relPath}`;
}

function itemDirMap() {
  const base = path.join(ROOT, "archives/zotero-liling/items");
  const map = new Map();
  for (const name of fs.readdirSync(base)) {
    const full = path.join(base, name);
    if (!fs.statSync(full).isDirectory()) continue;
    const match = name.match(/^(\d{3})-([A-Z0-9]+)-/);
    if (!match) continue;
    map.set(`${Number(match[1])}:${match[2]}`, `archives/zotero-liling/items/${name}`);
  }
  return map;
}

function layout({ fromDir = ".", title, body, pageClass = "", description = "Liling Collection static archive" }) {
  const css = fileHref(fromDir, "assets/site.css");
  const js = fileHref(fromDir, "assets/site.js");
  const home = fileHref(fromDir, "index.html");
  const zotero = fileHref(fromDir, "archives/zotero-liling/index.html");
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${css}">
</head>
<body class="${escapeHtml(pageClass)}">
  <header class="site-header">
    <a class="brand" href="${home}" aria-label="Liling Collection home">
      <span class="brand-mark" aria-hidden="true">醴</span>
      <span>Liling Collection</span>
    </a>
    <nav class="site-nav" aria-label="Primary">
      <a href="${home}">首页</a>
      <a href="${zotero}">Zotero 醴陵</a>
    </nav>
  </header>
  ${body}
  <footer class="site-footer">
    <span>Static archive generated from local snapshots.</span>
    <a href="${fileHref(fromDir, "README.md")}">Repository README</a>
  </footer>
  <script src="${js}" defer></script>
</body>
</html>
`;
}

function previewFrame({ fromDir, src, title, modifier = "" }) {
  return `<div class="preview-shell ${modifier}">
    <iframe title="${escapeHtml(title)}" src="${fileHref(fromDir, src)}" loading="lazy" sandbox="" referrerpolicy="no-referrer"></iframe>
  </div>`;
}

function primaryLink(label, href) {
  return `<a class="button primary" href="${href}">${escapeHtml(label)}</a>`;
}

function secondaryLink(label, href) {
  return `<a class="button" href="${href}">${escapeHtml(label)}</a>`;
}

const zoteroManifest = readJson("archives/zotero-liling/manifest.json");
const sinaMeta = readJson("archives/sina-finance-2010-02-26-7465450/metadata.json");
const dirs = itemDirMap();

const zoteroItems = zoteroManifest.items.map((item) => {
  const key = `${item.order}:${item.zotero_parent_key}`;
  const dir = dirs.get(key);
  if (!dir) throw new Error(`Missing item directory for ${key}`);
  const snapshot = item.attachment?.archive_file || item.duplicate_of?.archive_file || "";
  const isDuplicate = Boolean(item.duplicate_of);
  return { ...item, dir, snapshot, isDuplicate };
});

function renderRoot() {
  const fromDir = ".";
  const firstZoteroSnapshot = zoteroItems.find((item) => item.snapshot)?.snapshot;
  const body = `<main>
    <section class="masthead">
      <div class="masthead-copy">
        <h1>醴陵网页归档</h1>
        <p>本地 HTML 快照、来源链接、元数据与重复记录索引，都可以直接作为静态网页浏览。</p>
      </div>
      <div class="masthead-stats" aria-label="Archive totals">
        <div><strong>2</strong><span>Archive sets</span></div>
        <div><strong>${zoteroManifest.item_count}</strong><span>Zotero items</span></div>
        <div><strong>${zoteroManifest.unique_file_count}</strong><span>Unique snapshots</span></div>
      </div>
    </section>

    <section class="archive-list" aria-label="Archive sets">
      <article class="archive-card">
        ${previewFrame({ fromDir, src: "archives/sina-finance-2010-02-26-7465450/page.utf8.html", title: sinaMeta.title })}
        <div class="archive-card-body">
          <p class="meta-line">2010-02-26 · 新浪财经 / 《锦绣》</p>
          <h2>${escapeHtml(sinaMeta.title)}</h2>
          <p>原始页面、UTF-8 副本、正文 Markdown 与校验信息。</p>
          <div class="action-row">
            ${primaryLink("打开归档", "archives/sina-finance-2010-02-26-7465450/index.html")}
            ${secondaryLink("查看网页", "archives/sina-finance-2010-02-26-7465450/page.utf8.html")}
          </div>
        </div>
      </article>

      <article class="archive-card">
        ${previewFrame({ fromDir, src: firstZoteroSnapshot, title: "Zotero 醴陵 snapshots" })}
        <div class="archive-card-body">
          <p class="meta-line">${escapeHtml(zoteroManifest.exported_at)} · Zotero collection</p>
          <h2>Zotero 醴陵 Collection</h2>
          <p>${zoteroManifest.item_count} 条记录，${zoteroManifest.unique_file_count} 份唯一本地快照，${zoteroManifest.duplicate_file_count} 个重复项。</p>
          <div class="action-row">
            ${primaryLink("打开 collection", "archives/zotero-liling/index.html")}
            ${secondaryLink("Manifest", "archives/zotero-liling/manifest.json")}
          </div>
        </div>
      </article>
    </section>
  </main>`;
  writeText("index.html", layout({ fromDir, title: "Liling Collection", pageClass: "home-page", body }));
}

function renderSinaPage() {
  const fromDir = "archives/sina-finance-2010-02-26-7465450";
  const body = `<main class="detail-page">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="${fileHref(fromDir, "index.html")}">首页</a>
      <span>/</span>
      <span>${escapeHtml(sinaMeta.title)}</span>
    </nav>
    <section class="detail-head">
      <div>
        <p class="meta-line">${escapeHtml(sinaMeta.published_at)} · ${escapeHtml(sinaMeta.site)} / ${escapeHtml(sinaMeta.media)}</p>
        <h1>${escapeHtml(sinaMeta.title)}</h1>
      </div>
      <div class="action-row">
        ${primaryLink("查看网页", "page.utf8.html")}
        ${secondaryLink("正文", "article.md")}
        ${secondaryLink("Metadata", "metadata.json")}
      </div>
    </section>
    <section class="viewer-grid">
      ${previewFrame({ fromDir, src: "archives/sina-finance-2010-02-26-7465450/page.utf8.html", title: sinaMeta.title, modifier: "large-preview" })}
      <aside class="metadata-panel">
        <h2>Archive Metadata</h2>
        <dl>
          <div><dt>Source URL</dt><dd><a href="${escapeHtml(sinaMeta.source_url)}">${escapeHtml(sinaMeta.source_url)}</a></dd></div>
          <div><dt>Submitted URL</dt><dd><a href="${escapeHtml(sinaMeta.submitted_url)}">${escapeHtml(sinaMeta.submitted_url)}</a></dd></div>
          <div><dt>Retrieved</dt><dd>${escapeHtml(sinaMeta.retrieved_at)}</dd></div>
          <div><dt>Raw SHA-256</dt><dd><code>${escapeHtml(sinaMeta.files["page.raw.html"].sha256)}</code></dd></div>
        </dl>
      </aside>
    </section>
  </main>`;
  writeText("archives/sina-finance-2010-02-26-7465450/index.html", layout({ fromDir, title: `${sinaMeta.title} · Liling Collection`, pageClass: "item-page", body }));
}

function renderZoteroCollection() {
  const fromDir = "archives/zotero-liling";
  const cards = zoteroItems.map((item) => {
    const itemPage = `${item.dir}/index.html`;
    const sourceUrl = item.url || item.attachment?.url || "";
    const status = item.isDuplicate ? "duplicate" : "unique";
    const duplicateText = item.isDuplicate ? `<p class="duplicate-note">Duplicate of ${escapeHtml(item.duplicate_of?.zotero_parent_key || "")}</p>` : "";
    return `<article class="record-card" data-card data-kind="${status}" data-search-text="${escapeHtml([item.title, item.date, sourceUrl, item.zotero_parent_key, item.zotero_attachment_key].join(" ").toLowerCase())}">
      ${previewFrame({ fromDir, src: item.snapshot, title: item.title })}
      <div class="record-body">
        <p class="meta-line">${escapeHtml(item.date || "undated")} · ${escapeHtml(item.zotero_parent_key)}</p>
        <h2><a href="${fileHref(fromDir, itemPage)}">${escapeHtml(item.title)}</a></h2>
        ${duplicateText}
        <div class="action-row">
          ${primaryLink("Viewer", fileHref(fromDir, itemPage))}
          ${secondaryLink("Snapshot", fileHref(fromDir, item.snapshot))}
          ${secondaryLink("Metadata", fileHref(fromDir, `${item.dir}/metadata.json`))}
        </div>
      </div>
    </article>`;
  }).join("\n");

  const body = `<main>
    <section class="collection-head">
      <div>
        <p class="meta-line">Zotero collection · ${escapeHtml(zoteroManifest.exported_at)}</p>
        <h1>醴陵 Collection</h1>
        <p>${zoteroManifest.item_count} 条记录，${zoteroManifest.unique_file_count} 份唯一本地快照，${zoteroManifest.duplicate_file_count} 个重复项。</p>
      </div>
      <div class="collection-actions">
        ${secondaryLink("Manifest JSON", "manifest.json")}
        ${secondaryLink("Manifest CSV", "manifest.csv")}
      </div>
    </section>

    <section class="toolbar" aria-label="Archive filters">
      <label class="search-box">
        <span>Search</span>
        <input type="search" data-search placeholder="Title, URL, Zotero key">
      </label>
      <div class="segmented" role="group" aria-label="Kind filter">
        <button type="button" data-filter="all" aria-pressed="true">All</button>
        <button type="button" data-filter="unique" aria-pressed="false">Unique</button>
        <button type="button" data-filter="duplicate" aria-pressed="false">Duplicates</button>
      </div>
      <output data-result-count>${zoteroManifest.item_count} records</output>
    </section>

    <section class="record-grid" aria-label="Zotero items">
      ${cards}
    </section>
  </main>`;
  writeText("archives/zotero-liling/index.html", layout({ fromDir, title: "Zotero 醴陵 Collection · Liling Collection", pageClass: "collection-page", body }));
}

function renderZoteroItemPages() {
  for (const item of zoteroItems) {
    const fromDir = item.dir;
    const sourceUrl = item.url || item.attachment?.url || "";
    const duplicate = item.duplicate_of;
    const duplicateBlock = duplicate ? `<div class="notice">
      <strong>Duplicate URL</strong>
      <span>This record points to the archived snapshot for ${escapeHtml(duplicate.zotero_parent_key)}.</span>
      <a href="${fileHref(fromDir, duplicate.archive_file)}">Open canonical snapshot</a>
    </div>` : "";
    const body = `<main class="detail-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="${fileHref(fromDir, "index.html")}">首页</a>
        <span>/</span>
        <a href="${fileHref(fromDir, "archives/zotero-liling/index.html")}">Zotero 醴陵</a>
        <span>/</span>
        <span>${escapeHtml(item.zotero_parent_key)}</span>
      </nav>
      <section class="detail-head">
        <div>
          <p class="meta-line">${escapeHtml(item.date || "undated")} · ${escapeHtml(item.zotero_parent_key)} / ${escapeHtml(item.zotero_attachment_key || "")}</p>
          <h1>${escapeHtml(item.title)}</h1>
        </div>
        <div class="action-row">
          ${primaryLink("Open snapshot", fileHref(fromDir, item.snapshot))}
          ${secondaryLink("Metadata", "metadata.json")}
          ${secondaryLink("Source", "source.url")}
        </div>
      </section>
      ${duplicateBlock}
      <section class="viewer-grid">
        ${previewFrame({ fromDir, src: item.snapshot, title: item.title, modifier: "large-preview" })}
        <aside class="metadata-panel">
          <h2>Zotero Metadata</h2>
          <dl>
            <div><dt>URL</dt><dd>${sourceUrl ? `<a href="${escapeHtml(sourceUrl)}">${escapeHtml(sourceUrl)}</a>` : ""}</dd></div>
            <div><dt>Attachment</dt><dd>${escapeHtml(item.attachment?.original_filename || "")}</dd></div>
            <div><dt>SHA-256</dt><dd><code>${escapeHtml(item.attachment?.sha256 || duplicate?.sha256 || "")}</code></dd></div>
            <div><dt>Bytes</dt><dd>${escapeHtml(item.attachment?.bytes || "")}</dd></div>
          </dl>
        </aside>
      </section>
    </main>`;
    writeText(`${item.dir}/index.html`, layout({ fromDir, title: `${item.title} · Liling Collection`, pageClass: "item-page", body }));
  }
}

function renderAssets() {
  writeText(".nojekyll", "");
  writeText("assets/site.js", `(() => {
  const search = document.querySelector("[data-search]");
  const cards = Array.from(document.querySelectorAll("[data-card]"));
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
  const output = document.querySelector("[data-result-count]");
  let activeFilter = "all";

  function applyFilters() {
    const query = (search?.value || "").trim().toLowerCase();
    let visible = 0;
    for (const card of cards) {
      const matchesText = !query || card.dataset.searchText.includes(query);
      const matchesKind = activeFilter === "all" || card.dataset.kind === activeFilter;
      const show = matchesText && matchesKind;
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (output) output.value = visible + (visible === 1 ? " record" : " records");
  }

  search?.addEventListener("input", applyFilters);
  for (const button of filters) {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      for (const other of filters) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      applyFilters();
    });
  }
})();
`);
  writeText("assets/site.css", `:root {
  color-scheme: light;
  --bg: #f7f8f4;
  --paper: #ffffff;
  --ink: #17201c;
  --muted: #69746f;
  --line: #d8ddd3;
  --accent: #9d2f2f;
  --accent-strong: #702020;
  --teal: #1f6b65;
  --gold: #b88631;
  --shadow: 0 18px 45px rgba(23, 32, 28, 0.11);
  --radius: 8px;
}

* {
  box-sizing: border-box;
}

html {
  min-width: 320px;
  background: var(--bg);
  color: var(--ink);
}

body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", sans-serif;
  line-height: 1.5;
}

a {
  color: inherit;
  text-underline-offset: 0.18em;
}

.site-header,
.site-footer,
main {
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
}

.site-header {
  min-height: 72px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  border-bottom: 1px solid var(--line);
}

.brand,
.site-nav,
.action-row,
.segmented,
.collection-actions {
  display: flex;
  align-items: center;
}

.brand {
  gap: 10px;
  text-decoration: none;
  font-weight: 700;
}

.brand-mark {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  color: white;
  background: var(--accent);
  border-radius: var(--radius);
  font-family: "Noto Serif SC", serif;
}

.site-nav {
  gap: 18px;
  color: var(--muted);
  font-size: 14px;
}

.site-nav a {
  text-decoration: none;
}

main {
  padding: 34px 0 48px;
}

.masthead,
.collection-head,
.detail-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 26px;
  align-items: end;
  padding: 34px 0 28px;
}

.masthead-copy h1,
.collection-head h1,
.detail-head h1 {
  margin: 0;
  max-width: 820px;
  font-family: Georgia, "Times New Roman", "Noto Serif SC", serif;
  font-size: 64px;
  line-height: 1.02;
  letter-spacing: 0;
}

.detail-head h1 {
  font-size: 46px;
}

.masthead-copy p,
.collection-head p,
.archive-card-body p {
  max-width: 700px;
  color: var(--muted);
  font-size: 16px;
}

.masthead-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(90px, 1fr));
  gap: 10px;
  min-width: 380px;
}

.masthead-stats div,
.metadata-panel,
.record-card,
.archive-card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}

.masthead-stats div {
  padding: 16px;
}

.masthead-stats strong {
  display: block;
  font-size: 30px;
  line-height: 1;
}

.masthead-stats span,
.meta-line,
dt,
.site-footer {
  color: var(--muted);
  font-size: 13px;
}

.archive-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.archive-card,
.record-card {
  overflow: hidden;
  box-shadow: var(--shadow);
}

.archive-card-body,
.record-body {
  padding: 20px;
}

.archive-card h2,
.record-card h2,
.metadata-panel h2 {
  margin: 7px 0 10px;
  font-size: 22px;
  line-height: 1.2;
  letter-spacing: 0;
}

.record-card h2 {
  font-size: 18px;
}

.record-card h2 a {
  text-decoration: none;
}

.preview-shell {
  height: 230px;
  overflow: hidden;
  background: #e9ece4;
  border-bottom: 1px solid var(--line);
}

.preview-shell iframe {
  width: 1440px;
  height: 1040px;
  border: 0;
  transform: scale(0.26);
  transform-origin: top left;
  pointer-events: none;
  background: white;
}

.large-preview {
  height: min(72vh, 760px);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.large-preview iframe {
  width: 100%;
  height: 100%;
  transform: none;
  pointer-events: auto;
}

.action-row {
  gap: 10px;
  flex-wrap: wrap;
}

.button,
.segmented button {
  min-height: 38px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 9px 13px;
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: 14px;
  text-decoration: none;
  cursor: pointer;
}

.button.primary,
.segmented button[aria-pressed="true"] {
  border-color: var(--accent);
  background: var(--accent);
  color: white;
}

.button:hover,
.segmented button:hover,
.record-card h2 a:hover,
.site-nav a:hover {
  color: var(--accent-strong);
}

.button.primary:hover {
  color: white;
  background: var(--accent-strong);
}

.toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) auto auto;
  gap: 14px;
  align-items: end;
  padding: 18px 0 24px;
  border-top: 1px solid var(--line);
}

.search-box {
  display: grid;
  gap: 6px;
  color: var(--muted);
  font-size: 13px;
}

.search-box input {
  width: 100%;
  min-height: 42px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 10px 12px;
  color: var(--ink);
  background: var(--paper);
  font: inherit;
}

.segmented {
  gap: 6px;
}

.record-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.record-card[hidden] {
  display: none;
}

.duplicate-note,
.notice {
  color: var(--accent-strong);
}

.duplicate-note {
  margin: 0 0 14px;
  font-size: 13px;
}

.crumbs {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--muted);
  font-size: 14px;
  margin-bottom: 8px;
}

.viewer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 18px;
  align-items: start;
}

.metadata-panel {
  padding: 18px;
  overflow-wrap: anywhere;
}

.metadata-panel dl {
  display: grid;
  gap: 14px;
  margin: 0;
}

.metadata-panel dt {
  text-transform: uppercase;
}

.metadata-panel dd {
  margin: 2px 0 0;
}

code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
}

.notice {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  margin: 0 0 18px;
  padding: 12px 14px;
  border: 1px solid rgba(157, 47, 47, 0.28);
  background: rgba(157, 47, 47, 0.07);
  border-radius: var(--radius);
}

.site-footer {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 28px 0 36px;
  border-top: 1px solid var(--line);
}

@media (max-width: 900px) {
  .masthead,
  .collection-head,
  .detail-head,
  .viewer-grid,
  .toolbar {
    grid-template-columns: 1fr;
  }

  .masthead-stats,
  .archive-list,
  .record-grid {
    grid-template-columns: 1fr;
    min-width: 0;
  }

  .site-header,
  .site-footer {
    align-items: flex-start;
    flex-direction: column;
    justify-content: flex-start;
    padding: 18px 0;
  }

  .preview-shell {
    height: 190px;
  }

  .preview-shell iframe {
    transform: scale(0.22);
  }

  .large-preview {
    height: 68vh;
  }

  .masthead-copy h1,
  .collection-head h1 {
    font-size: 42px;
  }

  .detail-head h1 {
    font-size: 34px;
  }
}
`);
}

renderAssets();
renderRoot();
renderSinaPage();
renderZoteroCollection();
renderZoteroItemPages();

console.log("Static site generated.");

import type { ReplayData } from "./types.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function serializeData(data: ReplayData): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function renderReplayHtml(data: ReplayData): string {
  const safeTitle = escapeHtml(data.title);
  const safeSubtitle = escapeHtml(data.subtitle);
  const jsonPayload = serializeData(data);
  const sourceLink = data.sourceUrl
    ? `<a class="source-link" href="${escapeHtml(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">View on GitHub</a>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle}</title>
<style>
  :root {
    --bg: #0d1117;
    --surface: #161b22;
    --surface-2: #1f2630;
    --border: #30363d;
    --text: #e6edf3;
    --muted: #8b949e;
    --accent: #58a6ff;
    --add-bg: rgba(46, 160, 67, 0.16);
    --add-fg: #3fb950;
    --del-bg: rgba(248, 81, 73, 0.16);
    --del-fg: #ff7b72;
    --hunk-bg: rgba(56, 139, 253, 0.12);
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: var(--bg); color: var(--text); font-family: var(--sans); height: 100%; }
  body { display: flex; flex-direction: column; min-height: 100vh; }
  header {
    padding: 14px 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }
  header h1 { margin: 0; font-size: 16px; font-weight: 600; }
  .subtitle { color: var(--muted); font-size: 13px; margin-top: 2px; font-family: var(--mono); }
  .source-link {
    color: var(--accent);
    text-decoration: none;
    font-size: 13px;
    border: 1px solid var(--border);
    padding: 5px 10px;
    border-radius: 6px;
    background: var(--bg);
  }
  .source-link:hover { border-color: var(--accent); }
  .controls {
    padding: 10px 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  button {
    background: var(--surface-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 13px;
    cursor: pointer;
    font-family: var(--sans);
  }
  button:hover:not(:disabled) { border-color: var(--accent); }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  button.primary { background: #238636; border-color: #2ea043; }
  button.primary:hover:not(:disabled) { background: #2ea043; }
  .scrubber { flex: 1; min-width: 160px; accent-color: var(--accent); }
  .counter { font-family: var(--mono); font-size: 12px; color: var(--muted); min-width: 62px; text-align: right; }
  main { flex: 1; display: grid; grid-template-columns: 280px 1fr; min-height: 0; }
  @media (max-width: 820px) { main { grid-template-columns: 1fr; } aside { border-right: none; border-bottom: 1px solid var(--border); max-height: 220px; } }
  aside {
    background: var(--surface);
    border-right: 1px solid var(--border);
    overflow-y: auto;
    padding: 12px;
  }
  .section-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); margin: 0 0 8px 4px; }
  .file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    text-align: left;
    background: transparent;
    border: 1px solid transparent;
    padding: 6px 8px;
    border-radius: 6px;
    font-family: var(--mono);
    font-size: 12px;
    margin-bottom: 2px;
  }
  .file-item.active { background: var(--surface-2); border-color: var(--border); }
  .file-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
  .stat-add { color: var(--add-fg); }
  .stat-del { color: var(--del-fg); }
  .diff-pane { overflow: auto; padding: 18px 22px; }
  .commit-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 14px 16px;
    margin-bottom: 16px;
  }
  .commit-subject { font-size: 15px; font-weight: 600; margin: 0 0 6px 0; }
  .commit-meta { font-family: var(--mono); font-size: 12px; color: var(--muted); display: flex; gap: 12px; flex-wrap: wrap; }
  .commit-body { margin: 10px 0 0 0; font-size: 13px; color: var(--text); white-space: pre-wrap; line-height: 1.5; }
  .diff-box {
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow: hidden;
    background: var(--bg);
  }
  .diff-header {
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    padding: 8px 12px;
    font-family: var(--mono);
    font-size: 12px;
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  table.diff { width: 100%; border-collapse: collapse; font-family: var(--mono); font-size: 12.5px; }
  table.diff td { padding: 1px 10px; vertical-align: top; white-space: pre; }
  td.ln { width: 46px; text-align: right; color: var(--muted); user-select: none; border-right: 1px solid #21262d; }
  tr.hunk td { background: var(--hunk-bg); color: var(--accent); padding: 4px 10px; }
  tr.add td { background: var(--add-bg); }
  tr.del td { background: var(--del-bg); }
  td.sign { width: 18px; user-select: none; }
  tr.add td.sign { color: var(--add-fg); }
  tr.del td.sign { color: var(--del-fg); }
  .empty { color: var(--muted); font-size: 13px; padding: 18px 12px; }
  footer {
    padding: 8px 20px;
    background: var(--surface);
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 12px;
    font-family: var(--mono);
  }
</style>
</head>
<body>
<header>
  <div>
    <h1>${safeTitle}</h1>
    <div class="subtitle">${safeSubtitle}</div>
  </div>
  ${sourceLink}
</header>
<div class="controls">
  <button id="prevBtn" type="button">Prev</button>
  <button id="playBtn" class="primary" type="button">Play</button>
  <button id="nextBtn" type="button">Next</button>
  <input id="scrubber" class="scrubber" type="range" min="0" max="0" value="0" aria-label="Commit timeline">
  <span id="counter" class="counter">0 / 0</span>
</div>
<main>
  <aside>
    <div class="section-label">Changed files</div>
    <div id="fileList"></div>
  </aside>
  <section class="diff-pane">
    <div id="commitCard" class="commit-card"></div>
    <div id="diffContainer"></div>
  </section>
</main>
<footer>Shortcuts: Space play/pause &middot; Left/Right switch commit &middot; j/k switch file</footer>
<script id="replay-data" type="application/json">${jsonPayload}</script>
<script>
(() => {
  const data = JSON.parse(document.getElementById("replay-data").textContent);
  const commits = data.commits || [];
  let commitIndex = 0;
  let fileIndex = 0;
  let timer = null;

  const prevBtn = document.getElementById("prevBtn");
  const playBtn = document.getElementById("playBtn");
  const nextBtn = document.getElementById("nextBtn");
  const scrubber = document.getElementById("scrubber");
  const counter = document.getElementById("counter");
  const fileList = document.getElementById("fileList");
  const commitCard = document.getElementById("commitCard");
  const diffContainer = document.getElementById("diffContainer");

  scrubber.max = String(Math.max(0, commits.length - 1));

  function stopPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
      playBtn.textContent = "Play";
    }
  }

  function startPlay() {
    if (commits.length <= 1) return;
    if (commitIndex >= commits.length - 1) commitIndex = 0;
    playBtn.textContent = "Pause";
    render();
    timer = setInterval(() => {
      if (commitIndex >= commits.length - 1) {
        stopPlay();
        return;
      }
      commitIndex++;
      fileIndex = 0;
      render();
    }, 1800);
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function render() {
    if (commits.length === 0) {
      commitCard.replaceChildren(makeEl("div", "empty", "No commits to replay."));
      diffContainer.replaceChildren();
      fileList.replaceChildren();
      counter.textContent = "0 / 0";
      return;
    }

    const commit = commits[commitIndex];
    scrubber.value = String(commitIndex);
    counter.textContent = (commitIndex + 1) + " / " + commits.length;
    prevBtn.disabled = commitIndex === 0;
    nextBtn.disabled = commitIndex >= commits.length - 1;

    commitCard.replaceChildren();
    commitCard.appendChild(makeEl("h2", "commit-subject", commit.subject));
    const meta = makeEl("div", "commit-meta");
    meta.appendChild(makeEl("span", "", commit.shortSha));
    meta.appendChild(makeEl("span", "", commit.author));
    if (commit.date) meta.appendChild(makeEl("span", "", commit.date.slice(0, 10)));
    meta.appendChild(makeEl("span", "stat-add", "+" + commit.additions));
    meta.appendChild(makeEl("span", "stat-del", "-" + commit.deletions));
    commitCard.appendChild(meta);
    if (commit.body) {
      commitCard.appendChild(makeEl("p", "commit-body", commit.body));
    }

    fileList.replaceChildren();
    const files = commit.files || [];
    if (fileIndex >= files.length) fileIndex = 0;

    files.forEach((file, idx) => {
      const btn = makeEl("button", "file-item" + (idx === fileIndex ? " active" : ""));
      btn.type = "button";
      btn.appendChild(makeEl("span", "file-name", file.path));
      const stats = makeEl("span");
      stats.appendChild(makeEl("span", "stat-add", "+" + file.additions));
      stats.appendChild(document.createTextNode(" "));
      stats.appendChild(makeEl("span", "stat-del", "-" + file.deletions));
      btn.appendChild(stats);
      btn.addEventListener("click", () => {
        fileIndex = idx;
        render();
      });
      fileList.appendChild(btn);
    });

    diffContainer.replaceChildren();
    if (files.length === 0) {
      diffContainer.appendChild(makeEl("div", "diff-box empty", "No file changes in this commit."));
      return;
    }

    const active = files[fileIndex];
    const box = makeEl("div", "diff-box");
    const header = makeEl("div", "diff-header");
    const label = active.oldPath ? active.oldPath + " -> " + active.path : active.path;
    header.appendChild(makeEl("span", "", label + " (" + active.status + ")"));
    const hstats = makeEl("span");
    hstats.appendChild(makeEl("span", "stat-add", "+" + active.additions));
    hstats.appendChild(document.createTextNode(" "));
    hstats.appendChild(makeEl("span", "stat-del", "-" + active.deletions));
    header.appendChild(hstats);
    box.appendChild(header);

    if (active.binary || !active.hunks || active.hunks.length === 0) {
      box.appendChild(makeEl("div", "empty", active.binary ? "Binary file or patch unavailable." : "No textual diff lines."));
      diffContainer.appendChild(box);
      return;
    }

    const table = makeEl("table", "diff");
    const tbody = makeEl("tbody");
    active.hunks.forEach((hunk) => {
      const htr = makeEl("tr", "hunk");
      const htd = makeEl("td", "", hunk.header);
      htd.colSpan = 4;
      htr.appendChild(htd);
      tbody.appendChild(htr);

      hunk.lines.forEach((line) => {
        const tr = makeEl("tr", line.type === "add" ? "add" : line.type === "del" ? "del" : "");
        tr.appendChild(makeEl("td", "ln", line.oldLine !== null ? String(line.oldLine) : ""));
        tr.appendChild(makeEl("td", "ln", line.newLine !== null ? String(line.newLine) : ""));
        tr.appendChild(makeEl("td", "sign", line.type === "add" ? "+" : line.type === "del" ? "-" : " "));
        tr.appendChild(makeEl("td", "", line.content));
        tbody.appendChild(tr);
      });
    });
    table.appendChild(tbody);
    box.appendChild(table);
    diffContainer.appendChild(box);
  }

  prevBtn.addEventListener("click", () => { stopPlay(); if (commitIndex > 0) { commitIndex--; fileIndex = 0; render(); } });
  nextBtn.addEventListener("click", () => { stopPlay(); if (commitIndex < commits.length - 1) { commitIndex++; fileIndex = 0; render(); } });
  playBtn.addEventListener("click", () => { if (timer) stopPlay(); else startPlay(); });
  scrubber.addEventListener("input", () => { stopPlay(); commitIndex = Number(scrubber.value); fileIndex = 0; render(); });

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.code === "Space") { e.preventDefault(); if (timer) stopPlay(); else startPlay(); }
    else if (e.key === "ArrowRight") { stopPlay(); if (commitIndex < commits.length - 1) { commitIndex++; fileIndex = 0; render(); } }
    else if (e.key === "ArrowLeft") { stopPlay(); if (commitIndex > 0) { commitIndex--; fileIndex = 0; render(); } }
    else if (e.key === "j") { const len = (commits[commitIndex]?.files || []).length; if (fileIndex < len - 1) { fileIndex++; render(); } }
    else if (e.key === "k") { if (fileIndex > 0) { fileIndex--; render(); } }
  });

  render();
})();
</script>
</body>
</html>
`;
}

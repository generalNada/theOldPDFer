const HOLDER_DIR = "theOldPDFholder";
const MANIFEST_PATHS = [
  `${HOLDER_DIR}/manifest.json`,
  `/${HOLDER_DIR}/manifest.json`,
];
const HOLDER_PATHS = [`${HOLDER_DIR}/`, `/${HOLDER_DIR}/`];

const CATEGORY_LABELS = {
  FOOD: "Food Stuff",
  RCPT: "Receipts",
  ARTI: "Articles",
  HLTH: "Health",
  STORY: "Stories",
  POEMS: "Poetry",
  MISC: "Misc",
};

const CATEGORY_ORDER = [
  "Articles",
  "Food Stuff",
  "Health",
  "Misc",
  "Poetry",
  "Receipts",
  "Stories",
  "Uncategorized",
];

const state = {
  library: [],
  currentDoc: null,
  openCategory: "",
};

const els = {
  categoryRail: document.getElementById("categoryRail"),
  title: document.getElementById("title"),
  subtitle: document.getElementById("subtitle"),
  documentSelect: document.getElementById("documentSelect"),
  refreshBtn: document.getElementById("refreshBtn"),
  homeBtn: document.getElementById("homeBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  openTabBtn: document.getElementById("openTabBtn"),
  docs: document.getElementById("docs"),
  viewer: document.getElementById("viewer"),
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function humanizeTitle(raw) {
  const dates = [];
  let protectedText = String(raw).replace(
    /(?<!\d)\d{1,2}-\d{1,2}-\d{2,4}(?!\d)/g,
    (match) => {
      dates.push(match);
      return `@@${dates.length - 1}@@`;
    },
  );

  let spaced = protectedText
    .replace(/[_]+/g, " ")
    .replace(/(?<!\d)-(?!\d)/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  dates.forEach((date, i) => {
    spaced = spaced.replace(new RegExp(`@@${i}@@(?=[A-Za-z])`), `${date} `);
    spaced = spaced.replace(`@@${i}@@`, date);
  });

  spaced = spaced
    .replace(/(\d{1,2}-\d{1,2}-\d{2,4})([A-Za-z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join(" ");

  if (spaced.length > 72) {
    const cut = spaced.slice(0, 72).replace(/\s+\S*$/, "");
    return `${cut}…`;
  }
  return spaced;
}

function parseFilenameMeta(filename) {
  const stem = filename.replace(/\.pdf$/i, "");
  const match = stem.match(/^(?<title>.+)_(?<tag>[A-Za-z]{3,8})$/);
  if (match?.groups) {
    const tag = match.groups.tag.toUpperCase();
    const title = humanizeTitle(match.groups.title);
    const group = CATEGORY_LABELS[tag] || "Uncategorized";
    return {
      title,
      group,
      tag: CATEGORY_LABELS[tag] ? tag : null,
    };
  }
  return {
    title: humanizeTitle(stem),
    group: "Uncategorized",
    tag: null,
  };
}

function pdfDocFromFilename(filename) {
  const meta = parseFilenameMeta(filename);
  return {
    id: `pdf-${slugify(filename.replace(/\.pdf$/i, ""))}`,
    title: meta.title,
    group: meta.group,
    tag: meta.tag,
    source: `${HOLDER_DIR}/${encodeURIComponent(filename)}`,
    filename,
  };
}

function groupSortKey(group) {
  const idx = CATEGORY_ORDER.indexOf(group);
  return idx === -1 ? CATEGORY_ORDER.length : idx;
}

function sortLibrary(names) {
  return [...names]
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map(pdfDocFromFilename)
    .sort((a, b) => {
      const groupDiff = groupSortKey(a.group) - groupSortKey(b.group);
      if (groupDiff !== 0) return groupDiff;
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    });
}

async function discoverFromManifest() {
  for (const path of MANIFEST_PATHS) {
    try {
      const res = await fetch(`${path}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) continue;
      const data = await res.json();
      const pdfs = Array.isArray(data?.pdfs)
        ? data.pdfs
        : Array.isArray(data)
          ? data
          : [];
      const names = pdfs
        .map((item) => (typeof item === "string" ? item : item?.filename))
        .filter((name) => typeof name === "string" && /\.pdf$/i.test(name));
      if (names.length) return sortLibrary(names);
    } catch {
      // try next path
    }
  }
  return null;
}

async function discoverFromDirectoryListing() {
  const names = new Set();

  for (const base of HOLDER_PATHS) {
    try {
      const res = await fetch(`${base}?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) continue;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");

      for (const link of doc.querySelectorAll("a[href]")) {
        const href = link.getAttribute("href") || "";
        if (!/\.pdf$/i.test(href)) continue;
        const raw = href.split("/").pop() || href;
        try {
          names.add(decodeURIComponent(raw));
        } catch {
          names.add(raw);
        }
      }

      if (!names.size) {
        for (const match of html.matchAll(/href=["']([^"']+\.pdf)["']/gi)) {
          const raw = match[1].split("/").pop();
          try {
            names.add(decodeURIComponent(raw));
          } catch {
            names.add(raw);
          }
        }
      }

      if (names.size) break;
    } catch {
      // try next path
    }
  }

  return sortLibrary(names);
}

async function discoverPdfDocuments() {
  // Prefer live folder listing so deletes disappear. Manifest backs GitHub Pages.
  const fromListing = await discoverFromDirectoryListing();
  if (fromListing.length) return fromListing;
  const fromManifest = await discoverFromManifest();
  return fromManifest || [];
}

function groupedLibrary() {
  const groups = new Map();
  for (const doc of state.library) {
    const group = doc.group || "Uncategorized";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(doc);
  }
  return [...groups.entries()].sort(
    (a, b) => groupSortKey(a[0]) - groupSortKey(b[0]),
  );
}

function renderLibraryOptions() {
  const previous = els.documentSelect.value;
  const groups = groupedLibrary();
  const chunks = [`<option value="">Choose From List</option>`];
  for (const [group, docs] of groups) {
    chunks.push(`<optgroup label="${escapeHtml(group)}">`);
    for (const doc of docs) {
      chunks.push(
        `<option value="${escapeHtml(doc.id)}">${escapeHtml(doc.title)}</option>`,
      );
    }
    chunks.push("</optgroup>");
  }
  els.documentSelect.innerHTML = chunks.join("");
  if (previous && state.library.some((doc) => doc.id === previous)) {
    els.documentSelect.value = previous;
  }
}

function clearCategoryRail() {
  if (!els.categoryRail) return;
  els.categoryRail.hidden = true;
  els.categoryRail.innerHTML = "";
}

function syncChrome() {
  const hasSelection = Boolean(state.currentDoc);
  document.body.dataset.hasSelection = hasSelection ? "true" : "false";
  document.body.dataset.renderer = hasSelection ? "pdf" : "landing";

  if (!hasSelection) {
    if (els.downloadBtn) {
      els.downloadBtn.hidden = true;
      els.downloadBtn.disabled = false;
      els.downloadBtn.textContent = "Download";
    }
    if (els.openTabBtn) {
      els.openTabBtn.hidden = true;
      els.openTabBtn.removeAttribute("href");
    }
    return;
  }

  clearCategoryRail();
  if (els.downloadBtn) els.downloadBtn.hidden = false;
  if (els.openTabBtn) {
    els.openTabBtn.hidden = false;
    els.openTabBtn.href = state.currentDoc.source;
  }
}

async function downloadCurrentPdf() {
  const doc = state.currentDoc;
  if (!doc || !els.downloadBtn) return;

  const filename = doc.filename || `${doc.id}.pdf`;
  els.downloadBtn.disabled = true;
  els.downloadBtn.textContent = "Preparing…";

  try {
    const res = await fetch(doc.source, { cache: "no-store" });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  } catch (err) {
    window.location.assign(doc.source);
    throw err;
  } finally {
    els.downloadBtn.disabled = false;
    els.downloadBtn.textContent = "Download";
  }
}

function renderLanding() {
  const count = state.library.length;
  els.title.textContent = "Your Friendly PDF Reader";
  els.subtitle.textContent =
    count > 0
      ? `${count} PDF${count === 1 ? "" : "s"} ready in theOldPDFholder. Choose a category when you are ready.`
      : "Drop PDFs into theOldPDFholder, then refresh the list.";
  els.viewer.innerHTML = "";

  const groups = groupedLibrary();
  if (!groups.length) {
    clearCategoryRail();
    els.docs.innerHTML = `<p class="empty">No documents found yet.</p>`;
    return;
  }

  if (state.openCategory && !groups.some(([name]) => name === state.openCategory)) {
    state.openCategory = "";
  }

  const tabs = groups
    .map(([group, docs]) => {
      const active = state.openCategory === group;
      return `
        <button
          type="button"
          class="category-tab${active ? " is-active" : ""}"
          data-category-toggle="${escapeHtml(group)}"
          aria-pressed="${active ? "true" : "false"}"
        >
          ${escapeHtml(group)}
          <span class="category-tab-count">${docs.length}</span>
        </button>`;
    })
    .join("");

  if (els.categoryRail) {
    els.categoryRail.hidden = false;
    els.categoryRail.innerHTML = `
      <div class="category-tabs" role="tablist" aria-label="Document categories">${tabs}</div>
    `;
  }

  if (!state.openCategory) {
    els.docs.innerHTML = "";
    return;
  }

  const activeDocs = groups.find(([name]) => name === state.openCategory)?.[1] || [];
  const docs = activeDocs
    .map(
      (doc) => `
      <button type="button" class="category-doc" data-doc-id="${escapeHtml(doc.id)}">
        ${escapeHtml(doc.title)}
      </button>`,
    )
    .join("");

  els.docs.innerHTML = `
    <div class="category-docs-panel" role="tabpanel">
      ${docs || `<p class="empty">No documents in this category.</p>`}
    </div>
  `;
}

function renderPdf() {
  const doc = state.currentDoc;
  els.title.textContent = doc.title;
  els.subtitle.textContent = "";
  els.docs.innerHTML = "";
  els.viewer.innerHTML = `
    <section class="pdf-shell">
      <object
        class="pdf-frame"
        data="${escapeHtml(doc.source)}"
        type="application/pdf"
        title="${escapeHtml(doc.title)}"
      >
        <iframe
          class="pdf-frame"
          src="${escapeHtml(doc.source)}"
          title="${escapeHtml(doc.title)}"
        ></iframe>
      </object>
    </section>
  `;
}

function render() {
  syncChrome();
  if (!state.currentDoc) {
    renderLanding();
    return;
  }
  renderPdf();
}

async function refreshLibrary() {
  state.library = await discoverPdfDocuments();
  renderLibraryOptions();
  if (state.currentDoc) {
    const stillThere = state.library.find(
      (doc) => doc.id === state.currentDoc.id,
    );
    if (!stillThere) {
      state.currentDoc = null;
      state.openCategory = "";
      els.documentSelect.value = "";
    } else {
      state.currentDoc = stillThere;
      els.documentSelect.value = stillThere.id;
    }
  }
  render();
}

async function selectDocument(id) {
  if (!id) {
    state.currentDoc = null;
    state.openCategory = "";
    els.documentSelect.value = "";
    await refreshLibrary();
    return;
  }

  const doc = state.library.find((item) => item.id === id);
  if (!doc) return;

  state.currentDoc = doc;
  state.openCategory = "";
  els.documentSelect.value = id;
  els.viewer.innerHTML = `<p class="empty">Loading PDF…</p>`;
  render();
}

function handleChooserClick(event) {
  const toggle = event.target.closest("[data-category-toggle]");
  if (toggle) {
    const group = toggle.getAttribute("data-category-toggle") || "";
    state.openCategory = state.openCategory === group ? "" : group;
    renderLanding();
    return;
  }

  const pick = event.target.closest("[data-doc-id]");
  if (pick) {
    selectDocument(pick.getAttribute("data-doc-id") || "").catch((err) => {
      els.docs.innerHTML = `<p class="empty">Failed to open document: ${escapeHtml(err.message)}</p>`;
    });
  }
}

function wireControls() {
  els.documentSelect.addEventListener("change", () => {
    selectDocument(els.documentSelect.value).catch((err) => {
      els.viewer.innerHTML = `<p class="empty">Failed to open document: ${escapeHtml(err.message)}</p>`;
    });
  });

  els.refreshBtn?.addEventListener("click", () => {
    refreshLibrary().catch((err) => {
      els.subtitle.textContent = `Could not refresh list: ${err.message}`;
    });
  });

  els.homeBtn?.addEventListener("click", () => {
    selectDocument("").catch(() => {});
  });

  els.downloadBtn?.addEventListener("click", () => {
    downloadCurrentPdf().catch(() => {});
  });

  els.categoryRail?.addEventListener("click", handleChooserClick);
  els.docs?.addEventListener("click", handleChooserClick);
}

async function boot() {
  wireControls();
  await refreshLibrary();
  setInterval(() => {
    if (state.currentDoc) return;
    refreshLibrary().catch(() => {});
  }, 4000);
}

boot().catch((err) => {
  els.docs.innerHTML = `<p class="empty">Failed to start reader: ${escapeHtml(err.message)}</p>`;
});

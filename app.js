"use strict";

const $ = (id) => document.getElementById(id);

const BANKS = {
  SBIN: "State Bank of India",
  HDFC: "HDFC Bank",
  UBIN: "Union Bank of India",
  BARB: "Bank of Baroda",
  ICIC: "ICICI Bank",
  UTIB: "Axis Bank",
  CBIN: "Central Bank of India",
  BKID: "Bank of India",
  CNRB: "Canara Bank",
  PUNB: "Punjab National Bank",
  IDIB: "Indian Bank",
  AIRP: "Airtel Payments Bank",
  KKBK: "Kotak Mahindra Bank",
  KVBL: "Karur Vysya Bank",
  UCBA: "UCO Bank",
  INDB: "IndusInd Bank",
  YESB: "Yes Bank",
  IOBA: "Indian Overseas Bank",
  MAHB: "Bank of Maharashtra",
  FDRL: "Federal Bank",
  IPOS: "India Post Payments Bank",
  PSIB: "Punjab & Sind Bank",
  IBKL: "IDBI Bank",
  BDBL: "Bandhan Bank",
  IDFB: "IDFC FIRST Bank",
  KARB: "Karnataka Bank",
  JAKA: "Jammu & Kashmir Bank",
  SIBL: "South Indian Bank",
  RATN: "RBL Bank",
  AUBL: "AU Small Finance Bank",
  ESFB: "Equitas Small Finance Bank",
  FINO: "Fino Payments Bank",
  JIOP: "Jio Payments Bank",
  NSPB: "NSDL Payments Bank"
};

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/* ---------- Theme ---------- */
(function initTheme() {
  const root = document.documentElement;
  const saved = localStorage.getItem("aq_theme");
  if (saved === "dark" || saved === "light") {
    root.setAttribute("data-theme", saved);
  }
  const syncIcons = () => {
    const isDark =
      root.getAttribute("data-theme") === "dark" ||
      (!root.getAttribute("data-theme") &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    $("iconSun").hidden = isDark;
    $("iconMoon").hidden = !isDark;
  };
  syncIcons();
  $("themeToggle").onclick = () => {
    const isDark =
      root.getAttribute("data-theme") === "dark" ||
      (!root.getAttribute("data-theme") &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    const next = isDark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("aq_theme", next);
    syncIcons();
  };
})();

/* ---------- Core Helpers ---------- */
function clean(accRaw, ifRaw) {
  const notes = [];
  const acc = String(accRaw ?? "").replace(/[\s'"\-]/g, "");
  let ifsc = String(ifRaw ?? "").trim();
  const f = ifsc.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (f !== ifsc && ifsc) notes.push("Removed extra characters from IFSC");
  ifsc = f;
  if (ifsc.length === 11 && ifsc[4] === "O") {
    ifsc = ifsc.slice(0, 4) + "0" + ifsc.slice(5);
    notes.push("Treated letter O in 5th position as 0 (zero)");
  }
  let err = "";
  if (!acc) err = "Account number is missing";
  else if (!/^\d{9,18}$/.test(acc)) err = "Account number looks wrong (must be 9-18 digits)";
  else if (!ifsc) err = "IFSC code is missing";
  else if (!IFSC_RE.test(ifsc)) err = "IFSC format is invalid (11 chars, 5th must be 0)";
  return { acc, ifsc, notes, err };
}

function qrCanvas(text, scale = 8, margin = 4) {
  if (typeof qrcode === "undefined") {
    throw new Error("QR library failed to load. Please check your internet connection or disable ad-blockers for cdnjs.cloudflare.com.");
  }
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const s = (n + margin * 2) * scale;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = "#000";
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < n; k++) {
      if (q.isDark(r, k)) {
        ctx.fillRect((k + margin) * scale, (r + margin) * scale, scale, scale);
      }
    }
  }
  return c;
}

const upiUri = (acc, ifsc, pn = "Account Verify") => {
  const safePn = encodeURIComponent((pn || "Account Verify").trim() || "Account Verify");
  return `upi://pay?pa=${acc}@${ifsc}.ifsc.npci&pn=${safePn}&cu=INR`;
};

function saveFile(filename, data) {
  const blob =
    data instanceof Blob
      ? data
      : new Blob([data], {
          type: filename.endsWith(".png")
            ? "image/png"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function setStatus(el, text, type = "info") {
  if (!text) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.className = `status-box ${type}`;
  el.textContent = text;
}

const norm = (v) =>
  v == null
    ? ""
    : typeof v === "number" && Number.isInteger(v)
    ? String(v)
    : String(v).trim();

function bindDropzone(zone, input, onFile) {
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("dragover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  });
  input.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  });
}

/* ---------- Tabs ---------- */
function switchTab(n) {
  [1, 2, 3].forEach((k) => {
    $("p" + k).hidden = k !== n;
    const btn = $("t" + k);
    btn.classList.toggle("on", k === n);
    btn.setAttribute("aria-selected", k === n ? "true" : "false");
  });
}
$("t1").onclick = () => switchTab(1);
$("t2").onclick = () => switchTab(2);
$("t3").onclick = () => switchTab(3);

/* ---------- Tab 1: Single Account ---------- */
let single = null;

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem("aq_history") || "[]");
  } catch {
    return [];
  }
}

function renderHistory() {
  const list = loadHistory();
  const wrap = $("historyWrap");
  const container = $("historyList");
  container.textContent = "";
  if (!list.length) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  list.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "history-chip";
    btn.textContent = `${item.acc.slice(-4)} · ${item.ifsc}`;
    btn.title = `${item.acc} / ${item.ifsc}`;
    btn.onclick = () => {
      $("a").value = item.acc;
      $("i").value = item.ifsc;
      updateSingle();
    };
    container.appendChild(btn);
  });
}

function pushHistory(acc, ifsc) {
  const list = loadHistory().filter((x) => !(x.acc === acc && x.ifsc === ifsc));
  list.unshift({ acc, ifsc });
  localStorage.setItem("aq_history", JSON.stringify(list.slice(0, 6)));
  renderHistory();
}

$("clearHistoryBtn").onclick = () => {
  localStorage.removeItem("aq_history");
  renderHistory();
};

function updateSingle() {
  const accVal = $("a").value;
  const ifscVal = $("i").value;
  const r = clean(accVal, ifscVal);
  const m1 = $("m1");

  $("qb").hidden = true;
  $("qrEmpty").hidden = false;
  $("dq").disabled = true;
  $("copyImgBtn").disabled = true;
  $("lookupIfscBtn").hidden = true;
  $("ifscBranchBox").hidden = true;
  single = null;

  if (!accVal && !ifscVal) {
    setStatus(m1, "");
    return;
  }
  if (r.err) {
    setStatus(m1, r.err, "er");
    return;
  }

  const bankName = BANKS[r.ifsc.slice(0, 4)] || "Detected Bank";
  setStatus(
    m1,
    `${bankName} · ${r.notes.length ? r.notes.join("; ") : "QR ready to scan"}`,
    r.notes.length ? "wn" : "ok"
  );
  $("lookupIfscBtn").hidden = false;

  const uri = upiUri(r.acc, r.ifsc);
  const canvas = qrCanvas(uri, 10, 4);
  const cv = $("cv");
  cv.width = canvas.width;
  cv.height = canvas.height;
  cv.getContext("2d").drawImage(canvas, 0, 0);

  $("qrBankBadge").textContent = bankName;
  $("qrEmpty").hidden = true;
  $("qb").hidden = false;
  $("dq").disabled = false;
  $("copyImgBtn").disabled = false;
  single = { r, canvas, uri };
}

$("a").oninput = $("i").oninput = updateSingle;

$("sampleSingleBtn").onclick = () => {
  $("a").value = "203456789012";
  $("i").value = "SBIN0001234";
  updateSingle();
};

$("lookupIfscBtn").onclick = async () => {
  if (!single) return;
  const btn = $("lookupIfscBtn");
  const box = $("ifscBranchBox");
  btn.textContent = "Looking up...";
  btn.disabled = true;
  try {
    const res = await fetch(`https://ifsc.razorpay.com/${single.r.ifsc}`);
    if (!res.ok) throw new Error("IFSC not found in directory");
    const d = await res.json();
    box.innerHTML = `<strong>${d.BANK}</strong> — ${d.BRANCH}<br><span style="color:var(--fg-muted)">${d.CITY}, ${d.STATE} · ${d.ADDRESS || ""}</span>`;
    box.hidden = false;
    $("qrBankBadge").textContent = d.BANK;
  } catch (err) {
    box.textContent = err.message || "Could not fetch IFSC details";
    box.hidden = false;
  } finally {
    btn.textContent = "Lookup Branch Details";
    btn.disabled = false;
  }
};

$("dq").onclick = () => {
  if (!single) return;
  pushHistory(single.r.acc, single.r.ifsc);
  single.canvas.toBlob((blob) => {
    saveFile(`qr_${single.r.acc}.png`, blob);
  });
};

$("copyImgBtn").onclick = async () => {
  if (!single) return;
  try {
    const blob = await new Promise((res) => single.canvas.toBlob(res, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    $("copyImgBtn").textContent = "Copied!";
    setTimeout(() => ($("copyImgBtn").textContent = "Copy Image"), 1600);
  } catch {
    setStatus($("m1"), "Image copy is not supported in this browser — use Download PNG.", "wn");
  }
};

renderHistory();

/* ---------- QR Modal ---------- */
let modalData = null;
function openModal(title, imgSrc, meta, uri, filename) {
  modalData = { imgSrc, filename };
  $("modalTitle").textContent = title;
  $("modalImg").src = imgSrc;
  $("modalMeta").textContent = meta;
  $("modalUpi").textContent = uri;
  $("qrModal").hidden = false;
}
function closeModal() {
  $("qrModal").hidden = true;
}
$("modalClose").onclick = closeModal;
$("modalBackdrop").onclick = closeModal;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("qrModal").hidden) closeModal();
});
$("modalDownload").onclick = async () => {
  if (!modalData) return;
  const res = await fetch(modalData.imgSrc);
  const blob = await res.blob();
  saveFile(modalData.filename, blob);
};

/* ---------- Tab 2: Bulk Upload ---------- */
const BULK_HASH = "819ab0ddc21469ce13c9ba084ab3c7557ff4f970fc8861e6b8fb197f1da7ea52";

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

(function initBulkLock() {
  const lockCard = $("bulkLock");
  const content = $("bulkContent");
  const form = $("bulkLockForm");
  const input = $("bulkPassInput");
  const toggleBtn = $("toggleBulkPass");
  const errBox = $("bulkPassErr");

  const unlock = () => {
    lockCard.hidden = true;
    content.hidden = false;
  };

  if (sessionStorage.getItem("aq_bulk_unlocked") === "1") {
    unlock();
  }

  toggleBtn.onclick = () => {
    const isPass = input.type === "password";
    input.type = isPass ? "text" : "password";
    toggleBtn.textContent = isPass ? "Hide" : "Show";
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    setStatus(errBox, "");
    const val = input.value;
    let ok = false;
    if (window.crypto && crypto.subtle) {
      ok = (await sha256Hex(val)) === BULK_HASH;
    } else {
      ok = val === atob("UnNwbEAyNjQ2");
    }
    if (ok) {
      sessionStorage.setItem("aq_bulk_unlocked", "1");
      input.value = "";
      unlock();
    } else {
      setStatus(errBox, "Incorrect password. Please try again.", "er");
      input.focus();
      input.select();
    }
  };
})();

let cols = [];
let rows = [];
let bulkFilter = "all";

function fromTable(arr) {
  const hi = arr.findIndex((r) => r.some((c) => /ifsc/i.test(String(c))));
  if (hi < 0) throw new Error("Couldn’t find an IFSC column header");
  const h = arr[hi].map(norm);
  const ii = h.findIndex((x) => /ifsc/i.test(x));
  let ai = -1;
  for (const p of [/a\/c/i, /account\s*(no|num)/i, /^acc(ount)?\.?$/i]) {
    ai = h.findIndex((x) => p.test(x) && !/ifsc|check|contact|actual/i.test(x));
    if (ai >= 0) break;
  }
  if (ai < 0) throw new Error("Couldn’t find an account number column header");
  cols = h.map((x, k) => x || "Col " + (k + 1));
  rows = arr
    .slice(hi + 1)
    .filter((r) => r.some((c) => norm(c) !== ""))
    .map((r) => ({
      cells: cols.map((_, k) => norm(r[k])),
      acc: norm(r[ai]),
      ifsc: norm(r[ii])
    }));
}

async function fromPdf(file) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const tc = await (await pdf.getPage(p)).getTextContent();
    const g = {};
    tc.items.forEach((it) => {
      const y = Math.round(it.transform[5] / 3);
      (g[y] = g[y] || []).push(it);
    });
    Object.keys(g)
      .sort((a, b) => b - a)
      .forEach((y) =>
        lines.push(
          g[y]
            .sort((a, b) => a.transform[4] - b.transform[4])
            .map((i) => i.str)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim()
        )
      );
  }
  cols = ["Line (from PDF)"];
  rows = [];
  lines.forEach((l) => {
    const m = l.match(/\b[A-Za-z]{4}[0O][A-Za-z0-9]{6}\b/);
    if (!m) return;
    const rest = l.replace(m[0], "");
    const d = (rest.match(/\b\d{9,18}\b/g) || []).sort((a, b) => b.length - a.length)[0] || "";
    rows.push({ cells: [l], acc: d, ifsc: m[0] });
  });
  if (!rows.length) {
    throw new Error("No text or IFSC found in the PDF (if it’s a scan, upload a screenshot instead)");
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Failed to load OCR engine"));
    document.head.appendChild(s);
  });
}

async function fromImage(file) {
  setStatus($("m2"), "Loading local OCR engine (first time only)...", "info");
  await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
  setStatus($("m2"), "Reading screenshot locally in your browser...", "info");
  const { data } = await Tesseract.recognize(file, "eng", {
    logger: (m) => {
      if (m.status === "recognizing text") {
        setStatus($("m2"), `Reading screenshot... ${Math.round(m.progress * 100)}%`, "info");
      }
    }
  });
  const lines = (data.text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  cols = ["OCR Line"];
  rows = [];
  lines.forEach((l) => {
    const m = l.match(/\b[A-Za-z]{4}[0O][A-Za-z0-9]{6}\b/);
    if (!m) return;
    const rest = l.replace(m[0], "");
    const d = (rest.match(/\b\d{9,18}\b/g) || []).sort((a, b) => b.length - a.length)[0] || "";
    rows.push({ cells: [l], acc: d, ifsc: m[0] });
  });
  if (!rows.length) {
    throw new Error("No valid IFSC + Account rows detected in screenshot. Try a clearer crop or Excel/CSV.");
  }
}

function renderBulkTable() {
  const q = $("bulkSearch").value.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (bulkFilter === "ok" && (r.lv === "e" || r.lv === "w")) return false;
    if (bulkFilter === "w" && r.lv !== "w") return false;
    if (bulkFilter === "e" && r.lv !== "e") return false;
    if (q) {
      const hay = [...r.cells, r.bank, r.st].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tb = $("tb");
  tb.textContent = "";
  const thead = tb.createTHead();
  const hr = thead.insertRow();
  [...cols, "Bank", "QR Status / Note", "QR"].forEach((h) => {
    const th = document.createElement("th");
    th.textContent = h;
    hr.appendChild(th);
  });

  const tbody = tb.createTBody();
  filtered.slice(0, 200).forEach((r) => {
    const tr = tbody.insertRow();
    if (r.lv) tr.className = r.lv;
    [...r.cells, r.bank, r.st].forEach((v) => {
      tr.insertCell().textContent = v;
    });
    const td = tr.insertCell();
    if (r.url) {
      const im = new Image();
      im.src = r.url;
      im.alt = "QR";
      im.className = "qr-thumb";
      im.onclick = () =>
        openModal(
          r.bank || "Account QR",
          r.url,
          `A/c: ${r.c.acc} · IFSC: ${r.c.ifsc}`,
          upiUri(r.c.acc, r.c.ifsc),
          `qr_${r.c.acc}.png`
        );
      td.appendChild(im);
    }
  });

  const note = $("bulkTableNote");
  if (filtered.length > 200) {
    note.textContent = `Showing first 200 of ${filtered.length} matching rows. The downloaded Excel includes all ${rows.length} rows.`;
    note.hidden = false;
  } else if (!filtered.length) {
    note.textContent = "No rows match your current search/filter.";
    note.hidden = false;
  } else {
    note.hidden = true;
  }
}

function buildBulk() {
  rows.forEach((r) => {
    const c = clean(r.acc, r.ifsc);
    r.c = c;
    r.bank = BANKS[c.ifsc.slice(0, 4)] || "";
    if (c.err) {
      r.st = "QR not created: " + c.err;
      r.lv = "e";
    } else {
      r.url = qrCanvas(upiUri(c.acc, c.ifsc), 8).toDataURL("image/png");
      r.st = c.notes.length ? "QR ready. " + c.notes.join("; ") : "QR ready";
      r.lv = c.notes.length ? "w" : "";
    }
  });

  const ready = rows.filter((r) => r.url).length;
  const cleaned = rows.filter((r) => r.lv === "w").length;
  const errors = rows.filter((r) => r.lv === "e").length;

  $("bulkKpis").innerHTML = `
    <div class="kpi-card info"><div class="kpi-label">Total Rows</div><div class="kpi-val">${rows.length}</div></div>
    <div class="kpi-card ok"><div class="kpi-label">QR Ready</div><div class="kpi-val">${ready}</div></div>
    <div class="kpi-card wn"><div class="kpi-label">Auto-Cleaned</div><div class="kpi-val">${cleaned}</div></div>
    <div class="kpi-card er"><div class="kpi-label">Skipped / Errors</div><div class="kpi-val">${errors}</div></div>
  `;

  $("badgeBulk").textContent = rows.length;
  $("badgeBulk").hidden = false;

  setStatus(
    $("sm"),
    `${rows.length} rows processed: ${ready} QR codes created, ${errors} skipped.`,
    errors ? "wn" : "ok"
  );

  renderBulkTable();
  $("rc").hidden = false;
}

$("bulkSearch").oninput = renderBulkTable;
$("bulkFilters").onclick = (e) => {
  const btn = e.target.closest("[data-filter]");
  if (!btn) return;
  bulkFilter = btn.dataset.filter;
  $("bulkFilters").querySelectorAll(".pill").forEach((p) => p.classList.toggle("on", p === btn));
  renderBulkTable();
};

async function handleBulkFile(file) {
  $("rc").hidden = true;
  $("bulkFilePill").textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  $("bulkFilePill").hidden = false;
  setStatus($("m2"), "Reading file...", "info");
  try {
    const n = file.name.toLowerCase();
    if (/\.(xlsx|xls|csv)$/.test(n)) {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      fromTable(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: "" }));
    } else if (n.endsWith(".pdf")) {
      await fromPdf(file);
    } else if (file.type.startsWith("image/")) {
      await fromImage(file);
    } else {
      throw new Error("This file type isn’t supported");
    }
    buildBulk();
    setStatus($("m2"), "");
  } catch (err) {
    setStatus($("m2"), err.message || String(err), "er");
  }
}

bindDropzone($("dzBulk"), $("f"), handleBulkFile);

$("dx").onclick = async () => {
  const btn = $("dx");
  btn.disabled = true;
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Account QR");
    const head = [...cols, "Bank", "QR Status / Note", "QR Code"];
    ws.addRow(head).font = { bold: true };
    ws.columns = head.map((h, k) => ({
      width: k === head.length - 1 ? 20 : k === head.length - 2 ? 40 : Math.max(14, Math.min(30, h.length + 8))
    }));
    const imgs = [];
    rows.forEach((r, k) => {
      const row = ws.addRow([...r.cells.map(String), r.bank, r.st, ""]);
      row.height = 88;
      row.eachCell((c) => {
        c.alignment = { vertical: "middle", wrapText: true };
        c.numFmt = "@";
      });
      if (r.lv) {
        row.eachCell((c) => {
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: r.lv === "e" ? "FFFFFF99" : "FFFFF2CC" }
          };
        });
      }
      if (r.url) imgs.push({ row: k + 2, b64: r.url.split(",")[1] });
    });
    ws.views = [{ state: "frozen", ySplit: 1 }];
    const out = await embed(await wb.xlsx.writeBuffer(), imgs, colL(head.length));
    saveFile("account_qr_list.xlsx", out);
  } catch (err) {
    setStatus($("m2"), err.message || String(err), "er");
  } finally {
    btn.disabled = false;
  }
};

/* Excel "Place in Cell" pictures: patch xlsx with rich-value images */
const colL = (n) => {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

async function embed(buf, imgs, col) {
  if (!imgs.length) return buf;
  JSZip.defaults.createFolders = false;
  const z = await JSZip.loadAsync(buf);
  const N = imgs.length;
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const RD = "http://schemas.microsoft.com/office/spreadsheetml/2017/richdata";
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const RT = "http://schemas.microsoft.com/office/2017/06/relationships/";
  const seq = (f) => Array.from({ length: N }, (_, i) => f(i)).join("");

  imgs.forEach((m, i) => z.file(`xl/media/qr${i + 1}.png`, m.b64, { base64: true }));
  z.file(
    "xl/richData/richValueRel.xml",
    H +
      `<richValueRels xmlns="http://schemas.microsoft.com/office/spreadsheetml/2022/richvaluerel" xmlns:r="${R}">` +
      seq((i) => `<rel r:id="rId${i + 1}"/>`) +
      "</richValueRels>"
  );
  z.file(
    "xl/richData/_rels/richValueRel.xml.rels",
    H +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      seq((i) => `<Relationship Id="rId${i + 1}" Type="${R}/image" Target="../media/qr${i + 1}.png"/>`) +
      "</Relationships>"
  );
  z.file(
    "xl/richData/rdrichvalue.xml",
    H + `<rvData xmlns="${RD}" count="${N}">` + seq((i) => `<rv s="0"><v>${i}</v><v>5</v></rv>`) + "</rvData>"
  );
  z.file(
    "xl/richData/rdrichvaluestructure.xml",
    H +
      `<rvStructures xmlns="${RD}" count="1"><s t="_localImage"><k n="_rvRel:LocalImageIdentifier" t="i"/><k n="CalcOrigin" t="i"/></s></rvStructures>`
  );
  const kf = (n, f) => `<key name="${n}">${f.map((x) => `<flag name="${x}" value="1"/>`).join("")}</key>`;
  const X = "ExcludeFromCalcComparison";
  z.file(
    "xl/richData/rdRichValueTypes.xml",
    H +
      '<rvTypesInfo xmlns="http://schemas.openxmlformats.org/office/spreadsheetml/2017/richdata2" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" mc:Ignorable="x" xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><global><keyFlags>' +
      kf("_Self", ["ExcludeFromFile", X]) +
      ["_DisplayString", "_Flags", "_Format", "_SubLabel", "_Attribution", "_Icon", "_Display", "_CanonicalPropertyNames", "_ClassificationId"]
        .map((n) => kf(n, [X]))
        .join("") +
      "</keyFlags></global></rvTypesInfo>"
  );
  z.file(
    "xl/metadata.xml",
    H +
      `<metadata xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:xlrd="${RD}"><metadataTypes count="1"><metadataType name="XLRICHVALUE" minSupportedVersion="120000" copy="1" pasteAll="1" pasteValues="1" merge="1" splitFirst="1" rowColShift="1" clearFormats="1" clearComments="1" assign="1" coerce="1"/></metadataTypes><futureMetadata name="XLRICHVALUE" count="${N}">` +
      seq((i) => `<bk><extLst><ext uri="{3e2802c4-a4d2-4d8b-9148-e3be6c30e623}"><xlrd:rvb i="${i}"/></ext></extLst></bk>`) +
      `</futureMetadata><valueMetadata count="${N}">` +
      seq((i) => `<bk><rc t="1" v="${i}"/></bk>`) +
      "</valueMetadata></metadata>"
  );

  let ct = await z.file("[Content_Types].xml").async("string");
  const ov = (p, t) => `<Override PartName="${p}" ContentType="${t}"/>`;
  ct = ct.replace(
    "</Types>",
    (ct.includes('Extension="png"') ? "" : '<Default Extension="png" ContentType="image/png"/>') +
      ov("/xl/metadata.xml", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheetMetadata+xml") +
      ov("/xl/richData/rdRichValueTypes.xml", "application/vnd.ms-excel.rdrichvaluetypes+xml") +
      ov("/xl/richData/rdrichvalue.xml", "application/vnd.ms-excel.rdrichvalue+xml") +
      ov("/xl/richData/rdrichvaluestructure.xml", "application/vnd.ms-excel.rdrichvaluestructure+xml") +
      ov("/xl/richData/richValueRel.xml", "application/vnd.ms-excel.richvaluerel+xml") +
      "</Types>"
  );
  z.file("[Content_Types].xml", ct);

  let rl = await z.file("xl/_rels/workbook.xml.rels").async("string");
  rl = rl.replace(
    "</Relationships>",
    [
      ["rIdQM", R + "/sheetMetadata", "metadata.xml"],
      ["rIdQ1", "http://schemas.microsoft.com/office/2022/10/relationships/richValueRel", "richData/richValueRel.xml"],
      ["rIdQ2", RT + "rdRichValue", "richData/rdrichvalue.xml"],
      ["rIdQ3", RT + "rdRichValueStructure", "richData/rdrichvaluestructure.xml"],
      ["rIdQ4", RT + "rdRichValueTypes", "richData/rdRichValueTypes.xml"]
    ]
      .map(([i, t, g]) => `<Relationship Id="${i}" Type="${t}" Target="${g}"/>`)
      .join("") + "</Relationships>"
  );
  z.file("xl/_rels/workbook.xml.rels", rl);

  const sp = "xl/worksheets/sheet1.xml";
  let x = await z.file(sp).async("string");
  let done = 0;
  const mp = new Map(imgs.map((m, i) => [String(m.row), i + 1]));
  x = x.replace(
    new RegExp(`<c r="${col}(\\d+)"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`, "g"),
    (m, r, a) => {
      const v = mp.get(r);
      if (!v) return m;
      done++;
      const s = (a.match(/\ss="\d+"/) || [""])[0];
      return `<c r="${col}${r}"${s} t="e" vm="${v}"><v>#VALUE!</v></c>`;
    }
  );
  if (done !== N) throw new Error("Couldn’t place the QR pictures in cells");
  z.file(sp, x);
  return z.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
}

/* ---------- Tab 3: Master Sheet Audit ---------- */
const ALLOW = [
  ["INDIAN OVERSEAS", "IOBA"],
  ["INDIA POST", "IPOS"],
  ["STATE BANK", "SBIN"],
  ["PUNJAB & SIND", "PSIB"],
  ["PUNJAB AND SIND", "PSIB"],
  ["PUNJAB NATIONAL", "PUNB"],
  ["BANK OF BARODA", "BARB"],
  ["UNION BANK", "UBIN ANDB CORP"],
  ["FINO", "FINO"],
  ["CENTRAL BANK", "CBIN"],
  ["INDIAN BANK", "IDIB ALLA"],
  ["BANK OF INDIA", "BKID"],
  ["HDFC", "HDFC"],
  ["CANARA", "CNRB SYNB"],
  ["AIRTEL", "AIRP"],
  ["AXIS", "UTIB"],
  ["UCO", "UCBA"],
  ["KOTAK", "KKBK"],
  ["ICICI", "ICIC"],
  ["IDBI", "IBKL"],
  ["INDUS", "INDB"],
  ["FEDERAL", "FDRL"],
  ["ALLAHABAD", "ALLA IDIB"],
  ["BANDHAN", "BDBL"],
  ["JIO", "JIOP"],
  ["NSDL", "NSPB"],
  ["FEDRAL", "FDRL"],
  ["BANK OF BAROD", "BARB"],
  ["YES BANK", "YESB"],
  ["MAHARASTRA", "MAHB"],
  ["KARNATAKA", "KARB"],
  ["KARUR", "KVBL"],
  ["IDFC", "IDFB"],
  ["ORIENTAL", "ORBC PUNB"],
  ["JAMMU", "JAKA"],
  ["J&K", "JAKA"],
  ["ANDHRA", "ANDB UBIN"]
];

function allowed(b) {
  b = b.toUpperCase().trim();
  if (!b) return null;
  if (b === "SBI") return ["SBIN"];
  if (/GRAMIN|U\.?P BANK/.test(b)) return /BARODA/.test(b) ? ["BARB"] : null;
  const h = ALLOW.find((x) => b.includes(x[0]));
  return h ? h[1].split(" ") : null;
}

const CK = [
  ["Empty account number", "eA", "I"],
  ["Empty IFSC", "eI", "J"],
  ["Invalid IFSC format", "bI", "K"],
  ["Invalid account number", "bA", "L"],
  ["Bank vs IFSC mismatch", "mm", "M"],
  ["Shared account (rows)", "sh", "N"],
  ["Rows with serious issue", "ser", "O"],
  ["IFSC needs cleanup", "cl", "P"],
  ["Bank name missing", "bm", "Q"]
];

let M = [];
const fill = (a) => (c) => {
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: a } };
};

function auditMaster(arr) {
  const hi = arr.findIndex((r) => r.some((v) => /ifsc/i.test(String(v))));
  if (hi < 0) throw new Error("Couldn’t find an IFSC column header");
  const h = arr[hi].map(norm);
  const ix = (re) => h.findIndex((x) => re.test(x));
  const c = {
    sno: ix(/^sno/i),
    ep: ix(/^ep/i),
    name: ix(/^emp.*name/i),
    sup: ix(/^supplier$/i),
    bn: ix(/name as per bank/i),
    acc: ix(/a\/c/i),
    ifsc: ix(/ifsc/i),
    bank: ix(/^bank name/i)
  };
  if (c.acc < 0) c.acc = ix(/account\s*(no|num)/i);
  if (c.acc < 0) throw new Error("Couldn’t find an account number column header");

  const sh = {};
  M = arr
    .slice(hi + 1)
    .filter((r) => (c.sno < 0 ? r.some((v) => norm(v) !== "") : norm(r[c.sno]) !== ""))
    .map((r) => {
      const g = (k) => (c[k] < 0 ? "" : norm(r[c[k]]));
      const d = {
        sno: g("sno"),
        ep: g("ep"),
        name: g("name"),
        sup: g("sup"),
        bn: g("bn"),
        aR: g("acc"),
        iR: g("ifsc"),
        bank: g("bank")
      };
      const x = clean(d.aR, d.iR);
      Object.assign(d, { acc: x.acc, ifsc: x.ifsc, nt: x.notes, eA: !x.acc, eI: !x.ifsc });
      d.bA = !!x.acc && !/^\d{9,18}$/.test(x.acc);
      d.bI = !!x.ifsc && !IFSC_RE.test(x.ifsc);
      d.cl = !!d.iR && x.notes.length > 0 && !d.bI;
      d.bm = !d.bank;
      const al = allowed(d.bank);
      d.mm = !!al && !!x.ifsc && !d.bI && !al.includes(x.ifsc.slice(0, 4));
      if (x.acc) (sh[x.acc] = sh[x.acc] || []).push(d);
      return d;
    });

  M.forEach((d) => {
    const g = sh[d.acc] || [];
    d.sh = !!d.acc && g.length > 1;
    d.g = g;
    const t = [];
    if (d.eA) t.push("Account number is empty");
    if (d.bA) t.push("Account number looks wrong");
    if (d.eI) t.push("IFSC is empty");
    if (d.bI) t.push("IFSC format is wrong (" + d.iR + ")");
    if (d.mm) t.push(`Bank name “${d.bank}” does not match IFSC prefix ${d.ifsc.slice(0, 4)}`);
    if (d.sh) t.push("Same account also on SNO " + g.filter((o) => o !== d).map((o) => o.sno).join(", "));
    d.ser = t.length > 0;
    if (d.cl) t.push("IFSC cleanup: " + d.nt.join("; "));
    if (d.bm) t.push("Bank name is empty");
    d.t = t;
  });
}

function renderAuditTable() {
  const mode = $("auditFilter").value;
  const q = $("auditSearch").value.trim().toLowerCase();

  const filtered = M.filter((d) => {
    if (mode === "issues" && !d.t.length) return false;
    if (mode === "ser" && !d.ser) return false;
    if (mode === "mm" && !d.mm) return false;
    if (mode === "sh" && !d.sh) return false;
    if (mode === "bad" && !(d.eA || d.eI || d.bA || d.bI)) return false;
    if (q) {
      const hay = [d.sno, d.name, d.sup, d.aR, d.iR, d.bank, d.t.join(" ")].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tb = $("mt");
  tb.textContent = "";
  const thead = tb.createTHead();
  const hr = thead.insertRow();
  ["SNO", "Emp Name", "SUPPLIER", "A/c", "IFSC", "Bank name", "Issues"].forEach((x) => {
    const th = document.createElement("th");
    th.textContent = x;
    hr.appendChild(th);
  });

  const tbody = tb.createTBody();
  filtered.slice(0, 300).forEach((d) => {
    const tr = tbody.insertRow();
    if (d.ser) tr.className = "w";
    [d.sno, d.name, d.sup, d.aR, d.iR, d.bank, d.t.join("; ") || "Clean"].forEach((v) => {
      tr.insertCell().textContent = v;
    });
  });

  const note = $("auditTableNote");
  if (filtered.length > 300) {
    note.textContent = `Showing first 300 of ${filtered.length} matching rows; the downloaded Excel includes all rows.`;
    note.hidden = false;
  } else if (!filtered.length) {
    note.textContent = "No rows match the selected filter.";
    note.hidden = false;
  } else {
    note.hidden = true;
  }
}

function showAudit() {
  const serCount = M.filter((d) => d.ser).length;
  const kpis = [
    { label: "Total Audited", val: M.length, cls: "info" },
    { label: "Serious Issues", val: serCount, cls: serCount ? "er" : "ok" },
    { label: "Mismatch (Bank/IFSC)", val: M.filter((d) => d.mm).length, cls: "wn" },
    { label: "Shared Accounts", val: M.filter((d) => d.sh).length, cls: "wn" },
    { label: "Empty / Invalid A/c", val: M.filter((d) => d.eA || d.bA).length, cls: "er" },
    { label: "Empty / Invalid IFSC", val: M.filter((d) => d.eI || d.bI).length, cls: "er" }
  ];

  $("ms").innerHTML = kpis
    .map((k) => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${k.label}</div><div class="kpi-val">${k.val}</div></div>`)
    .join("");

  $("badgeAudit").textContent = serCount;
  $("badgeAudit").hidden = false;

  renderAuditTable();
  $("rc3").hidden = false;
}

$("auditFilter").onchange = renderAuditTable;
$("auditSearch").oninput = renderAuditTable;

async function handleMasterFile(file) {
  $("rc3").hidden = true;
  $("masterFilePill").textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  $("masterFilePill").hidden = false;
  setStatus($("m3"), "Reading master sheet...", "info");
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const nm = wb.SheetNames.find((s) => /master/i.test(s)) || wb.SheetNames[0];
    auditMaster(XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: "" }));
    showAudit();
    setStatus($("m3"), "");
  } catch (err) {
    setStatus($("m3"), err.message || String(err), "er");
  }
}

bindDropzone($("dzMaster"), $("mf"), handleMasterFile);

$("da").onclick = async () => {
  const btn = $("da");
  btn.disabled = true;
  try {
    const wb = new ExcelJS.Workbook();
    const S = wb.addWorksheet("Summary");
    const I = wb.addWorksheet("Issues");
    const H = wb.addWorksheet("Shared Accounts");
    const F = wb.addWorksheet("Full Audit");
    const Y = (b) => (b ? "Yes" : "");
    const hd = (ws, hh, w) => {
      ws.addRow(hh).font = { bold: true };
      ws.columns = hh.map((_, k) => ({ width: w[k] || 16 }));
      ws.views = [{ state: "frozen", ySplit: 1 }];
    };

    hd(
      F,
      [
        "SNO",
        "EP NO",
        "Emp Name",
        "SUPPLIER",
        "Employee Name as per Bank",
        "Bank A/c.no",
        "IFSC CODE",
        "Bank name",
        "Empty A/c",
        "Empty IFSC",
        "Invalid IFSC",
        "Invalid A/c",
        "Bank vs IFSC mismatch",
        "Shared A/c",
        "Any serious issue",
        "IFSC needs cleanup",
        "Bank name missing",
        "Details"
      ],
      [7, 15, 26, 22, 26, 20, 14, 26, 10, 10, 10, 10, 14, 10, 12, 12, 12, 70]
    );
    M.forEach((d) => {
      const r = F.addRow([
        d.sno,
        d.ep,
        d.name,
        d.sup,
        d.bn,
        d.aR,
        d.iR,
        d.bank,
        Y(d.eA),
        Y(d.eI),
        Y(d.bI),
        Y(d.bA),
        Y(d.mm),
        Y(d.sh),
        Y(d.ser),
        Y(d.cl),
        Y(d.bm),
        d.t.join("; ")
      ]);
      if (d.ser) r.eachCell(fill("FFFFFF99"));
    });
    F.autoFilter = "A1:R" + (M.length + 1);

    hd(
      I,
      ["SNO", "EP NO", "Emp Name", "SUPPLIER", "Employee Name as per Bank", "Bank A/c.no", "IFSC CODE", "Bank name", "Severity", "Issues"],
      [7, 15, 26, 22, 26, 20, 14, 26, 10, 90]
    );
    M.filter((d) => d.t.length).forEach((d) => {
      const r = I.addRow([d.sno, d.ep, d.name, d.sup, d.bn, d.aR, d.iR, d.bank, d.ser ? "High" : "Low", d.t.join("; ")]);
      if (d.ser) r.eachCell(fill("FFFFFF99"));
    });

    hd(
      H,
      ["Account number", "Rows sharing", "SNO", "EP NO", "Emp Name", "SUPPLIER", "IFSC CODE", "Bank name"],
      [22, 10, 8, 15, 26, 22, 14, 26]
    );
    const seen = new Set();
    M.forEach((d) => {
      if (d.sh && !seen.has(d.acc)) {
        seen.add(d.acc);
        d.g.forEach((o) => H.addRow([d.acc, d.g.length, o.sno, o.ep, o.name, o.sup, o.iR, o.bank]));
      }
    });

    S.getCell("A1").value = "Bank details audit";
    S.getCell("A1").font = { bold: true, size: 14 };
    S.addRow([]);
    S.addRow(["Check", "Rows flagged"]).font = { bold: true };
    S.addRow(["Total rows audited", { formula: "COUNTA('Full Audit'!A:A)-1", result: M.length }]);
    CK.forEach(([t, k, l]) =>
      S.addRow([t, { formula: `COUNTIF('Full Audit'!${l}:${l},"Yes")`, result: M.filter((d) => d[k]).length }])
    );
    S.addRow([]);
    S.addRow(["Bank vs IFSC mismatch covers major banks only; Gramin and small banks are not checked."]).font = {
      italic: true,
      size: 9
    };
    S.getColumn(1).width = 36;
    S.getColumn(2).width = 14;

    saveFile("bank_details_audit.xlsx", await wb.xlsx.writeBuffer());
  } catch (err) {
    setStatus($("m3"), err.message || String(err), "er");
  } finally {
    btn.disabled = false;
  }
};

$("dq3").onclick = async () => {
  const b = $("dq3");
  b.disabled = true;
  try {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Account QR");
    const head = ["SNO", "EP NO", "Emp Name", "SUPPLIER", "Employee Name as per Bank", "Bank A/c.no", "IFSC CODE", "Bank name", "QR Status / Note", "QR Code"];
    ws.addRow(head).font = { bold: true };
    ws.columns = head.map((_, k) => ({ width: [7, 15, 26, 22, 26, 20, 14, 26, 44, 18][k] }));
    ws.views = [{ state: "frozen", ySplit: 1 }];
    const imgs = [];

    for (let k = 0; k < M.length; k++) {
      const d = M[k];
      const ok = !(d.eA || d.eI || d.bA || d.bI);
      const nt = [
        ...(d.cl ? d.nt : []),
        ...(d.mm ? ["CHECK: bank name does not match IFSC"] : []),
        ...(d.sh ? ["CHECK: account shared with another row"] : [])
      ];
      const st = ok
        ? nt.length
          ? "QR ready. " + nt.join("; ")
          : "QR ready"
        : "QR not created: " +
          [d.eA && "account empty", d.bA && "account format wrong", d.eI && "IFSC empty", d.bI && "IFSC format wrong"]
            .filter(Boolean)
            .join(", ");
      const row = ws.addRow([d.sno, d.ep, d.name, d.sup, d.bn, d.acc || d.aR, d.iR, d.bank, st, ""]);
      row.height = 80;
      row.eachCell((c) => {
        c.alignment = { vertical: "middle", wrapText: true };
        c.numFmt = "@";
      });
      if (!ok || nt.length) row.eachCell(fill(ok ? "FFFFF2CC" : "FFFFFF99"));
      if (ok) imgs.push({ row: k + 2, b64: qrCanvas(upiUri(d.acc, d.ifsc), 6).toDataURL("image/png").split(",")[1] });
      if (k % 50 === 0) {
        setStatus($("m3"), `Building QR codes... ${k}/${M.length}`, "info");
        await new Promise((r) => setTimeout(r));
      }
    }
    setStatus($("m3"), "Preparing the Excel file...", "info");
    saveFile("account_qr_all_rows.xlsx", await embed(await wb.xlsx.writeBuffer(), imgs, "J"));
    setStatus($("m3"), "");
  } catch (err) {
    setStatus($("m3"), err.message || String(err), "er");
  } finally {
    b.disabled = false;
  }
};

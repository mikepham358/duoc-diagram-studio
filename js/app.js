// ĐƯỢC Paradigm Studio (v1.4) — Main Interactive Controller
import { PALETTES, PRESETS, DEFAULT_LAYERS, DEFAULT_STYLE, createInitialState } from "../data/presets.js";
import { renderDiagram, buildExportSvg } from "./renderer.js";
import { exportSvg, exportPng, exportJson, importJson, copyText, getApaCitation, printPdf } from "./exporter.js";

const STORAGE_KEY = "duoc_diagram_studio_v1_4";
const MAX_HISTORY = 50;

// Content inspector schema grouped by clickable SVG node
const CONTENT_GROUPS = [
  {
    id: "header",
    title: "Tiêu đề & Phụ đề",
    fields: [
      { key: "title", label: "Tiêu đề chính" },
      { key: "badge", label: "Nhãn phiên bản (góc phải)" },
      { key: "subtitle", label: "Phụ đề", multi: true },
    ],
  },
  {
    id: "core",
    title: "Lõi xoay: ĐƯỢC CHƯA?",
    fields: [
      { key: "coreTop", label: "Dòng trên" },
      { key: "coreMain", label: "Câu hỏi lõi" },
      { key: "coreSub", label: "Mô tả phản hồi", multi: true },
    ],
  },
  {
    id: "leftPole",
    title: "Cực trái: ĐƯỢC + Động từ",
    fields: [
      { key: "leftDuoc", label: "Từ khóa ĐƯỢC" },
      { key: "leftRest", label: "Cụm đi kèm" },
      { key: "leftSub", label: "Chú thích nhỏ" },
    ],
  },
  {
    id: "rightPole",
    title: "Cực phải: Động từ + ĐƯỢC",
    fields: [
      { key: "rightRest", label: "Cụm đi kèm" },
      { key: "rightDuoc", label: "Từ khóa ĐƯỢC" },
      { key: "rightSub", label: "Chú thích nhỏ" },
    ],
  },
  {
    id: "learnersOuter",
    title: "Người học (Vòng ngoài trên)",
    fields: [
      { key: "learnersLabel", label: "Tên chủ thể" },
      { key: "learnersGloss", label: "Chú thích song ngữ (tùy chọn)" },
      { key: "inheritText", label: "Bước (3)", multi: true },
      { key: "enactText", label: "Bước (4)", multi: true },
    ],
  },
  {
    id: "expertsOuter",
    title: "Chuyên gia (Vòng ngoài dưới)",
    fields: [
      { key: "expertsLabel", label: "Tên chủ thể" },
      { key: "expertsGloss", label: "Chú thích song ngữ (tùy chọn)" },
      { key: "designText", label: "Bước (2)", multi: true },
      { key: "predictText", label: "Bước (1)", multi: true },
    ],
  },
  {
    id: "skillsInner",
    title: "Hệ quả S: Vững kỹ năng (Trên trong)",
    fields: [
      { key: "sTag", label: "Thanh nhãn trên" },
      { key: "sTitle", label: "Tên khối" },
      { key: "sSub", label: "Mô tả ngắn" },
    ],
  },
  {
    id: "knowledgeInner",
    title: "Hệ quả K: Đạt kiến thức (Dưới trong)",
    fields: [
      { key: "kTag", label: "Thanh nhãn dưới" },
      { key: "kTitle", label: "Tên khối" },
      { key: "kSub", label: "Mô tả ngắn" },
    ],
  },
  {
    id: "attitudeRight",
    title: "Hệ quả A: Thái độ sống (Bên phải)",
    fields: [
      { key: "aTag", label: "Thanh nhãn trên" },
      { key: "aTitle", label: "Tên khối", multi: true },
      { key: "aSub", label: "Mô tả ngắn", multi: true },
    ],
  },
  {
    id: "competencyPanel",
    title: "Bảng gộp: Năng lực Người học",
    fields: [
      { key: "compHeader", label: "Tiêu đề bảng" },
      { key: "compSub", label: "Phụ đề bảng" },
      { key: "compSTitle", label: "Mục 1 (S)" },
      { key: "compSDesc", label: "Mô tả S", multi: true },
      { key: "compATitle", label: "Mục 2 (A)" },
      { key: "compADesc", label: "Mô tả A", multi: true },
      { key: "compKTitle", label: "Mục 3 (K)" },
      { key: "compKDesc", label: "Mô tả K", multi: true },
      { key: "compEq", label: "Phương trình dưới cùng" },
    ],
  },
  {
    id: "ovals",
    title: "Nhãn Không gian (2 Oval nét chấm)",
    fields: [
      { key: "leftOvalTag", label: "Oval trái", multi: true },
      { key: "rightOvalTag", label: "Oval phải", multi: true },
    ],
  },
  {
    id: "mergeLabels",
    title: "Nhãn đường gộp (S / K)",
    fields: [
      { key: "mergeS", label: "Nhãn gộp Kỹ năng (S)" },
      { key: "mergeK", label: "Nhãn gộp Kiến thức (K)" },
    ],
  },
  {
    id: "legend",
    title: "Thanh chú giải dưới",
    fields: [
      { key: "legendSeq", label: "Trình tự kép", multi: true },
      { key: "swatchExpert", label: "Ô màu Chuyên gia" },
      { key: "swatchLearner", label: "Ô màu Người học" },
      { key: "swatchDuoc", label: "Ô màu ĐƯỢC" },
    ],
  },
  {
    id: "footer",
    title: "Chú thích hình & Tác giả",
    fields: [
      { key: "caption", label: "Chú thích hình (serif)", multi: true },
      { key: "authorFooter", label: "Tác giả / ORCID" },
    ],
  },
];

const COLOR_FIELDS = [
  { key: "duocPrimary", label: "ĐƯỢC Bright Accent (Đường / Mũi tên)" },
  { key: "duocS", label: "S · Vững kỹ năng" },
  { key: "duocA", label: "A · Thái độ sống" },
  { key: "duocK", label: "K · Đạt kiến thức" },
  { key: "learner", label: "Người học (3)–(4)" },
  { key: "expert", label: "Chuyên gia (1)–(2)" },
  { key: "bandBg", label: "Nền dải ngang & Chú giải" },
  { key: "obsidian", label: "Chữ chính / Viền tối" },
  { key: "captionMuted", label: "Chú thích phụ" },
  { key: "canvasBg", label: "Nền trang giấy" },
];

const LAYER_LABELS = [
  ["header", "Tiêu đề & phụ đề"],
  ["horizontalBand", "Dải ngang chuyển tiếp"],
  ["ovals", "2 Oval nét chấm đối xứng"],
  ["ovalLabels", "Nhãn không gian dưới Oval"],
  ["coreArcs", "Lõi ĐƯỢC CHƯA? & mũi tên ngang"],
  ["learnersOuter", "Người học vòng ngoài (3)–(4)"],
  ["expertsOuter", "Chuyên gia vòng ngoài (1)–(2)"],
  ["skillsInner", "Khối S · Vững kỹ năng"],
  ["knowledgeInner", "Khối K · Đạt kiến thức"],
  ["attitudeRight", "Khối A · Thái độ sống"],
  ["competencyPanel", "Bảng Năng lực Người học"],
  ["mergeConnectors", "Đường gộp S/K (kèm cầu trắng)"],
  ["legendStrip", "Thanh chú giải trình tự kép"],
  ["caption", "Chú thích hình & ORCID"],
  ["annotations", "Nhãn ghi chú tùy chỉnh"],
  ["snapGrid", "Lưới căn chỉnh (chỉ khi chỉnh)"],
];

const NOTE_COLOR_OPTIONS = [
  ["duocPrimary", "Turquoise sáng"],
  ["duocS", "S · Turquoise đậm"],
  ["duocA", "A · Sea-Teal"],
  ["duocK", "K · Petrol Teal"],
  ["learner", "Người học"],
  ["expert", "Chuyên gia"],
  ["obsidian", "Graphite Obsidian"],
];

const NODE_DISPLAY_NAMES = {
  header: "Tiêu đề",
  core: "Lõi ĐƯỢC CHƯA?",
  leftPole: "Cực ĐƯỢC + Động từ",
  rightPole: "Cực Động từ + ĐƯỢC",
  learnersOuter: "Người học (vòng ngoài)",
  expertsOuter: "Chuyên gia (vòng ngoài)",
  skillsInner: "Khối S · Vững kỹ năng",
  knowledgeInner: "Khối K · Đạt kiến thức",
  attitudeRight: "Khối A · Thái độ sống",
  competencyPanel: "Bảng Năng lực",
  ovals: "Nhãn Oval",
  mergeLabels: "Nhãn đường gộp",
  legend: "Chú giải",
  footer: "Chú thích hình",
};

// State
let state = loadState();
let history = [structuredClone(state)];
let historyIdx = 0;
let selectedId = null;
let zoomMode = "fit"; // "fit" | numeric scale
let zoomScale = 0.65;
let activeTab = "content";
let saveTimer = null;
let inputHistoryTimer = null;
let dragCtx = null;

// DOM refs
const svgEl = document.getElementById("diagramSvg");
const viewport = document.getElementById("viewport");
const canvasFrame = document.getElementById("canvasFrame");
const presetSelect = document.getElementById("presetSelect");
const btnUndo = document.getElementById("btnUndo");
const btnRedo = document.getElementById("btnRedo");
const btnReset = document.getElementById("btnReset");
const btnZoomIn = document.getElementById("btnZoomIn");
const btnZoomOut = document.getElementById("btnZoomOut");
const btnZoomFit = document.getElementById("btnZoomFit");
const zoomLabel = document.getElementById("zoomLabel");
const btnExportMenu = document.getElementById("btnExportMenu");
const exportDropdown = document.getElementById("exportDropdown");
const btnTogglePanel = document.getElementById("btnTogglePanel");
const inspectorPanel = document.getElementById("inspectorPanel");
const fileImportJson = document.getElementById("fileImportJson");
const statusSelected = document.getElementById("statusSelected");
const statusSaved = document.getElementById("statusSaved");
const toastEl = document.getElementById("toast");

const panes = {
  content: document.getElementById("pane-content"),
  colors: document.getElementById("pane-colors"),
  layout: document.getElementById("pane-layout"),
  layers: document.getElementById("pane-layers"),
  notes: document.getElementById("pane-notes"),
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.text && parsed.colors) {
        return mergeWithDefaults(parsed);
      }
    }
  } catch {
    // Fallback cleanly to canonical preset
  }
  return createInitialState("canonical_vi");
}

function mergeWithDefaults(parsed) {
  const base = createInitialState(parsed.presetKey || "canonical_vi");
  return {
    ...base,
    ...parsed,
    colors: { ...base.colors, ...(parsed.colors || {}) },
    layers: { ...DEFAULT_LAYERS, ...(parsed.layers || {}) },
    style: { ...DEFAULT_STYLE, ...(parsed.style || {}) },
    offsets: { ...base.offsets, ...(parsed.offsets || {}) },
    text: { ...base.text, ...(parsed.text || {}) },
    annotations: Array.isArray(parsed.annotations) ? parsed.annotations : [],
  };
}

function scheduleSave() {
  statusSaved.textContent = "Đang lưu...";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      statusSaved.textContent = "Đã tự động lưu cục bộ";
    } catch {
      statusSaved.textContent = "Không thể lưu cục bộ";
    }
  }, 220);
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2200);
}

function pushHistory() {
  history = history.slice(0, historyIdx + 1);
  history.push(structuredClone(state));
  if (history.length > MAX_HISTORY) history.shift();
  historyIdx = history.length - 1;
  updateHistoryButtons();
}

function updateHistoryButtons() {
  btnUndo.disabled = historyIdx <= 0;
  btnRedo.disabled = historyIdx >= history.length - 1;
}

function renderCanvas() {
  canvasFrame.classList.toggle("bg-transparent", Boolean(state.style.transparentBg));
  renderDiagram(svgEl, state, selectedId);
  scheduleSave();
}

function applyZoom() {
  if (zoomMode === "fit") {
    const pad = 40;
    const vw = Math.max(200, viewport.clientWidth - pad);
    const vh = Math.max(160, viewport.clientHeight - pad);
    zoomScale = Math.min(vw / 1760, vh / 1060, 1.0);
    zoomLabel.textContent = "Fit";
  } else {
    zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;
  }
  canvasFrame.style.width = `${Math.round(1760 * zoomScale)}px`;
  canvasFrame.style.height = `${Math.round(1060 * zoomScale)}px`;
  svgEl.style.width = `${Math.round(1760 * zoomScale)}px`;
  svgEl.style.height = `${Math.round(1060 * zoomScale)}px`;
}

function setZoom(nextScale) {
  zoomMode = "manual";
  zoomScale = Math.max(0.25, Math.min(2.2, nextScale));
  applyZoom();
}

function setActiveTab(tab) {
  activeTab = tab;
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  Object.entries(panes).forEach(([k, el]) => el.classList.toggle("active", k === tab));
}

function setSelected(nodeId, jumpToEditor = false) {
  selectedId = nodeId;
  if (!nodeId) {
    statusSelected.textContent = "Nhấn vào bất kỳ khung nào để chỉnh · Kéo để di chuyển";
  } else if (nodeId.startsWith("note:")) {
    statusSelected.textContent = "Đang chọn: Nhãn ghi chú (kéo để di chuyển)";
  } else {
    statusSelected.textContent = `Đang chọn: ${NODE_DISPLAY_NAMES[nodeId] || nodeId}`;
  }
  renderCanvas();

  if (jumpToEditor && nodeId) {
    if (nodeId.startsWith("note:")) {
      setActiveTab("notes");
      renderNotesPane();
    } else {
      setActiveTab("content");
      const cards = panes.content.querySelectorAll(".section-card");
      cards.forEach((c) => c.classList.toggle("highlight", c.dataset.card === nodeId));
      const target = panes.content.querySelector(`.section-card[data-card="${nodeId}"]`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }
}

// === Render Inspector Panes ===
function renderContentPane() {
  panes.content.innerHTML = `<div class="hint-box">Nhấn trực tiếp vào bất kỳ khung nào trên sơ đồ để tự động cuộn tới ô chỉnh nội dung. Hỗ trợ xuống dòng (Enter) ở các ô lớn.</div>`;
  CONTENT_GROUPS.forEach((group) => {
    const card = document.createElement("div");
    card.className = "section-card" + (selectedId === group.id ? " highlight" : "");
    card.dataset.card = group.id;

    const h = document.createElement("h3");
    h.className = "section-title";
    h.textContent = group.title;
    card.appendChild(h);

    group.fields.forEach((f) => {
      const wrap = document.createElement("div");
      wrap.className = "field";
      const label = document.createElement("label");
      label.textContent = f.label;
      wrap.appendChild(label);

      const el = document.createElement(f.multi ? "textarea" : "input");
      if (!f.multi) el.type = "text";
      el.value = state.text[f.key] ?? "";
      el.dataset.textKey = f.key;
      el.addEventListener("input", (e) => {
        state.text[f.key] = e.target.value;
        renderCanvas();
        clearTimeout(inputHistoryTimer);
        inputHistoryTimer = setTimeout(pushHistory, 350);
      });
      el.addEventListener("focus", () => {
        selectedId = group.id;
        statusSelected.textContent = `Đang chọn: ${NODE_DISPLAY_NAMES[group.id] || group.id}`;
        renderDiagram(svgEl, state, selectedId);
      });
      wrap.appendChild(el);
      card.appendChild(wrap);
    });
    panes.content.appendChild(card);
  });
}

function renderColorsPane() {
  panes.colors.innerHTML = "";

  // Theme palettes
  const pCard = document.createElement("div");
  pCard.className = "section-card";
  pCard.innerHTML = `<h3 class="section-title">Bảng màu sang trọng có sẵn</h3>`;
  const grid = document.createElement("div");
  grid.className = "palette-grid";
  Object.entries(PALETTES).forEach(([key, pal]) => {
    const btn = document.createElement("button");
    btn.className = "palette-btn";
    btn.innerHTML = `<span>${pal.label}</span>
      <span class="swatches">
        <span class="swatch" style="background:${pal.duocPrimary}"></span>
        <span class="swatch" style="background:${pal.duocK}"></span>
        <span class="swatch" style="background:${pal.expert}"></span>
        <span class="swatch" style="background:${pal.learner}"></span>
      </span>`;
    btn.addEventListener("click", () => {
      state.paletteKey = key;
      state.colors = { ...pal };
      renderColorsPane();
      renderCanvas();
      pushHistory();
      showToast(`Đã áp dụng bảng màu: ${pal.label}`);
    });
    grid.appendChild(btn);
  });
  pCard.appendChild(grid);
  panes.colors.appendChild(pCard);

  // Per-role hex pickers
  const cCard = document.createElement("div");
  cCard.className = "section-card";
  cCard.innerHTML = `<h3 class="section-title">Tùy chỉnh từng vai trò màu</h3>`;
  COLOR_FIELDS.forEach((cf) => {
    const row = document.createElement("div");
    row.className = "color-row";
    const span = document.createElement("span");
    span.textContent = cf.label;

    const right = document.createElement("div");
    right.className = "color-row-right";
    const hex = document.createElement("span");
    hex.className = "hex-code";
    hex.textContent = (state.colors[cf.key] || "#FFFFFF").toUpperCase();

    const picker = document.createElement("input");
    picker.type = "color";
    picker.value = normalizeHex(state.colors[cf.key] || "#FFFFFF");
    picker.addEventListener("input", (e) => {
      state.colors[cf.key] = e.target.value.toUpperCase();
      hex.textContent = state.colors[cf.key];
      renderCanvas();
    });
    picker.addEventListener("change", () => pushHistory());

    right.appendChild(hex);
    right.appendChild(picker);
    row.appendChild(span);
    row.appendChild(right);
    cCard.appendChild(row);
  });

  // Transparent background toggle
  const tRow = document.createElement("div");
  tRow.className = "toggle-row";
  tRow.innerHTML = `<label for="chkTransBg"><strong>Nền trong suốt (khi xuất PNG/SVG)</strong></label>`;
  const chk = document.createElement("input");
  chk.type = "checkbox";
  chk.id = "chkTransBg";
  chk.checked = Boolean(state.style.transparentBg);
  chk.addEventListener("change", (e) => {
    state.style.transparentBg = e.target.checked;
    renderCanvas();
    pushHistory();
  });
  tRow.appendChild(chk);
  cCard.appendChild(tRow);
  panes.colors.appendChild(cCard);
}

function normalizeHex(val) {
  return /^#[0-9A-Fa-f]{6}$/.test(val) ? val : "#12A8AE";
}

function renderLayoutPane() {
  panes.layout.innerHTML = "";

  const styleCard = document.createElement("div");
  styleCard.className = "section-card";
  styleCard.innerHTML = `<h3 class="section-title">Tỉ lệ & Đường nét Vector</h3>`;

  const sliders = [
    { key: "fontScale", label: "Cỡ chữ toàn cục", min: 0.75, max: 1.30, step: 0.02, unit: "×" },
    { key: "strokeScale", label: "Độ dày viền & mũi tên", min: 0.60, max: 1.80, step: 0.05, unit: "×" },
    { key: "cornerRadius", label: "Độ bo góc khung", min: 0, max: 22, step: 1, unit: " px" },
    { key: "dashScale", label: "Tỉ lệ nét đứt", min: 0.50, max: 2.00, step: 0.05, unit: "×" },
  ];

  sliders.forEach((s) => {
    const f = document.createElement("div");
    f.className = "field";
    const lbl = document.createElement("label");
    const valSpan = document.createElement("strong");
    const cur = state.style[s.key] ?? 1;
    valSpan.textContent = `${s.step < 1 ? cur.toFixed(2) : cur}${s.unit}`;
    lbl.innerHTML = `<span>${s.label}</span>`;
    lbl.appendChild(valSpan);

    const inp = document.createElement("input");
    inp.type = "range";
    inp.min = String(s.min);
    inp.max = String(s.max);
    inp.step = String(s.step);
    inp.value = String(cur);
    inp.addEventListener("input", (e) => {
      const v = Number(e.target.value);
      state.style[s.key] = v;
      valSpan.textContent = `${s.step < 1 ? v.toFixed(2) : v}${s.unit}`;
      renderCanvas();
    });
    inp.addEventListener("change", () => pushHistory());
    f.appendChild(lbl);
    f.appendChild(inp);
    styleCard.appendChild(f);
  });

  // Font family pickers
  const sansField = document.createElement("div");
  sansField.className = "field";
  sansField.innerHTML = `<label>Font chữ chính (Sans-serif)</label>`;
  const sansSel = document.createElement("select");
  [
    ["Arial, Helvetica, sans-serif", "Arial / Helvetica (Chuẩn Scopus)"],
    ["'Inter', 'Segoe UI', Arial, sans-serif", "Inter / Segoe UI (Hiện đại)"],
    ["'Avenir Next', 'Helvetica Neue', Arial, sans-serif", "Avenir Next (Editorial)"],
    ["Georgia, 'Times New Roman', serif", "Georgia (Học thuật cổ điển)"],
  ].forEach(([val, text]) => {
    const opt = new Option(text, val, false, state.style.fontSans === val);
    sansSel.add(opt);
  });
  sansSel.addEventListener("change", (e) => {
    state.style.fontSans = e.target.value;
    renderCanvas();
    pushHistory();
  });
  sansField.appendChild(sansSel);
  styleCard.appendChild(sansField);

  panes.layout.appendChild(styleCard);

  // Drag & grid card
  const posCard = document.createElement("div");
  posCard.className = "section-card";
  posCard.innerHTML = `<h3 class="section-title">Di chuyển & Căn chỉnh khối</h3>
    <div class="hint-box">Kéo thả trực tiếp các khối: Cực trái/phải, Lõi, Người học, Chuyên gia, S, K, A, Bảng Năng lực và Nhãn ghi chú. Mũi tên & cầu trắng tự động bám theo!</div>`;

  const snapRow = document.createElement("div");
  snapRow.className = "toggle-row";
  snapRow.innerHTML = `<label for="chkSnapGrid"><strong>Hiện lưới & bám lưới 10 px</strong></label>`;
  const snapChk = document.createElement("input");
  snapChk.type = "checkbox";
  snapChk.id = "chkSnapGrid";
  snapChk.checked = Boolean(state.layers.snapGrid);
  snapChk.addEventListener("change", (e) => {
    state.layers.snapGrid = e.target.checked;
    renderLayersPane();
    renderCanvas();
  });
  snapRow.appendChild(snapChk);
  posCard.appendChild(snapRow);

  const resetPosBtn = document.createElement("button");
  resetPosBtn.className = "small-btn";
  resetPosBtn.style.marginTop = "10px";
  resetPosBtn.textContent = "Đặt lại tất cả vị trí về chuẩn v1.4";
  resetPosBtn.addEventListener("click", () => {
    Object.keys(state.offsets).forEach((k) => {
      state.offsets[k] = { dx: 0, dy: 0 };
    });
    renderCanvas();
    pushHistory();
    showToast("Đã đặt lại bố cục về vị trí chuẩn v1.4");
  });
  posCard.appendChild(resetPosBtn);
  panes.layout.appendChild(posCard);
}

function renderLayersPane() {
  panes.layers.innerHTML = "";

  const quick = document.createElement("div");
  quick.className = "section-card";
  quick.innerHTML = `<h3 class="section-title">Chế độ nhanh</h3>`;
  const row = document.createElement("div");
  row.style.display = "grid";
  row.style.gridTemplateColumns = "1fr 1fr 1fr";
  row.style.gap = "6px";

  [
    ["Chỉ lõi", () => applyStepReveal(1)],
    ["Bản in sạch", () => {
      Object.keys(state.layers).forEach((k) => (state.layers[k] = true));
      state.layers.snapGrid = false;
      state.layers.header = false;
      state.layers.caption = false;
      renderLayersPane();
      renderCanvas();
      pushHistory();
      syncStepButtons(0);
    }],
    ["Đầy đủ", () => applyStepReveal(5)],
  ].forEach(([label, fn]) => {
    const b = document.createElement("button");
    b.className = "pill-btn";
    b.textContent = label;
    b.addEventListener("click", fn);
    row.appendChild(b);
  });
  quick.appendChild(row);
  panes.layers.appendChild(quick);

  const listCard = document.createElement("div");
  listCard.className = "section-card";
  listCard.innerHTML = `<h3 class="section-title">Bật / Tắt từng lớp thành phần</h3>`;

  LAYER_LABELS.forEach(([key, label]) => {
    const r = document.createElement("div");
    r.className = "toggle-row";
    const lbl = document.createElement("label");
    lbl.htmlFor = `lyr-${key}`;
    lbl.textContent = label;
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.id = `lyr-${key}`;
    chk.checked = Boolean(state.layers[key]);
    chk.addEventListener("change", (e) => {
      state.layers[key] = e.target.checked;
      renderCanvas();
      pushHistory();
      syncStepButtons(0);
    });
    r.appendChild(lbl);
    r.appendChild(chk);
    listCard.appendChild(r);
  });

  panes.layers.appendChild(listCard);
}

function renderNotesPane() {
  panes.notes.innerHTML = "";
  const topCard = document.createElement("div");
  topCard.className = "section-card";
  topCard.innerHTML = `<h3 class="section-title">Nhãn ghi chú tùy chỉnh</h3>
    <div class="hint-box">Thêm nhãn học thuật (VD: <em>Ostrom P1</em>, <em>CIS A–H</em>, <em>p &lt; 0.05</em>) rồi kéo thả trực tiếp đến vị trí mong muốn trên sơ đồ.</div>`;
  const addBtn = document.createElement("button");
  addBtn.className = "small-btn";
  addBtn.textContent = "+ Thêm nhãn ghi chú mới";
  addBtn.addEventListener("click", () => {
    const id = `n${Date.now().toString(36)}`;
    state.annotations.push({
      id,
      x: 210 + (state.annotations.length % 5) * 35,
      y: 190 + (state.annotations.length % 4) * 30,
      text: "Ghi chú mới",
      color: "duocS",
    });
    state.layers.annotations = true;
    selectedId = `note:${id}`;
    renderNotesPane();
    renderLayersPane();
    renderCanvas();
    pushHistory();
    showToast("Đã thêm nhãn — kéo thả trên sơ đồ để đặt vị trí");
  });
  topCard.appendChild(addBtn);
  panes.notes.appendChild(topCard);

  if (state.annotations.length === 0) {
    const empty = document.createElement("div");
    empty.className = "section-card";
    empty.style.color = "#666B6D";
    empty.style.fontSize = "12px";
    empty.textContent = "Chưa có nhãn ghi chú nào trong sơ đồ hiện tại.";
    panes.notes.appendChild(empty);
    return;
  }

  state.annotations.forEach((note, idx) => {
    const item = document.createElement("div");
    item.className = "note-item";
    const head = document.createElement("div");
    head.className = "section-title";
    head.innerHTML = `<span>Nhãn #${idx + 1}</span>`;
    const del = document.createElement("button");
    del.className = "danger-btn";
    del.textContent = "Xóa";
    del.addEventListener("click", () => {
      state.annotations = state.annotations.filter((n) => n.id !== note.id);
      if (selectedId === `note:${note.id}`) selectedId = null;
      renderNotesPane();
      renderCanvas();
      pushHistory();
    });
    head.appendChild(del);
    item.appendChild(head);

    const f1 = document.createElement("div");
    f1.className = "field";
    f1.innerHTML = `<label>Nội dung</label>`;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.value = note.text;
    inp.addEventListener("input", (e) => {
      note.text = e.target.value;
      renderCanvas();
      clearTimeout(inputHistoryTimer);
      inputHistoryTimer = setTimeout(pushHistory, 350);
    });
    f1.appendChild(inp);
    item.appendChild(f1);

    const f2 = document.createElement("div");
    f2.className = "field";
    f2.innerHTML = `<label>Màu nhãn</label>`;
    const sel = document.createElement("select");
    NOTE_COLOR_OPTIONS.forEach(([val, lbl]) => {
      sel.add(new Option(lbl, val, false, note.color === val));
    });
    sel.addEventListener("change", (e) => {
      note.color = e.target.value;
      renderCanvas();
      pushHistory();
    });
    f2.appendChild(sel);
    item.appendChild(f2);
    panes.notes.appendChild(item);
  });
}

function renderAllPanes() {
  renderContentPane();
  renderColorsPane();
  renderLayoutPane();
  renderLayersPane();
  renderNotesPane();
}

// === Progressive Presentation Reveal ===
function syncStepButtons(stepNum) {
  document.querySelectorAll(".step-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.step) === stepNum);
  });
}

function applyStepReveal(step) {
  const L = state.layers;
  const keepGrid = L.snapGrid;
  if (step === 1) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, coreArcs: true,
      learnersOuter: false, expertsOuter: false,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: false, caption: true, annotations: false,
    });
  } else if (step === 2) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, coreArcs: true,
      learnersOuter: false, expertsOuter: true,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: false, caption: true, annotations: false,
    });
  } else if (step === 3) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, coreArcs: true,
      learnersOuter: true, expertsOuter: true,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: true, caption: true, annotations: false,
    });
  } else if (step === 4) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, coreArcs: true,
      learnersOuter: true, expertsOuter: true,
      skillsInner: true, knowledgeInner: true, attitudeRight: true,
      competencyPanel: false, mergeConnectors: false, legendStrip: true, caption: true, annotations: false,
    });
  } else {
    Object.assign(L, { ...DEFAULT_LAYERS });
  }
  L.snapGrid = keepGrid;
  syncStepButtons(step);
  renderLayersPane();
  renderCanvas();
  pushHistory();
}

// === Pointer Drag & Click Selection inside SVG ===
function clientToSvg(clientX, clientY) {
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return { x: 0, y: 0 };
  return pt.matrixTransform(ctm.inverse());
}

svgEl.addEventListener("pointerdown", (e) => {
  const dragEl = e.target.closest("[data-drag]");
  const nodeEl = e.target.closest("[data-node]");
  if (!nodeEl && !dragEl) {
    setSelected(null, false);
    return;
  }

  const nodeId = nodeEl ? nodeEl.dataset.node : dragEl.dataset.drag;
  setSelected(nodeId, false);

  if (!dragEl) {
    setSelected(nodeId, true);
    return;
  }

  const dragKey = dragEl.dataset.drag;
  const start = clientToSvg(e.clientX, e.clientY);
  if (dragKey.startsWith("note:")) {
    const id = dragKey.slice(5);
    const note = state.annotations.find((n) => n.id === id);
    if (!note) return;
    dragCtx = { type: "note", note, start, origX: note.x, origY: note.y, moved: false };
  } else {
    const cur = state.offsets[dragKey] || { dx: 0, dy: 0 };
    dragCtx = { type: "node", key: dragKey, start, origX: cur.dx, origY: cur.dy, moved: false };
  }
  svgEl.setPointerCapture(e.pointerId);
});

svgEl.addEventListener("pointermove", (e) => {
  if (!dragCtx) return;
  const cur = clientToSvg(e.clientX, e.clientY);
  let deltaX = cur.x - dragCtx.start.x;
  let deltaY = cur.y - dragCtx.start.y;
  if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) dragCtx.moved = true;

  if (dragCtx.type === "note") {
    let nx = dragCtx.origX + deltaX;
    let ny = dragCtx.origY + deltaY;
    if (state.layers.snapGrid) {
      nx = Math.round(nx / 10) * 10;
      ny = Math.round(ny / 10) * 10;
    }
    dragCtx.note.x = Math.max(40, Math.min(1720, nx));
    dragCtx.note.y = Math.max(40, Math.min(1020, ny));
  } else {
    let dx = dragCtx.origX + deltaX;
    let dy = dragCtx.origY + deltaY;
    if (state.layers.snapGrid) {
      dx = Math.round(dx / 10) * 10;
      dy = Math.round(dy / 10) * 10;
    }
    state.offsets[dragCtx.key] = {
      dx: Math.max(-220, Math.min(220, dx)),
      dy: Math.max(-180, Math.min(180, dy)),
    };
  }
  renderDiagram(svgEl, state, selectedId);
});

svgEl.addEventListener("pointerup", (e) => {
  if (!dragCtx) return;
  const ctx = dragCtx;
  dragCtx = null;
  try {
    svgEl.releasePointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  if (ctx.moved) {
    scheduleSave();
    pushHistory();
  } else {
    setSelected(ctx.type === "note" ? `note:${ctx.note.id}` : ctx.key, true);
  }
});

// === Wire Toolbar & Shortcuts ===
presetSelect.value = PRESETS[state.presetKey] ? state.presetKey : "canonical_vi";
presetSelect.addEventListener("change", (e) => {
  const key = e.target.value;
  state = createInitialState(key);
  selectedId = null;
  syncStepButtons(5);
  renderAllPanes();
  renderCanvas();
  pushHistory();
  showToast(`Đã chuyển mẫu: ${PRESETS[key].name}`);
});

btnReset.addEventListener("click", () => {
  state = createInitialState(presetSelect.value);
  selectedId = null;
  syncStepButtons(5);
  renderAllPanes();
  renderCanvas();
  pushHistory();
  showToast("Đã khôi phục preset về mặc định gốc");
});

btnUndo.addEventListener("click", () => {
  if (historyIdx <= 0) return;
  historyIdx -= 1;
  state = structuredClone(history[historyIdx]);
  presetSelect.value = PRESETS[state.presetKey] ? state.presetKey : "canonical_vi";
  renderAllPanes();
  renderCanvas();
  updateHistoryButtons();
});

btnRedo.addEventListener("click", () => {
  if (historyIdx >= history.length - 1) return;
  historyIdx += 1;
  state = structuredClone(history[historyIdx]);
  presetSelect.value = PRESETS[state.presetKey] ? state.presetKey : "canonical_vi";
  renderAllPanes();
  renderCanvas();
  updateHistoryButtons();
});

btnZoomIn.addEventListener("click", () => setZoom(zoomScale + 0.12));
btnZoomOut.addEventListener("click", () => setZoom(zoomScale - 0.12));
btnZoomFit.addEventListener("click", () => {
  zoomMode = "fit";
  applyZoom();
});

viewport.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom(zoomScale + (e.deltaY < 0 ? 0.08 : -0.08));
    }
  },
  { passive: false }
);

btnTogglePanel.addEventListener("click", () => {
  inspectorPanel.classList.toggle("collapsed");
  setTimeout(applyZoom, 30);
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
});

document.querySelectorAll(".step-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyStepReveal(Number(btn.dataset.step)));
});

// Export dropdown
btnExportMenu.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = !exportDropdown.classList.contains("hidden");
  exportDropdown.classList.toggle("hidden", isOpen);
  btnExportMenu.setAttribute("aria-expanded", String(!isOpen));
});

document.addEventListener("click", () => {
  exportDropdown.classList.add("hidden");
  btnExportMenu.setAttribute("aria-expanded", "false");
});

exportDropdown.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-export]");
  if (!btn) return;
  const action = btn.dataset.export;
  exportDropdown.classList.add("hidden");

  try {
    if (action === "png300") {
      showToast("Đang kết xuất PNG 300 DPI (5280×3180 px)...");
      const res = await exportPng(state, 3);
      showToast(`Đã tải PNG ${res.width}×${res.height} px (300 DPI)`);
    } else if (action === "png2x") {
      const res = await exportPng(state, 2);
      showToast(`Đã tải PNG ${res.width}×${res.height} px`);
    } else if (action === "svg") {
      exportSvg(state);
      showToast("Đã tải file SVG Vector chuẩn");
    } else if (action === "pdf") {
      printPdf();
    } else if (action === "copySvg") {
      await copyText(buildExportSvg(state));
      showToast("Đã copy mã SVG vào clipboard");
    } else if (action === "copyApa") {
      await copyText(getApaCitation(state));
      showToast("Đã copy trích dẫn APA 7 vào clipboard");
    } else if (action === "saveJson") {
      exportJson(state);
      showToast("Đã lưu file cấu hình .json");
    } else if (action === "loadJson") {
      fileImportJson.value = "";
      fileImportJson.click();
    }
  } catch (err) {
    console.error(err);
    showToast(`Lỗi xuất file: ${err.message || err}`);
  }
});

fileImportJson.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = await importJson(file);
    state = mergeWithDefaults(parsed);
    presetSelect.value = PRESETS[state.presetKey] ? state.presetKey : "canonical_vi";
    selectedId = null;
    renderAllPanes();
    renderCanvas();
    pushHistory();
    showToast(`Đã nạp cấu hình từ ${file.name}`);
  } catch (err) {
    showToast(`File JSON không hợp lệ: ${err.message}`);
  }
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const mod = e.metaKey || e.ctrlKey;

  if (e.key === "Escape") {
    exportDropdown.classList.add("hidden");
    setSelected(null, false);
    return;
  }
  if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
    if (!typing) {
      e.preventDefault();
      btnUndo.click();
    }
    return;
  }
  if ((mod && e.key.toLowerCase() === "z" && e.shiftKey) || (mod && e.key.toLowerCase() === "y")) {
    if (!typing) {
      e.preventDefault();
      btnRedo.click();
    }
    return;
  }
  if (!typing && (e.key === "+" || e.key === "=")) {
    setZoom(zoomScale + 0.12);
  } else if (!typing && e.key === "-") {
    setZoom(zoomScale - 0.12);
  } else if (!typing && e.key === "0") {
    zoomMode = "fit";
    applyZoom();
  }
});

window.addEventListener("resize", () => {
  if (zoomMode === "fit") applyZoom();
});

// Boot
renderAllPanes();
renderCanvas();
applyZoom();
updateHistoryButtons();

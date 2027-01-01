// ĐƯỢC Paradigm Studio (v1.4) — Main Interactive Controller
import { PALETTES, PRESETS, DEFAULT_LAYERS, DEFAULT_STYLE, createInitialState } from "../data/presets.js?v=1.8";
import { renderDiagram, buildExportSvg, getShapeBounds, getCanvasSize } from "./renderer.js?v=1.8";
import { exportSvg, exportPng, exportJson, importJson, copyText, getApaCitation, printPdf } from "./exporter.js?v=1.8";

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

const CONTENT_GROUPS_CROSS = [
  {
    id: "header",
    title: "Tiêu đề & Phụ đề",
    fields: [
      { key: "title", label: "Tiêu đề chính", multi: true },
      { key: "subtitle", label: "Phụ đề", multi: true },
    ],
  },
  {
    id: "disposition",
    title: "Khối neo trái: Disposition / Thái độ sống",
    fields: [
      { key: "dispTitle", label: "Thanh tiêu đề" },
      { key: "dispBody", label: "Nội dung", multi: true },
    ],
  },
  {
    id: "leftPole",
    title: "Oval trái: được + Verb (Pre-verbal)",
    fields: [
      { key: "leftTitle", label: "Thanh tiêu đề" },
      { key: "leftBody", label: "Nội dung", multi: true },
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
    id: "rightPole",
    title: "Oval phải: Verb + được (Post-verbal)",
    fields: [
      { key: "rightTitle", label: "Thanh tiêu đề" },
      { key: "rightBody", label: "Nội dung", multi: true },
    ],
  },
  {
    id: "learnersInner",
    title: "Chủ thể trên: LEARNERS / NGƯỜI HỌC",
    fields: [
      { key: "learnersTitle", label: "Tiêu đề" },
      { key: "learnersSub", label: "Phụ đề (nghiêng)", multi: true },
    ],
  },
  {
    id: "skillsOuter",
    title: "Đỉnh trên: DURABLE SKILLS & AGENCY",
    fields: [
      { key: "skillsTitle", label: "Thanh tiêu đề" },
      { key: "skillsBody", label: "Nội dung", multi: true },
    ],
  },
  {
    id: "expertsInner",
    title: "Chủ thể dưới: EXPERTS / CHUYÊN GIA",
    fields: [
      { key: "expertsTitle", label: "Tiêu đề" },
      { key: "expertsSub", label: "Phụ đề (nghiêng)", multi: true },
    ],
  },
  {
    id: "knowledgeOuter",
    title: "Đáy dưới: VERIFIED KNOWLEDGE & PROOF",
    fields: [
      { key: "knowledgeTitle", label: "Thanh tiêu đề" },
      { key: "knowledgeBody", label: "Nội dung", multi: true },
    ],
  },
  {
    id: "callout1",
    title: "Thẻ (1) Predict / Dự đoán",
    fields: [{ key: "callout1", label: "Nội dung thẻ (1)", multi: true }],
  },
  {
    id: "callout2",
    title: "Thẻ (2) Design / Thiết kế",
    fields: [{ key: "callout2", label: "Nội dung thẻ (2)", multi: true }],
  },
  {
    id: "callout3",
    title: "Thẻ (3) Inherit / Thừa hưởng",
    fields: [{ key: "callout3", label: "Nội dung thẻ (3)", multi: true }],
  },
  {
    id: "callout4",
    title: "Thẻ (4) Enact / Thực hiện",
    fields: [{ key: "callout4", label: "Nội dung thẻ (4)", multi: true }],
  },
  {
    id: "legend",
    title: "Thanh trình tự kép dưới",
    fields: [{ key: "legendSeq", label: "Nội dung dải chú giải", multi: true }],
  },
  {
    id: "footer",
    title: "Chú thích hình & ORCID",
    fields: [
      { key: "caption", label: "Chú thích hình (serif)", multi: true },
      { key: "authorFooter", label: "Zero-PII / ORCID" },
    ],
  },
];

const COLOR_FIELDS = [
  { key: "duocPrimary", label: "Màu nhấn chính (Lõi / Đường / Viền)" },
  { key: "tint1", label: "Màu nền phụ nhấn (Thẻ 3–4 / Lõi)" },
  { key: "duocS", label: "S · Kỹ năng / Nhãn chủ thể xám" },
  { key: "duocA", label: "A · Thái độ sống" },
  { key: "duocK", label: "K · Đạt kiến thức" },
  { key: "learner", label: "Người học" },
  { key: "expert", label: "Chuyên gia" },
  { key: "bandBg", label: "Nền dải chữ thập & Chú giải" },
  { key: "obsidian", label: "Chữ chính / Header tối" },
  { key: "captionMuted", label: "Chú thích phụ" },
  { key: "canvasBg", label: "Nền trang giấy" },
];

const LAYER_LABELS = [
  ["header", "Tiêu đề & phụ đề"],
  ["horizontalBand", "Dải ngang chuyển tiếp"],
  ["ovals", "2 Oval nét chấm đối xứng"],
  ["ovalLabels", "Nhãn không gian dưới Oval"],
  ["leftPole", "Cực trái (ĐƯỢC + Động từ)"],
  ["rightPole", "Cực phải (Động từ + ĐƯỢC)"],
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
  ["shapes", "Hình vẽ & nét vẽ tự do"],
  ["snapGrid", "Lưới căn chỉnh (chỉ khi chỉnh)"],
];

const LAYER_LABELS_CROSS = [
  ["header", "Tiêu đề, đường kẻ & phụ đề"],
  ["horizontalBand", "Dải ngang nét đứt"],
  ["verticalBand", "Dải dọc nét đứt"],
  ["ovals", "2 Oval nét chấm đối xứng"],
  ["disposition", "Khối trái: Disposition"],
  ["leftPole", "Oval trái: được + Verb"],
  ["rightPole", "Oval phải: Verb + được"],
  ["coreArcs", "Lõi ĐƯỢC CHƯA? & mũi tên trục"],
  ["learnersInner", "Khối giữa trên: Learners"],
  ["skillsOuter", "Khối đỉnh: Durable Skills"],
  ["expertsInner", "Khối giữa dưới: Experts"],
  ["knowledgeOuter", "Khối đáy: Verified Knowledge"],
  ["callouts", "Toàn bộ 4 thẻ (1)–(4)"],
  ["callout1", "Thẻ (1) Predict / Dự đoán"],
  ["callout2", "Thẻ (2) Design / Thiết kế"],
  ["callout3", "Thẻ (3) Inherit / Thừa hưởng"],
  ["callout4", "Thẻ (4) Enact / Thực hiện"],
  ["legendStrip", "Thanh trình tự kép dưới"],
  ["caption", "Chú thích hình & ORCID"],
  ["annotations", "Nhãn ghi chú tùy chỉnh"],
  ["shapes", "Hình vẽ & nét vẽ tự do"],
  ["snapGrid", "Lưới căn chỉnh (chỉ khi chỉnh)"],
];

const NODE_TO_LAYER = {
  header: "header",
  ovals: "ovalLabels",
  core: "coreArcs",
  leftPole: "leftPole",
  rightPole: "rightPole",
  disposition: "disposition",
  learnersOuter: "learnersOuter",
  expertsOuter: "expertsOuter",
  learnersInner: "learnersInner",
  expertsInner: "expertsInner",
  skillsInner: "skillsInner",
  knowledgeInner: "knowledgeInner",
  skillsOuter: "skillsOuter",
  knowledgeOuter: "knowledgeOuter",
  attitudeRight: "attitudeRight",
  competencyPanel: "competencyPanel",
  mergeLabels: "mergeConnectors",
  callout1: "callout1",
  callout2: "callout2",
  callout3: "callout3",
  callout4: "callout4",
  legend: "legendStrip",
  footer: "caption",
};

const SHAPE_META = {
  rect: { label: "Chữ nhật", icon: "▭", isArea: true },
  roundRect: { label: "Bo góc", icon: "▢", isArea: true },
  ellipse: { label: "Oval / Tròn", icon: "◯", isArea: true },
  diamond: { label: "Hình thoi", icon: "◇", isArea: true },
  triangle: { label: "Tam giác", icon: "△", isArea: true },
  hexagon: { label: "Lục giác", icon: "⬡", isArea: true },
  line: { label: "Đường thẳng", icon: "╱", isLine: true },
  arrow: { label: "Mũi tên", icon: "→", isLine: true },
  doubleArrow: { label: "2 chiều", icon: "↔", isLine: true },
  elbow: { label: "Gấp khúc", icon: "↳", isLine: true },
  pen: { label: "Nét tự do", icon: "✎", isPen: true },
};

const QUICK_COLOR_SWATCHES = [
  ["none", "Không màu"],
  ["duocPrimary", "Turquoise sáng"],
  ["duocS", "Turquoise đậm"],
  ["duocA", "Sea-Teal"],
  ["duocK", "Petrol Teal"],
  ["expert", "Bronze (Chuyên gia)"],
  ["learner", "Plum (Người học)"],
  ["obsidian", "Graphite Obsidian"],
  ["tint1", "Nền Seafoam nhạt"],
  ["#FFFFFF", "Trắng"],
  ["#E11D48", "Đỏ nhấn"],
  ["#D97706", "Hổ phách"],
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
  headerRule: "Đường kẻ dưới tiêu đề",
  horizontalBand: "Ô dải ngang nét đứt",
  verticalBand: "Ô dải dọc nét đứt",
  centerPatch: "Ô vuông trắng trung tâm",
  ovalLeft: "Hình Oval trái",
  ovalRight: "Hình Oval phải",
  arrDispLeft: "Mũi tên Disposition → được + V",
  arrLeftCore: "Mũi tên Trái → Lõi",
  arrCoreRight: "Mũi tên Lõi → Phải",
  arrCoreLearners: "Mũi tên 2 chiều Lõi ↔ Learners",
  arrCoreExperts: "Mũi tên 2 chiều Lõi ↔ Experts",
  arrLearnersSkills: "Mũi tên Learners ↑ Kỹ năng",
  arrExpertsKnowledge: "Mũi tên Experts ↓ Kiến thức",
  arrCoreS: "Mũi tên Lõi ↑ S (Vững kỹ năng)",
  arrCoreK: "Mũi tên Lõi ↓ K (Đạt kiến thức)",
  arrRightA: "Mũi tên Phải → A (Thái độ sống)",
  arrAPanel: "Mũi tên A → Bảng Năng lực",
  caliperLearners: "Đường kẹp Người học (3)–(4)",
  caliperExperts: "Đường kẹp Chuyên gia (1)–(2)",
  mergeS: "Đường gộp Kỹ năng (S)",
  mergeK: "Đường gộp Kiến thức (K)",
  elbow1: "Đường gấp khúc (1) Predict",
  elbow2: "Đường gấp khúc (2) Design",
  elbow3: "Đường gấp khúc (3) Inherit",
  elbow4: "Đường gấp khúc (4) Enact",
  core: "Lõi ĐƯỢC CHƯA?",
  disposition: "Disposition / Thái độ sống",
  leftPole: "Cực ĐƯỢC + Động từ",
  rightPole: "Cực Động từ + ĐƯỢC",
  learnersOuter: "Người học (vòng ngoài)",
  expertsOuter: "Chuyên gia (vòng ngoài)",
  learnersInner: "LEARNERS (Người học)",
  expertsInner: "EXPERTS (Chuyên gia)",
  skillsInner: "Khối S · Vững kỹ năng",
  knowledgeInner: "Khối K · Đạt kiến thức",
  skillsOuter: "Durable Skills & Agency",
  knowledgeOuter: "Verified Knowledge & Proof",
  attitudeRight: "Khối A · Thái độ sống",
  competencyPanel: "Bảng Năng lực",
  ovals: "2 Hình Oval",
  mergeLabels: "Nhãn đường gộp",
  callout1: "Thẻ (1) Predict",
  callout2: "Thẻ (2) Design",
  callout3: "Thẻ (3) Inherit",
  callout4: "Thẻ (4) Enact",
  legend: "Chú giải",
  footer: "Chú thích hình",
};

const AREA_EL_IDS = new Set([
  "horizontalBand", "verticalBand", "centerPatch", "ovalLeft", "ovalRight",
  "learnersOuter", "expertsOuter",
]);

const STYLEABLE_ONLY_IDS = new Set([
  "headerRule", "horizontalBand", "verticalBand", "centerPatch", "ovalLeft", "ovalRight",
  "arrDispLeft", "arrLeftCore", "arrCoreRight", "arrCoreLearners", "arrCoreExperts",
  "arrLearnersSkills", "arrExpertsKnowledge", "arrCoreS", "arrCoreK", "arrRightA", "arrAPanel",
  "caliperLearners", "caliperExperts", "mergeS", "mergeK",
  "elbow1", "elbow2", "elbow3", "elbow4",
]);

const EL_STYLE_ONLY_DELETE = new Set([
  "headerRule", "centerPatch", "ovalLeft", "ovalRight",
  "arrDispLeft", "arrLeftCore", "arrCoreRight", "arrCoreLearners", "arrCoreExperts",
  "arrLearnersSkills", "arrExpertsKnowledge", "arrCoreS", "arrCoreK", "arrRightA", "arrAPanel",
  "caliperLearners", "caliperExperts", "mergeS", "mergeK",
  "elbow1", "elbow2", "elbow3", "elbow4",
]);

// State
let state = loadState();
let history = [structuredClone(state)];
let historyIdx = 0;
let selectedId = null;
let selectedIds = new Set();
let marqueeBox = null;
let zoomMode = "fit"; // "fit" | numeric scale
let zoomScale = 0.65;
let activeTab = "content";
let activeTool = "select";
let previewShape = null;
let saveTimer = null;
let inputHistoryTimer = null;
let dragCtx = null;

// DOM refs
const svgEl = document.getElementById("diagramSvg");
const viewport = document.getElementById("viewport");
const canvasFrame = document.getElementById("canvasFrame");
const drawToolbar = document.getElementById("drawToolbar");
const drawHint = document.getElementById("drawHint");
const presetSelect = document.getElementById("presetSelect");
const btnUndo = document.getElementById("btnUndo");
const btnRedo = document.getElementById("btnRedo");
const btnDeleteSelected = document.getElementById("btnDeleteSelected");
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
  shapes: document.getElementById("pane-shapes"),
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
    shapes: Array.isArray(parsed.shapes) ? parsed.shapes : [],
    elStyles: parsed.elStyles && typeof parsed.elStyles === "object" ? structuredClone(parsed.elStyles) : {},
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

function syncSelectionUi() {
  const count = selectedIds.size;
  selectedId = count > 0 ? [...selectedIds][count - 1] : null;
  if (btnDeleteSelected) {
    btnDeleteSelected.disabled = count === 0;
    btnDeleteSelected.textContent = count > 0 ? `🗑 Xóa (${count})` : "🗑 Xóa";
  }
  if (count === 0) {
    if (activeTool === "select") {
      statusSelected.textContent = "Nhấn chọn · Shift+Nhấn hoặc kéo quét chọn nhiều · Delete xóa";
    }
  } else if (count === 1) {
    const only = selectedId;
    if (only.startsWith("shape:")) {
      const sh = getSelectedShape();
      statusSelected.textContent = `Đang chọn: ${SHAPE_META[sh?.kind]?.label || "Hình vẽ"} (kéo góc/đầu · Shift+Nhấn chọn thêm · Delete xóa)`;
    } else if (only.startsWith("note:")) {
      statusSelected.textContent = "Đang chọn: Nhãn ghi chú (kéo di chuyển · Delete xóa)";
    } else {
      statusSelected.textContent = `Đang chọn: ${NODE_DISPLAY_NAMES[only] || only} (Delete để ẩn/xóa · Ctrl/⌘+Z hoàn tác)`;
    }
  } else {
    statusSelected.textContent = `Đang chọn ${count} thành phần · Nhấn Delete hoặc nút 🗑 Xóa (${count}) để xóa tất cả`;
  }
}

function clearSelection() {
  selectedIds.clear();
  selectedId = null;
  syncSelectionUi();
}

function selectSingle(nodeId) {
  selectedIds.clear();
  if (nodeId) selectedIds.add(nodeId);
  syncSelectionUi();
}

function deleteAllSelected() {
  if (selectedIds.size === 0) return;
  const targets = [...selectedIds];
  let removedCustom = 0;
  let hiddenLayers = 0;
  const shapeIds = new Set();
  const noteIds = new Set();

  targets.forEach((id) => {
    if (id.startsWith("shape:")) {
      shapeIds.add(id.slice(6));
    } else if (id.startsWith("note:")) {
      noteIds.add(id.slice(5));
    } else if (id === "ovals") {
      if (state.layers.ovals || state.layers.ovalLabels) {
        state.layers.ovals = false;
        state.layers.ovalLabels = false;
        hiddenLayers += 1;
      }
    } else if (EL_STYLE_ONLY_DELETE.has(id)) {
      state.elStyles = state.elStyles || {};
      const cur = state.elStyles[id] || {};
      if (!cur.hidden) {
        state.elStyles[id] = { ...cur, hidden: true };
        hiddenLayers += 1;
      }
    } else if (NODE_TO_LAYER[id]) {
      const lKey = NODE_TO_LAYER[id];
      if (state.layers[lKey] !== false) {
        state.layers[lKey] = false;
        hiddenLayers += 1;
      }
    }
  });

  if (shapeIds.size > 0) {
    const before = (state.shapes || []).length;
    state.shapes = (state.shapes || []).filter((s) => !shapeIds.has(s.id));
    removedCustom += before - state.shapes.length;
  }
  if (noteIds.size > 0) {
    const before = (state.annotations || []).length;
    state.annotations = (state.annotations || []).filter((n) => !noteIds.has(n.id));
    removedCustom += before - state.annotations.length;
  }

  clearSelection();
  if (hiddenLayers > 0) syncStepButtons(0);
  renderShapesPane();
  renderNotesPane();
  renderLayersPane();
  renderCanvas();
  pushHistory();
  if (hiddenLayers > 0 && removedCustom > 0) {
    showToast(`Đã xóa ${removedCustom} hình/nhãn và ẩn ${hiddenLayers} khối sơ đồ (Ctrl/⌘+Z hoàn tác)`);
  } else if (hiddenLayers > 0) {
    showToast(`Đã ẩn ${hiddenLayers} thành phần sơ đồ (Ctrl/⌘+Z hoặc tab Hiển thị để bật lại)`);
  } else {
    showToast(`Đã xóa ${removedCustom} thành phần đã chọn (Ctrl/⌘+Z để hoàn tác)`);
  }
}

function renderCanvas() {
  canvasFrame.classList.toggle("bg-transparent", Boolean(state.style.transparentBg));
  svgEl.classList.toggle("mode-draw", activeTool !== "select");
  renderDiagram(svgEl, state, selectedIds, previewShape, marqueeBox);
  scheduleSave();
}

function setTool(tool) {
  activeTool = tool;
  previewShape = null;
  if (drawToolbar) {
    drawToolbar.querySelectorAll(".tool-btn").forEach((b) => b.classList.toggle("active", b.dataset.tool === tool));
  }
  if (drawHint) drawHint.classList.toggle("hidden", tool === "select");
  svgEl.classList.toggle("mode-draw", tool !== "select");
  if (tool !== "select") {
    statusSelected.textContent = `Chế độ vẽ: ${SHAPE_META[tool]?.label || tool} · Kéo trên sơ đồ (Esc về Chọn)`;
  } else if (!selectedId) {
    statusSelected.textContent = "Nhấn vào bất kỳ khung nào để chỉnh · Kéo để di chuyển";
  }
}

function getSelectedShape() {
  if (!selectedId || !selectedId.startsWith("shape:")) return null;
  const id = selectedId.slice(6);
  return (state.shapes || []).find((s) => s.id === id) || null;
}

function createShapeObject(kind, x1, y1, x2, y2) {
  const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const meta = SHAPE_META[kind] || SHAPE_META.rect;
  if (meta.isLine) {
    return {
      id,
      kind,
      x1,
      y1,
      x2,
      y2,
      fill: "none",
      fillOpacity: 0,
      stroke: "duocPrimary",
      strokeWidth: kind === "line" ? 2.5 : 3.0,
      dash: "solid",
      opacity: 1,
      markerStart: kind === "doubleArrow" ? "arrow" : "none",
      markerEnd: kind === "arrow" || kind === "doubleArrow" ? "arrow" : "none",
      curve: "straight",
      label: "",
      labelColor: "obsidian",
      labelSize: 13,
      fontWeight: "700",
      zLayer: "front",
      locked: false,
    };
  }
  if (meta.isPen) {
    return {
      id,
      kind: "pen",
      points: [{ x: x1, y: y1 }],
      fill: "none",
      fillOpacity: 0,
      stroke: "duocK",
      strokeWidth: 3.0,
      dash: "solid",
      opacity: 1,
      markerStart: "none",
      markerEnd: "none",
      smooth: true,
      zLayer: "front",
      locked: false,
    };
  }
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  return {
    id,
    kind,
    x: minX,
    y: minY,
    w: Math.max(24, Math.abs(x2 - x1)),
    h: Math.max(24, Math.abs(y2 - y1)),
    fill: "tint1",
    fillOpacity: 0.45,
    stroke: "duocPrimary",
    strokeWidth: 2.5,
    dash: "solid",
    opacity: 1,
    radius: kind === "roundRect" ? 16 : 0,
    rotation: 0,
    label: "",
    labelColor: "obsidian",
    labelSize: 14,
    fontWeight: "700",
    zLayer: "front",
    locked: false,
  };
}

function resolvePreviewHex(key) {
  if (!key || key === "none") return "transparent";
  return state.colors[key] || key || "#12A8AE";
}

function applyZoom() {
  const { w, h } = getCanvasSize(state);
  if (zoomMode === "fit") {
    const pad = 40;
    const vw = Math.max(200, viewport.clientWidth - pad);
    const vh = Math.max(160, viewport.clientHeight - pad);
    zoomScale = Math.min(vw / w, vh / h, 1.0);
    zoomLabel.textContent = "Fit";
  } else {
    zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;
  }
  canvasFrame.style.width = `${Math.round(w * zoomScale)}px`;
  canvasFrame.style.height = `${Math.round(h * zoomScale)}px`;
  svgEl.style.width = `${Math.round(w * zoomScale)}px`;
  svgEl.style.height = `${Math.round(h * zoomScale)}px`;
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

function setSelected(nodeId, jumpToEditor = false, opts = {}) {
  if (!nodeId) {
    clearSelection();
  } else if (opts.toggle) {
    if (selectedIds.has(nodeId)) selectedIds.delete(nodeId);
    else selectedIds.add(nodeId);
    syncSelectionUi();
  } else if (opts.add) {
    selectedIds.add(nodeId);
    syncSelectionUi();
  } else {
    selectSingle(nodeId);
  }
  renderCanvas();

  if (jumpToEditor && selectedIds.size === 1 && selectedId) {
    if (selectedId.startsWith("shape:") || STYLEABLE_ONLY_IDS.has(selectedId)) {
      setActiveTab("shapes");
      renderShapesPane();
    } else if (selectedId.startsWith("note:")) {
      setActiveTab("notes");
      renderNotesPane();
    } else {
      setActiveTab("content");
      const cards = panes.content.querySelectorAll(".section-card");
      cards.forEach((c) => c.classList.toggle("highlight", c.dataset.card === selectedId));
      const target = panes.content.querySelector(`.section-card[data-card="${selectedId}"]`);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }
}

// === Render Inspector Panes ===
function renderContentPane() {
  panes.content.innerHTML = `<div class="hint-box">Nhấn trực tiếp vào bất kỳ khung nào trên sơ đồ để tự động cuộn tới ô chỉnh nội dung. Hỗ trợ xuống dòng (Enter) ở các ô lớn.</div>`;
  const activeGroups = state.layoutType === "slo_cross" ? CONTENT_GROUPS_CROSS : CONTENT_GROUPS;
  activeGroups.forEach((group) => {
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
        selectSingle(group.id);
        renderDiagram(svgEl, state, selectedIds);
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

  const activeLayerLabels = state.layoutType === "slo_cross" ? LAYER_LABELS_CROSS : LAYER_LABELS;
  activeLayerLabels.forEach(([key, label]) => {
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

  const hiddenEntries = Object.entries(state.elStyles || {}).filter(([, v]) => v && v.hidden);
  if (hiddenEntries.length > 0) {
    const restoreCard = document.createElement("div");
    restoreCard.className = "section-card";
    restoreCard.innerHTML = `<h3 class="section-title">Nét viền / Mũi tên đã xóa (${hiddenEntries.length})</h3>`;
    const rBtn = document.createElement("button");
    rBtn.type = "button";
    rBtn.className = "small-btn";
    rBtn.textContent = `↺ Khôi phục tất cả ${hiddenEntries.length} nét/khung đã ẩn`;
    rBtn.addEventListener("click", () => {
      Object.keys(state.elStyles || {}).forEach((k) => {
        if (state.elStyles[k]?.hidden) delete state.elStyles[k].hidden;
      });
      renderLayersPane();
      renderCanvas();
      pushHistory();
      showToast("Đã khôi phục toàn bộ đường viền & mũi tên");
    });
    restoreCard.appendChild(rBtn);
    panes.layers.appendChild(restoreCard);
  }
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
    selectSingle(`note:${id}`);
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
      selectedIds.delete(`note:${note.id}`);
      syncSelectionUi();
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

function renderSwatchPicker(currentVal, onPick) {
  const row = document.createElement("div");
  row.className = "swatch-row";
  QUICK_COLOR_SWATCHES.forEach(([key, title]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch-pick" + (key === "none" ? " is-none" : "") + (currentVal === key ? " active" : "");
    btn.title = title;
    if (key !== "none") btn.style.background = resolvePreviewHex(key);
    btn.addEventListener("click", () => onPick(key));
    row.appendChild(btn);
  });
  const picker = document.createElement("input");
  picker.type = "color";
  picker.style.width = "22px";
  picker.style.height = "18px";
  picker.style.flexShrink = "0";
  picker.style.padding = "0";
  picker.style.border = "1px solid var(--ui-border)";
  picker.style.borderRadius = "4px";
  picker.style.cursor = "pointer";
  picker.title = "Màu tùy chỉnh (Hex)";
  picker.value = normalizeHex(currentVal === "none" ? "#12A8AE" : resolvePreviewHex(currentVal));
  picker.addEventListener("input", (e) => onPick(e.target.value.toUpperCase(), false));
  picker.addEventListener("change", (e) => onPick(e.target.value.toUpperCase(), true));
  row.appendChild(picker);
  return row;
}

function addQuickShape(kind) {
  const count = (state.shapes || []).length;
  const cx = 880 + ((count % 5) - 2) * 38;
  const cy = 480 + ((count % 4) - 1.5) * 32;
  const s = SHAPE_META[kind]?.isLine
    ? createShapeObject(kind, cx - 100, cy, cx + 100, cy - 30)
    : kind === "pen"
      ? Object.assign(createShapeObject("pen", cx - 90, cy + 10, cx, cy), {
          points: [
            { x: cx - 90, y: cy + 16 },
            { x: cx - 45, y: cy - 26 },
            { x: cx, y: cy + 12 },
            { x: cx + 45, y: cy - 18 },
            { x: cx + 90, y: cy + 6 },
          ],
        })
      : createShapeObject(kind, cx - 85, cy - 48, cx + 85, cy + 48);
  state.shapes.push(s);
  state.layers.shapes = true;
  selectSingle(`shape:${s.id}`);
  renderShapesPane();
  renderLayersPane();
  renderCanvas();
  pushHistory();
  showToast(`Đã thêm ${SHAPE_META[kind]?.label || kind}`);
}

function duplicateShape(shape) {
  if (!shape) return;
  const clone = structuredClone(shape);
  clone.id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  clone.locked = false;
  if (SHAPE_META[clone.kind]?.isLine) {
    clone.x1 += 24; clone.y1 += 24; clone.x2 += 24; clone.y2 += 24;
  } else if (clone.kind === "pen") {
    clone.points = clone.points.map((p) => ({ x: p.x + 24, y: p.y + 24 }));
  } else {
    clone.x += 24; clone.y += 24;
  }
  state.shapes.push(clone);
  selectSingle(`shape:${clone.id}`);
  renderShapesPane();
  renderCanvas();
  pushHistory();
  showToast("Đã nhân đôi hình");
}

function deleteSelectedShape() {
  deleteAllSelected();
}

function renderShapesPane() {
  panes.shapes.innerHTML = "";
  const shapes = Array.isArray(state.shapes) ? state.shapes : (state.shapes = []);

  // 1. Quick-add palette
  const addCard = document.createElement("div");
  addCard.className = "section-card";
  addCard.innerHTML = `<h3 class="section-title">Thêm hình dạng & nét vẽ</h3>
    <div class="hint-box">Nhấn nút dưới để chèn nhanh, hoặc chọn trên thanh công cụ phía trên để <strong>kéo thả vẽ trực tiếp</strong> lên sơ đồ.</div>`;
  const grid = document.createElement("div");
  grid.className = "quick-shape-grid";
  Object.entries(SHAPE_META).forEach(([kind, meta]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "quick-shape-btn";
    b.textContent = `${meta.icon} ${meta.label}`;
    b.addEventListener("click", () => addQuickShape(kind));
    grid.appendChild(b);
  });
  addCard.appendChild(grid);
  panes.shapes.appendChild(addCard);

  // 1b. Selected Canonical Border / Band / Oval / Arrow / Elbow editor
  if (selectedIds.size === 1 && selectedId && STYLEABLE_ONLY_IDS.has(selectedId)) {
    const elId = selectedId;
    const isArea = AREA_EL_IDS.has(elId);
    state.elStyles = state.elStyles || {};
    const ov = state.elStyles[elId] || (state.elStyles[elId] = {});
    const card = document.createElement("div");
    card.className = "section-card highlight";
    card.innerHTML = `<h3 class="section-title"><span>✎ Chỉnh: ${NODE_DISPLAY_NAMES[elId] || elId}</span></h3>`;

    const actRow = document.createElement("div");
    actRow.className = "btn-row";
    actRow.style.marginBottom = "9px";
    const rstBtn = document.createElement("button");
    rstBtn.type = "button"; rstBtn.className = "mini-btn";
    rstBtn.textContent = "↺ Mặc định gốc";
    rstBtn.addEventListener("click", () => {
      delete state.elStyles[elId];
      if (state.offsets[elId]) state.offsets[elId] = { dx: 0, dy: 0 };
      renderShapesPane(); renderCanvas(); pushHistory();
      showToast("Đã khôi phục kiểu mặc định");
    });
    const delBtn = document.createElement("button");
    delBtn.type = "button"; delBtn.className = "danger-btn";
    delBtn.textContent = "🗑 Xóa / Ẩn";
    delBtn.addEventListener("click", deleteAllSelected);
    actRow.appendChild(rstBtn); actRow.appendChild(delBtn);
    card.appendChild(actRow);

    // Stroke color
    const stField = document.createElement("div");
    stField.className = "field";
    stField.innerHTML = `<label><span>Màu viền / nét vẽ</span><strong>${ov.stroke === "none" ? "Không viền" : (ov.stroke ? resolvePreviewHex(ov.stroke).toUpperCase() : "Mặc định")}</strong></label>`;
    stField.appendChild(renderSwatchPicker(ov.stroke || "duocPrimary", (val, commit = true) => {
      ov.stroke = val;
      renderCanvas();
      if (commit) { renderShapesPane(); pushHistory(); }
    }));
    card.appendChild(stField);

    // Stroke width
    const swField = document.createElement("div");
    swField.className = "field";
    const swVal = document.createElement("strong");
    swVal.textContent = `${Number(ov.strokeWidth ?? 2).toFixed(1)} px`;
    const swLbl = document.createElement("label");
    swLbl.innerHTML = `<span>Độ dày nét</span>`; swLbl.appendChild(swVal);
    const swInp = document.createElement("input");
    swInp.type = "range"; swInp.min = "0.5"; swInp.max = "12"; swInp.step = "0.5"; swInp.value = String(ov.strokeWidth ?? 2);
    swInp.addEventListener("input", (e) => {
      ov.strokeWidth = Number(e.target.value);
      swVal.textContent = `${ov.strokeWidth.toFixed(1)} px`;
      renderCanvas();
    });
    swInp.addEventListener("change", pushHistory);
    swField.appendChild(swLbl); swField.appendChild(swInp);
    card.appendChild(swField);

    // Dash style
    const dashField = document.createElement("div");
    dashField.className = "field";
    dashField.innerHTML = `<label>Kiểu nét</label>`;
    const dashSel = document.createElement("select");
    [["raw", "Mặc định sơ đồ"], ["solid", "Nét liền (Solid)"], ["dashed", "Nét đứt (Dashed)"], ["dotted", "Nét chấm (Dotted)"], ["dashdot", "Chấm – gạch (Dash-dot)"]].forEach(([v, t]) => {
      dashSel.add(new Option(t, v, false, (ov.dash || "raw") === v));
    });
    dashSel.addEventListener("change", (e) => {
      if (e.target.value === "raw") delete ov.dash;
      else ov.dash = e.target.value;
      renderCanvas(); pushHistory();
    });
    dashField.appendChild(dashSel);
    card.appendChild(dashField);

    // Area Fill & Radius
    if (isArea) {
      const flField = document.createElement("div");
      flField.className = "field";
      flField.innerHTML = `<label><span>Màu nền ô / hình</span><strong>${ov.fill === "none" ? "Trong suốt" : (ov.fill ? resolvePreviewHex(ov.fill).toUpperCase() : "Mặc định")}</strong></label>`;
      flField.appendChild(renderSwatchPicker(ov.fill || "bandBg", (val, commit = true) => {
        ov.fill = val;
        renderCanvas();
        if (commit) { renderShapesPane(); pushHistory(); }
      }));
      card.appendChild(flField);

      const fopField = document.createElement("div");
      fopField.className = "field";
      const fopVal = document.createElement("strong");
      fopVal.textContent = `${Math.round((ov.fillOpacity ?? 1) * 100)}%`;
      const fopLbl = document.createElement("label");
      fopLbl.innerHTML = `<span>Độ đậm nền</span>`; fopLbl.appendChild(fopVal);
      const fopInp = document.createElement("input");
      fopInp.type = "range"; fopInp.min = "0"; fopInp.max = "1"; fopInp.step = "0.05"; fopInp.value = String(ov.fillOpacity ?? 1);
      fopInp.addEventListener("input", (e) => {
        ov.fillOpacity = Number(e.target.value);
        fopVal.textContent = `${Math.round(ov.fillOpacity * 100)}%`;
        renderCanvas();
      });
      fopInp.addEventListener("change", pushHistory);
      fopField.appendChild(fopLbl); fopField.appendChild(fopInp);
      card.appendChild(fopField);

      if (elId !== "ovalLeft" && elId !== "ovalRight") {
        const radField = document.createElement("div");
        radField.className = "field";
        const radVal = document.createElement("strong");
        radVal.textContent = `${ov.radius ?? 0} px`;
        const radLbl = document.createElement("label");
        radLbl.innerHTML = `<span>Bo góc ô chữ nhật</span>`; radLbl.appendChild(radVal);
        const radInp = document.createElement("input");
        radInp.type = "range"; radInp.min = "0"; radInp.max = "40"; radInp.step = "1"; radInp.value = String(ov.radius ?? 0);
        radInp.addEventListener("input", (e) => {
          ov.radius = Number(e.target.value);
          radVal.textContent = `${ov.radius} px`;
          renderCanvas();
        });
        radInp.addEventListener("change", pushHistory);
        radField.appendChild(radLbl); radField.appendChild(radInp);
        card.appendChild(radField);
      }
    }

    // Opacity
    const opField = document.createElement("div");
    opField.className = "field";
    const opVal = document.createElement("strong");
    opVal.textContent = `${Math.round((ov.opacity ?? 1) * 100)}%`;
    const opLbl = document.createElement("label");
    opLbl.innerHTML = `<span>Độ rõ tổng thể</span>`; opLbl.appendChild(opVal);
    const opInp = document.createElement("input");
    opInp.type = "range"; opInp.min = "0.1"; opInp.max = "1"; opInp.step = "0.05"; opInp.value = String(ov.opacity ?? 1);
    opInp.addEventListener("input", (e) => {
      ov.opacity = Number(e.target.value);
      opVal.textContent = `${Math.round(ov.opacity * 100)}%`;
      renderCanvas();
    });
    opInp.addEventListener("change", pushHistory);
    opField.appendChild(opLbl); opField.appendChild(opInp);
    card.appendChild(opField);

    panes.shapes.appendChild(card);
  }

  // 2. Selected shape editor
  const sel = getSelectedShape();
  if (sel) {
    const meta = SHAPE_META[sel.kind] || SHAPE_META.rect;
    const card = document.createElement("div");
    card.className = "section-card highlight";
    const h = document.createElement("h3");
    h.className = "section-title";
    h.innerHTML = `<span>${meta.icon} Chỉnh: ${meta.label}</span>`;
    card.appendChild(h);

    // Quick actions
    const actRow = document.createElement("div");
    actRow.className = "btn-row";
    actRow.style.marginBottom = "9px";
    [
      ["Nhân đôi", () => duplicateShape(sel)],
      [sel.zLayer === "back" ? "Đưa lên trước" : "Đưa ra sau", () => {
        sel.zLayer = sel.zLayer === "back" ? "front" : "back";
        renderShapesPane(); renderCanvas(); pushHistory();
      }],
      [sel.locked ? "Mở khóa" : "Khóa", () => {
        sel.locked = !sel.locked;
        renderShapesPane(); renderCanvas(); pushHistory();
      }],
      ["Xóa", deleteSelectedShape, true],
    ].forEach(([lbl, fn, isDanger]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = isDanger ? "danger-btn" : "mini-btn";
      b.textContent = lbl;
      b.addEventListener("click", fn);
      actRow.appendChild(b);
    });
    card.appendChild(actRow);

    // Geometry coordinates
    if (meta.isArea) {
      const coords = document.createElement("div");
      coords.className = "grid-4 field";
      [["x", "X"], ["y", "Y"], ["w", "Rộng"], ["h", "Cao"]].forEach(([prop, lbl]) => {
        const w = document.createElement("div");
        const l = document.createElement("label");
        l.textContent = lbl;
        const inp = document.createElement("input");
        inp.type = "number";
        inp.value = String(Math.round(sel[prop] ?? 0));
        inp.addEventListener("input", (e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) {
            sel[prop] = (prop === "w" || prop === "h") ? Math.max(12, v) : v;
            renderCanvas();
          }
        });
        inp.addEventListener("change", pushHistory);
        w.appendChild(l); w.appendChild(inp); coords.appendChild(w);
      });
      card.appendChild(coords);
    } else if (meta.isLine) {
      const coords = document.createElement("div");
      coords.className = "grid-4 field";
      [["x1", "X1"], ["y1", "Y1"], ["x2", "X2"], ["y2", "Y2"]].forEach(([prop, lbl]) => {
        const w = document.createElement("div");
        const l = document.createElement("label");
        l.textContent = lbl;
        const inp = document.createElement("input");
        inp.type = "number";
        inp.value = String(Math.round(sel[prop] ?? 0));
        inp.addEventListener("input", (e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) { sel[prop] = v; renderCanvas(); }
        });
        inp.addEventListener("change", pushHistory);
        w.appendChild(l); w.appendChild(inp); coords.appendChild(w);
      });
      card.appendChild(coords);
    }

    // Stroke color + width + dash
    const strokeField = document.createElement("div");
    strokeField.className = "field";
    strokeField.innerHTML = `<label><span>Màu nét / viền</span><strong>${sel.stroke === "none" ? "Không viền" : resolvePreviewHex(sel.stroke).toUpperCase()}</strong></label>`;
    strokeField.appendChild(renderSwatchPicker(sel.stroke, (val, commit = true) => {
      sel.stroke = val;
      renderCanvas();
      if (commit) { renderShapesPane(); pushHistory(); }
    }));
    card.appendChild(strokeField);

    const swField = document.createElement("div");
    swField.className = "field";
    const swVal = document.createElement("strong");
    swVal.textContent = `${Number(sel.strokeWidth ?? 2.5).toFixed(1)} px`;
    const swLbl = document.createElement("label");
    swLbl.innerHTML = `<span>Độ dày nét vẽ</span>`;
    swLbl.appendChild(swVal);
    const swInp = document.createElement("input");
    swInp.type = "range"; swInp.min = "0.5"; swInp.max = "16"; swInp.step = "0.5"; swInp.value = String(sel.strokeWidth ?? 2.5);
    swInp.addEventListener("input", (e) => {
      sel.strokeWidth = Number(e.target.value);
      swVal.textContent = `${sel.strokeWidth.toFixed(1)} px`;
      renderCanvas();
    });
    swInp.addEventListener("change", pushHistory);
    swField.appendChild(swLbl); swField.appendChild(swInp);
    card.appendChild(swField);

    const dashField = document.createElement("div");
    dashField.className = "field";
    dashField.innerHTML = `<label>Kiểu nét vẽ</label>`;
    const dashSel = document.createElement("select");
    [["solid", "Nét liền (Solid)"], ["dashed", "Nét đứt (Dashed)"], ["dotted", "Nét chấm (Dotted)"], ["dashdot", "Chấm – gạch (Dash-dot)"]].forEach(([v, t]) => {
      dashSel.add(new Option(t, v, false, (sel.dash || "solid") === v));
    });
    dashSel.addEventListener("change", (e) => { sel.dash = e.target.value; renderCanvas(); pushHistory(); });
    dashField.appendChild(dashSel);
    card.appendChild(dashField);

    // Line / Pen specific controls
    if (meta.isLine || meta.isPen) {
      const mRow = document.createElement("div");
      mRow.className = "grid-2 field";
      [["markerStart", "Đầu bắt đầu"], ["markerEnd", "Đầu kết thúc"]].forEach(([prop, lbl]) => {
        const w = document.createElement("div");
        const l = document.createElement("label");
        l.textContent = lbl;
        const s = document.createElement("select");
        [["none", "Không"], ["arrow", "Mũi tên"], ["dot", "Chấm tròn"]].forEach(([v, t]) => {
          s.add(new Option(t, v, false, (sel[prop] || "none") === v));
        });
        s.addEventListener("change", (e) => { sel[prop] = e.target.value; renderCanvas(); pushHistory(); });
        w.appendChild(l); w.appendChild(s); mRow.appendChild(w);
      });
      card.appendChild(mRow);

      if (sel.kind === "line" || sel.kind === "arrow" || sel.kind === "doubleArrow") {
        const cvRow = document.createElement("div");
        cvRow.className = "field";
        cvRow.innerHTML = `<label>Độ cong đường</label>`;
        const cvSel = document.createElement("select");
        [["straight", "Thẳng"], ["curved", "Cong mềm (Quadratic)"]].forEach(([v, t]) => {
          cvSel.add(new Option(t, v, false, (sel.curve || "straight") === v));
        });
        cvSel.addEventListener("change", (e) => { sel.curve = e.target.value; renderCanvas(); pushHistory(); });
        cvRow.appendChild(cvSel);
        card.appendChild(cvRow);
      }

      if (meta.isPen) {
        const smRow = document.createElement("div");
        smRow.className = "toggle-row";
        smRow.innerHTML = `<label for="chkPenSmooth">Làm mượt nét vẽ tay</label>`;
        const smChk = document.createElement("input");
        smChk.type = "checkbox"; smChk.id = "chkPenSmooth";
        smChk.checked = sel.smooth !== false;
        smChk.addEventListener("change", (e) => { sel.smooth = e.target.checked; renderCanvas(); pushHistory(); });
        smRow.appendChild(smChk);
        card.appendChild(smRow);
      }
    }

    // Area shape Fill, Radius & Rotation
    if (meta.isArea) {
      const fillField = document.createElement("div");
      fillField.className = "field";
      fillField.innerHTML = `<label><span>Màu nền hình</span><strong>${sel.fill === "none" ? "Trong suốt" : resolvePreviewHex(sel.fill).toUpperCase()}</strong></label>`;
      fillField.appendChild(renderSwatchPicker(sel.fill ?? "none", (val, commit = true) => {
        sel.fill = val;
        renderCanvas();
        if (commit) { renderShapesPane(); pushHistory(); }
      }));
      card.appendChild(fillField);

      const fopField = document.createElement("div");
      fopField.className = "field";
      const fopVal = document.createElement("strong");
      fopVal.textContent = `${Math.round((sel.fillOpacity ?? 1) * 100)}%`;
      const fopLbl = document.createElement("label");
      fopLbl.innerHTML = `<span>Độ đậm nền</span>`;
      fopLbl.appendChild(fopVal);
      const fopInp = document.createElement("input");
      fopInp.type = "range"; fopInp.min = "0"; fopInp.max = "1"; fopInp.step = "0.05"; fopInp.value = String(sel.fillOpacity ?? 1);
      fopInp.addEventListener("input", (e) => {
        sel.fillOpacity = Number(e.target.value);
        fopVal.textContent = `${Math.round(sel.fillOpacity * 100)}%`;
        renderCanvas();
      });
      fopInp.addEventListener("change", pushHistory);
      fopField.appendChild(fopLbl); fopField.appendChild(fopInp);
      card.appendChild(fopField);

      if (sel.kind === "rect" || sel.kind === "roundRect") {
        const radField = document.createElement("div");
        radField.className = "field";
        const radVal = document.createElement("strong");
        radVal.textContent = `${sel.radius ?? 0} px`;
        const radLbl = document.createElement("label");
        radLbl.innerHTML = `<span>Bo góc hình</span>`;
        radLbl.appendChild(radVal);
        const radInp = document.createElement("input");
        radInp.type = "range"; radInp.min = "0"; radInp.max = "60"; radInp.step = "1"; radInp.value = String(sel.radius ?? 0);
        radInp.addEventListener("input", (e) => {
          sel.radius = Number(e.target.value);
          radVal.textContent = `${sel.radius} px`;
          renderCanvas();
        });
        radInp.addEventListener("change", pushHistory);
        radField.appendChild(radLbl); radField.appendChild(radInp);
        card.appendChild(radField);
      }

      const rotField = document.createElement("div");
      rotField.className = "field";
      const rotVal = document.createElement("strong");
      rotVal.textContent = `${sel.rotation ?? 0}°`;
      const rotLbl = document.createElement("label");
      rotLbl.innerHTML = `<span>Góc xoay</span>`;
      rotLbl.appendChild(rotVal);
      const rotInp = document.createElement("input");
      rotInp.type = "range"; rotInp.min = "-180"; rotInp.max = "180"; rotInp.step = "5"; rotInp.value = String(sel.rotation ?? 0);
      rotInp.addEventListener("input", (e) => {
        sel.rotation = Number(e.target.value);
        rotVal.textContent = `${sel.rotation}°`;
        renderCanvas();
      });
      rotInp.addEventListener("change", pushHistory);
      rotField.appendChild(rotLbl); rotField.appendChild(rotInp);
      card.appendChild(rotField);
    }

    // Overall opacity
    const opField = document.createElement("div");
    opField.className = "field";
    const opVal = document.createElement("strong");
    opVal.textContent = `${Math.round((sel.opacity ?? 1) * 100)}%`;
    const opLbl = document.createElement("label");
    opLbl.innerHTML = `<span>Độ rõ tổng thể</span>`;
    opLbl.appendChild(opVal);
    const opInp = document.createElement("input");
    opInp.type = "range"; opInp.min = "0.1"; opInp.max = "1"; opInp.step = "0.05"; opInp.value = String(sel.opacity ?? 1);
    opInp.addEventListener("input", (e) => {
      sel.opacity = Number(e.target.value);
      opVal.textContent = `${Math.round(sel.opacity * 100)}%`;
      renderCanvas();
    });
    opInp.addEventListener("change", pushHistory);
    opField.appendChild(opLbl); opField.appendChild(opInp);
    card.appendChild(opField);

    // Optional text inside shape / midpoint label on line
    if (!meta.isPen) {
      const lblField = document.createElement("div");
      lblField.className = "field";
      lblField.innerHTML = `<label>${meta.isLine ? "Nhãn giữa đường (tùy chọn)" : "Chữ bên trong hình (tùy chọn)"}</label>`;
      const ta = document.createElement("textarea");
      ta.value = sel.label ?? "";
      ta.placeholder = "Nhập chữ...";
      ta.addEventListener("input", (e) => {
        sel.label = e.target.value;
        renderCanvas();
        clearTimeout(inputHistoryTimer);
        inputHistoryTimer = setTimeout(pushHistory, 350);
      });
      lblField.appendChild(ta);
      card.appendChild(lblField);

      const txtCfg = document.createElement("div");
      txtCfg.className = "grid-2 field";
      const fsWrap = document.createElement("div");
      fsWrap.innerHTML = `<label>Cỡ chữ (px)</label>`;
      const fsInp = document.createElement("input");
      fsInp.type = "number"; fsInp.min = "8"; fsInp.max = "48"; fsInp.value = String(sel.labelSize ?? 14);
      fsInp.addEventListener("input", (e) => {
        sel.labelSize = Math.max(8, Math.min(48, Number(e.target.value) || 14));
        renderCanvas();
      });
      fsInp.addEventListener("change", pushHistory);
      fsWrap.appendChild(fsInp);

      const lcWrap = document.createElement("div");
      lcWrap.innerHTML = `<label>Màu chữ</label>`;
      const lcSel = document.createElement("select");
      [
        ["obsidian", "Graphite Obsidian"],
        ["duocK", "Petrol Teal"],
        ["duocS", "Turquoise đậm"],
        ["learner", "Plum (Người học)"],
        ["expert", "Bronze (Chuyên gia)"],
        ["#FFFFFF", "Trắng"],
      ].forEach(([v, t]) => lcSel.add(new Option(t, v, false, (sel.labelColor || "obsidian") === v)));
      lcSel.addEventListener("change", (e) => { sel.labelColor = e.target.value; renderCanvas(); pushHistory(); });
      lcWrap.appendChild(lcSel);
      txtCfg.appendChild(fsWrap); txtCfg.appendChild(lcWrap);
      card.appendChild(txtCfg);
    }

    panes.shapes.appendChild(card);
  }

  // 3. List of existing shapes (with multi-select checkboxes)
  const listCard = document.createElement("div");
  listCard.className = "section-card";
  const lHead = document.createElement("h3");
  lHead.className = "section-title";
  const selectedShapeCount = shapes.filter((s) => selectedIds.has(`shape:${s.id}`)).length;
  lHead.innerHTML = `<span>Các hình đã thêm (${shapes.length})</span>`;
  if (shapes.length > 0) {
    const hBtns = document.createElement("div");
    hBtns.style.display = "flex";
    hBtns.style.gap = "4px";
    const selAllBtn = document.createElement("button");
    selAllBtn.type = "button";
    selAllBtn.className = "tiny-icon-btn";
    const allChecked = selectedShapeCount === shapes.length;
    selAllBtn.textContent = allChecked ? "Bỏ chọn" : "Chọn hết";
    selAllBtn.addEventListener("click", () => {
      if (allChecked) {
        shapes.forEach((s) => selectedIds.delete(`shape:${s.id}`));
      } else {
        shapes.forEach((s) => selectedIds.add(`shape:${s.id}`));
      }
      syncSelectionUi();
      renderShapesPane();
      renderCanvas();
    });
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "danger-btn";
    clearBtn.textContent = selectedShapeCount > 0 ? `Xóa chọn (${selectedShapeCount})` : "Xóa hết";
    clearBtn.addEventListener("click", () => {
      if (selectedShapeCount > 0) {
        const dropIds = new Set(shapes.filter((s) => selectedIds.has(`shape:${s.id}`)).map((s) => s.id));
        state.shapes = state.shapes.filter((s) => !dropIds.has(s.id));
        dropIds.forEach((id) => selectedIds.delete(`shape:${id}`));
        syncSelectionUi();
        renderShapesPane();
        renderCanvas();
        pushHistory();
        showToast(`Đã xóa ${dropIds.size} hình đã chọn (Ctrl/⌘+Z hoàn tác)`);
      } else {
        const total = state.shapes.length;
        state.shapes = [];
        [...selectedIds].forEach((id) => { if (id.startsWith("shape:")) selectedIds.delete(id); });
        syncSelectionUi();
        renderShapesPane();
        renderCanvas();
        pushHistory();
        showToast(`Đã xóa toàn bộ ${total} hình vẽ tùy chỉnh`);
      }
    });
    hBtns.appendChild(selAllBtn);
    hBtns.appendChild(clearBtn);
    lHead.appendChild(hBtns);
  }
  listCard.appendChild(lHead);

  if (shapes.length === 0) {
    const empty = document.createElement("div");
    empty.style.color = "#666B6D";
    empty.style.fontSize = "11.5px";
    empty.textContent = "Chưa có hình hay nét vẽ nào. Chọn công cụ phía trên để kéo vẽ trực tiếp hoặc nhấn nút chèn nhanh.";
    listCard.appendChild(empty);
  } else {
    [...shapes].reverse().forEach((s) => {
      const meta = SHAPE_META[s.kind] || SHAPE_META.rect;
      const isChecked = selectedIds.has(`shape:${s.id}`);
      const item = document.createElement("div");
      item.className = "shape-list-item" + (isChecked ? " selected" : "");
      item.addEventListener("click", (e) => {
        if (e.shiftKey || e.metaKey || e.ctrlKey) {
          setSelected(`shape:${s.id}`, false, { toggle: true });
        } else {
          selectSingle(`shape:${s.id}`);
          renderCanvas();
        }
        renderShapesPane();
      });

      const left = document.createElement("div");
      left.className = "shape-list-meta";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.className = "shape-check";
      chk.checked = isChecked;
      chk.title = "Chọn để xóa hoặc chỉnh hàng loạt";
      chk.addEventListener("click", (e) => {
        e.stopPropagation();
        if (chk.checked) selectedIds.add(`shape:${s.id}`);
        else selectedIds.delete(`shape:${s.id}`);
        syncSelectionUi();
        renderShapesPane();
        renderCanvas();
      });
      const dot = document.createElement("span");
      dot.className = "shape-dot";
      dot.style.background = s.fill && s.fill !== "none" ? resolvePreviewHex(s.fill) : resolvePreviewHex(s.stroke);
      const title = document.createElement("span");
      title.className = "shape-list-title";
      title.textContent = `${meta.icon} ${s.label ? s.label.replaceAll("\n", " ") : meta.label}${s.zLayer === "back" ? " (sau)" : ""}${s.locked ? " 🔒" : ""}`;
      left.appendChild(chk); left.appendChild(dot); left.appendChild(title);

      const acts = document.createElement("div");
      acts.className = "shape-list-actions";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "tiny-icon-btn del";
      del.title = "Xóa";
      del.textContent = "✕";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        state.shapes = state.shapes.filter((x) => x.id !== s.id);
        selectedIds.delete(`shape:${s.id}`);
        syncSelectionUi();
        renderShapesPane(); renderCanvas(); pushHistory();
      });
      acts.appendChild(del);
      item.appendChild(left); item.appendChild(acts);
      listCard.appendChild(item);
    });
  }
  panes.shapes.appendChild(listCard);
}

function renderAllPanes() {
  renderContentPane();
  renderColorsPane();
  renderLayoutPane();
  renderLayersPane();
  renderShapesPane();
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
  if (state.layoutType === "slo_cross") {
    if (step === 1) {
      Object.assign(L, {
        header: true, horizontalBand: true, verticalBand: true, ovals: true, disposition: true,
        leftPole: true, rightPole: true, coreArcs: true,
        learnersInner: false, expertsInner: false, skillsOuter: false, knowledgeOuter: false,
        callouts: false, legendStrip: false, caption: true, annotations: false,
      });
    } else if (step === 2) {
      Object.assign(L, {
        header: true, horizontalBand: true, verticalBand: true, ovals: true, disposition: true,
        leftPole: true, rightPole: true, coreArcs: true,
        learnersInner: false, expertsInner: true, skillsOuter: false, knowledgeOuter: false,
        callouts: true, callout1: true, callout2: true, callout3: false, callout4: false,
        legendStrip: false, caption: true, annotations: false,
      });
    } else if (step === 3) {
      Object.assign(L, {
        header: true, horizontalBand: true, verticalBand: true, ovals: true, disposition: true,
        leftPole: true, rightPole: true, coreArcs: true,
        learnersInner: true, expertsInner: true, skillsOuter: false, knowledgeOuter: false,
        callouts: true, callout1: true, callout2: true, callout3: true, callout4: true,
        legendStrip: true, caption: true, annotations: false,
      });
    } else if (step === 4) {
      Object.assign(L, {
        header: true, horizontalBand: true, verticalBand: true, ovals: true, disposition: true,
        leftPole: true, rightPole: true, coreArcs: true,
        learnersInner: true, expertsInner: true, skillsOuter: true, knowledgeOuter: true,
        callouts: true, callout1: true, callout2: true, callout3: true, callout4: true,
        legendStrip: true, caption: true, annotations: false,
      });
    } else {
      Object.assign(L, { ...DEFAULT_LAYERS });
    }
    L.snapGrid = keepGrid;
    syncStepButtons(step);
    renderLayersPane();
    renderCanvas();
    pushHistory();
    return;
  }
  if (step === 1) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, leftPole: true, rightPole: true, coreArcs: true,
      learnersOuter: false, expertsOuter: false,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: false, caption: true, annotations: false,
    });
  } else if (step === 2) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, leftPole: true, rightPole: true, coreArcs: true,
      learnersOuter: false, expertsOuter: true,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: false, caption: true, annotations: false,
    });
  } else if (step === 3) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, leftPole: true, rightPole: true, coreArcs: true,
      learnersOuter: true, expertsOuter: true,
      skillsInner: false, knowledgeInner: false, attitudeRight: false,
      competencyPanel: false, mergeConnectors: false, legendStrip: true, caption: true, annotations: false,
    });
  } else if (step === 4) {
    Object.assign(L, {
      header: true, horizontalBand: true, ovals: true, ovalLabels: true, leftPole: true, rightPole: true, coreArcs: true,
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
  const rawPt = clientToSvg(e.clientX, e.clientY);
  const snap = (v) => (state.layers.snapGrid ? Math.round(v / 10) * 10 : v);

  // A. Drawing Tool Mode (click-and-drag create shape/line/pen)
  if (activeTool !== "select") {
    const startX = snap(rawPt.x);
    const startY = snap(rawPt.y);
    previewShape = createShapeObject(activeTool, startX, startY, startX, startY);
    dragCtx = {
      type: "draw",
      tool: activeTool,
      startX,
      startY,
      moved: false,
    };
    svgEl.setPointerCapture(e.pointerId);
    renderCanvas();
    return;
  }

  // B. Shape resize or endpoint handle
  const handleEl = e.target.closest("[data-shape-handle]");
  if (handleEl) {
    const [sid, hKey] = handleEl.dataset.shapeHandle.split(":");
    const shape = (state.shapes || []).find((s) => s.id === sid);
    if (shape && !shape.locked) {
      dragCtx = {
        type: "shapeHandle",
        shape,
        handle: hKey,
        start: rawPt,
        orig: structuredClone(shape),
        moved: false,
      };
      svgEl.setPointerCapture(e.pointerId);
      return;
    }
  }

  // C. Standard Selection / Multi-Select / Marquee / Dragging
  const dragEl = e.target.closest("[data-drag]");
  const nodeEl = e.target.closest("[data-node]");
  const multiMod = e.shiftKey || e.metaKey || e.ctrlKey;

  if (!nodeEl && !dragEl) {
    marqueeBox = { x: rawPt.x, y: rawPt.y, w: 0, h: 0 };
    dragCtx = {
      type: "marquee",
      startSvg: rawPt,
      startClient: { x: e.clientX, y: e.clientY },
      additive: multiMod,
      baseSelection: new Set(multiMod ? selectedIds : []),
      moved: false,
    };
    svgEl.setPointerCapture(e.pointerId);
    return;
  }

  const nodeId = nodeEl ? nodeEl.dataset.node : dragEl.dataset.drag;
  if (multiMod) {
    setSelected(nodeId, false, { toggle: true });
    if (activeTab === "shapes") renderShapesPane();
    return;
  }
  if (!selectedIds.has(nodeId)) {
    setSelected(nodeId, false);
  } else {
    syncSelectionUi();
    renderCanvas();
  }
  if (nodeId.startsWith("shape:") && activeTab === "shapes") renderShapesPane();

  if (!dragEl) {
    setSelected(nodeId, true);
    return;
  }

  const dragKey = dragEl.dataset.drag;
  if (selectedIds.size > 1 && (dragKey.startsWith("shape:") || dragKey.startsWith("note:"))) {
    const items = [];
    selectedIds.forEach((id) => {
      if (id.startsWith("shape:")) {
        const s = (state.shapes || []).find((x) => x.id === id.slice(6));
        if (s && !s.locked) items.push({ kind: "shape", ref: s, orig: structuredClone(s) });
      } else if (id.startsWith("note:")) {
        const n = (state.annotations || []).find((x) => x.id === id.slice(5));
        if (n) items.push({ kind: "note", ref: n, origX: n.x, origY: n.y });
      }
    });
    if (items.length > 0) {
      dragCtx = { type: "multiMove", items, start: rawPt, moved: false };
      svgEl.setPointerCapture(e.pointerId);
      return;
    }
  }

  if (dragKey.startsWith("shape:")) {
    const id = dragKey.slice(6);
    const shape = (state.shapes || []).find((s) => s.id === id);
    if (!shape) return;
    if (shape.locked) {
      setSelected(dragKey, true);
      return;
    }
    dragCtx = { type: "shapeMove", shape, start: rawPt, orig: structuredClone(shape), moved: false };
  } else if (dragKey.startsWith("note:")) {
    const id = dragKey.slice(5);
    const note = state.annotations.find((n) => n.id === id);
    if (!note) return;
    dragCtx = { type: "note", note, start: rawPt, origX: note.x, origY: note.y, moved: false };
  } else {
    const cur = state.offsets[dragKey] || { dx: 0, dy: 0 };
    dragCtx = { type: "node", key: dragKey, start: rawPt, origX: cur.dx, origY: cur.dy, moved: false };
  }
  svgEl.setPointerCapture(e.pointerId);
});

svgEl.addEventListener("pointermove", (e) => {
  if (!dragCtx) return;
  const cur = clientToSvg(e.clientX, e.clientY);
  const snap = (v) => (state.layers.snapGrid ? Math.round(v / 10) * 10 : v);

  if (dragCtx.type === "marquee") {
    const dx = cur.x - dragCtx.startSvg.x;
    const dy = cur.y - dragCtx.startSvg.y;
    if (Math.hypot(dx, dy) > 5) dragCtx.moved = true;
    marqueeBox = {
      x: Math.min(dragCtx.startSvg.x, cur.x),
      y: Math.min(dragCtx.startSvg.y, cur.y),
      w: Math.abs(dx),
      h: Math.abs(dy),
    };
    const mLeft = Math.min(dragCtx.startClient.x, e.clientX);
    const mRight = Math.max(dragCtx.startClient.x, e.clientX);
    const mTop = Math.min(dragCtx.startClient.y, e.clientY);
    const mBottom = Math.max(dragCtx.startClient.y, e.clientY);
    const nextSel = new Set(dragCtx.baseSelection);
    if (dragCtx.moved) {
      svgEl.querySelectorAll("[data-node]").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        const intersects = !(r.right < mLeft || r.left > mRight || r.bottom < mTop || r.top > mBottom);
        if (intersects) nextSel.add(el.dataset.node);
      });
    }
    selectedIds = nextSel;
    syncSelectionUi();
    renderDiagram(svgEl, state, selectedIds, null, marqueeBox);
    return;
  }

  if (dragCtx.type === "draw" && previewShape) {
    const { w: cw, h: ch } = getCanvasSize(state);
    const cx = snap(Math.max(10, Math.min(cw - 10, cur.x)));
    const cy = snap(Math.max(10, Math.min(ch - 10, cur.y)));
    if (Math.hypot(cx - dragCtx.startX, cy - dragCtx.startY) > 6) dragCtx.moved = true;

    if (dragCtx.tool === "pen") {
      const last = previewShape.points[previewShape.points.length - 1];
      if (Math.hypot(cur.x - last.x, cur.y - last.y) >= 3) {
        previewShape.points.push({ x: Math.max(10, Math.min(cw - 10, cur.x)), y: Math.max(10, Math.min(ch - 10, cur.y)) });
      }
    } else if (SHAPE_META[dragCtx.tool]?.isLine) {
      let ex = cx, ey = cy;
      if (e.shiftKey) {
        const dx = ex - dragCtx.startX, dy = ey - dragCtx.startY;
        const len = Math.hypot(dx, dy);
        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        ex = dragCtx.startX + Math.cos(angle) * len;
        ey = dragCtx.startY + Math.sin(angle) * len;
      }
      previewShape.x2 = ex;
      previewShape.y2 = ey;
    } else {
      let w = cx - dragCtx.startX;
      let h = cy - dragCtx.startY;
      if (e.shiftKey) {
        const sz = Math.max(Math.abs(w), Math.abs(h));
        w = w < 0 ? -sz : sz;
        h = h < 0 ? -sz : sz;
      }
      previewShape.x = w < 0 ? dragCtx.startX + w : dragCtx.startX;
      previewShape.y = h < 0 ? dragCtx.startY + h : dragCtx.startY;
      previewShape.w = Math.max(4, Math.abs(w));
      previewShape.h = Math.max(4, Math.abs(h));
    }
    renderDiagram(svgEl, state, selectedIds, previewShape);
    return;
  }

  if (dragCtx.type === "shapeHandle") {
    dragCtx.moved = true;
    const s = dragCtx.shape;
    const o = dragCtx.orig;
    const { w: cw, h: ch } = getCanvasSize(state);
    const hx = snap(Math.max(10, Math.min(cw - 10, cur.x)));
    const hy = snap(Math.max(10, Math.min(ch - 10, cur.y)));
    if (dragCtx.handle === "p1") {
      s.x1 = hx; s.y1 = hy;
    } else if (dragCtx.handle === "p2") {
      s.x2 = hx; s.y2 = hy;
    } else {
      let left = o.x, right = o.x + o.w, top = o.y, bot = o.y + o.h;
      if (dragCtx.handle.includes("w")) left = Math.min(right - 16, hx);
      if (dragCtx.handle.includes("e")) right = Math.max(left + 16, hx);
      if (dragCtx.handle.includes("n")) top = Math.min(bot - 16, hy);
      if (dragCtx.handle.includes("s")) bot = Math.max(top + 16, hy);
      s.x = left; s.y = top; s.w = right - left; s.h = bot - top;
    }
    renderDiagram(svgEl, state, selectedIds);
    return;
  }

  let deltaX = cur.x - dragCtx.start.x;
  let deltaY = cur.y - dragCtx.start.y;
  if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) dragCtx.moved = true;

  if (dragCtx.type === "multiMove") {
    const dx = state.layers.snapGrid ? Math.round(deltaX / 10) * 10 : deltaX;
    const dy = state.layers.snapGrid ? Math.round(deltaY / 10) * 10 : deltaY;
    dragCtx.items.forEach((item) => {
      if (item.kind === "note") {
        item.ref.x = Math.max(40, Math.min(1720, item.origX + dx));
        item.ref.y = Math.max(40, Math.min(1020, item.origY + dy));
      } else {
        const s = item.ref;
        const o = item.orig;
        if (SHAPE_META[s.kind]?.isLine) {
          s.x1 = o.x1 + dx; s.y1 = o.y1 + dy; s.x2 = o.x2 + dx; s.y2 = o.y2 + dy;
        } else if (s.kind === "pen") {
          s.points = o.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
        } else {
          s.x = o.x + dx; s.y = o.y + dy;
        }
      }
    });
    renderDiagram(svgEl, state, selectedIds);
    return;
  }

  if (dragCtx.type === "shapeMove") {
    const s = dragCtx.shape;
    const o = dragCtx.orig;
    const dx = state.layers.snapGrid ? Math.round(deltaX / 10) * 10 : deltaX;
    const dy = state.layers.snapGrid ? Math.round(deltaY / 10) * 10 : deltaY;
    if (SHAPE_META[s.kind]?.isLine) {
      s.x1 = o.x1 + dx; s.y1 = o.y1 + dy; s.x2 = o.x2 + dx; s.y2 = o.y2 + dy;
    } else if (s.kind === "pen") {
      s.points = o.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    } else {
      s.x = o.x + dx; s.y = o.y + dy;
    }
    renderDiagram(svgEl, state, selectedIds);
    return;
  }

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
  renderDiagram(svgEl, state, selectedIds);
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

  if (ctx.type === "marquee") {
    marqueeBox = null;
    if (!ctx.moved && !ctx.additive) {
      clearSelection();
    } else {
      syncSelectionUi();
    }
    if (activeTab === "shapes") renderShapesPane();
    renderCanvas();
    return;
  }

  if (ctx.type === "multiMove") {
    if (ctx.moved) {
      scheduleSave();
      pushHistory();
      if (activeTab === "shapes") renderShapesPane();
    }
    return;
  }

  if (ctx.type === "draw" && previewShape) {
    const newShape = previewShape;
    previewShape = null;
    if (!ctx.moved) {
      // Single click drops a sensible default size centered at click point
      if (SHAPE_META[newShape.kind]?.isLine) {
        newShape.x1 = ctx.startX - 90; newShape.y1 = ctx.startY;
        newShape.x2 = ctx.startX + 90; newShape.y2 = ctx.startY;
      } else if (newShape.kind === "pen") {
        // Skip tiny single-dot accidental tap
        renderCanvas();
        return;
      } else {
        newShape.x = ctx.startX - 75; newShape.y = ctx.startY - 42;
        newShape.w = 150; newShape.h = 84;
      }
    }
    state.shapes.push(newShape);
    state.layers.shapes = true;
    selectSingle(`shape:${newShape.id}`);
    if (newShape.kind !== "pen") setTool("select");
    setActiveTab("shapes");
    renderShapesPane();
    renderLayersPane();
    renderCanvas();
    pushHistory();
    showToast(`Đã vẽ ${SHAPE_META[newShape.kind]?.label || "hình"} — chỉnh chi tiết ở bảng bên phải`);
    return;
  }

  if (ctx.type === "shapeHandle" || ctx.type === "shapeMove") {
    if (ctx.moved) {
      scheduleSave();
      pushHistory();
      if (activeTab === "shapes") renderShapesPane();
    } else if (ctx.shape) {
      setSelected(`shape:${ctx.shape.id}`, true);
    }
    return;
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
  clearSelection();
  syncStepButtons(5);
  renderAllPanes();
  renderCanvas();
  applyZoom();
  pushHistory();
  showToast(`Đã chuyển mẫu: ${PRESETS[key].name}`);
});

btnReset.addEventListener("click", () => {
  state = createInitialState(presetSelect.value);
  clearSelection();
  syncStepButtons(5);
  renderAllPanes();
  renderCanvas();
  applyZoom();
  pushHistory();
  showToast("Đã khôi phục preset về mặc định gốc");
});

btnDeleteSelected.addEventListener("click", deleteAllSelected);

btnUndo.addEventListener("click", () => {
  if (historyIdx <= 0) return;
  historyIdx -= 1;
  state = structuredClone(history[historyIdx]);
  clearSelection();
  presetSelect.value = PRESETS[state.presetKey] ? state.presetKey : "canonical_vi";
  renderAllPanes();
  renderCanvas();
  updateHistoryButtons();
});

btnRedo.addEventListener("click", () => {
  if (historyIdx >= history.length - 1) return;
  historyIdx += 1;
  state = structuredClone(history[historyIdx]);
  clearSelection();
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

if (drawToolbar) {
  drawToolbar.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => setTool(btn.dataset.tool));
  });
}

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
    clearSelection();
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
    if (activeTool !== "select") {
      setTool("select");
      renderCanvas();
    } else {
      setSelected(null, false);
      if (activeTab === "shapes") renderShapesPane();
    }
    return;
  }
  if (!typing && e.key.toLowerCase() === "v" && !mod) {
    setTool("select");
    return;
  }
  if (!typing && mod && e.key.toLowerCase() === "a") {
    e.preventDefault();
    selectedIds.clear();
    const hasCustom = (state.shapes || []).length > 0 || (state.annotations || []).length > 0;
    if (hasCustom) {
      if (state.layers.shapes !== false) (state.shapes || []).forEach((s) => selectedIds.add(`shape:${s.id}`));
      if (state.layers.annotations !== false) (state.annotations || []).forEach((n) => selectedIds.add(`note:${n.id}`));
    } else {
      svgEl.querySelectorAll("[data-node]").forEach((el) => selectedIds.add(el.dataset.node));
    }
    syncSelectionUi();
    renderShapesPane();
    renderCanvas();
    if (selectedIds.size > 0) showToast(`Đã chọn ${selectedIds.size} thành phần (nhấn Delete để xóa)`);
    return;
  }
  if (!typing && (e.key === "Delete" || e.key === "Backspace")) {
    if (selectedIds.size > 0) {
      e.preventDefault();
      deleteAllSelected();
    }
    return;
  }
  if (!typing && mod && e.key.toLowerCase() === "d") {
    const sh = getSelectedShape();
    if (sh) {
      e.preventDefault();
      duplicateShape(sh);
    }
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

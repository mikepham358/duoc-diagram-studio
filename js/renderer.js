// Pure W3C SVG 2.0 renderer for ĐƯỢC Paradigm Studio (v1.4)
// Exact 100x coordinate parity with Canonical_Model_v1.4 (1760 x 1060 viewBox)

const W = 1760;
const H = 1060;
const PT = 100 / 72; // 1 matplotlib pt = 1.3889 SVG px at 17.6x10.6 in -> 1760x1060

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fmt(n) {
  return Number(n).toFixed(2).replace(/\.00$/, "");
}

function dash(patternArr, style) {
  const s = style.dashScale ?? 1;
  return patternArr.map((v) => fmt(v * PT * s)).join(",");
}

function multilineText({ x, y, text, fontSize, fontFamily, fontWeight = "normal", fontStyle = "normal", fill = "#1F2426", anchor = "middle", lineHeight = 1.2, opacity = 1, extra = "" }) {
  const lines = String(text ?? "").split("\n");
  const lh = fontSize * lineHeight;
  const startY = y - ((lines.length - 1) * lh) / 2;
  const tspans = lines
    .map((line, i) => `<tspan x="${fmt(x)}" y="${fmt(startY + i * lh)}">${esc(line)}</tspan>`)
    .join("");
  const opAttr = opacity < 1 ? ` opacity="${fmt(opacity)}"` : "";
  return `<text font-family="${esc(fontFamily)}" font-size="${fmt(fontSize)}" font-weight="${fontWeight}" font-style="${fontStyle}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="central"${opAttr}${extra}>${tspans}</text>`;
}

function markerDef(id, color, scale = 1) {
  const len = 13 * scale;
  const wid = 11 * scale;
  return `<marker id="${id}" viewBox="0 0 12 10" refX="10.2" refY="5" markerWidth="${fmt(wid)}" markerHeight="${fmt(len)}" orient="auto" markerUnits="userSpaceOnUse">
    <path d="M0,0.8 L11,5 L0,9.2 Z" fill="${color}"/>
  </marker>`;
}

function arcPath(cx, cy, r, startDeg, endDeg) {
  // Degrees in standard math coordinates (0=right, 90=up), converted to SVG (Y down)
  const rad = (d) => (d * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy - r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy - r * Math.sin(rad(endDeg));
  const sweep = startDeg > endDeg ? 1 : 0;
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${fmt(x1)} ${fmt(y1)} A ${fmt(r)} ${fmt(r)} 0 ${large} ${sweep} ${fmt(x2)} ${fmt(y2)}`;
}

function resolveColor(colors, key) {
  if (!key || key === "none") return "none";
  return colors[key] || key || "#12A8AE";
}

function shapeDashArray(dashKey, strokeWidth = 2) {
  const sw = Math.max(1, Number(strokeWidth) || 2);
  if (dashKey === "dashed") return `${fmt(sw * 4)},${fmt(sw * 2.6)}`;
  if (dashKey === "dotted") return `${fmt(Math.max(1, sw * 0.9))},${fmt(sw * 2.2)}`;
  if (dashKey === "dashdot") return `${fmt(sw * 4.5)},${fmt(sw * 2.1)},${fmt(Math.max(1, sw * 0.9))},${fmt(sw * 2.1)}`;
  return "";
}

export function getShapeBounds(s) {
  if (["line", "arrow", "doubleArrow", "elbow"].includes(s.kind)) {
    const minX = Math.min(s.x1, s.x2);
    const minY = Math.min(s.y1, s.y2);
    return { x: minX, y: minY, w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) };
  }
  if (s.kind === "pen" && Array.isArray(s.points) && s.points.length > 0) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of s.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  return { x: s.x ?? 0, y: s.y ?? 0, w: Math.max(4, s.w ?? 100), h: Math.max(4, s.h ?? 60) };
}

function shapeMarkerDefs(shapes, colors) {
  const out = [];
  for (const s of shapes) {
    if (!["line", "arrow", "doubleArrow", "elbow", "pen"].includes(s.kind)) continue;
    const stroke = resolveColor(colors, s.stroke || "duocPrimary");
    if (stroke === "none") continue;
    const sw = Math.max(1, Number(s.strokeWidth) || 2.5);
    const sz = Math.max(7, sw * 3.8);
    if (s.markerStart === "arrow") {
      out.push(`<marker id="sm-${esc(s.id)}-s" viewBox="0 0 12 10" refX="1.8" refY="5" markerWidth="${fmt(sz)}" markerHeight="${fmt(sz * 0.9)}" orient="auto" markerUnits="userSpaceOnUse"><path d="M11,0.8 L0.8,5 L11,9.2 Z" fill="${stroke}"/></marker>`);
    } else if (s.markerStart === "dot") {
      const ds = Math.max(5, sw * 2.5);
      out.push(`<marker id="sm-${esc(s.id)}-s" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="${fmt(ds)}" markerHeight="${fmt(ds)}" orient="auto" markerUnits="userSpaceOnUse"><circle cx="5" cy="5" r="4" fill="${stroke}"/></marker>`);
    }
    if (s.markerEnd === "arrow") {
      out.push(`<marker id="sm-${esc(s.id)}-e" viewBox="0 0 12 10" refX="10.2" refY="5" markerWidth="${fmt(sz)}" markerHeight="${fmt(sz * 0.9)}" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0.8 L11,5 L0,9.2 Z" fill="${stroke}"/></marker>`);
    } else if (s.markerEnd === "dot") {
      const ds = Math.max(5, sw * 2.5);
      out.push(`<marker id="sm-${esc(s.id)}-e" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="${fmt(ds)}" markerHeight="${fmt(ds)}" orient="auto" markerUnits="userSpaceOnUse"><circle cx="5" cy="5" r="4" fill="${stroke}"/></marker>`);
    }
  }
  return out.join("\n");
}

function buildPenPath(points, smooth = true) {
  if (!Array.isArray(points) || points.length === 0) return "";
  if (points.length === 1) {
    return `M ${fmt(points[0].x)} ${fmt(points[0].y)} L ${fmt(points[0].x + 0.5)} ${fmt(points[0].y + 0.5)}`;
  }
  if (!smooth || points.length === 2) {
    return points.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x)} ${fmt(p.y)}`).join(" ");
  }
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${fmt(points[i].x)} ${fmt(points[i].y)} ${fmt(midX)} ${fmt(midY)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${fmt(last.x)} ${fmt(last.y)}`;
  return d;
}

function hasSel(selectedSet, id) {
  return selectedSet && selectedSet.has(id);
}

function normalizeSelectedSet(selectedIds) {
  if (!selectedIds) return new Set();
  if (selectedIds instanceof Set) return selectedIds;
  if (Array.isArray(selectedIds)) return new Set(selectedIds);
  return new Set([selectedIds]);
}

function renderCustomShape(s, colors, sans, selectedSet, isExport, isPreview = false) {
  const strokeCol = resolveColor(colors, s.stroke || "duocPrimary");
  const fillCol = resolveColor(colors, s.fill ?? "none");
  const sw = Math.max(0.5, Number(s.strokeWidth) || 2.5);
  const fOp = s.fillOpacity ?? 1;
  const op = s.opacity ?? 1;
  const da = shapeDashArray(s.dash, sw);
  const dashAttr = da ? ` stroke-dasharray="${da}"` : "";
  const idAttr = isPreview ? "" : ` data-node="shape:${esc(s.id)}" data-drag="shape:${esc(s.id)}"`;
  const clsAttr = isPreview ? ' pointer-events="none"' : (s.locked ? ' class="clickable"' : ' class="draggable"');
  const opAttr = op < 1 ? ` opacity="${fmt(op)}"` : "";
  const isSel = !isExport && !isPreview && hasSel(selectedSet, `shape:${s.id}`);
  const showHandles = isSel && selectedSet.size === 1;
  const labelText = s.label ? String(s.label) : "";
  const labelCol = resolveColor(colors, s.labelColor || "obsidian");
  const labelSize = Math.max(8, Number(s.labelSize) || 14);
  const labelWeight = s.fontWeight || "600";

  let geom = "";
  let handles = "";
  let labelEl = "";

  if (["line", "arrow", "doubleArrow", "elbow"].includes(s.kind)) {
    const x1 = s.x1 ?? 0, y1 = s.y1 ?? 0, x2 = s.x2 ?? 100, y2 = s.y2 ?? 0;
    const msAttr = s.markerStart && s.markerStart !== "none" ? ` marker-start="url(#sm-${esc(s.id)}-s)"` : "";
    const meAttr = s.markerEnd && s.markerEnd !== "none" ? ` marker-end="url(#sm-${esc(s.id)}-e)"` : "";
    let d;
    let mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (s.kind === "elbow") {
      const midX = (x1 + x2) / 2;
      d = `M ${fmt(x1)} ${fmt(y1)} L ${fmt(midX)} ${fmt(y1)} L ${fmt(midX)} ${fmt(y2)} L ${fmt(x2)} ${fmt(y2)}`;
      mx = midX;
      my = (y1 + y2) / 2;
    } else if (s.curve === "curved") {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(90, len * 0.24);
      const cx = (x1 + x2) / 2 - (dy / len) * bend;
      const cy = (y1 + y2) / 2 + (dx / len) * bend;
      d = `M ${fmt(x1)} ${fmt(y1)} Q ${fmt(cx)} ${fmt(cy)} ${fmt(x2)} ${fmt(y2)}`;
      mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
      my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
    } else {
      d = `M ${fmt(x1)} ${fmt(y1)} L ${fmt(x2)} ${fmt(y2)}`;
    }
    const hitStroke = isPreview ? "" : `<path d="${d}" fill="none" stroke="transparent" stroke-width="${fmt(Math.max(14, sw + 10))}" stroke-linecap="round"/>`;
    geom = `${hitStroke}<path d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}${msAttr}${meAttr}/>`;

    if (labelText) {
      labelEl = pillLabel(mx, my - 2, labelText, labelSize, sans, labelCol, "rgba(255,255,255,0.92)");
    }
    if (isSel) {
      handles = showHandles
        ? `<g pointer-events="all">
            <line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="#12A8AE" stroke-width="1.2" stroke-dasharray="4,3" opacity="0.5" pointer-events="none"/>
            <circle cx="${fmt(x1)}" cy="${fmt(y1)}" r="5.8" fill="#FFFFFF" fill-opacity="0.72" stroke="#0B6E73" stroke-width="2" class="endpoint-handle" data-shape-handle="${esc(s.id)}:p1"/>
            <circle cx="${fmt(x2)}" cy="${fmt(y2)}" r="5.8" fill="#FFFFFF" fill-opacity="0.72" stroke="#0B6E73" stroke-width="2" class="endpoint-handle" data-shape-handle="${esc(s.id)}:p2"/>
          </g>`
        : `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="#DC2626" stroke-width="2" stroke-dasharray="5,4" opacity="0.75" pointer-events="none"/>`;
    }
    return `<g${idAttr}${clsAttr}${opAttr}>${geom}${labelEl}${handles}</g>`;
  }

  if (s.kind === "pen") {
    const d = buildPenPath(s.points, s.smooth !== false);
    const msAttr = s.markerStart && s.markerStart !== "none" ? ` marker-start="url(#sm-${esc(s.id)}-s)"` : "";
    const meAttr = s.markerEnd && s.markerEnd !== "none" ? ` marker-end="url(#sm-${esc(s.id)}-e)"` : "";
    const hitStroke = isPreview ? "" : `<path d="${d}" fill="none" stroke="transparent" stroke-width="${fmt(Math.max(14, sw + 10))}" stroke-linecap="round" stroke-linejoin="round"/>`;
    geom = `${hitStroke}<path d="${d}" fill="none" stroke="${strokeCol}" stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}${msAttr}${meAttr}/>`;
    if (isSel) {
      const b = getShapeBounds(s);
      handles = selectionRing(b.x, b.y, b.w, b.h, 4, "#0B6E73");
    }
    return `<g${idAttr}${clsAttr}${opAttr}>${geom}${handles}</g>`;
  }

  // Area shapes: rect, roundRect, ellipse, diamond, triangle, hexagon
  const x = s.x ?? 0, y = s.y ?? 0, w = Math.max(8, s.w ?? 120), h = Math.max(8, s.h ?? 70);
  const cx = x + w / 2, cy = y + h / 2;
  const rot = Number(s.rotation) || 0;
  const rotAttr = rot !== 0 ? ` transform="rotate(${fmt(rot)} ${fmt(cx)} ${fmt(cy)})"` : "";
  const fillAttrs = fillCol === "none" ? `fill="none"` : `fill="${fillCol}" fill-opacity="${fmt(fOp)}"`;
  const strokeAttrs = strokeCol === "none" ? `stroke="none"` : `stroke="${strokeCol}" stroke-width="${fmt(sw)}"${dashAttr}`;
  const rx = s.kind === "roundRect" ? (s.radius ?? 14) : (s.radius ?? 0);

  if (s.kind === "rect" || s.kind === "roundRect") {
    geom = `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${fmt(Math.min(rx, w / 2, h / 2))}" ${fillAttrs} ${strokeAttrs}/>`;
  } else if (s.kind === "ellipse") {
    geom = `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(w / 2)}" ry="${fmt(h / 2)}" ${fillAttrs} ${strokeAttrs}/>`;
  } else if (s.kind === "diamond") {
    const pts = `${fmt(cx)},${fmt(y)} ${fmt(x + w)},${fmt(cy)} ${fmt(cx)},${fmt(y + h)} ${fmt(x)},${fmt(cy)}`;
    geom = `<polygon points="${pts}" ${fillAttrs} ${strokeAttrs} stroke-linejoin="round"/>`;
  } else if (s.kind === "triangle") {
    const pts = `${fmt(cx)},${fmt(y)} ${fmt(x + w)},${fmt(y + h)} ${fmt(x)},${fmt(y + h)}`;
    geom = `<polygon points="${pts}" ${fillAttrs} ${strokeAttrs} stroke-linejoin="round"/>`;
  } else if (s.kind === "hexagon") {
    const inset = Math.min(w * 0.24, h * 0.45);
    const pts = `${fmt(x + inset)},${fmt(y)} ${fmt(x + w - inset)},${fmt(y)} ${fmt(x + w)},${fmt(cy)} ${fmt(x + w - inset)},${fmt(y + h)} ${fmt(x + inset)},${fmt(y + h)} ${fmt(x)},${fmt(cy)}`;
    geom = `<polygon points="${pts}" ${fillAttrs} ${strokeAttrs} stroke-linejoin="round"/>`;
  }

  if (labelText) {
    labelEl = multilineText({ x: cx, y: cy, text: labelText, fontSize: labelSize, fontFamily: sans, fontWeight: labelWeight, fill: labelCol, lineHeight: 1.2 });
  }

  if (isSel) {
    const corners = [
      ["nw", x, y],
      ["ne", x + w, y],
      ["sw", x, y + h],
      ["se", x + w, y + h],
    ];
    handles = showHandles
      ? `${selectionRing(x, y, w, h, 2, "#0B6E73")}
          <g pointer-events="all">
            ${corners.map(([hk, hx, hy]) => `<rect x="${fmt(hx - 6)}" y="${fmt(hy - 6)}" width="12" height="12" rx="2.5" fill="#FFFFFF" stroke="#0B6E73" stroke-width="2.2" class="resize-handle" data-handle="${hk}" data-shape-handle="${esc(s.id)}:${hk}"/>`).join("")}
          </g>`
      : selectionRing(x, y, w, h, 2, "#0B6E73");
  }

  return `<g${idAttr}${clsAttr}${opAttr}${rotAttr}>${geom}${labelEl}${handles}</g>`;
}

function selectionRing(x, y, w, h, rx, color = "#12A8AE") {
  const pad = 6;
  return `<rect x="${fmt(x - pad)}" y="${fmt(y - pad)}" width="${fmt(w + pad * 2)}" height="${fmt(h + pad * 2)}" rx="${fmt(rx + 4)}" fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="7,4" opacity="0.92" pointer-events="none"/>`;
}

function pillLabel(x, y, text, fontSize, fontFamily, color, bg = "#FFFFFF") {
  const lines = String(text ?? "").split("\n");
  const maxLen = Math.max(...lines.map((l) => l.length), 1);
  const w = maxLen * fontSize * 0.59 + 14;
  const h = lines.length * fontSize * 1.18 + 8;
  return `<g pointer-events="none">
    <rect x="${fmt(x - w / 2)}" y="${fmt(y - h / 2)}" width="${fmt(w)}" height="${fmt(h)}" rx="4" fill="${bg}"/>
    ${multilineText({ x, y, text, fontSize, fontFamily, fontWeight: "700", fill: color, lineHeight: 1.18 })}
  </g>`;
}

export function buildSvgInner(state, selectedIds = null, isExport = false, previewShape = null, marqueeBox = null) {
  const selectedSet = normalizeSelectedSet(selectedIds);
  const c = state.colors;
  const L = state.layers;
  const st = state.style;
  const t = state.text;
  const off = state.offsets || {};
  const shapes = Array.isArray(state.shapes) ? state.shapes : [];
  const allShapesForDefs = previewShape ? [...shapes, previewShape] : shapes;

  const fs = (pt) => pt * PT * (st.fontScale ?? 1);
  const lw = (pt) => pt * PT * (st.strokeScale ?? 1);
  const r = st.cornerRadius ?? 0;
  const sans = st.fontSans || "Arial, Helvetica, sans-serif";
  const serif = st.fontSerif || "'Times New Roman', Georgia, serif";

  const dx = (k) => off[k]?.dx ?? 0;
  const dy = (k) => off[k]?.dy ?? 0;

  // Base canonical geometry (100x matplotlib, Y flipped: y_svg = 1060 - y_mpl*100)
  const cx0 = 608;
  const cy0 = 540;
  const lx0 = 234;
  const rx0 = 982;
  const boxW = 230;
  const boxH = 94;

  // Shifted node centers/bounds
  const core = { cx: cx0 + dx("core"), cy: cy0 + dy("core"), rArc: 109, rInner: 94 };
  const lPole = { cx: lx0 + dx("leftPole"), cy: cy0 + dy("leftPole"), w: boxW, h: boxH };
  lPole.left = lPole.cx - boxW / 2;
  lPole.right = lPole.cx + boxW / 2;
  lPole.top = lPole.cy - boxH / 2;
  lPole.bottom = lPole.cy + boxH / 2;
  lPole.duocX = lPole.cx - 59;

  const rPole = { cx: rx0 + dx("rightPole"), cy: cy0 + dy("rightPole"), w: boxW, h: boxH };
  rPole.left = rPole.cx - boxW / 2;
  rPole.right = rPole.cx + boxW / 2;
  rPole.top = rPole.cy - boxH / 2;
  rPole.bottom = rPole.cy + boxH / 2;
  rPole.duocX = rPole.cx + 59;

  const sBox = { x: cx0 - 150 + dx("skillsInner"), y: 300 + dy("skillsInner"), w: 300, h: 84 };
  sBox.cx = sBox.x + sBox.w / 2;
  sBox.bottom = sBox.y + sBox.h;
  sBox.right = sBox.x + sBox.w;

  const kBox = { x: cx0 - 150 + dx("knowledgeInner"), y: 696 + dy("knowledgeInner"), w: 300, h: 84 };
  kBox.cx = kBox.x + kBox.w / 2;
  kBox.top = kBox.y;
  kBox.right = kBox.x + kBox.w;

  const aBox = { x: 1158 + dx("attitudeRight"), y: cy0 - 75 + dy("attitudeRight"), w: 148, h: 150 };
  aBox.cx = aBox.x + aBox.w / 2;
  aBox.cy = aBox.y + aBox.h / 2;
  aBox.right = aBox.x + aBox.w;

  const lbW = 266;
  const lbH = 56;
  const learn = { cx: cx0 + dx("learnersOuter"), cy: 214 + dy("learnersOuter"), w: lbW, h: lbH };
  learn.left = learn.cx - lbW / 2;
  learn.right = learn.cx + lbW / 2;

  const exp = { cx: cx0 + dx("expertsOuter"), cy: 866 + dy("expertsOuter"), w: lbW, h: lbH };
  exp.left = exp.cx - lbW / 2;
  exp.right = exp.cx + lbW / 2;

  const panel = { x: 1384 + dx("competencyPanel"), y: cy0 - 187 + dy("competencyPanel"), w: 331, h: 374 };
  panel.cx = panel.x + panel.w / 2;
  panel.cy = panel.y + panel.h / 2;
  panel.bottom = panel.y + panel.h;

  // Arrowhead scaling
  const mScale = Math.max(0.75, Math.min(1.4, st.strokeScale ?? 1));
  const defs = `<defs>
    ${markerDef("arr-duoc", c.duocPrimary, mScale * 1.15)}
    ${markerDef("arr-duoc-sm", c.duocPrimary, mScale * 0.92)}
    ${markerDef("arr-duoc-a", c.duocA, mScale * 1.12)}
    ${markerDef("arr-duoc-k", c.duocK, mScale * 0.92)}
    ${markerDef("arr-learner", c.learner, mScale * 0.92)}
    ${markerDef("arr-expert", c.expert, mScale * 0.92)}
    ${markerDef("arr-obsidian", c.obsidian, mScale * 1.05)}
    ${shapeMarkerDefs(allShapesForDefs, c)}
  </defs>`;

  const parts = [defs];

  // Background
  if (!st.transparentBg) {
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${c.canvasBg || "#FFFFFF"}"/>`);
  }

  // Optional Editor Snap Grid (never exported)
  if (L.snapGrid && !isExport) {
    const lines = [];
    for (let x = 40; x < W; x += 40) {
      lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#12A8AE" stroke-width="0.6" opacity="0.16"/>`);
    }
    for (let y = 40; y < H; y += 40) {
      lines.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#12A8AE" stroke-width="0.6" opacity="0.16"/>`);
    }
    parts.push(`<g pointer-events="none">${lines.join("")}</g>`);
  }

  // 1. Header
  if (L.header) {
    const badgeW = Math.max(122, String(t.badge || "").length * fs(7.5) * 0.62 + 20);
    const sel = !isExport && hasSel(selectedSet, "header") ? selectionRing(40, 22, 1680, 96, 6, c.duocPrimary) : "";
    parts.push(`<g data-node="header" class="clickable">
      ${sel}
      ${multilineText({ x: 45, y: 46, text: t.title, fontSize: fs(15), fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}
      <rect x="${fmt(1715 - badgeW)}" y="31" width="${fmt(badgeW)}" height="30" rx="${fmt(Math.min(r, 8))}" fill="${c.duocS}"/>
      ${multilineText({ x: 1715 - badgeW / 2, y: 46, text: t.badge, fontSize: fs(7.5), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      <line x1="45" y1="78" x2="1715" y2="78" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.3))}"/>
      <line x1="45" y1="78" x2="285" y2="78" stroke="${c.duocK}" stroke-width="${fmt(lw(2.3))}"/>
      ${multilineText({ x: 45, y: 105, text: t.subtitle, fontSize: fs(7.85), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, anchor: "start" })}
    </g>`);
  }

  // 2. Horizontal Band
  if (L.horizontalBand) {
    parts.push(`<rect x="45" y="${fmt(cy0 - 95)}" width="1273" height="190" rx="${fmt(r)}" fill="${c.bandBg}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.4))}" stroke-dasharray="${dash([3.2, 2.4], st)}"/>`);
  }

  // 2b. Custom Shapes & Strokes (BACK layer — behind canonical nodes)
  if (L.shapes !== false && shapes.length > 0) {
    const backShapes = shapes.filter((s) => s.zLayer === "back");
    if (backShapes.length > 0) {
      parts.push(`<g data-layer="shapes-back">${backShapes.map((s) => renderCustomShape(s, c, sans, selectedSet, isExport, false)).join("\n")}</g>`);
    }
  }

  // 3. Two Symmetrical Dotted Ovals
  if (L.ovals) {
    parts.push(`<g pointer-events="none">
      <ellipse cx="${fmt(lPole.cx)}" cy="${fmt(lPole.cy)}" rx="150" ry="215" fill="#FFFFFF" fill-opacity="0.84" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.15))}" stroke-dasharray="${dash([2.4, 2.3], st)}"/>
      <ellipse cx="${fmt(rPole.cx)}" cy="${fmt(rPole.cy)}" rx="150" ry="215" fill="#FFFFFF" fill-opacity="0.84" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.15))}" stroke-dasharray="${dash([2.4, 2.3], st)}"/>
    </g>`);
  }

  if (L.ovalLabels) {
    const sel = !isExport && hasSel(selectedSet, "ovals") ? selectionRing(lPole.cx - 48, cy0 + 112, 180, 44, 4, c.duocPrimary) : "";
    parts.push(`<g data-node="ovals" class="clickable">
      ${sel}
      ${multilineText({ x: lPole.cx + 42, y: lPole.cy + 128, text: t.leftOvalTag, fontSize: fs(5.55), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, lineHeight: 1.18 })}
      ${multilineText({ x: rPole.cx - 42, y: rPole.cy + 128, text: t.rightOvalTag, fontSize: fs(5.55), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, lineHeight: 1.18 })}
    </g>`);
  }

  // 4. Merge Connectors (behind nodes where needed, with white halo bridges)
  if (L.mergeConnectors) {
    const sY = sBox.y + 4; // canonical 7.56 mpl = 304 svg
    const kY = kBox.y + kBox.h - 4; // canonical 2.84 mpl = 776 svg

    // Top merge: S -> Competency Panel Top
    if (L.skillsInner && L.competencyPanel) {
      const mStartX = sBox.right + 2;
      const mEndX = panel.cx;
      const mEndY = panel.y - 4;
      const crossPlum = L.learnersOuter && rPole.duocX > Math.min(mStartX, mEndX) + 12 && rPole.duocX < Math.max(mStartX, mEndX) - 12 && sY > learn.cy && sY < rPole.top;
      const halo = crossPlum ? `<line x1="${fmt(rPole.duocX - 18)}" y1="${fmt(sY)}" x2="${fmt(rPole.duocX + 18)}" y2="${fmt(sY)}" stroke="${st.transparentBg ? "#FFFFFF" : c.canvasBg || "#FFFFFF"}" stroke-width="${fmt(lw(4.8))}"/>` : "";
      const labelX = Math.max(sBox.right + 76, Math.min(mEndX - 120, 1290));
      parts.push(`<g data-node="mergeLabels" class="clickable">
        ${halo}
        <path d="M ${fmt(mStartX)} ${fmt(sY)} L ${fmt(mEndX)} ${fmt(sY)} L ${fmt(mEndX)} ${fmt(mEndY - 2)}" fill="none" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.75))}" stroke-dasharray="${dash([3, 2], st)}"/>
        <line x1="${fmt(mEndX)}" y1="${fmt(Math.min(sY, mEndY - 26))}" x2="${fmt(mEndX)}" y2="${fmt(mEndY - 1)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-duoc-sm)"/>
        ${pillLabel(labelX, sY - 16, t.mergeS, fs(6.3), sans, c.duocS, st.transparentBg ? "rgba(255,255,255,0.9)" : c.canvasBg || "#FFFFFF")}
      </g>`);
    }

    // Bottom merge: K -> Competency Panel Bottom
    if (L.knowledgeInner && L.competencyPanel) {
      const mStartX = kBox.right + 2;
      const mEndX = panel.cx;
      const mEndY = panel.bottom + 4;
      const crossBronze = L.expertsOuter && rPole.duocX > Math.min(mStartX, mEndX) + 12 && rPole.duocX < Math.max(mStartX, mEndX) - 12 && kY < exp.cy && kY > rPole.bottom;
      const halo = crossBronze ? `<line x1="${fmt(rPole.duocX - 18)}" y1="${fmt(kY)}" x2="${fmt(rPole.duocX + 18)}" y2="${fmt(kY)}" stroke="${st.transparentBg ? "#FFFFFF" : c.canvasBg || "#FFFFFF"}" stroke-width="${fmt(lw(4.8))}"/>` : "";
      const labelX = Math.max(kBox.right + 76, Math.min(mEndX - 120, 1290));
      parts.push(`<g data-node="mergeLabels" class="clickable">
        ${halo}
        <path d="M ${fmt(mStartX)} ${fmt(kY)} L ${fmt(mEndX)} ${fmt(kY)} L ${fmt(mEndX)} ${fmt(mEndY + 2)}" fill="none" stroke="${c.duocK}" stroke-width="${fmt(lw(1.75))}" stroke-dasharray="${dash([3, 2], st)}"/>
        <line x1="${fmt(mEndX)}" y1="${fmt(Math.max(kY, mEndY + 26))}" x2="${fmt(mEndX)}" y2="${fmt(mEndY + 1)}" stroke="${c.duocK}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-duoc-k)"/>
        ${pillLabel(labelX, kY + 18, t.mergeK, fs(6.3), sans, c.duocK, st.transparentBg ? "rgba(255,255,255,0.9)" : c.canvasBg || "#FFFFFF")}
      </g>`);
    }
  }

  // 5. Horizontal Progression Arrows (Left Pole -> Core -> Right Pole)
  if (L.coreArcs) {
    parts.push(`<g pointer-events="none">
      <line x1="${fmt(lPole.right + 2)}" y1="${fmt(lPole.cy)}" x2="${fmt(core.cx - core.rArc - 16)}" y2="${fmt(core.cy)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-duoc)"/>
      <line x1="${fmt(core.cx + core.rArc + 16)}" y1="${fmt(core.cy)}" x2="${fmt(rPole.left - 4)}" y2="${fmt(rPole.cy)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-duoc)"/>
    </g>`);
  }

  // 6. Outer Calipers (Learners Top & Experts Bottom)
  if (L.learnersOuter) {
    const lX = Math.min(lPole.duocX, learn.left - 40);
    const rX = Math.max(rPole.duocX, learn.right + 40);
    const inhX = (lX + learn.left) / 2;
    const enaX = (rX + learn.right) / 2;
    const sel = !isExport && hasSel(selectedSet, "learnersOuter") ? selectionRing(learn.left, learn.cy - lbH / 2, lbW, lbH, r, c.learner) : "";
    parts.push(`<g pointer-events="none">
      <path d="M ${fmt(lPole.duocX)} ${fmt(lPole.top - 4)} L ${fmt(lPole.duocX)} ${fmt(learn.cy)} L ${fmt(rPole.duocX)} ${fmt(learn.cy)} L ${fmt(rPole.duocX)} ${fmt(rPole.top - 4)}" fill="none" stroke="${c.learner}" stroke-width="${fmt(lw(1.7))}" stroke-dasharray="${dash([2.4, 1.8], st)}"/>
      <line x1="${fmt(lPole.duocX)}" y1="${fmt(lPole.top - 26)}" x2="${fmt(lPole.duocX)}" y2="${fmt(lPole.top - 2)}" stroke="${c.learner}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-learner)"/>
      <line x1="${fmt(rPole.duocX)}" y1="${fmt(rPole.top - 26)}" x2="${fmt(rPole.duocX)}" y2="${fmt(rPole.top - 2)}" stroke="${c.learner}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-learner)"/>
      ${pillLabel(inhX, learn.cy - 2, t.inheritText, fs(8.0), sans, c.learner, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
      ${pillLabel(enaX, learn.cy - 2, t.enactText, fs(8.0), sans, c.learner, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
    </g>
    <g data-node="learnersOuter" data-drag="learnersOuter" class="draggable">
      ${sel}
      <rect x="${fmt(learn.left)}" y="${fmt(learn.cy - lbH / 2)}" width="${fmt(lbW)}" height="${fmt(lbH)}" rx="${fmt(r)}" fill="${c.learnerBg || "#FAF6FA"}" stroke="${c.learner}" stroke-width="${fmt(lw(1.55))}"/>
      ${t.learnersGloss
        ? `${multilineText({ x: learn.cx, y: learn.cy - 7, text: t.learnersLabel, fontSize: fs(11.4), fontFamily: sans, fontWeight: "700", fill: c.learner })}
           ${multilineText({ x: learn.cx, y: learn.cy + 16, text: t.learnersGloss, fontSize: fs(5.9), fontFamily: sans, fontStyle: "italic", fill: c.learner })}`
        : multilineText({ x: learn.cx, y: learn.cy, text: t.learnersLabel, fontSize: fs(11.6), fontFamily: sans, fontWeight: "700", fill: c.learner })}
    </g>`);
  }

  if (L.expertsOuter) {
    const lX = Math.min(lPole.duocX, exp.left - 40);
    const rX = Math.max(rPole.duocX, exp.right + 40);
    const desX = (lX + exp.left) / 2;
    const preX = (rX + exp.right) / 2;
    const sel = !isExport && hasSel(selectedSet, "expertsOuter") ? selectionRing(exp.left, exp.cy - lbH / 2, lbW, lbH, r, c.expert) : "";
    parts.push(`<g pointer-events="none">
      <path d="M ${fmt(lPole.duocX)} ${fmt(lPole.bottom + 4)} L ${fmt(lPole.duocX)} ${fmt(exp.cy)} L ${fmt(rPole.duocX)} ${fmt(exp.cy)} L ${fmt(rPole.duocX)} ${fmt(rPole.bottom + 4)}" fill="none" stroke="${c.expert}" stroke-width="${fmt(lw(1.7))}" stroke-dasharray="${dash([2.4, 1.8], st)}"/>
      <line x1="${fmt(lPole.duocX)}" y1="${fmt(lPole.bottom + 26)}" x2="${fmt(lPole.duocX)}" y2="${fmt(lPole.bottom + 2)}" stroke="${c.expert}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-expert)"/>
      <line x1="${fmt(rPole.duocX)}" y1="${fmt(rPole.bottom + 26)}" x2="${fmt(rPole.duocX)}" y2="${fmt(rPole.bottom + 2)}" stroke="${c.expert}" stroke-width="${fmt(lw(1.85))}" marker-end="url(#arr-expert)"/>
      ${pillLabel(desX, exp.cy + 2, t.designText, fs(8.0), sans, c.expert, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
      ${pillLabel(preX, exp.cy + 2, t.predictText, fs(8.0), sans, c.expert, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
    </g>
    <g data-node="expertsOuter" data-drag="expertsOuter" class="draggable">
      ${sel}
      <rect x="${fmt(exp.left)}" y="${fmt(exp.cy - lbH / 2)}" width="${fmt(lbW)}" height="${fmt(lbH)}" rx="${fmt(r)}" fill="${c.expertBg || "#FBF7F2"}" stroke="${c.expert}" stroke-width="${fmt(lw(1.55))}"/>
      ${t.expertsGloss
        ? `${multilineText({ x: exp.cx, y: exp.cy - 7, text: t.expertsLabel, fontSize: fs(11.4), fontFamily: sans, fontWeight: "700", fill: c.expert })}
           ${multilineText({ x: exp.cx, y: exp.cy + 16, text: t.expertsGloss, fontSize: fs(5.9), fontFamily: sans, fontStyle: "italic", fill: c.expert })}`
        : multilineText({ x: exp.cx, y: exp.cy, text: t.expertsLabel, fontSize: fs(11.6), fontFamily: sans, fontWeight: "700", fill: c.expert })}
    </g>`);
  }

  // 7. Left & Right Grammatical Pole Boxes
  if (L.leftPole !== false) {
    const lShift = Math.max(-42, Math.min(28, (String(t.leftDuoc).length - String(t.leftRest).length) * 3.8));
    const selL = !isExport && hasSel(selectedSet, "leftPole") ? selectionRing(lPole.left, lPole.top, boxW, boxH, r, c.duocS) : "";
    parts.push(`<g data-node="leftPole" data-drag="leftPole" class="draggable">
      ${selL}
      <rect x="${fmt(lPole.left)}" y="${fmt(lPole.top)}" width="${fmt(boxW)}" height="${fmt(boxH)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.duocS}" stroke-width="${fmt(lw(1.25))}"/>
      <text x="${fmt(lPole.cx + lShift - 5)}" y="${fmt(lPole.cy - 11)}" font-family="${esc(sans)}" font-size="${fmt(fs(12.0))}" font-weight="700" fill="${c.duocS}" text-anchor="end" dominant-baseline="central">${esc(t.leftDuoc)}</text>
      <text x="${fmt(lPole.cx + lShift + 4)}" y="${fmt(lPole.cy - 11)}" font-family="${esc(sans)}" font-size="${fmt(fs(10.8))}" font-weight="700" fill="${c.obsidian}" text-anchor="start" dominant-baseline="central">${esc(t.leftRest)}</text>
      ${multilineText({ x: lPole.cx, y: lPole.cy + 25, text: t.leftSub, fontSize: fs(5.85), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted })}
    </g>`);
  }
  if (L.rightPole !== false) {
    const rShift = Math.max(-28, Math.min(42, (String(t.rightRest).length - String(t.rightDuoc).length) * 3.8));
    const selR = !isExport && hasSel(selectedSet, "rightPole") ? selectionRing(rPole.left, rPole.top, boxW, boxH, r, c.duocS) : "";
    parts.push(`<g data-node="rightPole" data-drag="rightPole" class="draggable">
      ${selR}
      <rect x="${fmt(rPole.left)}" y="${fmt(rPole.top)}" width="${fmt(boxW)}" height="${fmt(boxH)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.duocS}" stroke-width="${fmt(lw(1.25))}"/>
      <text x="${fmt(rPole.cx + rShift - 4)}" y="${fmt(rPole.cy - 11)}" font-family="${esc(sans)}" font-size="${fmt(fs(10.8))}" font-weight="700" fill="${c.obsidian}" text-anchor="end" dominant-baseline="central">${esc(t.rightRest)}</text>
      <text x="${fmt(rPole.cx + rShift + 5)}" y="${fmt(rPole.cy - 11)}" font-family="${esc(sans)}" font-size="${fmt(fs(12.0))}" font-weight="700" fill="${c.duocS}" text-anchor="start" dominant-baseline="central">${esc(t.rightDuoc)}</text>
      ${multilineText({ x: rPole.cx, y: rPole.cy + 25, text: t.rightSub, fontSize: fs(5.85), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted })}
    </g>`);
  }

  // 8. Central Rotating Core: ĐƯỢC CHƯA?
  if (L.coreArcs) {
    const sel = !isExport && hasSel(selectedSet, "core") ? `<circle cx="${fmt(core.cx)}" cy="${fmt(core.cy)}" r="${fmt(core.rArc + 14)}" fill="none" stroke="${c.duocPrimary}" stroke-width="2.4" stroke-dasharray="7,4" opacity="0.92" pointer-events="none"/>` : "";
    const coreLines = String(t.coreSub || "").split("\n").length;
    const subY = coreLines >= 3 ? core.cy + 39 : core.cy + 35;
    parts.push(`<g data-node="core" data-drag="core" class="draggable">
      ${sel}
      <circle cx="${fmt(core.cx)}" cy="${fmt(core.cy)}" r="${fmt(core.rInner)}" fill="${c.tint1}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.35))}"/>
      <path d="${arcPath(core.cx, core.cy, core.rArc, 162, 18)}" fill="none" stroke="${c.obsidian}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-obsidian)"/>
      <path d="${arcPath(core.cx, core.cy, core.rArc, 342, 198)}" fill="none" stroke="${c.obsidian}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-obsidian)"/>
      ${multilineText({ x: core.cx, y: core.cy - 49, text: t.coreTop, fontSize: fs(8.0), fontFamily: sans, fontWeight: "700", fill: c.obsidian })}
      ${multilineText({ x: core.cx, y: core.cy - 16, text: t.coreMain, fontSize: fs(10.0), fontFamily: sans, fontWeight: "700", fill: c.duocK })}
      <line x1="${fmt(core.cx - 62)}" y1="${fmt(core.cy + 5)}" x2="${fmt(core.cx + 62)}" y2="${fmt(core.cy + 5)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.0))}" opacity="0.88"/>
      ${multilineText({ x: core.cx, y: subY, text: t.coreSub, fontSize: fs(coreLines >= 3 ? 5.4 : 5.95), fontFamily: sans, fontWeight: "700", fill: c.duocS, lineHeight: 1.22 })}
    </g>`);
  }

  // 9. Inner Vertical Outcomes (S Top, K Bottom)
  if (L.skillsInner) {
    const sel = !isExport && hasSel(selectedSet, "skillsInner") ? selectionRing(sBox.x, sBox.y, sBox.w, sBox.h, r, c.duocS) : "";
    parts.push(`<line x1="${fmt(core.cx)}" y1="${fmt(core.cy - core.rArc - 4)}" x2="${fmt(sBox.cx)}" y2="${fmt(sBox.bottom + 4)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.8))}" marker-end="url(#arr-duoc)" pointer-events="none"/>
    <g data-node="skillsInner" data-drag="skillsInner" class="draggable">
      ${sel}
      <rect x="${fmt(sBox.x)}" y="${fmt(sBox.y)}" width="${fmt(sBox.w)}" height="${fmt(sBox.h)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.duocS}" stroke-width="${fmt(lw(1.45))}"/>
      <rect x="${fmt(sBox.x)}" y="${fmt(sBox.y)}" width="${fmt(sBox.w)}" height="24" rx="${fmt(Math.min(r, 8))}" fill="${c.duocS}"/>
      ${r > 2 ? `<rect x="${fmt(sBox.x)}" y="${fmt(sBox.y + 12)}" width="${fmt(sBox.w)}" height="12" fill="${c.duocS}"/>` : ""}
      ${multilineText({ x: sBox.cx, y: sBox.y + 12, text: t.sTag, fontSize: fs(5.95), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: sBox.cx, y: sBox.y + 46, text: t.sTitle, fontSize: fs(11.3), fontFamily: sans, fontWeight: "700", fill: c.obsidian })}
      ${multilineText({ x: sBox.cx, y: sBox.y + 71, text: t.sSub, fontSize: fs(5.45), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted })}
    </g>`);
  }

  if (L.knowledgeInner) {
    const sel = !isExport && hasSel(selectedSet, "knowledgeInner") ? selectionRing(kBox.x, kBox.y, kBox.w, kBox.h, r, c.duocK) : "";
    parts.push(`<line x1="${fmt(core.cx)}" y1="${fmt(core.cy + core.rArc + 4)}" x2="${fmt(kBox.cx)}" y2="${fmt(kBox.top - 4)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.8))}" marker-end="url(#arr-duoc)" pointer-events="none"/>
    <g data-node="knowledgeInner" data-drag="knowledgeInner" class="draggable">
      ${sel}
      <rect x="${fmt(kBox.x)}" y="${fmt(kBox.y)}" width="${fmt(kBox.w)}" height="${fmt(kBox.h)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.duocK}" stroke-width="${fmt(lw(1.45))}"/>
      <rect x="${fmt(kBox.x)}" y="${fmt(kBox.y + kBox.h - 24)}" width="${fmt(kBox.w)}" height="24" rx="${fmt(Math.min(r, 8))}" fill="${c.duocK}"/>
      ${r > 2 ? `<rect x="${fmt(kBox.x)}" y="${fmt(kBox.y + kBox.h - 24)}" width="${fmt(kBox.w)}" height="12" fill="${c.duocK}"/>` : ""}
      ${multilineText({ x: kBox.cx, y: kBox.y + kBox.h - 12, text: t.kTag, fontSize: fs(5.8), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: kBox.cx, y: kBox.y + 22, text: t.kTitle, fontSize: fs(11.3), fontFamily: sans, fontWeight: "700", fill: c.obsidian })}
      ${multilineText({ x: kBox.cx, y: kBox.y + 47, text: t.kSub, fontSize: fs(5.35), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted })}
    </g>`);
  }

  // 10. Right Horizontal Outcome: Attitude (A)
  if (L.attitudeRight) {
    const sel = !isExport && hasSel(selectedSet, "attitudeRight") ? selectionRing(aBox.x, aBox.y, aBox.w, aBox.h, r, c.duocA) : "";
    parts.push(`<line x1="${fmt(rPole.right + 2)}" y1="${fmt(rPole.cy)}" x2="${fmt(aBox.x - 4)}" y2="${fmt(aBox.cy)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-duoc)" pointer-events="none"/>
    <g data-node="attitudeRight" data-drag="attitudeRight" class="draggable">
      ${sel}
      <rect x="${fmt(aBox.x)}" y="${fmt(aBox.y)}" width="${fmt(aBox.w)}" height="${fmt(aBox.h)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.duocA}" stroke-width="${fmt(lw(1.45))}"/>
      <rect x="${fmt(aBox.x)}" y="${fmt(aBox.y)}" width="${fmt(aBox.w)}" height="26" rx="${fmt(Math.min(r, 8))}" fill="${c.duocA}"/>
      ${r > 2 ? `<rect x="${fmt(aBox.x)}" y="${fmt(aBox.y + 13)}" width="${fmt(aBox.w)}" height="13" fill="${c.duocA}"/>` : ""}
      ${multilineText({ x: aBox.cx, y: aBox.y + 13, text: t.aTag, fontSize: fs(5.8), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: aBox.cx, y: aBox.cy - 8, text: t.aTitle, fontSize: fs(10.5), fontFamily: sans, fontWeight: "700", fill: c.obsidian, lineHeight: 1.15 })}
      ${multilineText({ x: aBox.cx, y: aBox.cy + 49, text: t.aSub, fontSize: fs(5.35), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, lineHeight: 1.18 })}
    </g>`);
  }

  // 11. Far-Right Convergence Panel: Learner Competency
  if (L.competencyPanel) {
    const sel = !isExport && hasSel(selectedSet, "competencyPanel") ? selectionRing(panel.x, panel.y, panel.w, panel.h, r, c.obsidian) : "";
    const midArrow = L.attitudeRight
      ? `<line x1="${fmt(aBox.right + 2)}" y1="${fmt(aBox.cy)}" x2="${fmt(panel.x - 4)}" y2="${fmt(panel.cy)}" stroke="${c.duocA}" stroke-width="${fmt(lw(2.55))}" marker-end="url(#arr-duoc-a)" pointer-events="none"/>`
      : "";
    const rowData = [
      { yTop: panel.y + 68, h: 84, rc: c.duocS, bg: c.tint1, letter: "S", title: t.compSTitle, desc: t.compSDesc },
      { yTop: panel.y + 165, h: 84, rc: c.duocA, bg: c.tint2, letter: "A", title: t.compATitle, desc: t.compADesc },
      { yTop: panel.y + 262, h: 84, rc: c.duocK, bg: c.tint3, letter: "K", title: t.compKTitle, desc: t.compKDesc },
    ];
    const rowsSvg = rowData
      .map(
        (row) => `<g>
          <rect x="${fmt(panel.x + 16)}" y="${fmt(row.yTop)}" width="${fmt(panel.w - 32)}" height="${row.h}" rx="${fmt(Math.min(r, 8))}" fill="${row.bg}" stroke="${row.rc}" stroke-width="${fmt(lw(0.95))}"/>
          <rect x="${fmt(panel.x + 16)}" y="${fmt(row.yTop)}" width="44" height="${row.h}" rx="${fmt(Math.min(r, 6))}" fill="${row.rc}"/>
          ${r > 2 ? `<rect x="${fmt(panel.x + 48)}" y="${fmt(row.yTop)}" width="12" height="${row.h}" fill="${row.rc}"/>` : ""}
          ${multilineText({ x: panel.x + 38, y: row.yTop + row.h / 2, text: row.letter, fontSize: fs(11), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
          ${multilineText({ x: panel.x + 72, y: row.yTop + 21, text: row.title, fontSize: fs(7.6), fontFamily: sans, fontWeight: "700", fill: row.rc, anchor: "start" })}
          ${multilineText({ x: panel.x + 72, y: row.yTop + 55, text: row.desc, fontSize: fs(5.5), fontFamily: sans, fill: c.obsidian, anchor: "start", lineHeight: 1.24 })}
        </g>`
      )
      .join("");

    parts.push(`${midArrow}
    <g data-node="competencyPanel" data-drag="competencyPanel" class="draggable">
      ${sel}
      <rect x="${fmt(panel.x)}" y="${fmt(panel.y)}" width="${fmt(panel.w)}" height="${fmt(panel.h)}" rx="${fmt(r)}" fill="#FFFFFF" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.55))}"/>
      <rect x="${fmt(panel.x)}" y="${fmt(panel.y)}" width="${fmt(panel.w)}" height="54" rx="${fmt(Math.min(r, 10))}" fill="${c.obsidian}"/>
      ${r > 2 ? `<rect x="${fmt(panel.x)}" y="${fmt(panel.y + 40)}" width="${fmt(panel.w)}" height="14" fill="${c.obsidian}"/>` : ""}
      <line x1="${fmt(panel.x)}" y1="${fmt(panel.y + 54)}" x2="${fmt(panel.x + panel.w)}" y2="${fmt(panel.y + 54)}" stroke="${c.duocPrimary}" stroke-width="${fmt(lw(1.8))}"/>
      ${multilineText({ x: panel.cx, y: panel.y + 20, text: t.compHeader, fontSize: fs(8.3), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: panel.cx, y: panel.y + 40, text: t.compSub, fontSize: fs(5.8), fontFamily: sans, fontStyle: "italic", fill: "#CFE9EA" })}
      ${rowsSvg}
      ${multilineText({ x: panel.cx, y: panel.bottom - 13, text: t.compEq, fontSize: fs(5.25), fontFamily: sans, fontWeight: "700", fill: c.captionMuted })}
    </g>`);
  }

  // 12. Bottom Sequence Legend Strip
  if (L.legendStrip) {
    const swatches = [
      { x: 1005, color: c.expert, label: t.swatchExpert },
      { x: 1218, color: c.learner, label: t.swatchLearner },
      { x: 1430, color: c.duocPrimary, label: t.swatchDuoc },
    ];
    const swSvg = swatches
      .map(
        (sw) => `<rect x="${sw.x}" y="961" width="17" height="16" rx="${fmt(Math.min(r, 4))}" fill="${sw.color}"/>
        ${multilineText({ x: sw.x + 23, y: 969, text: sw.label, fontSize: fs(5.75), fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}`
      )
      .join("");
    const selLeg = !isExport && hasSel(selectedSet, "legend") ? selectionRing(45, 944, 1670, 50, 6, c.duocPrimary) : "";
    parts.push(`<g data-node="legend" class="clickable">
      ${selLeg}
      <rect x="45" y="944" width="1670" height="50" rx="${fmt(Math.min(r, 8))}" fill="${c.bandBg}" stroke="${c.lineMuted}" stroke-width="${fmt(lw(0.9))}"/>
      ${multilineText({ x: 68, y: 969, text: t.legendSeq, fontSize: fs(6.7), fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}
      ${swSvg}
    </g>`);
  }

  // 13. Caption & Author Footer
  if (L.caption) {
    const selFoot = !isExport && hasSel(selectedSet, "footer") ? selectionRing(40, 1014, 1680, 34, 4, c.duocPrimary) : "";
    parts.push(`<g data-node="footer" class="clickable">
      ${selFoot}
      ${multilineText({ x: 45, y: 1031, text: t.caption, fontSize: fs(7.2), fontFamily: serif, fontStyle: "italic", fill: c.obsidian, anchor: "start" })}
      ${multilineText({ x: 1715, y: 1031, text: t.authorFooter, fontSize: fs(6.35), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, anchor: "end" })}
    </g>`);
  }

  // 14. Custom Draggable Annotation Badges
  if (L.annotations && Array.isArray(state.annotations) && state.annotations.length > 0) {
    const notesSvg = state.annotations
      .map((note) => {
        const bg = resolveColor(c, note.color || "duocS");
        const fsize = fs(7.2);
        const lines = String(note.text || "Note").split("\n");
        const maxLen = Math.max(...lines.map((l) => l.length), 4);
        const nw = maxLen * fsize * 0.62 + 24;
        const nh = lines.length * fsize * 1.25 + 14;
        const sel = !isExport && hasSel(selectedSet, `note:${note.id}`) ? selectionRing(note.x - nw / 2, note.y - nh / 2, nw, nh, 12, "#1F2426") : "";
        return `<g data-node="note:${esc(note.id)}" data-drag="note:${esc(note.id)}" class="draggable">
          ${sel}
          <rect x="${fmt(note.x - nw / 2)}" y="${fmt(note.y - nh / 2)}" width="${fmt(nw)}" height="${fmt(nh)}" rx="${fmt(nh / 2)}" fill="${bg}" stroke="#FFFFFF" stroke-width="2"/>
          ${multilineText({ x: note.x, y: note.y, text: note.text, fontSize: fsize, fontFamily: sans, fontWeight: "700", fill: "#FFFFFF", lineHeight: 1.2 })}
        </g>`;
      })
      .join("");
    parts.push(`<g>${notesSvg}</g>`);
  }

  // 15. Custom Shapes & Strokes (FRONT layer — above canonical diagram)
  if (L.shapes !== false && shapes.length > 0) {
    const frontShapes = shapes.filter((s) => s.zLayer !== "back");
    if (frontShapes.length > 0) {
      parts.push(`<g data-layer="shapes-front">${frontShapes.map((s) => renderCustomShape(s, c, sans, selectedSet, isExport, false)).join("\n")}</g>`);
    }
  }

  // 16. Live Drawing Preview (editor only, never exported)
  if (!isExport && previewShape) {
    parts.push(`<g opacity="0.85" pointer-events="none">${renderCustomShape(previewShape, c, sans, new Set(), false, true)}</g>`);
  }

  // 17. Marquee Selection Box (editor only, never exported)
  if (!isExport && marqueeBox && marqueeBox.w > 2 && marqueeBox.h > 2) {
    parts.push(`<rect x="${fmt(marqueeBox.x)}" y="${fmt(marqueeBox.y)}" width="${fmt(marqueeBox.w)}" height="${fmt(marqueeBox.h)}" rx="3" fill="#12A8AE" fill-opacity="0.12" stroke="#0B6E73" stroke-width="1.8" stroke-dasharray="6,4" pointer-events="none"/>`);
  }

  return parts.join("\n");
}

export function renderDiagram(svgEl, state, selectedIds = null, previewShape = null, marqueeBox = null) {
  svgEl.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svgEl.setAttribute("width", String(W));
  svgEl.setAttribute("height", String(H));
  svgEl.innerHTML = buildSvgInner(state, selectedIds, false, previewShape, marqueeBox);
}

export function buildExportSvg(state) {
  const inner = buildSvgInner(state, null, true, null, null);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(state.text.title || "ĐƯỢC Paradigm Diagram")}">\n${inner}\n</svg>`;
}

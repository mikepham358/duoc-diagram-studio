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

function elCfg(state, colors, id, defaults = {}) {
  const ov = (state.elStyles && state.elStyles[id]) || {};
  const strokeRaw = ov.stroke !== undefined ? ov.stroke : defaults.stroke;
  const fillRaw = ov.fill !== undefined ? ov.fill : defaults.fill;
  return {
    hidden: Boolean(ov.hidden),
    stroke: resolveColor(colors, strokeRaw),
    strokeRaw,
    fill: resolveColor(colors, fillRaw),
    fillRaw,
    fillOpacity: ov.fillOpacity !== undefined ? Number(ov.fillOpacity) : (defaults.fillOpacity ?? 1),
    strokeWidth: ov.strokeWidth !== undefined ? Number(ov.strokeWidth) : defaults.strokeWidth,
    dash: ov.dash !== undefined ? ov.dash : defaults.dash,
    opacity: ov.opacity !== undefined ? Number(ov.opacity) : (defaults.opacity ?? 1),
    radius: ov.radius !== undefined ? Number(ov.radius) : defaults.radius,
  };
}

function resolveDashAttr(dashVal, swPx, defaultRaw = "") {
  if (dashVal === "solid") return "";
  if (dashVal === "dashed" || dashVal === "dotted" || dashVal === "dashdot") {
    return shapeDashArray(dashVal, swPx);
  }
  return defaultRaw;
}

function customElMarkerDefs(state, colors, scale = 1) {
  const styles = state.elStyles || {};
  const out = [];
  Object.entries(styles).forEach(([id, ov]) => {
    if (!ov || !ov.stroke || ov.stroke === "none") return;
    const col = resolveColor(colors, ov.stroke);
    const sz = Math.max(8, (Number(ov.strokeWidth) || 2.2) * 4.1) * scale;
    out.push(`<marker id="em-${esc(id)}-e" viewBox="0 0 12 10" refX="10.2" refY="5" markerWidth="${fmt(sz)}" markerHeight="${fmt(sz * 0.9)}" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0.8 L11,5 L0,9.2 Z" fill="${col}"/></marker>`);
    out.push(`<marker id="em-${esc(id)}-s" viewBox="0 0 12 10" refX="1.8" refY="5" markerWidth="${fmt(sz)}" markerHeight="${fmt(sz * 0.9)}" orient="auto" markerUnits="userSpaceOnUse"><path d="M11,0.8 L0.8,5 L11,9.2 Z" fill="${col}"/></marker>`);
  });
  return out.join("\n");
}

function lineMarkerId(state, id, side, fallbackUrl) {
  const ov = state.elStyles && state.elStyles[id];
  if (ov && ov.stroke === "none") return "";
  if (ov && ov.stroke) return `url(#em-${esc(id)}-${side})`;
  return fallbackUrl;
}

function selectablePathEl({ id, d, cfg, defaultDashRaw = "", selectedSet, isExport, markerStart = "", markerEnd = "", extra = "" }) {
  if (cfg.hidden) return "";
  const sw = cfg.strokeWidth;
  const da = resolveDashAttr(cfg.dash, sw, defaultDashRaw);
  const dashAttr = da ? ` stroke-dasharray="${da}"` : "";
  const opAttr = cfg.opacity < 1 ? ` opacity="${fmt(cfg.opacity)}"` : "";
  const msAttr = markerStart ? ` marker-start="${markerStart}"` : "";
  const meAttr = markerEnd ? ` marker-end="${markerEnd}"` : "";
  const sel = !isExport && hasSel(selectedSet, id);
  const selStroke = sel ? `<path d="${d}" fill="none" stroke="#12A8AE" stroke-width="${fmt(sw + 7)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.34" pointer-events="none"/>` : "";
  const hitStroke = isExport ? "" : `<path d="${d}" fill="none" stroke="transparent" stroke-width="${fmt(Math.max(14, sw + 10))}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g data-node="${esc(id)}" class="clickable"${opAttr}${extra}>${selStroke}${hitStroke}<path d="${d}" fill="none" stroke="${cfg.stroke}" stroke-width="${fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}${msAttr}${meAttr}/></g>`;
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
    ${customElMarkerDefs(state, c, 1)}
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
    const hrCfg = elCfg(state, c, "headerRule", { stroke: "duocPrimary", strokeWidth: lw(2.3), dash: "solid" });
    parts.push(`<g data-node="header" class="clickable">
      ${sel}
      ${multilineText({ x: 45, y: 46, text: t.title, fontSize: fs(15), fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}
      <rect x="${fmt(1715 - badgeW)}" y="31" width="${fmt(badgeW)}" height="30" rx="${fmt(Math.min(r, 8))}" fill="${c.duocS}"/>
      ${multilineText({ x: 1715 - badgeW / 2, y: 46, text: t.badge, fontSize: fs(7.5), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: 45, y: 105, text: t.subtitle, fontSize: fs(7.85), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, anchor: "start" })}
    </g>
    ${selectablePathEl({ id: "headerRule", d: "M 45 78 L 1715 78", cfg: hrCfg, selectedSet, isExport })}
    ${!hrCfg.hidden && !(state.elStyles?.headerRule?.stroke) ? `<line x1="45" y1="78" x2="285" y2="78" stroke="${c.duocK}" stroke-width="${fmt(hrCfg.strokeWidth)}" pointer-events="none"/>` : ""}`);
  }

  // 2. Horizontal Band (clickable, draggable, styleable!)
  if (L.horizontalBand) {
    const hbCfg = elCfg(state, c, "horizontalBand", { stroke: "duocPrimary", fill: "bandBg", fillOpacity: 1, strokeWidth: lw(1.4), dash: "raw", radius: r });
    if (!hbCfg.hidden) {
      const hbx = 45 + dx("horizontalBand"), hby = cy0 - 95 + dy("horizontalBand");
      const da = resolveDashAttr(hbCfg.dash, hbCfg.strokeWidth, dash([3.2, 2.4], st));
      const sel = !isExport && hasSel(selectedSet, "horizontalBand") ? selectionRing(hbx, hby, 1273, 190, hbCfg.radius, c.duocPrimary) : "";
      parts.push(`<g data-node="horizontalBand" data-drag="horizontalBand" class="draggable"${hbCfg.opacity < 1 ? ` opacity="${fmt(hbCfg.opacity)}"` : ""}>
        ${sel}
        <rect x="${fmt(hbx)}" y="${fmt(hby)}" width="1273" height="190" rx="${fmt(hbCfg.radius)}" fill="${hbCfg.fill}" fill-opacity="${fmt(hbCfg.fillOpacity)}" stroke="${hbCfg.stroke}" stroke-width="${fmt(hbCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
  }

  // 2b. Custom Shapes & Strokes (BACK layer — behind canonical nodes)
  if (L.shapes !== false && shapes.length > 0) {
    const backShapes = shapes.filter((s) => s.zLayer === "back");
    if (backShapes.length > 0) {
      parts.push(`<g data-layer="shapes-back">${backShapes.map((s) => renderCustomShape(s, c, sans, selectedSet, isExport, false)).join("\n")}</g>`);
    }
  }

  // 3. Two Symmetrical Dotted Ovals (independently clickable, draggable, styleable!)
  if (L.ovals) {
    const olCfg = elCfg(state, c, "ovalLeft", { stroke: "obsidian", fill: "#FFFFFF", fillOpacity: 0.84, strokeWidth: lw(1.15), dash: "raw" });
    if (!olCfg.hidden) {
      const ox = lPole.cx + dx("ovalLeft"), oy = lPole.cy + dy("ovalLeft");
      const da = resolveDashAttr(olCfg.dash, olCfg.strokeWidth, dash([2.4, 2.3], st));
      const sel = !isExport && hasSel(selectedSet, "ovalLeft") ? `<ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="156" ry="221" fill="none" stroke="#12A8AE" stroke-width="2.4" stroke-dasharray="7,4" pointer-events="none"/>` : "";
      parts.push(`<g data-node="ovalLeft" data-drag="ovalLeft" class="draggable"${olCfg.opacity < 1 ? ` opacity="${fmt(olCfg.opacity)}"` : ""}>
        ${sel}
        <ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="150" ry="215" fill="${olCfg.fill}" fill-opacity="${fmt(olCfg.fillOpacity)}" stroke="${olCfg.stroke}" stroke-width="${fmt(olCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
    const orCfg = elCfg(state, c, "ovalRight", { stroke: "obsidian", fill: "#FFFFFF", fillOpacity: 0.84, strokeWidth: lw(1.15), dash: "raw" });
    if (!orCfg.hidden) {
      const ox = rPole.cx + dx("ovalRight"), oy = rPole.cy + dy("ovalRight");
      const da = resolveDashAttr(orCfg.dash, orCfg.strokeWidth, dash([2.4, 2.3], st));
      const sel = !isExport && hasSel(selectedSet, "ovalRight") ? `<ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="156" ry="221" fill="none" stroke="#12A8AE" stroke-width="2.4" stroke-dasharray="7,4" pointer-events="none"/>` : "";
      parts.push(`<g data-node="ovalRight" data-drag="ovalRight" class="draggable"${orCfg.opacity < 1 ? ` opacity="${fmt(orCfg.opacity)}"` : ""}>
        ${sel}
        <ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="150" ry="215" fill="${orCfg.fill}" fill-opacity="${fmt(orCfg.fillOpacity)}" stroke="${orCfg.stroke}" stroke-width="${fmt(orCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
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
      const msCfg = elCfg(state, c, "mergeS", { stroke: "duocPrimary", strokeWidth: lw(1.75), dash: "raw" });
      if (!msCfg.hidden) {
        parts.push(`${halo}${selectablePathEl({ id: "mergeS", d: `M ${fmt(mStartX)} ${fmt(sY)} L ${fmt(mEndX)} ${fmt(sY)} L ${fmt(mEndX)} ${fmt(mEndY - 2)}`, cfg: msCfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "mergeS", "e", "url(#arr-duoc-sm)") })}
        <g data-node="mergeLabels" class="clickable">${pillLabel(labelX, sY - 16, t.mergeS, fs(6.3), sans, c.duocS, st.transparentBg ? "rgba(255,255,255,0.9)" : c.canvasBg || "#FFFFFF")}</g>`);
      }
    }

    // Bottom merge: K -> Competency Panel Bottom
    if (L.knowledgeInner && L.competencyPanel) {
      const mStartX = kBox.right + 2;
      const mEndX = panel.cx;
      const mEndY = panel.bottom + 4;
      const crossBronze = L.expertsOuter && rPole.duocX > Math.min(mStartX, mEndX) + 12 && rPole.duocX < Math.max(mStartX, mEndX) - 12 && kY < exp.cy && kY > rPole.bottom;
      const halo = crossBronze ? `<line x1="${fmt(rPole.duocX - 18)}" y1="${fmt(kY)}" x2="${fmt(rPole.duocX + 18)}" y2="${fmt(kY)}" stroke="${st.transparentBg ? "#FFFFFF" : c.canvasBg || "#FFFFFF"}" stroke-width="${fmt(lw(4.8))}"/>` : "";
      const labelX = Math.max(kBox.right + 76, Math.min(mEndX - 120, 1290));
      const mkCfg = elCfg(state, c, "mergeK", { stroke: "duocK", strokeWidth: lw(1.75), dash: "raw" });
      if (!mkCfg.hidden) {
        parts.push(`${halo}${selectablePathEl({ id: "mergeK", d: `M ${fmt(mStartX)} ${fmt(kY)} L ${fmt(mEndX)} ${fmt(kY)} L ${fmt(mEndX)} ${fmt(mEndY + 2)}`, cfg: mkCfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "mergeK", "e", "url(#arr-duoc-k)") })}
        <g data-node="mergeLabels" class="clickable">${pillLabel(labelX, kY + 18, t.mergeK, fs(6.3), sans, c.duocK, st.transparentBg ? "rgba(255,255,255,0.9)" : c.canvasBg || "#FFFFFF")}</g>`);
      }
    }
  }

  // 5. Horizontal Progression Arrows (Left Pole -> Core -> Right Pole)
  if (L.coreArcs) {
    parts.push(selectablePathEl({ id: "arrLeftCore", d: `M ${fmt(lPole.right + 2)} ${fmt(lPole.cy)} L ${fmt(core.cx - core.rArc - 16)} ${fmt(core.cy)}`, cfg: elCfg(state, c, "arrLeftCore", { stroke: "duocPrimary", strokeWidth: lw(2.6), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrLeftCore", "e", "url(#arr-duoc)") }));
    parts.push(selectablePathEl({ id: "arrCoreRight", d: `M ${fmt(core.cx + core.rArc + 16)} ${fmt(core.cy)} L ${fmt(rPole.left - 4)} ${fmt(rPole.cy)}`, cfg: elCfg(state, c, "arrCoreRight", { stroke: "duocPrimary", strokeWidth: lw(2.6), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrCoreRight", "e", "url(#arr-duoc)") }));
  }

  // 6. Outer Calipers (Learners Top & Experts Bottom)
  if (L.learnersOuter) {
    const lX = Math.min(lPole.duocX, learn.left - 40);
    const rX = Math.max(rPole.duocX, learn.right + 40);
    const inhX = (lX + learn.left) / 2;
    const enaX = (rX + learn.right) / 2;
    const calL = elCfg(state, c, "caliperLearners", { stroke: "learner", strokeWidth: lw(1.7), dash: "raw" });
    const sel = !isExport && hasSel(selectedSet, "learnersOuter") ? selectionRing(learn.left, learn.cy - lbH / 2, lbW, lbH, r, c.learner) : "";
    const lNodeCfg = elCfg(state, c, "learnersOuter", { stroke: "learner", fill: c.learnerBg || "#FAF6FA", strokeWidth: lw(1.55), dash: "solid", radius: r });
    parts.push(`${selectablePathEl({ id: "caliperLearners", d: `M ${fmt(lPole.duocX)} ${fmt(lPole.top - 4)} L ${fmt(lPole.duocX)} ${fmt(learn.cy)} L ${fmt(rPole.duocX)} ${fmt(learn.cy)} L ${fmt(rPole.duocX)} ${fmt(rPole.top - 4)}`, cfg: calL, defaultDashRaw: dash([2.4, 1.8], st), selectedSet, isExport })}
    ${!calL.hidden ? `<g pointer-events="none">
      <line x1="${fmt(lPole.duocX)}" y1="${fmt(lPole.top - 26)}" x2="${fmt(lPole.duocX)}" y2="${fmt(lPole.top - 2)}" stroke="${calL.stroke}" stroke-width="${fmt(calL.strokeWidth * 1.08)}" marker-end="${lineMarkerId(state, "caliperLearners", "e", "url(#arr-learner)")}"/>
      <line x1="${fmt(rPole.duocX)}" y1="${fmt(rPole.top - 26)}" x2="${fmt(rPole.duocX)}" y2="${fmt(rPole.top - 2)}" stroke="${calL.stroke}" stroke-width="${fmt(calL.strokeWidth * 1.08)}" marker-end="${lineMarkerId(state, "caliperLearners", "e", "url(#arr-learner)")}"/>
      ${pillLabel(inhX, learn.cy - 2, t.inheritText, fs(8.0), sans, calL.stroke, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
      ${pillLabel(enaX, learn.cy - 2, t.enactText, fs(8.0), sans, calL.stroke, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
    </g>` : ""}
    ${!lNodeCfg.hidden ? `<g data-node="learnersOuter" data-drag="learnersOuter" class="draggable"${lNodeCfg.opacity < 1 ? ` opacity="${fmt(lNodeCfg.opacity)}"` : ""}>
      ${sel}
      <rect x="${fmt(learn.left)}" y="${fmt(learn.cy - lbH / 2)}" width="${fmt(lbW)}" height="${fmt(lbH)}" rx="${fmt(lNodeCfg.radius)}" fill="${lNodeCfg.fill}" fill-opacity="${fmt(lNodeCfg.fillOpacity)}" stroke="${lNodeCfg.stroke}" stroke-width="${fmt(lNodeCfg.strokeWidth)}"${resolveDashAttr(lNodeCfg.dash, lNodeCfg.strokeWidth) ? ` stroke-dasharray="${resolveDashAttr(lNodeCfg.dash, lNodeCfg.strokeWidth)}"` : ""}/>
      ${t.learnersGloss
        ? `${multilineText({ x: learn.cx, y: learn.cy - 7, text: t.learnersLabel, fontSize: fs(11.4), fontFamily: sans, fontWeight: "700", fill: c.learner })}
           ${multilineText({ x: learn.cx, y: learn.cy + 16, text: t.learnersGloss, fontSize: fs(5.9), fontFamily: sans, fontStyle: "italic", fill: c.learner })}`
        : multilineText({ x: learn.cx, y: learn.cy, text: t.learnersLabel, fontSize: fs(11.6), fontFamily: sans, fontWeight: "700", fill: c.learner })}
    </g>` : ""}`);
  }

  if (L.expertsOuter) {
    const lX = Math.min(lPole.duocX, exp.left - 40);
    const rX = Math.max(rPole.duocX, exp.right + 40);
    const desX = (lX + exp.left) / 2;
    const preX = (rX + exp.right) / 2;
    const calE = elCfg(state, c, "caliperExperts", { stroke: "expert", strokeWidth: lw(1.7), dash: "raw" });
    const sel = !isExport && hasSel(selectedSet, "expertsOuter") ? selectionRing(exp.left, exp.cy - lbH / 2, lbW, lbH, r, c.expert) : "";
    const eNodeCfg = elCfg(state, c, "expertsOuter", { stroke: "expert", fill: c.expertBg || "#FBF7F2", strokeWidth: lw(1.55), dash: "solid", radius: r });
    parts.push(`${selectablePathEl({ id: "caliperExperts", d: `M ${fmt(lPole.duocX)} ${fmt(lPole.bottom + 4)} L ${fmt(lPole.duocX)} ${fmt(exp.cy)} L ${fmt(rPole.duocX)} ${fmt(exp.cy)} L ${fmt(rPole.duocX)} ${fmt(rPole.bottom + 4)}`, cfg: calE, defaultDashRaw: dash([2.4, 1.8], st), selectedSet, isExport })}
    ${!calE.hidden ? `<g pointer-events="none">
      <line x1="${fmt(lPole.duocX)}" y1="${fmt(lPole.bottom + 26)}" x2="${fmt(lPole.duocX)}" y2="${fmt(lPole.bottom + 2)}" stroke="${calE.stroke}" stroke-width="${fmt(calE.strokeWidth * 1.08)}" marker-end="${lineMarkerId(state, "caliperExperts", "e", "url(#arr-expert)")}"/>
      <line x1="${fmt(rPole.duocX)}" y1="${fmt(rPole.bottom + 26)}" x2="${fmt(rPole.duocX)}" y2="${fmt(rPole.bottom + 2)}" stroke="${calE.stroke}" stroke-width="${fmt(calE.strokeWidth * 1.08)}" marker-end="${lineMarkerId(state, "caliperExperts", "e", "url(#arr-expert)")}"/>
      ${pillLabel(desX, exp.cy + 2, t.designText, fs(8.0), sans, calE.stroke, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
      ${pillLabel(preX, exp.cy + 2, t.predictText, fs(8.0), sans, calE.stroke, st.transparentBg ? "rgba(255,255,255,0.92)" : c.canvasBg || "#FFFFFF")}
    </g>` : ""}
    ${!eNodeCfg.hidden ? `<g data-node="expertsOuter" data-drag="expertsOuter" class="draggable"${eNodeCfg.opacity < 1 ? ` opacity="${fmt(eNodeCfg.opacity)}"` : ""}>
      ${sel}
      <rect x="${fmt(exp.left)}" y="${fmt(exp.cy - lbH / 2)}" width="${fmt(lbW)}" height="${fmt(lbH)}" rx="${fmt(eNodeCfg.radius)}" fill="${eNodeCfg.fill}" fill-opacity="${fmt(eNodeCfg.fillOpacity)}" stroke="${eNodeCfg.stroke}" stroke-width="${fmt(eNodeCfg.strokeWidth)}"${resolveDashAttr(eNodeCfg.dash, eNodeCfg.strokeWidth) ? ` stroke-dasharray="${resolveDashAttr(eNodeCfg.dash, eNodeCfg.strokeWidth)}"` : ""}/>
      ${t.expertsGloss
        ? `${multilineText({ x: exp.cx, y: exp.cy - 7, text: t.expertsLabel, fontSize: fs(11.4), fontFamily: sans, fontWeight: "700", fill: c.expert })}
           ${multilineText({ x: exp.cx, y: exp.cy + 16, text: t.expertsGloss, fontSize: fs(5.9), fontFamily: sans, fontStyle: "italic", fill: c.expert })}`
        : multilineText({ x: exp.cx, y: exp.cy, text: t.expertsLabel, fontSize: fs(11.6), fontFamily: sans, fontWeight: "700", fill: c.expert })}
    </g>` : ""}`);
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
    parts.push(`${selectablePathEl({ id: "arrCoreS", d: `M ${fmt(core.cx)} ${fmt(core.cy - core.rArc - 4)} L ${fmt(sBox.cx)} ${fmt(sBox.bottom + 4)}`, cfg: elCfg(state, c, "arrCoreS", { stroke: "duocPrimary", strokeWidth: lw(2.8), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrCoreS", "e", "url(#arr-duoc)") })}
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
    parts.push(`${selectablePathEl({ id: "arrCoreK", d: `M ${fmt(core.cx)} ${fmt(core.cy + core.rArc + 4)} L ${fmt(kBox.cx)} ${fmt(kBox.top - 4)}`, cfg: elCfg(state, c, "arrCoreK", { stroke: "duocPrimary", strokeWidth: lw(2.8), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrCoreK", "e", "url(#arr-duoc)") })}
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
    parts.push(`${selectablePathEl({ id: "arrRightA", d: `M ${fmt(rPole.right + 2)} ${fmt(rPole.cy)} L ${fmt(aBox.x - 4)} ${fmt(aBox.cy)}`, cfg: elCfg(state, c, "arrRightA", { stroke: "duocPrimary", strokeWidth: lw(2.6), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrRightA", "e", "url(#arr-duoc)") })}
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
      ? selectablePathEl({ id: "arrAPanel", d: `M ${fmt(aBox.right + 2)} ${fmt(aBox.cy)} L ${fmt(panel.x - 4)} ${fmt(panel.cy)}`, cfg: elCfg(state, c, "arrAPanel", { stroke: "duocA", strokeWidth: lw(2.55), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrAPanel", "e", "url(#arr-duoc-a)") })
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

export function getCanvasSize(state) {
  return state?.layoutType === "slo_cross" ? { w: 1600, h: 1020 } : { w: W, h: H };
}

function calloutBox(x, y, text, fontSize, fontFamily, textColor, bg, borderColor, lwPx, valign = "top", rx = 3) {
  const lines = String(text ?? "").split("\n");
  const maxLen = Math.max(...lines.map((l) => l.length), 6);
  const w = maxLen * fontSize * 0.565 + 22;
  const h = lines.length * fontSize * 1.24 + 14;
  const topY = valign === "top" ? y : valign === "bottom" ? y - h : y - h / 2;
  const cy = topY + h / 2;
  return {
    x: x - w / 2,
    y: topY,
    w,
    h,
    svg: `<rect x="${fmt(x - w / 2)}" y="${fmt(topY)}" width="${fmt(w)}" height="${fmt(h)}" rx="${fmt(rx)}" fill="${bg}" stroke="${borderColor}" stroke-width="${fmt(lwPx)}"/>
    ${multilineText({ x, y: cy, text, fontSize, fontFamily, fontWeight: "700", fill: textColor, lineHeight: 1.22 })}`,
  };
}

function buildSloCrossSvgInner(state, selectedIds = null, isExport = false, previewShape = null, marqueeBox = null) {
  const CW = 1600;
  const CH = 1020;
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

  const cx0 = 845;
  const cy0 = 525;
  const lx0 = 455;
  const rx0 = 1235;

  // Shifted node geometries
  const disp = { x: 56 + dx("disposition"), y: 447 + dy("disposition"), w: 185, h: 156 };
  disp.cx = disp.x + disp.w / 2;
  disp.cy = disp.y + disp.h / 2;
  disp.right = disp.x + disp.w;

  const lPole = { cx: lx0 + dx("leftPole"), cy: cy0 + dy("leftPole"), w: 248, h: 144 };
  lPole.x = lPole.cx - lPole.w / 2;
  lPole.y = lPole.cy - lPole.h / 2;
  lPole.right = lPole.cx + lPole.w / 2;
  lPole.bottom = lPole.cy + lPole.h / 2;

  const rPole = { cx: rx0 + dx("rightPole"), cy: cy0 + dy("rightPole"), w: 248, h: 144 };
  rPole.x = rPole.cx - rPole.w / 2;
  rPole.y = rPole.cy - rPole.h / 2;
  rPole.right = rPole.cx + rPole.w / 2;
  rPole.bottom = rPole.cy + rPole.h / 2;

  const core = { cx: cx0 + dx("core"), cy: cy0 + dy("core"), rArc: 118, rInner: 101 };

  const learn = { x: cx0 - 156 + dx("learnersInner"), y: 304 + dy("learnersInner"), w: 312, h: 70 };
  learn.cx = learn.x + learn.w / 2;
  learn.cy = learn.y + learn.h / 2;
  learn.right = learn.x + learn.w;
  learn.bottom = learn.y + learn.h;

  const skills = { x: cx0 - 160 + dx("skillsOuter"), y: 142 + dy("skillsOuter"), w: 320, h: 84 };
  skills.cx = skills.x + skills.w / 2;
  skills.bottom = skills.y + skills.h;

  const exp = { x: cx0 - 156 + dx("expertsInner"), y: 676 + dy("expertsInner"), w: 312, h: 70 };
  exp.cx = exp.x + exp.w / 2;
  exp.cy = exp.y + exp.h / 2;
  exp.right = exp.x + exp.w;
  exp.bottom = exp.y + exp.h;

  const know = { x: cx0 - 160 + dx("knowledgeOuter"), y: 824 + dy("knowledgeOuter"), w: 320, h: 84 };
  know.cx = know.x + know.w / 2;

  const mScale = Math.max(0.75, Math.min(1.4, st.strokeScale ?? 1));
  const defs = `<defs>
    ${markerDef("arr-duoc", c.duocPrimary, mScale * 1.15)}
    ${markerDef("arr-duoc-sm", c.duocPrimary, mScale * 0.92)}
    ${markerDef("arr-duoc-start", c.duocPrimary, mScale * 0.88)}
    ${markerDef("arr-obsidian", c.obsidian, mScale * 1.0)}
    ${markerDef("arr-obsidian-sm", c.obsidian, mScale * 0.88)}
    ${shapeMarkerDefs(allShapesForDefs, c)}
    ${customElMarkerDefs(state, c, 1)}
    <marker id="arr-duoc-rev" viewBox="0 0 12 10" refX="1.8" refY="5" markerWidth="${fmt(10 * mScale)}" markerHeight="${fmt(10 * mScale)}" orient="auto" markerUnits="userSpaceOnUse">
      <path d="M11,0.8 L0.8,5 L11,9.2 Z" fill="${c.duocPrimary}"/>
    </marker>
  </defs>`;

  const parts = [defs];

  // Background
  if (!st.transparentBg) {
    parts.push(`<rect x="0" y="0" width="${CW}" height="${CH}" fill="${c.canvasBg || "#FFFFFF"}"/>`);
  }

  // Optional editor grid
  if (L.snapGrid && !isExport) {
    const lines = [];
    for (let x = 40; x < CW; x += 40) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${CH}" stroke="${c.duocPrimary}" stroke-width="0.6" opacity="0.16"/>`);
    for (let y = 40; y < CH; y += 40) lines.push(`<line x1="0" y1="${y}" x2="${CW}" y2="${y}" stroke="${c.duocPrimary}" stroke-width="0.6" opacity="0.16"/>`);
    parts.push(`<g pointer-events="none">${lines.join("")}</g>`);
  }

  // 1. Header
  if (L.header) {
    const sel = !isExport && hasSel(selectedSet, "header") ? selectionRing(40, 20, 1520, 92, 6, c.duocPrimary) : "";
    const hrCfg = elCfg(state, c, "headerRule", { stroke: "duocPrimary", strokeWidth: lw(2.0), dash: "solid" });
    parts.push(`<g data-node="header" class="clickable">
      ${sel}
      ${multilineText({ x: 45, y: 42, text: t.title, fontSize: fs(14.6), fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}
      ${multilineText({ x: 45, y: 98, text: t.subtitle, fontSize: fs(8.0), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, anchor: "start" })}
    </g>
    ${selectablePathEl({ id: "headerRule", d: "M 45 72 L 1555 72", cfg: hrCfg, selectedSet, isExport })}`);
  }

  // 2. Background Double-Cross Bands (every rectangle clickable, draggable, editable, deletable!)
  if (L.horizontalBand) {
    const hbCfg = elCfg(state, c, "horizontalBand", { stroke: "duocPrimary", fill: "bandBg", fillOpacity: 1, strokeWidth: lw(1.2), dash: "raw", radius: r });
    if (!hbCfg.hidden) {
      const hbx = 45 + dx("horizontalBand"), hby = cy0 - 92 + dy("horizontalBand");
      const da = resolveDashAttr(hbCfg.dash, hbCfg.strokeWidth, dash([4, 3], st));
      const sel = !isExport && hasSel(selectedSet, "horizontalBand") ? selectionRing(hbx, hby, 1510, 184, hbCfg.radius, c.duocPrimary) : "";
      parts.push(`<g data-node="horizontalBand" data-drag="horizontalBand" class="draggable"${hbCfg.opacity < 1 ? ` opacity="${fmt(hbCfg.opacity)}"` : ""}>
        ${sel}
        <rect x="${fmt(hbx)}" y="${fmt(hby)}" width="1510" height="184" rx="${fmt(hbCfg.radius)}" fill="${hbCfg.fill}" fill-opacity="${fmt(hbCfg.fillOpacity)}" stroke="${hbCfg.stroke}" stroke-width="${fmt(hbCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
  }
  if (L.verticalBand !== false) {
    const vbCfg = elCfg(state, c, "verticalBand", { stroke: "duocPrimary", fill: "bandBg", fillOpacity: 1, strokeWidth: lw(1.2), dash: "raw", radius: r });
    if (!vbCfg.hidden) {
      const vbx = cx0 - 182 + dx("verticalBand"), vby = 135 + dy("verticalBand");
      const da = resolveDashAttr(vbCfg.dash, vbCfg.strokeWidth, dash([4, 3], st));
      const sel = !isExport && hasSel(selectedSet, "verticalBand") ? selectionRing(vbx, vby, 364, 780, vbCfg.radius, c.duocPrimary) : "";
      parts.push(`<g data-node="verticalBand" data-drag="verticalBand" class="draggable"${vbCfg.opacity < 1 ? ` opacity="${fmt(vbCfg.opacity)}"` : ""}>
        ${sel}
        <rect x="${fmt(vbx)}" y="${fmt(vby)}" width="364" height="780" rx="${fmt(vbCfg.radius)}" fill="${vbCfg.fill}" fill-opacity="${fmt(vbCfg.fillOpacity)}" stroke="${vbCfg.stroke}" stroke-width="${fmt(vbCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
  }
  if (L.horizontalBand && L.verticalBand !== false) {
    const cpCfg = elCfg(state, c, "centerPatch", { stroke: "none", fill: st.transparentBg ? "none" : (c.canvasBg || "#FFFFFF"), fillOpacity: 1, strokeWidth: 1, dash: "solid", radius: 0 });
    if (!cpCfg.hidden) {
      const cpx = cx0 - 182 + dx("centerPatch"), cpy = cy0 - 92 + dy("centerPatch");
      const sel = !isExport && hasSel(selectedSet, "centerPatch") ? selectionRing(cpx, cpy, 364, 184, 2, c.duocPrimary) : "";
      parts.push(`<g data-node="centerPatch" data-drag="centerPatch" class="draggable"${cpCfg.opacity < 1 ? ` opacity="${fmt(cpCfg.opacity)}"` : ""}>
        ${sel}
        <rect x="${fmt(cpx)}" y="${fmt(cpy)}" width="364" height="184" rx="${fmt(cpCfg.radius)}" fill="${cpCfg.fill}" fill-opacity="${fmt(cpCfg.fillOpacity)}" stroke="${cpCfg.stroke}" stroke-width="${fmt(cpCfg.strokeWidth)}"/>
      </g>`);
    }
  }

  // 2b. Custom Shapes BACK layer
  if (L.shapes !== false && shapes.length > 0) {
    const backShapes = shapes.filter((s) => s.zLayer === "back");
    if (backShapes.length > 0) {
      parts.push(`<g data-layer="shapes-back">${backShapes.map((s) => renderCustomShape(s, c, sans, selectedSet, isExport, false)).join("\n")}</g>`);
    }
  }

  // 3. Symmetrical Dotted Ovals (independently clickable, draggable, editable, deletable!)
  if (L.ovals) {
    const olCfg = elCfg(state, c, "ovalLeft", { stroke: "obsidian", fill: c.canvasBg || "#FFFFFF", fillOpacity: 0.92, strokeWidth: lw(1.4), dash: "raw" });
    if (!olCfg.hidden) {
      const ox = lPole.cx + dx("ovalLeft"), oy = lPole.cy + dy("ovalLeft");
      const da = resolveDashAttr(olCfg.dash, olCfg.strokeWidth, dash([3, 2.5], st));
      const sel = !isExport && hasSel(selectedSet, "ovalLeft") ? `<ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="163" ry="243" fill="none" stroke="${c.duocPrimary}" stroke-width="2.4" stroke-dasharray="7,4" pointer-events="none"/>` : "";
      parts.push(`<g data-node="ovalLeft" data-drag="ovalLeft" class="draggable"${olCfg.opacity < 1 ? ` opacity="${fmt(olCfg.opacity)}"` : ""}>
        ${sel}
        <ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="157.5" ry="237.5" fill="${olCfg.fill}" fill-opacity="${fmt(olCfg.fillOpacity)}" stroke="${olCfg.stroke}" stroke-width="${fmt(olCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
    const orCfg = elCfg(state, c, "ovalRight", { stroke: "obsidian", fill: c.canvasBg || "#FFFFFF", fillOpacity: 0.92, strokeWidth: lw(1.4), dash: "raw" });
    if (!orCfg.hidden) {
      const ox = rPole.cx + dx("ovalRight"), oy = rPole.cy + dy("ovalRight");
      const da = resolveDashAttr(orCfg.dash, orCfg.strokeWidth, dash([3, 2.5], st));
      const sel = !isExport && hasSel(selectedSet, "ovalRight") ? `<ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="163" ry="243" fill="none" stroke="${c.duocPrimary}" stroke-width="2.4" stroke-dasharray="7,4" pointer-events="none"/>` : "";
      parts.push(`<g data-node="ovalRight" data-drag="ovalRight" class="draggable"${orCfg.opacity < 1 ? ` opacity="${fmt(orCfg.opacity)}"` : ""}>
        ${sel}
        <ellipse cx="${fmt(ox)}" cy="${fmt(oy)}" rx="157.5" ry="237.5" fill="${orCfg.fill}" fill-opacity="${fmt(orCfg.fillOpacity)}" stroke="${orCfg.stroke}" stroke-width="${fmt(orCfg.strokeWidth)}"${da ? ` stroke-dasharray="${da}"` : ""}/>
      </g>`);
    }
  }

  // 4. Orthogonal Dotted Callout Connectors & Cards (1–4)
  if (L.callouts !== false) {
    // (1) Bottom-Right: Experts -> Post-verbal
    if (L.callout1 !== false && L.expertsInner !== false && L.rightPole !== false) {
      const box = calloutBox((exp.right + rPole.cx) / 2 - 15 + dx("callout1"), 745 + dy("callout1"), t.callout1, fs(5.75), sans, c.obsidian, c.canvasBg || "#FFFFFF", c.lineMuted, lw(0.85), "top", Math.min(r, 6));
      const sel = !isExport && hasSel(selectedSet, "callout1") ? selectionRing(box.x, box.y, box.w, box.h, 4, c.obsidian) : "";
      const e1Cfg = elCfg(state, c, "elbow1", { stroke: "obsidian", strokeWidth: lw(1.5), dash: "raw" });
      parts.push(`${selectablePathEl({ id: "elbow1", d: `M ${fmt(exp.right)} ${fmt(exp.cy)} L ${fmt(rPole.cx)} ${fmt(exp.cy)} L ${fmt(rPole.cx)} ${fmt(rPole.bottom + 4)}`, cfg: e1Cfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "elbow1", "e", "url(#arr-obsidian-sm)") })}
      <g data-node="callout1" data-drag="callout1" class="draggable">${sel}${box.svg}</g>`);
    }
    // (2) Bottom-Left: Experts -> Pre-verbal
    if (L.callout2 !== false && L.expertsInner !== false && L.leftPole !== false) {
      const box = calloutBox((exp.x + lPole.cx) / 2 + 15 + dx("callout2"), 745 + dy("callout2"), t.callout2, fs(5.75), sans, c.obsidian, c.canvasBg || "#FFFFFF", c.lineMuted, lw(0.85), "top", Math.min(r, 6));
      const sel = !isExport && hasSel(selectedSet, "callout2") ? selectionRing(box.x, box.y, box.w, box.h, 4, c.obsidian) : "";
      const e2Cfg = elCfg(state, c, "elbow2", { stroke: "obsidian", strokeWidth: lw(1.5), dash: "raw" });
      parts.push(`${selectablePathEl({ id: "elbow2", d: `M ${fmt(exp.x)} ${fmt(exp.cy)} L ${fmt(lPole.cx)} ${fmt(exp.cy)} L ${fmt(lPole.cx)} ${fmt(lPole.bottom + 4)}`, cfg: e2Cfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "elbow2", "e", "url(#arr-obsidian-sm)") })}
      <g data-node="callout2" data-drag="callout2" class="draggable">${sel}${box.svg}</g>`);
    }
    // (3) Top-Left: Learners -> Pre-verbal
    if (L.callout3 !== false && L.learnersInner !== false && L.leftPole !== false) {
      const box = calloutBox((learn.x + lPole.cx) / 2 + 15 + dx("callout3"), 308 + dy("callout3"), t.callout3, fs(5.75), sans, c.duocPrimary, c.tint1, c.duocPrimary, lw(0.9), "bottom", Math.min(r, 6));
      const sel = !isExport && hasSel(selectedSet, "callout3") ? selectionRing(box.x, box.y, box.w, box.h, 4, c.duocPrimary) : "";
      const e3Cfg = elCfg(state, c, "elbow3", { stroke: "duocPrimary", strokeWidth: lw(1.6), dash: "raw" });
      parts.push(`${selectablePathEl({ id: "elbow3", d: `M ${fmt(learn.x)} ${fmt(learn.cy)} L ${fmt(lPole.cx)} ${fmt(learn.cy)} L ${fmt(lPole.cx)} ${fmt(lPole.y - 4)}`, cfg: e3Cfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "elbow3", "e", "url(#arr-duoc-sm)") })}
      <g data-node="callout3" data-drag="callout3" class="draggable">${sel}${box.svg}</g>`);
    }
    // (4) Top-Right: Learners -> Post-verbal
    if (L.callout4 !== false && L.learnersInner !== false && L.rightPole !== false) {
      const box = calloutBox((learn.right + rPole.cx) / 2 - 15 + dx("callout4"), 308 + dy("callout4"), t.callout4, fs(5.75), sans, c.duocPrimary, c.tint1, c.duocPrimary, lw(0.9), "bottom", Math.min(r, 6));
      const sel = !isExport && hasSel(selectedSet, "callout4") ? selectionRing(box.x, box.y, box.w, box.h, 4, c.duocPrimary) : "";
      const e4Cfg = elCfg(state, c, "elbow4", { stroke: "duocPrimary", strokeWidth: lw(1.6), dash: "raw" });
      parts.push(`${selectablePathEl({ id: "elbow4", d: `M ${fmt(learn.right)} ${fmt(learn.cy)} L ${fmt(rPole.cx)} ${fmt(learn.cy)} L ${fmt(rPole.cx)} ${fmt(rPole.y - 4)}`, cfg: e4Cfg, defaultDashRaw: dash([3, 2], st), selectedSet, isExport, markerEnd: lineMarkerId(state, "elbow4", "e", "url(#arr-duoc-sm)") })}
      <g data-node="callout4" data-drag="callout4" class="draggable">${sel}${box.svg}</g>`);
    }
  }

  // 5. Horizontal Flow Arrows (all individually selectable!)
  if (L.disposition !== false && L.leftPole !== false) {
    parts.push(selectablePathEl({ id: "arrDispLeft", d: `M ${fmt(disp.right + 3)} ${fmt(disp.cy)} L ${fmt(lPole.x - 4)} ${fmt(lPole.cy)}`, cfg: elCfg(state, c, "arrDispLeft", { stroke: "obsidian", strokeWidth: lw(1.8), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrDispLeft", "e", "url(#arr-obsidian)") }));
  }
  if (L.coreArcs && L.leftPole !== false) {
    parts.push(selectablePathEl({ id: "arrLeftCore", d: `M ${fmt(lPole.right + 3)} ${fmt(lPole.cy)} L ${fmt(core.cx - core.rArc - 10)} ${fmt(core.cy)}`, cfg: elCfg(state, c, "arrLeftCore", { stroke: "duocPrimary", strokeWidth: lw(2.3), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrLeftCore", "e", "url(#arr-duoc)") }));
  }
  if (L.coreArcs && L.rightPole !== false) {
    parts.push(selectablePathEl({ id: "arrCoreRight", d: `M ${fmt(core.cx + core.rArc + 10)} ${fmt(core.cy)} L ${fmt(rPole.x - 4)} ${fmt(rPole.cy)}`, cfg: elCfg(state, c, "arrCoreRight", { stroke: "duocPrimary", strokeWidth: lw(2.3), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrCoreRight", "e", "url(#arr-duoc)") }));
  }

  // 6. Leftmost Anchor: Disposition
  if (L.disposition !== false) {
    const sel = !isExport && hasSel(selectedSet, "disposition") ? selectionRing(disp.x, disp.y, disp.w, disp.h, r, c.obsidian) : "";
    parts.push(`<g data-node="disposition" data-drag="disposition" class="draggable">
      ${sel}
      <rect x="${fmt(disp.x)}" y="${fmt(disp.y)}" width="${fmt(disp.w)}" height="${fmt(disp.h)}" rx="${fmt(r)}" fill="${c.canvasBg || "#FFFFFF"}" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.3))}"/>
      <rect x="${fmt(disp.x)}" y="${fmt(disp.y)}" width="${fmt(disp.w)}" height="42" rx="${fmt(Math.min(r, 8))}" fill="${c.obsidian}"/>
      ${r > 2 ? `<rect x="${fmt(disp.x)}" y="${fmt(disp.y + 28)}" width="${fmt(disp.w)}" height="14" fill="${c.obsidian}"/>` : ""}
      ${multilineText({ x: disp.cx, y: disp.y + 21, text: t.dispTitle, fontSize: fs(7.2), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: disp.cx, y: disp.y + 99, text: t.dispBody, fontSize: fs(5.9), fontFamily: sans, fill: c.obsidian, lineHeight: 1.26 })}
    </g>`);
  }

  // 7. Left & Right Oval Core Boxes
  if (L.leftPole !== false) {
    const sel = !isExport && hasSel(selectedSet, "leftPole") ? selectionRing(lPole.x, lPole.y, lPole.w, lPole.h, r, c.duocS) : "";
    parts.push(`<g data-node="leftPole" data-drag="leftPole" class="draggable">
      ${sel}
      <rect x="${fmt(lPole.x)}" y="${fmt(lPole.y)}" width="${fmt(lPole.w)}" height="${fmt(lPole.h)}" rx="${fmt(r)}" fill="${c.bandBg}" stroke="${c.duocS}" stroke-width="${fmt(lw(1.4))}"/>
      <rect x="${fmt(lPole.x)}" y="${fmt(lPole.y)}" width="${fmt(lPole.w)}" height="42" rx="${fmt(Math.min(r, 8))}" fill="${c.duocS}"/>
      ${r > 2 ? `<rect x="${fmt(lPole.x)}" y="${fmt(lPole.y + 28)}" width="${fmt(lPole.w)}" height="14" fill="${c.duocS}"/>` : ""}
      ${multilineText({ x: lPole.cx, y: lPole.y + 21, text: t.leftTitle, fontSize: fs(7.25), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: lPole.cx, y: lPole.y + 93, text: t.leftBody, fontSize: fs(5.8), fontFamily: sans, fill: c.obsidian, lineHeight: 1.30 })}
    </g>`);
  }

  if (L.rightPole !== false) {
    const sel = !isExport && hasSel(selectedSet, "rightPole") ? selectionRing(rPole.x, rPole.y, rPole.w, rPole.h, r, c.obsidian) : "";
    parts.push(`<g data-node="rightPole" data-drag="rightPole" class="draggable">
      ${sel}
      <rect x="${fmt(rPole.x)}" y="${fmt(rPole.y)}" width="${fmt(rPole.w)}" height="${fmt(rPole.h)}" rx="${fmt(r)}" fill="${c.bandBg}" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.4))}"/>
      <rect x="${fmt(rPole.x)}" y="${fmt(rPole.y)}" width="${fmt(rPole.w)}" height="42" rx="${fmt(Math.min(r, 8))}" fill="${c.obsidian}"/>
      ${r > 2 ? `<rect x="${fmt(rPole.x)}" y="${fmt(rPole.y + 28)}" width="${fmt(rPole.w)}" height="14" fill="${c.obsidian}"/>` : ""}
      ${multilineText({ x: rPole.cx, y: rPole.y + 21, text: t.rightTitle, fontSize: fs(7.25), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: rPole.cx, y: rPole.y + 93, text: t.rightBody, fontSize: fs(5.8), fontFamily: sans, fill: c.obsidian, lineHeight: 1.30 })}
    </g>`);
  }

  // 8. Central Rotating Core (Solid Magenta Circle)
  if (L.coreArcs) {
    const sel = !isExport && hasSel(selectedSet, "core") ? `<circle cx="${fmt(core.cx)}" cy="${fmt(core.cy)}" r="${fmt(core.rArc + 14)}" fill="none" stroke="${c.duocPrimary}" stroke-width="2.4" stroke-dasharray="7,4" opacity="0.92" pointer-events="none"/>` : "";
    parts.push(`<g data-node="core" data-drag="core" class="draggable">
      ${sel}
      <path d="${arcPath(core.cx, core.cy, core.rArc, 162, 18)}" fill="none" stroke="${c.obsidian}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-obsidian)"/>
      <path d="${arcPath(core.cx, core.cy, core.rArc, 342, 198)}" fill="none" stroke="${c.obsidian}" stroke-width="${fmt(lw(2.6))}" marker-end="url(#arr-obsidian)"/>
      <circle cx="${fmt(core.cx)}" cy="${fmt(core.cy)}" r="${fmt(core.rInner)}" fill="${c.duocPrimary}" stroke="#FFFFFF" stroke-width="${fmt(lw(2.8))}"/>
      ${multilineText({ x: core.cx, y: core.cy - 44, text: t.coreTop, fontSize: fs(6.6), fontFamily: sans, fill: "#FCE7F3" })}
      ${multilineText({ x: core.cx, y: core.cy - 14, text: t.coreMain, fontSize: fs(10.1), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: core.cx, y: core.cy + 36, text: t.coreSub, fontSize: fs(5.7), fontFamily: sans, fill: "#FFFFFF", lineHeight: 1.22 })}
    </g>`);
  }

  // 9. Vertical Bidirectional Arrows (Core <-> Learners / Experts — selectable!)
  if (L.coreArcs && L.learnersInner !== false) {
    parts.push(selectablePathEl({ id: "arrCoreLearners", d: `M ${fmt(core.cx)} ${fmt(core.cy - core.rArc - 4)} L ${fmt(learn.cx)} ${fmt(learn.bottom + 4)}`, cfg: elCfg(state, c, "arrCoreLearners", { stroke: "duocPrimary", strokeWidth: lw(1.7), dash: "solid" }), selectedSet, isExport, markerStart: lineMarkerId(state, "arrCoreLearners", "s", "url(#arr-duoc-rev)"), markerEnd: lineMarkerId(state, "arrCoreLearners", "e", "url(#arr-duoc-sm)") }));
  }
  if (L.coreArcs && L.expertsInner !== false) {
    parts.push(selectablePathEl({ id: "arrCoreExperts", d: `M ${fmt(core.cx)} ${fmt(core.cy + core.rArc + 4)} L ${fmt(exp.cx)} ${fmt(exp.y - 4)}`, cfg: elCfg(state, c, "arrCoreExperts", { stroke: "duocPrimary", strokeWidth: lw(1.7), dash: "solid" }), selectedSet, isExport, markerStart: lineMarkerId(state, "arrCoreExperts", "s", "url(#arr-duoc-rev)"), markerEnd: lineMarkerId(state, "arrCoreExperts", "e", "url(#arr-duoc-sm)") }));
  }

  // 10. Inner Actor Boxes: Learners (Top) & Experts (Bottom)
  if (L.learnersInner !== false) {
    const sel = !isExport && hasSel(selectedSet, "learnersInner") ? selectionRing(learn.x, learn.y, learn.w, learn.h, r, c.duocS) : "";
    parts.push(`<g data-node="learnersInner" data-drag="learnersInner" class="draggable">
      ${sel}
      <rect x="${fmt(learn.x)}" y="${fmt(learn.y)}" width="${fmt(learn.w)}" height="${fmt(learn.h)}" rx="${fmt(r)}" fill="${c.duocS}" stroke="#FFFFFF" stroke-width="${fmt(lw(1.6))}"/>
      ${multilineText({ x: learn.cx, y: learn.y + 25, text: t.learnersTitle, fontSize: fs(6.8), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: learn.cx, y: learn.y + 52, text: t.learnersSub, fontSize: fs(5.25), fontFamily: sans, fontStyle: "italic", fill: "#F8FAFC" })}
    </g>`);
  }
  if (L.expertsInner !== false) {
    const sel = !isExport && hasSel(selectedSet, "expertsInner") ? selectionRing(exp.x, exp.y, exp.w, exp.h, r, c.duocS) : "";
    parts.push(`<g data-node="expertsInner" data-drag="expertsInner" class="draggable">
      ${sel}
      <rect x="${fmt(exp.x)}" y="${fmt(exp.y)}" width="${fmt(exp.w)}" height="${fmt(exp.h)}" rx="${fmt(r)}" fill="${c.duocS}" stroke="#FFFFFF" stroke-width="${fmt(lw(1.6))}"/>
      ${multilineText({ x: exp.cx, y: exp.y + 25, text: t.expertsTitle, fontSize: fs(6.8), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: exp.cx, y: exp.y + 52, text: t.expertsSub, fontSize: fs(5.25), fontFamily: sans, fontStyle: "italic", fill: "#F8FAFC" })}
    </g>`);
  }

  // 11. Outer Outcome Boxes: Skills (Top) & Knowledge (Bottom)
  if (L.skillsOuter !== false) {
    const arrowUp = L.learnersInner !== false
      ? selectablePathEl({ id: "arrLearnersSkills", d: `M ${fmt(learn.cx)} ${fmt(learn.y - 3)} L ${fmt(skills.cx)} ${fmt(skills.bottom + 4)}`, cfg: elCfg(state, c, "arrLearnersSkills", { stroke: "duocPrimary", strokeWidth: lw(2.5), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrLearnersSkills", "e", "url(#arr-duoc)") })
      : "";
    const sel = !isExport && hasSel(selectedSet, "skillsOuter") ? selectionRing(skills.x, skills.y, skills.w, skills.h, r, c.obsidian) : "";
    parts.push(`${arrowUp}<g data-node="skillsOuter" data-drag="skillsOuter" class="draggable">
      ${sel}
      <rect x="${fmt(skills.x)}" y="${fmt(skills.y)}" width="${fmt(skills.w)}" height="${fmt(skills.h)}" rx="${fmt(r)}" fill="${c.canvasBg || "#FFFFFF"}" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.5))}"/>
      <rect x="${fmt(skills.x)}" y="${fmt(skills.y)}" width="${fmt(skills.w)}" height="32" rx="${fmt(Math.min(r, 8))}" fill="${c.obsidian}"/>
      ${r > 2 ? `<rect x="${fmt(skills.x)}" y="${fmt(skills.y + 20)}" width="${fmt(skills.w)}" height="12" fill="${c.obsidian}"/>` : ""}
      ${multilineText({ x: skills.cx, y: skills.y + 16, text: t.skillsTitle, fontSize: fs(7.5), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: skills.cx, y: skills.y + 58, text: t.skillsBody, fontSize: fs(5.65), fontFamily: sans, fill: c.obsidian, lineHeight: 1.22 })}
    </g>`);
  }
  if (L.knowledgeOuter !== false) {
    const arrowDown = L.expertsInner !== false
      ? selectablePathEl({ id: "arrExpertsKnowledge", d: `M ${fmt(exp.cx)} ${fmt(exp.bottom + 3)} L ${fmt(know.cx)} ${fmt(know.y - 4)}`, cfg: elCfg(state, c, "arrExpertsKnowledge", { stroke: "duocPrimary", strokeWidth: lw(2.5), dash: "solid" }), selectedSet, isExport, markerEnd: lineMarkerId(state, "arrExpertsKnowledge", "e", "url(#arr-duoc)") })
      : "";
    const sel = !isExport && hasSel(selectedSet, "knowledgeOuter") ? selectionRing(know.x, know.y, know.w, know.h, r, c.obsidian) : "";
    parts.push(`${arrowDown}<g data-node="knowledgeOuter" data-drag="knowledgeOuter" class="draggable">
      ${sel}
      <rect x="${fmt(know.x)}" y="${fmt(know.y)}" width="${fmt(know.w)}" height="${fmt(know.h)}" rx="${fmt(r)}" fill="${c.canvasBg || "#FFFFFF"}" stroke="${c.obsidian}" stroke-width="${fmt(lw(1.5))}"/>
      <rect x="${fmt(know.x)}" y="${fmt(know.y)}" width="${fmt(know.w)}" height="32" rx="${fmt(Math.min(r, 8))}" fill="${c.obsidian}"/>
      ${r > 2 ? `<rect x="${fmt(know.x)}" y="${fmt(know.y + 20)}" width="${fmt(know.w)}" height="12" fill="${c.obsidian}"/>` : ""}
      ${multilineText({ x: know.cx, y: know.y + 16, text: t.knowledgeTitle, fontSize: fs(7.5), fontFamily: sans, fontWeight: "700", fill: "#FFFFFF" })}
      ${multilineText({ x: know.cx, y: know.y + 58, text: t.knowledgeBody, fontSize: fs(5.65), fontFamily: sans, fill: c.obsidian, lineHeight: 1.22 })}
    </g>`);
  }

  // 12. Bottom Dual-Sequence Legend Bar
  if (L.legendStrip) {
    const fsz = fs(6.55);
    const barW = Math.min(1510, Math.max(460, String(t.legendSeq || "").length * fsz * 0.56 + 28));
    const sel = !isExport && hasSel(selectedSet, "legend") ? selectionRing(40, 932, barW + 10, 36, 4, c.duocPrimary) : "";
    parts.push(`<g data-node="legend" class="clickable">
      ${sel}
      <rect x="45" y="936" width="${fmt(barW)}" height="28" rx="${fmt(Math.min(r, 6))}" fill="${c.bandBg}" stroke="${c.lineMuted}" stroke-width="${fmt(lw(0.9))}"/>
      ${multilineText({ x: 59, y: 950, text: t.legendSeq, fontSize: fsz, fontFamily: sans, fontWeight: "700", fill: c.obsidian, anchor: "start" })}
    </g>`);
  }

  // 13. Caption & Author Footer
  if (L.caption) {
    const sel = !isExport && hasSel(selectedSet, "footer") ? selectionRing(40, 976, 1520, 32, 4, c.duocPrimary) : "";
    parts.push(`<g data-node="footer" class="clickable">
      ${sel}
      ${multilineText({ x: 45, y: 992, text: t.caption, fontSize: fs(7.6), fontFamily: serif, fontStyle: "italic", fill: c.obsidian, anchor: "start" })}
      ${multilineText({ x: 1555, y: 992, text: t.authorFooter, fontSize: fs(6.6), fontFamily: sans, fontStyle: "italic", fill: c.captionMuted, anchor: "end" })}
    </g>`);
  }

  // 14. Custom Draggable Annotations
  if (L.annotations && Array.isArray(state.annotations) && state.annotations.length > 0) {
    const notesSvg = state.annotations
      .map((note) => {
        const bg = resolveColor(c, note.color || "duocPrimary");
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

  // 15. Custom Shapes FRONT layer
  if (L.shapes !== false && shapes.length > 0) {
    const frontShapes = shapes.filter((s) => s.zLayer !== "back");
    if (frontShapes.length > 0) {
      parts.push(`<g data-layer="shapes-front">${frontShapes.map((s) => renderCustomShape(s, c, sans, selectedSet, isExport, false)).join("\n")}</g>`);
    }
  }

  // 16. Live Drawing Preview
  if (!isExport && previewShape) {
    parts.push(`<g opacity="0.85" pointer-events="none">${renderCustomShape(previewShape, c, sans, new Set(), false, true)}</g>`);
  }

  // 17. Marquee Box
  if (!isExport && marqueeBox && marqueeBox.w > 2 && marqueeBox.h > 2) {
    parts.push(`<rect x="${fmt(marqueeBox.x)}" y="${fmt(marqueeBox.y)}" width="${fmt(marqueeBox.w)}" height="${fmt(marqueeBox.h)}" rx="3" fill="${c.duocPrimary}" fill-opacity="0.12" stroke="${c.duocPrimary}" stroke-width="1.8" stroke-dasharray="6,4" pointer-events="none"/>`);
  }

  return parts.join("\n");
}

export function renderDiagram(svgEl, state, selectedIds = null, previewShape = null, marqueeBox = null) {
  const { w, h } = getCanvasSize(state);
  svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svgEl.setAttribute("width", String(w));
  svgEl.setAttribute("height", String(h));
  svgEl.innerHTML = state?.layoutType === "slo_cross"
    ? buildSloCrossSvgInner(state, selectedIds, false, previewShape, marqueeBox)
    : buildSvgInner(state, selectedIds, false, previewShape, marqueeBox);
}

export function buildExportSvg(state) {
  const { w, h } = getCanvasSize(state);
  const inner = state?.layoutType === "slo_cross"
    ? buildSloCrossSvgInner(state, null, true, null, null)
    : buildSvgInner(state, null, true, null, null);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(state.text.title || "ĐƯỢC Paradigm Diagram")}">\n${inner}\n</svg>`;
}

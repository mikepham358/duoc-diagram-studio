// Pure client-side export utilities (SVG, 300-DPI PNG, JSON, Clipboard, PDF Print)
import { buildExportSvg, getCanvasSize } from "./renderer.js?v=1.7";

function sanitizeSlug(name) {
  return (name || "duoc_paradigm_v1_4")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "duoc_paradigm";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function exportSvg(state) {
  const svgXml = buildExportSvg(state);
  const blob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
  downloadBlob(blob, `${sanitizeSlug(state.presetKey)}_v1_4.svg`);
  return svgXml;
}

export function exportPng(state, scale = 3) {
  return new Promise((resolve, reject) => {
    const svgXml = buildExportSvg(state);
    const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const { w, h } = getCanvasSize(state);
        const canvas = document.createElement("canvas");
        canvas.width = w * scale;
        canvas.height = h * scale;
        const ctx = canvas.getContext("2d");
        if (!state.style.transparentBg) {
          ctx.fillStyle = state.colors.canvasBg || "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error("Canvas rasterization failed"));
            const dpiTag = scale >= 3 ? "300dpi" : `${scale}x`;
            downloadBlob(blob, `${sanitizeSlug(state.presetKey)}_v1_4_${dpiTag}.png`);
            resolve({ width: canvas.width, height: canvas.height });
          },
          "image/png"
        );
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function exportJson(state) {
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  downloadBlob(blob, `${sanitizeSlug(state.presetKey)}_config_v1_4.json`);
}

export function importJson(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || !parsed.text || !parsed.colors) {
          return reject(new Error("Invalid ĐƯỢC Studio JSON schema"));
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error || new Error("Read failed"));
    reader.readAsText(file);
  });
}

export async function copyText(str) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(str);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = str;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
}

export function getApaCitation(state) {
  if (state.presetKey === "canonical_vi") {
    return "Phạm, B. H. S. (2026–2027). Hệ hình ĐƯỢC — Mô hình gốc chuẩn hóa (v1.4) [Đồ họa tương tác vector]. ĐƯỢC Paradigm Studio. https://orcid.org/0009-0006-5607-1686";
  }
  if (state.presetKey === "canonical_en") {
    return "Phạm, B. H. S. (2026–2027). The ĐƯỢC Paradigm — Canonical foundational model (v1.4) [Interactive vector diagram]. ĐƯỢC Paradigm Studio. https://orcid.org/0009-0006-5607-1686";
  }
  return `Phạm, B. H. S. (2026–2027). ${state.text.title} [Adapted from the canonical ĐƯỢC Paradigm v1.4]. ĐƯỢC Paradigm Studio. https://orcid.org/0009-0006-5607-1686`;
}

export function printPdf() {
  window.print();
}

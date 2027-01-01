# ĐƯỢC Paradigm Studio (v1.4)

Interactive, zero-build vector diagram editor for **Phạm Bá Hồng Sơn's Canonical `ĐƯỢC` Paradigm (v1.4)** — designed for Scopus Q1/Q2 manuscripts, doctoral proposals, workshops, and Layer 3 domain adapters.

- **Live Demo:** https://mikepham358.github.io/duoc-diagram-studio/
- **Author:** Phạm Bá Hồng Sơn (Mike Pham), M.Ed. · ORCID: [0009-0006-5607-1686](https://orcid.org/0009-0006-5607-1686)

## Features
- **6 Built-in Presets:** Canonical `v1.4` (`VI` & `EN`), *K–12 AI Co-Governance (`JEC`)*, *STEM & Socratic AI*, *Adult EFL / Embodied*, and *Ph.D. Capstone & Policy*.
- **Full Component Editing:** Click any node or use the 6-tab Inspector (*Content · Colors · Layout · Layers · Shapes · Notes*) to edit every title, label, equation, legend, caption, and custom badge live.
- **Custom Shapes & Freehand Drawing Tools:** Draw directly on the canvas (Rectangle, Rounded Rect, Ellipse, Diamond, Triangle, Hexagon, Line, Arrow, Double Arrow, Elbow Connector, Smooth Freehand Pen) with resize/endpoint handles, dashed/dotted/dash-dot stroke styles, arrowheads/dots, curved lines, fill & stroke colors/opacity, rotation, z-layering (`front`/`back`), lock, duplicate (`Ctrl/⌘+D`), and delete (`Del`).
- **5 Curated Palettes + Per-Role Hex Pickers:** Default *Luminous Turquoise (`v1.4`)*, *Dutch SLO Magenta (`v1.3`)*, *Oxford Sapphire*, *Emerald Monograph*, and *Grayscale Journal Print*.
- **Direct Drag-and-Drop with Dynamic Connectors:** Move any major block on the canvas and watch orthogonal calipers, arrowheads, and halo bridges recompute cleanly in real time.
- **Progressive Presentation Mode:** 5-step reveal toolbar (`1. Core → 2. Experts → 3. Learners → 4. Outcomes → 5. Full`) ideal for lectures, CIS briefings, and Ph.D. interviews.
- **Publication-Grade Exports (100% Client-Side, Zero Tracking):**
  - **PNG 300 DPI** (`5280 × 3180 px`, optional transparent background)
  - **PNG 2×** (`3520 × 2120 px`)
  - **SVG Vector** (lossless, ready for LaTeX/Overleaf, Illustrator, Keynote, Word)
  - **Vector PDF** (native print dialog)
  - **JSON Save / Load** (share custom Layer 3 adapters cleanly)
  - **Copy APA 7th Citation**
- **50-Step Undo/Redo & `localStorage` Auto-Save** (`Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`, `+`/`−`/`0`).

## Local Preview
No install or `npm` build required — open `index.html` via any local server:
```bash
python3 -m http.server 8080
# Open http://localhost:8080
```

## Publish to `https://github.com/mikepham358/duoc-diagram-studio`
1. Create an empty public repo named `duoc-diagram-studio` under `https://github.com/mikepham358`.
2. Push this folder:
```bash
git remote add origin https://github.com/mikepham358/duoc-diagram-studio.git
git branch -M main
git push -u origin main
```
3. In **Settings → Pages**, set **Source = Deploy from a branch → `main` / `/ (root)`** (uses `.nojekyll` for direct static serving, matching sibling repositories).

## Suggested Citation (APA 7th)
> Adapted from Phạm’s (2026–2027) canonical *ĐƯỢC* Paradigm (v1.4), an indigenous Vietnamese Double-Cross framework framed by outer Learner–Expert actions (`(1)–(4)`) whose core progression (`được + V` → `được chưa?` → `V + được`) yields three inner outcomes—Durable Skills (`vững kỹ năng`), Living Attitude (`thái độ sống`), and Verified Knowledge (`đạt kiến thức`, co-verified with Experts)—merged into Learner Competency.

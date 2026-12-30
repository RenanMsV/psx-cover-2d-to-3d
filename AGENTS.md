# PSX Covers - AGENTS.md

## Project Overview
Converts PlayStation 2D covers (500x500) to 3D perspective covers (226x226) using pure Canvas API. 100% client-side, GitHub Pages compatible.

**Stack**: TypeScript + Vite + Vanilla JS (no framework). No runtime dependencies.

---

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server at `http://localhost:8080` (HMR) |
| `npm run build` | Production build to `dist/` (esbuild minify) |
| `npm run preview` | Preview production build locally |

**No test/lint/typecheck scripts exist** — run `npx tsc --noEmit` manually for type checking.

---

## Architecture

### Entry Points
- `src/index.html` — Root HTML, loads `app.ts` as ES module
- `src/app.ts` — All logic (types, config, Canvas processing, UI state, event handlers)
- `src/style.css` — Design system (CSS custom properties) + component styles

### Build Output
- Vite root = `src/`, public dir = `public/` (overlays served from `/overlays/`)
- Build outputs to `dist/` with hashed assets
- `public/overlays/*.png` copied to `dist/overlays/`

### Core Processing Pipeline (in `generateCover()`)
```
Base Image → Resize/Crop 500×500 → Perspective Warp 500×500 → Resize 226×226 → Alpha Blend Overlay → PNG
```
- Perspective math: 4-point destination quad (same as original Python/OpenCV)
- Warping via textured triangle subdivision (affine per triangle), no WebGL
- Overlay blended with `source-over` composite operation

### Exposed API (`window.PSXCovers`)
```ts
CONFIG, State, generateCover(), alphaBlend(), loadImage(), fileToDataURL(), showToast(), getPerspectiveTransform(), drawWarpedImage()
```

---

## Key Files to Know

| File | Purpose |
|------|---------|
| `src/app.ts:90-128` | `CONFIG` — sizes, destination points, overlay definitions |
| `src/app.ts:384-431` | `generateCover()` — main pipeline |
| `src/app.ts:210-281` | Perspective transform matrix (Gaussian elimination) |
| `src/app.ts:326-378` | `drawTexturedTriangle()` — core warp primitive |
| `src/app.ts:512-542` | `initOverlayOptions()` — renders overlay selector |
| `vite.config.ts:8-9` | `root: 'src'`, `publicDir: '../public'` |

---

## Adding Overlays
1. Add PNG to `public/overlays/new_overlay.png`
2. Edit `CONFIG.OVERLAYS` in `app.ts`
3. Add `--color-overlay-new` to `:root` in `style.css`

---

## Gotchas

- **CORS**: Must run via local server (`npm run dev`), not `file://` — overlay images fail to load otherwise
- **Base image**: Square 500×500 recommended; non-square centered/cropped
- **Overlay PNGs**: Must have alpha channel (transparency)
- **File size limit**: 5MB enforced in `CONFIG.MAX_FILE_SIZE`
- **No TypeScript emit** — `noEmit: true`, types checked only via IDE or manual `tsc`
- **ES modules only** — `"type": "module"` in package.json

---

## Keyboard Shortcuts
- `Ctrl/Cmd + Enter` — Generate
- `Escape` — Reset/New cover
- `Tab` / Arrows — Navigate overlays
- `Enter` / `Space` — Select focused overlay

---

## Deploy to GitHub Pages
```bash
npm run build
git add dist/
git commit -m "Deploy build"
git push origin main
```
Settings → Pages → Source: Deploy from branch → `main` / `/dist`

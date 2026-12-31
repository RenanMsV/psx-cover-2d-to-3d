# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.0] - 2026-12-30

### Added
- **Batch mode**: convert a whole folder of covers at once and download everything as a single ZIP file
- Select a folder, multiple images, or drag and drop a folder or images
- Converted covers keep the original folder structure and file names, with no suffix added
- See the progress of each image and remove individual images from the list with the **×** button before converting
- Cancel an ongoing batch conversion at any time
- **Download ZIP** button below **Generate**: click **Generate** to convert everything again, or **Download ZIP** to download the covers that were already converted

### Changed
- In batch mode, the drop area is only for dragging files — use the **Select folder** and **Select images** buttons to browse for files
- Remove `v` prefix from version tag links

## [1.0.5] - 2026-12-30

### Added
- Automatic GitHub repository link and app version in the footer: `vite.config.ts` resolves the repository URL at build time from `GITHUB_REPOSITORY` (set by GitHub Actions) with fallback to `git remote get-url origin` (parser ignores the host, accepting HTTPS, SSH, and aliased remotes), reads the version from `package.json`, and injects both into the footer of `src/index.html` via a `transformIndexHtml` plugin — forks publish their own repository link with no hardcoded URL, and the footer degrades to plain text (no link) when the repository cannot be detected, e.g. a build from a downloaded ZIP without `.git`
- Example image in the header: `public/2d-3d-example.webp` (2D cover → 3D cover) displayed below the title/subtitle and before the upload section in `src/index.html`, styled in `src/style.css` via `.example-image` (responsive, `max-width: 320px`, centered) with a `drop-shadow` glow that follows the image's alpha contour instead of a rectangular shadow, in blue-violet tones matching the title gradient

### Changed
- Header subtitle changed from "Transform 2D covers into 3D with perspective" to "Transform 2D covers into 3D covers" in `src/index.html`

### Fixed
- `npx tsc --noEmit` failing on TypeScript 7: removed the `baseUrl` option (removed in TS 7, TS5102) from `tsconfig.json` and made `paths` relative (`"@/*": ["./src/*"]`, TS5090), which unblocked type checking and surfaced masked errors in `src/app.ts` — added the `Window.PSXCovers` global augmentation (`PSXCoversAPI`), used `querySelectorAll<HTMLElement>('.overlay-option')` so `dataset` is available in `selectOverlay()`, and added `as const` to the drag events array so `addEventListener` resolves the `DragEvent` overload. Type-only/config changes, no runtime behavior change

## [1.0.4] - 2026-12-30

### Changed
- Centered the "Generate 3D Cover" button and its hint in the generate panel via a centered flex layout on `#generate-panel`

### Removed
- Per-overlay accent color feature: `color` field removed from `OverlayConfig` and all `CONFIG.OVERLAYS` entries in `src/app.ts`, `--option-color` no longer set in `initOverlayOptions()`, and the `--color-overlay-*` CSS variables, accent-bar `::before` rules, and `[data-overlay]` color rules removed from `src/style.css`
- Overlay-color setup steps from the overlay documentation in `README.md` and `AGENTS.md`

## [1.0.3] - 2026-12-30

### Fixed
- Bump Node.js from 20 to 24 in deploy workflow and README to avoid the Node.js 20 deprecation warning on GitHub Actions runners
- Use relative paths for overlays and favicon, and set Vite `base` to `/psx-cover-2d-to-3d/` in production, so assets load from the GitHub Pages project subdirectory instead of the domain root

## [1.0.2] - 2026-12-30

### Added
- Option to load base image via link (URL input field + "Load from URL" button)
- `handleBaseImageUrl()` function with Enter key support
- Unit tests for URL loading flow (`tests/unit/urlLoad.test.ts`)

### Changed
- `tests/setup.ts`: mock `window.scrollTo` (not implemented in JSDOM)

## [1.0.1] - 2026-12-30

### Added
- Automatic deploy workflow `.github/workflows/deploy.yml`
- Automatic build publishing to branch `gh-pages` on every push to `main`
- This CHANGELOG.md file

### Changed
- `AGENTS.md`: documents the automated GitHub Pages flow via `gh-pages`

## [1.0.0] - 2026-12-30

### Added
- PS2D cover (500×500) to 3D perspective (226×226) conversion
- 100% client-side processing via Canvas API
- Perspective with 4-point destination quad and textured triangle subdivision
- Alpha blend of PNG overlays with transparency
- Overlay selector with keyboard navigation (Tab, Arrows, Enter, Space)
- Shortcuts: Ctrl/Cmd + Enter (generate), Escape (reset)
- GitHub Pages support

[Unreleased]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.1.0...HEAD
[1.1.0]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.5...1.1.0
[1.0.5]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.4...1.0.5
[1.0.4]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.3...1.0.4
[1.0.3]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.2...1.0.3
[1.0.2]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.1...1.0.2
[1.0.1]: https://github.com/RenanMsV/psx-cover-2d-to-3d/compare/1.0.0...1.0.1
[1.0.0]: https://github.com/RenanMsV/psx-cover-2d-to-3d/releases/tag/1.0.0
[SemVer]: https://semver.org

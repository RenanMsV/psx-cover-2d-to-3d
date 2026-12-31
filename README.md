# PSX Covers - 2D to 3D

Transforms PlayStation 2D covers (500x500) into 3D covers with perspective, running 100% in the browser. Compatible with **GitHub Pages**.

![Demo](https://img.shields.io/badge/status-functional-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![No Dependencies](https://img.shields.io/badge/dependencies-none-success)

<p align="center">
  <img src="public/2d-3d-example.webp" alt="Example of a 2D cover transformed into a 3D cover" width="560">
</p>

## 🚀 Online Demo

> Deployed to: `https://renanmsv.github.io/psx-cover-2d-to-3d`

## ✨ Features

- **Drag & Drop** or click to load base image
- **4 predefined overlays**: Default, Side Logo, Greatest Hits, Greatest Hits (No Column)
- **Custom overlay** (PNG with transparency)
- **100% client-side processing** - no backend, no file uploads
- **Direct download** of result as PNG (226x226)
- **Responsive** - works on mobile and desktop
- **Accessible** - keyboard navigation, ARIA labels, contrast colors
- **GitHub Pages ready** - static files only

## 📁 Project Structure

```
PROJECT_FOLDER/
├── index.html          # Main UI
├── style.css           # Design system + styles
├── app.js              # Processing logic (Canvas API)
├── serve.sh            # Local development server
├── overlays/           # 4 original PNG overlays
│   ├── default.png
│   ├── side_logo.png
│   ├── greatest_hits.png
│   └── greatest_hits_no_column.png
└── README.md           # This file
```

## 🛠️ Local Development

### With npm (recommended - hot reload)
```bash
npm install          # First time only
npm run dev          # Starts at http://localhost:8080 with HMR
```

### Production Build
```bash
npm run build        # Outputs to dist/
npm run preview      # Preview production build locally
```

### Alternative: Static servers (no hot reload)
```bash
# Python
python3 -m http.server 8080

# Node.js
npx serve -l 8080 .

# PHP
php -S localhost:8080

# Or use the included script
./serve.sh
```

Open: **http://localhost:8080**

## 🌐 Deploy to GitHub Pages

### Option A: Deploy `dist/` folder (recommended)
```bash
npm run build        # Generates dist/
git add dist/
git commit -m "Deploy build"
git push origin main
```
Then in **Settings > Pages**: Source → **Deploy from branch** → Branch: `main` / Folder: `/dist`

### Option B: GitHub Actions (automated)
Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: write
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Generate production build
        run: npm run build

      - name: Deploy to gh-pages branch
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
          destination_dir: .
          keep_files: false
          commit_message: "Deploy: ${{ github.event.head_commit.message }} [skip ci]"
```

### Option C: Project site at root
If your repo is `username.github.io` (not a project repo), deploy `dist/` contents to root.

> **Note:** For project repos (`username.github.io/repo-name`), the base path is handled automatically by Vite.

## 🎮 How to Use

1. **Drag** a cover image (500x500 recommended) or click to select
2. **Choose** an overlay style (click the options)
3. **Click** "Generate 3D Cover"
4. **Download** the result (PNG 226x226)

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `Ctrl` + `Enter` | Generate cover |
| `Escape` | Reset / New cover |
| `Tab` / `Arrows` | Navigate overlays |
| `Enter` / `Space` | Select focused overlay |

## 🔧 Technical Architecture

### Perspective Transform
The script replicates the math from the original Python (OpenCV `getPerspectiveTransform` + `warpPerspective`):

```javascript
// Destination points (same as Python script)
const DST_POINTS_500 = [
    { x: 69,  y: 20  },  // Top Left
    { x: 493, y: 28  },  // Top Right
    { x: 493, y: 451 },  // Bottom Right
    { x: 69,  y: 484 }   // Bottom Left
];
```

Implemented via **Canvas API** with textured triangle subdivision (affine mapping per triangle), no WebGL.

### Processing Pipeline
```
Base Image (any size)
    │
    ▼
Resize/Crop to 500×500 (centered)
    │
    ▼
Perspective Warp → 500×500 (3D quadrilateral)
    │
    ▼
Resize → 226×226 (INTER_AREA equivalent)
    │
    ▼
Alpha Blend with Overlay (source-over)
    │
    ▼
Final Result (226×226 PNG)
```

### Extensibility (Plugin-Ready)
The `window.PSXCovers` namespace exposes:

```javascript
window.PSXCovers = {
    CONFIG,           // Configuration (sizes, points, overlays)
    State,            // Current app state
    generateCover(),  // Main generation function
    alphaBlend(),     // Manual pixel-by-pixel blend (NumPy-style)
    loadImage(),      // Load image (Promise)
    fileToDataURL(),  // File → DataURL (Promise)
    showToast(),      // Notifications
    getPerspectiveTransform(),  // 3x3 Matrix
    drawWarpedImage()           // Warp via triangles
};
```

**External usage example:**
```html
<script type="module">
import './app.js'; // Initializes window.PSXCovers

// Generate cover programmatically
const baseImg = await PSXCovers.loadImage('my-cover.jpg');
const overlayImg = await PSXCovers.loadImage('overlays/side_logo.png');
const resultCanvas = await PSXCovers.generateCover(baseImg, overlayImg);

// resultCanvas.toDataURL('image/png') → base64 PNG
</script>
```

## 📦 Adding New Overlays

1. Add PNG file to `public/overlays/new_overlay.png`
2. Edit `app.js` - `CONFIG.OVERLAYS` section:
   ```javascript
   NEW_OVERLAY: {
       id: 'NEW_OVERLAY',
       label: 'Display Name',
       file: 'overlays/new_overlay.png'
   }
   ```

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| Image won't load | Check CORS - use local server (`npm run dev`), don't open `index.html` directly |
| Overlay doesn't appear | Verify PNG has alpha channel (transparency) |
| Weird result | Base image should be square (500×500 ideal) |
| Memory error | Images too large - 5MB limit |

## 📄 License

MIT - Free for personal and commercial use.

## 🙏 Credits

- Original Python script: [**RenanMsV**](https://github.com/xlenore/psx-covers/pull/154)
- Web Port: Pure Canvas API implementation
- Overlays: PSX Community

---

**Made for the PSX game preservation community** 🎮

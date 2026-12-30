/**
 * PSX Covers - 2D to 3D Cover Generator
 * Pure client-side implementation using Canvas API
 * Compatible with GitHub Pages
 */

// ========================================
// Types
// ========================================

interface Point {
  x: number;
  y: number;
}

interface OverlayConfig {
  id: string;
  label: string;
  file: string;
  color: string;
}

interface Config {
  BASE_SIZE: number;
  WARPED_SIZE: number;
  OUTPUT_SIZE: number;
  DST_POINTS_500: Point[];
  OVERLAYS: Record<string, OverlayConfig>;
  ACCEPTED_TYPES: string[];
  MAX_FILE_SIZE: number;
}

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface AppState {
  baseImage: HTMLImageElement | null;
  baseFile: File | null;
  selectedOverlay: string;
  customOverlay: HTMLImageElement | null;
  resultCanvas: HTMLCanvasElement | null;
}

interface DOMElements {
  dropZone: HTMLElement;
  dropZoneContent: HTMLElement;
  baseImageInput: HTMLInputElement;
  browseBtn: HTMLButtonElement;
  baseImageUrlInput: HTMLInputElement;
  baseImageUrlBtn: HTMLButtonElement;
  basePreviewContainer: HTMLElement;
  basePreview: HTMLImageElement;
  removeBaseBtn: HTMLButtonElement;
  baseImageInfo: HTMLElement;
  overlayOptions: HTMLElement;
  customOverlayContainer: HTMLElement;
  customOverlayInput: HTMLInputElement;
  customOverlayBtn: HTMLButtonElement;
  customOverlayName: HTMLElement;
  generateBtn: HTMLButtonElement;
  generateHint: HTMLElement;
  resultPanel: HTMLElement;
  resultCanvas: HTMLCanvasElement;
  downloadBtn: HTMLButtonElement;
  newBtn: HTMLButtonElement;
  toastContainer: HTMLElement;
}

interface PSXCoversAPI {
  CONFIG: Config;
  State: AppState;
  generateCover: (baseImage: HTMLImageElement, overlayImage: HTMLImageElement) => Promise<HTMLCanvasElement>;
  alphaBlend: (baseCanvas: HTMLCanvasElement, overlayCanvas: HTMLCanvasElement) => HTMLCanvasElement;
  loadImage: (src: string) => Promise<HTMLImageElement>;
  fileToDataURL: (file: File) => Promise<string>;
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  getPerspectiveTransform: (src: Point[], dst: Point[]) => number[];
  drawWarpedImage: (
    ctx: CanvasRenderingContext2D,
    srcImg: HTMLCanvasElement,
    srcW: number,
    srcH: number,
    dstPoints: Point[],
    outputW: number,
    outputH: number
  ) => HTMLCanvasElement;
}

// ========================================
// Configuration & Constants
// ========================================

const CONFIG: Config = {
  BASE_SIZE: 500,
  WARPED_SIZE: 500,
  OUTPUT_SIZE: 226,
  DST_POINTS_500: [
    { x: 69,  y: 20  },
    { x: 493, y: 28  },
    { x: 493, y: 451 },
    { x: 69,  y: 484 }
  ],
  OVERLAYS: {
    DEFAULT: {
      id: 'DEFAULT',
      label: 'Default',
      file: '/overlays/default.png',
      color: 'var(--color-overlay-default)'
    },
    SIDE_LOGO: {
      id: 'SIDE_LOGO',
      label: 'Side Logo',
      file: '/overlays/side_logo.png',
      color: 'var(--color-overlay-side)'
    },
    GREATEST_HITS: {
      id: 'GREATEST_HITS',
      label: 'Greatest Hits',
      file: '/overlays/greatest_hits.png',
      color: 'var(--color-overlay-gh)'
    },
    GREATEST_HITS_NO_COLUMN: {
      id: 'GREATEST_HITS_NO_COLUMN',
      label: 'Greatest Hits (No Column)',
      file: '/overlays/greatest_hits_no_column.png',
      color: 'var(--color-overlay-ghnc)'
    }
  },
  ACCEPTED_TYPES: ['image/png', 'image/jpeg', 'image/webp'],
  MAX_FILE_SIZE: 5 * 1024 * 1024
};

// ========================================
// Utility Functions
// ========================================

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function showToast(message: string, type: ToastType = 'info', duration: number = 4000): void {
  const container = document.getElementById('toastContainer') as HTMLElement;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons: Record<ToastType, string> = {
    success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
    warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
  };

  toast.innerHTML = `
    ${icons[type] || icons.info}
    <span class="toast-message">${message}</span>
    <button class="toast-close" aria-label="Close">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  `;

  toast.querySelector('.toast-close')?.addEventListener('click', () => {
    toast.style.animation = 'toastIn 0.2s ease reverse';
    setTimeout(() => toast.remove(), 200);
  });

  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.animation = 'toastIn 0.2s ease reverse';
        setTimeout(() => toast.remove(), 200);
      }
    }, duration);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function validateImageFile(file: File): void {
  if (!CONFIG.ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Unsupported format. Use PNG, JPG, or WebP.');
  }
  if (file.size > CONFIG.MAX_FILE_SIZE) {
    throw new Error(`File too large. Maximum: ${CONFIG.MAX_FILE_SIZE / 1024 / 1024}MB`);
  }
}

// ========================================
// Perspective Transform Matrix Calculation
// ========================================

function getPerspectiveTransform(src: Point[], dst: Point[]): number[] {
  const A: number[][] = [];
  const B: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    B.push(dx);
    B.push(dy);
  }

  const h = solveLinearSystem(A, B);

  return [
    h[0], h[1], h[2],
    h[3], h[4], h[5],
    h[6], h[7], 1
  ];
}

function solveLinearSystem(A: number[][], B: number[]): number[] {
  const n = A.length;
  const m = A[0].length;

  const M = A.map((row, i) => [...row, B[i]]);

  for (let col = 0, row = 0; col < m && row < n; col++) {
    let pivot = row;
    for (let i = row + 1; i < n; i++) {
      if (Math.abs(M[i][col]) > Math.abs(M[pivot][col])) {
        pivot = i;
      }
    }

    if (Math.abs(M[pivot][col]) < 1e-10) continue;

    [M[row], M[pivot]] = [M[pivot], M[row]];

    const pivotVal = M[row][col];
    for (let j = col; j <= m; j++) {
      M[row][j] /= pivotVal;
    }

    for (let i = 0; i < n; i++) {
      if (i !== row) {
        const factor = M[i][col];
        for (let j = col; j <= m; j++) {
          M[i][j] -= factor * M[row][j];
        }
      }
    }

    row++;
  }

  const x = new Array(m).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      if (Math.abs(M[i][j] - 1) < 1e-10) {
        x[j] = M[i][m];
        break;
      }
    }
  }

  return x;
}

function drawWarpedImage(
  ctx: CanvasRenderingContext2D,
  srcImg: HTMLCanvasElement,
  srcW: number,
  srcH: number,
  dstPoints: Point[],
  outputW: number,
  outputH: number
): HTMLCanvasElement {
  const srcPoints: Point[] = [
    { x: 0, y: 0 },
    { x: srcW - 1, y: 0 },
    { x: srcW - 1, y: srcH - 1 },
    { x: 0, y: srcH - 1 }
  ];

  ctx.save();

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = outputW;
  tempCanvas.height = outputH;
  const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;

  tempCtx.clearRect(0, 0, outputW, outputH);

  drawTexturedTriangle(
    tempCtx, srcImg,
    dstPoints[0], dstPoints[1], dstPoints[2],
    srcPoints[0], srcPoints[1], srcPoints[2]
  );

  drawTexturedTriangle(
    tempCtx, srcImg,
    dstPoints[0], dstPoints[2], dstPoints[3],
    srcPoints[0], srcPoints[2], srcPoints[3]
  );

  ctx.drawImage(tempCanvas, 0, 0);
  ctx.restore();

  return tempCanvas;
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  p0: Point, p1: Point, p2: Point,
  uv0: Point, uv1: Point, uv2: Point
): void {
  const minX = Math.floor(Math.min(p0.x, p1.x, p2.x));
  const maxX = Math.ceil(Math.max(p0.x, p1.x, p2.x));
  const minY = Math.floor(Math.min(p0.y, p1.y, p2.y));
  const maxY = Math.ceil(Math.max(p0.y, p1.y, p2.y));

  const canvasW = ctx.canvas.width;
  const canvasH = ctx.canvas.height;
  const startX = clamp(minX, 0, canvasW - 1);
  const endX = clamp(maxX, 0, canvasW - 1);
  const startY = clamp(minY, 0, canvasH - 1);
  const endY = clamp(maxY, 0, canvasH - 1);

  const area2 = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
  if (Math.abs(area2) < 0.5) return;

  const u0 = uv0.x, v0 = uv0.y;
  const u1 = uv1.x, v1 = uv1.y;
  const u2 = uv2.x, v2 = uv2.y;

  const x0 = p0.x, y0 = p0.y;
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;

  const det = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
  if (Math.abs(det) < 1e-10) return;

  const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / det;
  const b = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / det;
  const c = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / det;

  const d = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / det;
  const e = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / det;
  const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / det;

  ctx.save();
  ctx.transform(a, d, b, e, c, f);

  ctx.beginPath();
  ctx.moveTo(u0, v0);
  ctx.lineTo(u1, v1);
  ctx.lineTo(u2, v2);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// ========================================
// Core Image Processing
// ========================================

async function generateCover(baseImage: HTMLImageElement, overlayImage: HTMLImageElement): Promise<HTMLCanvasElement> {
  const { BASE_SIZE, WARPED_SIZE, OUTPUT_SIZE, DST_POINTS_500 } = CONFIG;

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = BASE_SIZE;
  baseCanvas.height = BASE_SIZE;
  const baseCtx = baseCanvas.getContext('2d') as CanvasRenderingContext2D;

  baseCtx.clearRect(0, 0, BASE_SIZE, BASE_SIZE);
  const scale = Math.min(BASE_SIZE / baseImage.width, BASE_SIZE / baseImage.height);
  const drawW = baseImage.width * scale;
  const drawH = baseImage.height * scale;
  const offsetX = (BASE_SIZE - drawW) / 2;
  const offsetY = (BASE_SIZE - drawH) / 2;
  baseCtx.drawImage(baseImage, offsetX, offsetY, drawW, drawH);

  const warpedCanvas = document.createElement('canvas');
  warpedCanvas.width = WARPED_SIZE;
  warpedCanvas.height = WARPED_SIZE;
  const warpedCtx = warpedCanvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;

  drawWarpedImage(warpedCtx, baseCanvas, BASE_SIZE, BASE_SIZE, DST_POINTS_500, WARPED_SIZE, WARPED_SIZE);

  const resizedCanvas = document.createElement('canvas');
  resizedCanvas.width = OUTPUT_SIZE;
  resizedCanvas.height = OUTPUT_SIZE;
  const resizedCtx = resizedCanvas.getContext('2d') as CanvasRenderingContext2D;
  resizedCtx.imageSmoothingEnabled = true;
  resizedCtx.imageSmoothingQuality = 'high';
  resizedCtx.drawImage(warpedCanvas, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = OUTPUT_SIZE;
  overlayCanvas.height = OUTPUT_SIZE;
  const overlayCtx = overlayCanvas.getContext('2d') as CanvasRenderingContext2D;
  overlayCtx.drawImage(overlayImage, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = OUTPUT_SIZE;
  resultCanvas.height = OUTPUT_SIZE;
  const resultCtx = resultCanvas.getContext('2d') as CanvasRenderingContext2D;

  resultCtx.drawImage(resizedCanvas, 0, 0);
  resultCtx.globalCompositeOperation = 'source-over';
  resultCtx.drawImage(overlayCanvas, 0, 0);

  return resultCanvas;
}

function alphaBlend(baseCanvas: HTMLCanvasElement, overlayCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const w = baseCanvas.width;
  const h = baseCanvas.height;

  const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  const overlayCtx = overlayCanvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;

  const baseData = baseCtx.getImageData(0, 0, w, h);
  const overlayData = overlayCtx.getImageData(0, 0, w, h);

  const basePixels = baseData.data;
  const overlayPixels = overlayData.data;

  for (let i = 0; i < basePixels.length; i += 4) {
    const oa = overlayPixels[i + 3] / 255;
    const ba = basePixels[i + 3] / 255;

    for (let c = 0; c < 3; c++) {
      basePixels[i + c] = Math.round(
        overlayPixels[i + c] * oa +
        basePixels[i + c] * ba * (1 - oa)
      );
    }

    basePixels[i + 3] = Math.round(Math.max(basePixels[i + 3], overlayPixels[i + 3]) * 255);
  }

  const resultCanvas = document.createElement('canvas');
  resultCanvas.width = w;
  resultCanvas.height = h;
  const resultCtx = resultCanvas.getContext('2d') as CanvasRenderingContext2D;
  resultCtx.putImageData(baseData, 0, 0);

  return resultCanvas;
}

// ========================================
// UI State Management
// ========================================

const State: AppState = {
  baseImage: null,
  baseFile: null,
  selectedOverlay: 'DEFAULT',
  customOverlay: null,
  resultCanvas: null
};

// ========================================
// DOM Elements Cache
// ========================================

const Elements: DOMElements = {
  dropZone: document.getElementById('dropZone') as HTMLElement,
  dropZoneContent: document.getElementById('dropZoneContent') as HTMLElement,
  baseImageInput: document.getElementById('baseImageInput') as HTMLInputElement,
  browseBtn: document.getElementById('browseBtn') as HTMLButtonElement,
  baseImageUrlInput: document.getElementById('baseImageUrlInput') as HTMLInputElement,
  baseImageUrlBtn: document.getElementById('baseImageUrlBtn') as HTMLButtonElement,
  basePreviewContainer: document.getElementById('basePreviewContainer') as HTMLElement,
  basePreview: document.getElementById('basePreview') as HTMLImageElement,
  removeBaseBtn: document.getElementById('removeBaseBtn') as HTMLButtonElement,
  baseImageInfo: document.getElementById('baseImageInfo') as HTMLElement,
  overlayOptions: document.getElementById('overlayOptions') as HTMLElement,
  customOverlayContainer: document.getElementById('customOverlayContainer') as HTMLElement,
  customOverlayInput: document.getElementById('customOverlayInput') as HTMLInputElement,
  customOverlayBtn: document.getElementById('customOverlayBtn') as HTMLButtonElement,
  customOverlayName: document.getElementById('customOverlayName') as HTMLElement,
  generateBtn: document.getElementById('generateBtn') as HTMLButtonElement,
  generateHint: document.getElementById('generateHint') as HTMLElement,
  resultPanel: document.getElementById('resultPanel') as HTMLElement,
  resultCanvas: document.getElementById('resultCanvas') as HTMLCanvasElement,
  downloadBtn: document.getElementById('downloadBtn') as HTMLButtonElement,
  newBtn: document.getElementById('newBtn') as HTMLButtonElement,
  toastContainer: document.getElementById('toastContainer') as HTMLElement
};

// ========================================
// UI Event Handlers
// ========================================

function initOverlayOptions(): void {
  const container = Elements.overlayOptions;
  container.innerHTML = '';

  Object.entries(CONFIG.OVERLAYS).forEach(([id, overlay]) => {
    const option = document.createElement('div');
    option.className = 'overlay-option' + (id === State.selectedOverlay ? ' selected' : '');
    option.dataset.overlay = id;
    option.style.setProperty('--option-color', overlay.color);
    option.tabIndex = 0;
    option.setAttribute('role', 'radio');
    option.setAttribute('aria-checked', String(id === State.selectedOverlay));

    option.innerHTML = `
      <div class="overlay-option-preview">
        <img src="${overlay.file}" alt="${overlay.label}" loading="lazy">
      </div>
      <div class="overlay-option-label">${overlay.label}</div>
    `;

    option.addEventListener('click', () => selectOverlay(id));
    option.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectOverlay(id);
      }
    });

    container.appendChild(option);
  });
}

function selectOverlay(id: string): void {
  State.selectedOverlay = id;
  State.customOverlay = null;
  Elements.customOverlayContainer.classList.add('hidden');
  Elements.customOverlayName.classList.add('hidden');
  Elements.customOverlayName.textContent = '';

  document.querySelectorAll('.overlay-option').forEach(opt => {
    const isSelected = opt.dataset.overlay === id;
    opt.classList.toggle('selected', isSelected);
    opt.setAttribute('aria-checked', String(isSelected));
  });

  checkGenerateReady();
}

async function handleBaseImageFile(file: File): Promise<void> {
  try {
    validateImageFile(file);

    const dataUrl = await fileToDataURL(file);
    const img = await loadImage(dataUrl);

    State.baseImage = img;
    State.baseFile = file;

    Elements.basePreview.src = dataUrl;
    Elements.dropZone.classList.add('has-image');
    Elements.dropZoneContent.classList.add('hidden');
    Elements.basePreviewContainer.classList.remove('hidden');
    Elements.baseImageInfo.classList.remove('hidden');
    Elements.baseImageInfo.textContent = `${file.name} • ${img.width}×${img.height}px • ${(file.size / 1024).toFixed(1)} KB`;

    checkGenerateReady();
    showToast('Base image loaded', 'success');
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Unknown error', 'error');
  }
}

async function handleBaseImageUrl(url: string): Promise<void> {
  try {
    const img = await loadImage(url);

    State.baseImage = img;
    State.baseFile = null;

    Elements.basePreview.src = url;
    Elements.dropZone.classList.add('has-image');
    Elements.dropZoneContent.classList.add('hidden');
    Elements.basePreviewContainer.classList.remove('hidden');
    Elements.baseImageInfo.classList.remove('hidden');
    Elements.baseImageInfo.textContent = `${url} • ${img.width}×${img.height}px`;

    checkGenerateReady();
    showToast('Base image loaded from URL', 'success');
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Failed to load image from URL', 'error');
  }
}

function removeBaseImage(): void {
  State.baseImage = null;
  State.baseFile = null;
  Elements.dropZone.classList.remove('has-image');
  Elements.dropZoneContent.classList.remove('hidden');
  Elements.basePreviewContainer.classList.add('hidden');
  Elements.baseImageInfo.classList.add('hidden');
  Elements.baseImageInput.value = '';
  Elements.baseImageUrlInput.value = '';
  checkGenerateReady();
}

async function handleCustomOverlay(file: File): Promise<void> {
  try {
    validateImageFile(file);

    const dataUrl = await fileToDataURL(file);
    const img = await loadImage(dataUrl);

    State.customOverlay = img;
    State.selectedOverlay = 'CUSTOM';

    Elements.customOverlayName.textContent = file.name;
    Elements.customOverlayName.classList.remove('hidden');

    document.querySelectorAll('.overlay-option').forEach(opt => {
      opt.classList.remove('selected');
      opt.setAttribute('aria-checked', 'false');
    });

    checkGenerateReady();
    showToast('Custom overlay loaded', 'success');
  } catch (error) {
    showToast(error instanceof Error ? error.message : 'Unknown error', 'error');
  }
}

function checkGenerateReady(): void {
  const ready = State.baseImage && (State.selectedOverlay || State.customOverlay);
  Elements.generateBtn.disabled = !ready;
  Elements.generateHint.textContent = ready
    ? 'Ready to generate'
    : 'Select a base image and an overlay to enable';
}

async function generateCoverHandler(): Promise<void> {
  if (!State.baseImage) {
    showToast('Select a base image first', 'warning');
    return;
  }

  let overlayImg: HTMLImageElement;
  if (State.selectedOverlay === 'CUSTOM' && State.customOverlay) {
    overlayImg = State.customOverlay;
  } else {
    const overlayConfig = CONFIG.OVERLAYS[State.selectedOverlay];
    if (!overlayConfig) {
      showToast('Overlay not found', 'error');
      return;
    }
    try {
      overlayImg = await loadImage(overlayConfig.file);
    } catch {
      showToast('Failed to load overlay', 'error');
      return;
    }
  }

  Elements.generateBtn.disabled = true;
  Elements.generateBtn.innerHTML = `
    <svg class="btn-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
      <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
    </svg>
    <span>Generating...</span>
  `;

  try {
    const resultCanvas = await generateCover(State.baseImage, overlayImg);
    State.resultCanvas = resultCanvas;

    Elements.resultCanvas.width = resultCanvas.width;
    Elements.resultCanvas.height = resultCanvas.height;
    const ctx = Elements.resultCanvas.getContext('2d') as CanvasRenderingContext2D;
    ctx.drawImage(resultCanvas, 0, 0);

    Elements.resultPanel.classList.remove('hidden');
    Elements.resultPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    showToast('3D cover generated successfully!', 'success');
  } catch (error) {
    console.error(error);
    showToast('Error generating cover: ' + (error instanceof Error ? error.message : 'Unknown error'), 'error');
  } finally {
    Elements.generateBtn.innerHTML = `
      <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
      <span>Generate 3D Cover</span>
    `;
    checkGenerateReady();
  }
}

function downloadResult(): void {
  if (!State.resultCanvas) return;

  const link = document.createElement('a');
  const filename = State.baseFile
    ? State.baseFile.name.replace(/\.[^/.]+$/, '') + '_3d.png'
    : 'cover_3d.png';

  link.download = filename;
  link.href = State.resultCanvas.toDataURL('image/png');
  link.click();

  showToast('Download started', 'success');
}

function resetApp(): void {
  State.baseImage = null;
  State.baseFile = null;
  State.selectedOverlay = 'DEFAULT';
  State.customOverlay = null;
  State.resultCanvas = null;

  Elements.dropZone.classList.remove('has-image');
  Elements.dropZoneContent.classList.remove('hidden');
  Elements.basePreviewContainer.classList.add('hidden');
  Elements.baseImageInfo.classList.add('hidden');
  Elements.baseImageInput.value = '';
  Elements.baseImageUrlInput.value = '';
  Elements.customOverlayContainer.classList.add('hidden');
  Elements.customOverlayName.classList.add('hidden');
  Elements.customOverlayName.textContent = '';
  Elements.customOverlayInput.value = '';
  Elements.resultPanel.classList.add('hidden');

  initOverlayOptions();
  checkGenerateReady();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========================================
// Event Listeners Setup
// ========================================

function setupEventListeners(): void {
  Elements.dropZone.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target === Elements.dropZone || target === Elements.dropZoneContent ||
        target.closest('.drop-zone-content') || target === Elements.browseBtn) {
      Elements.baseImageInput.click();
    }
  });

  Elements.browseBtn.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    Elements.baseImageInput.click();
  });

  Elements.baseImageInput.addEventListener('change', (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files?.[0]) {
      handleBaseImageFile(target.files[0]);
    }
  });

  Elements.baseImageUrlBtn.addEventListener('click', () => {
    const url = Elements.baseImageUrlInput.value.trim();
    if (url) {
      handleBaseImageUrl(url);
    }
  });

  Elements.baseImageUrlInput.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const url = Elements.baseImageUrlInput.value.trim();
      if (url) {
        handleBaseImageUrl(url);
      }
    }
  });

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, () => {
      if (!State.baseImage) Elements.dropZone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, () => {
      Elements.dropZone.classList.remove('drag-over');
    }, false);
  });

  Elements.dropZone.addEventListener('drop', (e: DragEvent) => {
    if (!State.baseImage && e.dataTransfer?.files[0]) {
      handleBaseImageFile(e.dataTransfer.files[0]);
    }
  }, false);

  Elements.removeBaseBtn.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    removeBaseImage();
  });

  Elements.customOverlayBtn.addEventListener('click', () => {
    Elements.customOverlayInput.click();
  });

  Elements.customOverlayInput.addEventListener('change', (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files?.[0]) {
      handleCustomOverlay(target.files[0]);
    }
  });

  Elements.generateBtn.addEventListener('click', generateCoverHandler);
  Elements.downloadBtn.addEventListener('click', downloadResult);
  Elements.newBtn.addEventListener('click', resetApp);

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (!Elements.resultPanel.classList.contains('hidden')) {
        resetApp();
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (!Elements.generateBtn.disabled) {
        generateCoverHandler();
      }
    }
  });
}

// ========================================
// Initialization
// ========================================

function init(): void {
  initOverlayOptions();
  setupEventListeners();
  checkGenerateReady();

  Object.values(CONFIG.OVERLAYS).forEach(overlay => {
    const img = new Image();
    img.src = overlay.file;
  });

  console.log('PSX Covers - 2D to 3D Generator initialized');
  console.log('Keyboard shortcuts: Ctrl+Enter = Generate, Escape = Reset');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// ========================================
// Export for potential future plugins/modules
// ========================================

// Named exports for testing
export {
  CONFIG,
  State,
  generateCover,
  alphaBlend,
  loadImage,
  fileToDataURL,
  showToast,
  getPerspectiveTransform,
  solveLinearSystem,
  drawWarpedImage,
  drawTexturedTriangle,
  clamp,
  validateImageFile,
  selectOverlay,
  checkGenerateReady,
  handleBaseImageFile,
  handleBaseImageUrl,
  handleCustomOverlay,
  generateCoverHandler,
  downloadResult,
  removeBaseImage,
  resetApp,
  initOverlayOptions,
  setupEventListeners,
  Elements,
};

window.PSXCovers = {
  CONFIG,
  State,
  generateCover,
  alphaBlend,
  loadImage,
  fileToDataURL,
  showToast,
  getPerspectiveTransform,
  drawWarpedImage
} as PSXCoversAPI;

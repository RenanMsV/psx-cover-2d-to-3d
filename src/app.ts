/**
 * PSX Covers - 2D to 3D Cover Generator
 * Pure client-side implementation using Canvas API
 * Compatible with GitHub Pages
 */

import JSZip from 'jszip';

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
}

interface Config {
  BASE_SIZE: number;
  WARPED_SIZE: number;
  OUTPUT_SIZE: number;
  DST_POINTS_500: Point[];
  OVERLAYS: Record<string, OverlayConfig>;
  ACCEPTED_TYPES: string[];
  MAX_FILE_SIZE: number;
  MAX_BATCH_FILES: number;
  MAX_BATCH_TOTAL_SIZE: number;
}

type ToastType = 'success' | 'error' | 'warning' | 'info';

type AppMode = 'single' | 'batch';

type BatchItemStatus = 'pending' | 'processing' | 'done' | 'error';

interface BatchItem {
  file: File;
  relativePath: string;
  status: BatchItemStatus;
  error?: string;
  invalid?: boolean;
}

interface IncomingFile {
  file: File;
  relativePath: string;
}

interface AppState {
  baseImage: HTMLImageElement | null;
  baseFile: File | null;
  selectedOverlay: string;
  customOverlay: HTMLImageElement | null;
  resultCanvas: HTMLCanvasElement | null;
  mode: AppMode;
  batchItems: BatchItem[];
  batchZipBlob: Blob | null;
  batchProcessing: boolean;
  batchCancelled: boolean;
}

interface DOMElements {
  dropZone: HTMLElement;
  dropZoneContent: HTMLElement;
  dropZonePrompt: HTMLElement;
  dropHint: HTMLElement;
  baseImageInput: HTMLInputElement;
  browseBtn: HTMLButtonElement;
  baseImageUrlGroup: HTMLElement;
  baseImageUrlInput: HTMLInputElement;
  baseImageUrlBtn: HTMLButtonElement;
  basePreviewContainer: HTMLElement;
  basePreview: HTMLImageElement;
  removeBaseBtn: HTMLButtonElement;
  baseImageInfo: HTMLElement;
  modeSingleBtn: HTMLButtonElement;
  modeBatchBtn: HTMLButtonElement;
  batchControls: HTMLElement;
  batchFolderBtn: HTMLButtonElement;
  batchFilesBtn: HTMLButtonElement;
  batchClearBtn: HTMLButtonElement;
  batchFolderInput: HTMLInputElement;
  batchFilesInput: HTMLInputElement;
  batchFileList: HTMLElement;
  batchProgressContainer: HTMLElement;
  batchProgressBar: HTMLElement;
  batchProgressText: HTMLElement;
  batchCancelBtn: HTMLButtonElement;
  batchDownloadBtn: HTMLButtonElement;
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

declare global {
  interface Window {
    PSXCovers: PSXCoversAPI;
  }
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
      file: 'overlays/default.png'
    },
    SIDE_LOGO: {
      id: 'SIDE_LOGO',
      label: 'Side Logo',
      file: 'overlays/side_logo.png'
    },
    GREATEST_HITS: {
      id: 'GREATEST_HITS',
      label: 'Greatest Hits',
      file: 'overlays/greatest_hits.png'
    },
    GREATEST_HITS_NO_COLUMN: {
      id: 'GREATEST_HITS_NO_COLUMN',
      label: 'Greatest Hits (No Column)',
      file: 'overlays/greatest_hits_no_column.png'
    }
  },
  ACCEPTED_TYPES: ['image/png', 'image/jpeg', 'image/webp'],
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  MAX_BATCH_FILES: 200,
  MAX_BATCH_TOTAL_SIZE: 200 * 1024 * 1024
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

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to convert canvas to PNG'));
      }, 'image/png');
      return;
    }
    // Fallback for environments without canvas.toBlob
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1] ?? '';
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (error) {
      reject(error instanceof Error ? error : new Error('Failed to convert canvas to PNG'));
    }
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Output path inside the ZIP: preserves subfolders and the original file
// name (only the extension becomes ".png"); collisions get a " (n)" suffix.
function getBatchOutputPath(relativePath: string, used: Set<string>): string {
  const clean = relativePath.replace(/\\/g, '/').replace(/^\//, '');
  const slash = clean.lastIndexOf('/');
  const dir = slash >= 0 ? clean.slice(0, slash + 1) : '';
  const name = slash >= 0 ? clean.slice(slash + 1) : clean;
  const stem = name.replace(/\.[^/.]+$/, '') || 'cover';

  let candidate = `${dir}${stem}.png`;
  let counter = 1;
  while (used.has(candidate)) {
    candidate = `${dir}${stem} (${counter}).png`;
    counter++;
  }
  used.add(candidate);
  return candidate;
}

function yieldToUi(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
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
  resultCanvas: null,
  mode: 'single',
  batchItems: [],
  batchZipBlob: null,
  batchProcessing: false,
  batchCancelled: false
};

// ========================================
// DOM Elements Cache
// ========================================

const Elements: DOMElements = {
  dropZone: document.getElementById('dropZone') as HTMLElement,
  dropZoneContent: document.getElementById('dropZoneContent') as HTMLElement,
  dropZonePrompt: document.getElementById('dropZonePrompt') as HTMLElement,
  dropHint: document.getElementById('dropHint') as HTMLElement,
  baseImageInput: document.getElementById('baseImageInput') as HTMLInputElement,
  browseBtn: document.getElementById('browseBtn') as HTMLButtonElement,
  baseImageUrlGroup: document.getElementById('baseImageUrlGroup') as HTMLElement,
  baseImageUrlInput: document.getElementById('baseImageUrlInput') as HTMLInputElement,
  baseImageUrlBtn: document.getElementById('baseImageUrlBtn') as HTMLButtonElement,
  basePreviewContainer: document.getElementById('basePreviewContainer') as HTMLElement,
  basePreview: document.getElementById('basePreview') as HTMLImageElement,
  removeBaseBtn: document.getElementById('removeBaseBtn') as HTMLButtonElement,
  baseImageInfo: document.getElementById('baseImageInfo') as HTMLElement,
  modeSingleBtn: document.getElementById('modeSingleBtn') as HTMLButtonElement,
  modeBatchBtn: document.getElementById('modeBatchBtn') as HTMLButtonElement,
  batchControls: document.getElementById('batchControls') as HTMLElement,
  batchFolderBtn: document.getElementById('batchFolderBtn') as HTMLButtonElement,
  batchFilesBtn: document.getElementById('batchFilesBtn') as HTMLButtonElement,
  batchClearBtn: document.getElementById('batchClearBtn') as HTMLButtonElement,
  batchFolderInput: document.getElementById('batchFolderInput') as HTMLInputElement,
  batchFilesInput: document.getElementById('batchFilesInput') as HTMLInputElement,
  batchFileList: document.getElementById('batchFileList') as HTMLElement,
  batchProgressContainer: document.getElementById('batchProgressContainer') as HTMLElement,
  batchProgressBar: document.getElementById('batchProgressBar') as HTMLElement,
  batchProgressText: document.getElementById('batchProgressText') as HTMLElement,
  batchCancelBtn: document.getElementById('batchCancelBtn') as HTMLButtonElement,
  batchDownloadBtn: document.getElementById('batchDownloadBtn') as HTMLButtonElement,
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

  document.querySelectorAll<HTMLElement>('.overlay-option').forEach(opt => {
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

const PLAY_ICON = `
  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <polygon points="5 3 19 12 5 21 5 3"></polygon>
  </svg>`;

function getGenerateLabel(): string {
  return State.mode === 'batch' ? 'Generate Batch & Download ZIP' : 'Generate 3D Cover';
}

function restoreGenerateButton(): void {
  Elements.generateBtn.innerHTML = `${PLAY_ICON}<span>${getGenerateLabel()}</span>`;
}

function setGenerateBusy(label: string): void {
  Elements.generateBtn.disabled = true;
  Elements.generateBtn.innerHTML = `
    <svg class="btn-icon spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
      <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
    </svg>
    <span>${label}</span>
  `;
}

async function resolveOverlayImage(): Promise<HTMLImageElement | null> {
  if (State.selectedOverlay === 'CUSTOM' && State.customOverlay) {
    return State.customOverlay;
  }
  const overlayConfig = CONFIG.OVERLAYS[State.selectedOverlay];
  if (!overlayConfig) return null;
  try {
    return await loadImage(overlayConfig.file);
  } catch {
    return null;
  }
}

function checkGenerateReady(): void {
  const hasOverlay = !!(State.selectedOverlay || State.customOverlay);

  if (State.mode === 'batch') {
    const eligible = State.batchItems.filter(item => !item.invalid).length;
    const ready = !State.batchProcessing && eligible > 0 && hasOverlay;
    Elements.generateBtn.disabled = !ready;
    Elements.generateHint.textContent = State.batchProcessing
      ? 'Generating batch...'
      : ready
        ? `${eligible} image(s) ready to generate`
        : 'Select a folder or images and an overlay to enable';
    return;
  }

  const ready = State.baseImage && hasOverlay;
  Elements.generateBtn.disabled = !ready;
  Elements.generateHint.textContent = ready
    ? 'Ready to generate'
    : 'Select a base image and an overlay to enable';
}

function setMode(mode: AppMode): void {
  State.mode = mode;
  const isBatch = mode === 'batch';

  Elements.modeSingleBtn?.classList.toggle('selected', !isBatch);
  Elements.modeSingleBtn?.setAttribute('aria-pressed', String(!isBatch));
  Elements.modeBatchBtn?.classList.toggle('selected', isBatch);
  Elements.modeBatchBtn?.setAttribute('aria-pressed', String(isBatch));

  Elements.baseImageUrlGroup?.classList.toggle('hidden', isBatch);
  Elements.batchControls?.classList.toggle('hidden', !isBatch);
  Elements.batchDownloadBtn?.classList.toggle('hidden', !isBatch);

  Elements.browseBtn?.classList.toggle('hidden', isBatch);
  Elements.dropZone.classList.toggle('drop-only', isBatch);

  if (Elements.dropZonePrompt) {
    Elements.dropZonePrompt.textContent = isBatch ? 'Drag a folder or images here' : 'Drag an image here or';
  }
  if (Elements.dropHint) {
    Elements.dropHint.textContent = isBatch
      ? 'PNG, JPG, WebP • Folder or multiple images'
      : 'PNG, JPG, WebP • Recommended: 500x500px';
  }

  if (isBatch) {
    Elements.dropZone.classList.remove('has-image');
    Elements.dropZoneContent.classList.remove('hidden');
    Elements.basePreviewContainer.classList.add('hidden');
    Elements.baseImageInfo.classList.add('hidden');
  } else if (State.baseImage) {
    Elements.dropZone.classList.add('has-image');
    Elements.dropZoneContent.classList.add('hidden');
    Elements.basePreviewContainer.classList.remove('hidden');
    Elements.baseImageInfo.classList.remove('hidden');
  } else {
    Elements.dropZone.classList.remove('has-image');
    Elements.dropZoneContent.classList.remove('hidden');
    Elements.basePreviewContainer.classList.add('hidden');
    Elements.baseImageInfo.classList.add('hidden');
  }

  if (!State.batchProcessing) restoreGenerateButton();
  checkGenerateReady();
}

// ========================================
// Batch Mode
// ========================================

const BATCH_STATUS_LABELS: Record<BatchItemStatus, string> = {
  pending: 'Pending',
  processing: 'Processing...',
  done: 'Done',
  error: 'Error'
};

function renderBatchList(): void {
  const list = Elements.batchFileList;
  if (!list) return;
  list.replaceChildren();

  State.batchItems.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'batch-file-row';

    const name = document.createElement('span');
    name.className = 'batch-file-name';
    name.textContent = `${item.relativePath} • ${formatFileSize(item.file.size)}`;
    name.title = item.relativePath;

    const status = document.createElement('span');
    status.className = `batch-file-status ${item.status}`;
    status.textContent = item.status === 'error' && item.error
      ? `Error: ${item.error}`
      : BATCH_STATUS_LABELS[item.status];
    status.title = item.error ?? '';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'batch-remove-btn';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remove image';
    removeBtn.setAttribute('aria-label', `Remove ${item.relativePath}`);
    removeBtn.disabled = State.batchProcessing;
    removeBtn.addEventListener('click', () => removeBatchItem(index));

    row.append(name, status, removeBtn);
    list.appendChild(row);
  });

  list.classList.toggle('hidden', State.batchItems.length === 0);
}

function removeBatchItem(index: number): void {
  if (State.batchProcessing) return;
  if (index < 0 || index >= State.batchItems.length) return;
  State.batchItems.splice(index, 1);
  // Any previously generated ZIP no longer matches the list
  State.batchZipBlob = null;
  if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = true;
  renderBatchList();
  checkGenerateReady();
}

function updateBatchProgress(processed: number, total: number, text: string): void {
  if (!Elements.batchProgressContainer) return;
  Elements.batchProgressContainer.classList.toggle('hidden', total === 0);
  const percent = total > 0 ? Math.round((processed / total) * 100) : 0;
  if (Elements.batchProgressBar) Elements.batchProgressBar.style.width = `${percent}%`;
  if (Elements.batchProgressText) Elements.batchProgressText.textContent = text;
}

function handleBatchFiles(incoming: IncomingFile[]): void {
  const sorted = [...incoming].sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  const items: BatchItem[] = [];
  let skipped = 0;
  let ignored = 0;
  let totalSize = 0;

  for (const { file, relativePath } of sorted) {
    if (file.name.startsWith('.') || !CONFIG.ACCEPTED_TYPES.includes(file.type)) {
      skipped++;
      continue;
    }
    if (items.filter(item => !item.invalid).length >= CONFIG.MAX_BATCH_FILES) {
      ignored++;
      continue;
    }
    if (totalSize + file.size > CONFIG.MAX_BATCH_TOTAL_SIZE) {
      ignored++;
      continue;
    }
    try {
      validateImageFile(file);
      items.push({ file, relativePath, status: 'pending' });
      totalSize += file.size;
    } catch (error) {
      items.push({
        file,
        relativePath,
        status: 'error',
        invalid: true,
        error: error instanceof Error ? error.message : 'Invalid file'
      });
    }
  }

  State.batchItems = items;
  State.batchZipBlob = null;
  if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = true;
  if (Elements.batchProgressContainer) Elements.batchProgressContainer.classList.add('hidden');
  renderBatchList();
  checkGenerateReady();

  const valid = items.filter(item => !item.invalid).length;
  const invalid = items.length - valid;
  if (valid > 0) {
    showToast(
      `${valid} image(s) loaded${skipped > 0 ? `, ${skipped} ignored` : ''}${invalid > 0 ? `, ${invalid} invalid` : ''}`,
      invalid > 0 || ignored > 0 ? 'warning' : 'success'
    );
  } else {
    showToast(incoming.length === 0 ? 'No files found' : 'No valid images found in selection', 'warning');
  }
  if (ignored > 0) {
    showToast(`Batch limits reached: ${ignored} file(s) ignored`, 'warning');
  }
}

function clearBatch(): void {
  State.batchItems = [];
  State.batchZipBlob = null;
  State.batchCancelled = false;
  if (Elements.batchFolderInput) Elements.batchFolderInput.value = '';
  if (Elements.batchFilesInput) Elements.batchFilesInput.value = '';
  if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = true;
  if (Elements.batchProgressContainer) Elements.batchProgressContainer.classList.add('hidden');
  if (Elements.batchCancelBtn) Elements.batchCancelBtn.classList.add('hidden');
  renderBatchList();
  checkGenerateReady();
}

interface DroppedEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (success: (file: File) => void, error?: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (success: (entries: DroppedEntry[]) => void, error?: (err: unknown) => void) => void;
  };
}

async function collectDroppedFiles(dataTransfer: DataTransfer | null): Promise<IncomingFile[]> {
  if (!dataTransfer) return [];

  const entries = Array.from(dataTransfer.items ?? [])
    .filter(item => item.kind === 'file')
    .map(item => item.webkitGetAsEntry?.() as unknown as DroppedEntry | null)
    .filter((entry): entry is DroppedEntry => !!entry);

  if (entries.length === 0) {
    return Array.from(dataTransfer.files).map(file => ({ file, relativePath: file.name }));
  }

  const collected: IncomingFile[] = [];

  const walk = async (entry: DroppedEntry): Promise<void> => {
    if (entry.isFile && entry.file) {
      const file = await new Promise<File | null>(resolve => {
        entry.file!(f => resolve(f), () => resolve(null));
      });
      if (file) {
        collected.push({ file, relativePath: entry.fullPath.replace(/^\//, '') || file.name });
      }
      return;
    }
    if (entry.isDirectory && entry.createReader) {
      const reader = entry.createReader();
      const readBatch = () => new Promise<DroppedEntry[]>(resolve => {
        reader.readEntries(batch => resolve(batch), () => resolve([]));
      });
      // readEntries may return partial batches; loop until it is exhausted
      let batch = await readBatch();
      while (batch.length > 0) {
        for (const child of batch) await walk(child);
        batch = await readBatch();
      }
    }
  };

  for (const entry of entries) await walk(entry);
  return collected;
}

async function generateBatchHandler(): Promise<void> {
  if (State.batchProcessing) return;

  const eligible = State.batchItems.filter(item => !item.invalid);
  if (eligible.length === 0) {
    showToast('Select a folder or images first', 'warning');
    return;
  }

  const overlayImg = await resolveOverlayImage();
  if (!overlayImg) {
    showToast('Failed to load overlay', 'error');
    return;
  }

  State.batchProcessing = true;
  State.batchCancelled = false;
  State.batchZipBlob = null;
  if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = true;
  if (Elements.batchCancelBtn) Elements.batchCancelBtn.classList.remove('hidden');
  setGenerateBusy('Generating batch...');
  checkGenerateReady();
  for (const item of eligible) item.status = 'pending';
  renderBatchList();

  const zip = new JSZip();
  const usedPaths = new Set<string>();
  let success = 0;
  let failed = 0;

  try {
    for (let i = 0; i < eligible.length; i++) {
      if (State.batchCancelled) break;
      const item = eligible[i];
      item.status = 'processing';
      renderBatchList();
      updateBatchProgress(i, eligible.length, `Processing ${i + 1}/${eligible.length}: ${item.relativePath}`);
      let fileUrl = '';
      try {
        fileUrl = URL.createObjectURL(item.file);
        const img = await loadImage(fileUrl);
        const resultCanvas = await generateCover(img, overlayImg);
        const blob = await canvasToBlob(resultCanvas);
        zip.file(getBatchOutputPath(item.relativePath, usedPaths), blob);
        item.status = 'done';
        item.error = undefined;
        success++;
      } catch (error) {
        console.error(error);
        item.status = 'error';
        item.error = error instanceof Error ? error.message : 'Unknown error';
        failed++;
      } finally {
        if (fileUrl) URL.revokeObjectURL(fileUrl);
      }
      renderBatchList();
      updateBatchProgress(
        i + 1,
        eligible.length,
        `${i + 1}/${eligible.length} • ${success} done • ${failed} error(s)`
      );
      await yieldToUi();
    }

    for (const item of State.batchItems) {
      if (item.status === 'processing') item.status = 'pending';
    }

    if (success > 0) {
      updateBatchProgress(eligible.length, eligible.length, 'Creating ZIP...');
      const zipBlob = await zip.generateAsync({ type: 'blob' }, metadata => {
        updateBatchProgress(
          eligible.length,
          eligible.length,
          `Creating ZIP... ${metadata.percent.toFixed(0)}%`
        );
      });
      State.batchZipBlob = zipBlob;
      if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = false;
      downloadBlob(zipBlob, 'psx-covers-3d.zip');
    }

    if (State.batchCancelled) {
      showToast(`Batch cancelled. ${success} cover(s) generated${failed > 0 ? `, ${failed} error(s)` : ''}.`, 'warning');
    } else if (success > 0) {
      showToast(
        `${success} cover(s) generated${failed > 0 ? `, ${failed} error(s) skipped` : ''}. ZIP download started.`,
        failed > 0 ? 'warning' : 'success'
      );
    } else {
      showToast('No covers could be generated. See the errors in the list.', 'error');
    }
  } catch (error) {
    console.error(error);
    showToast('Error generating batch: ' + (error instanceof Error ? error.message : 'Unknown error'), 'error');
  } finally {
    State.batchProcessing = false;
    State.batchCancelled = false;
    if (Elements.batchCancelBtn) Elements.batchCancelBtn.classList.add('hidden');
    renderBatchList();
    restoreGenerateButton();
    checkGenerateReady();
  }
}

function downloadBatchZip(): void {
  if (!State.batchZipBlob) return;
  downloadBlob(State.batchZipBlob, 'psx-covers-3d.zip');
  showToast('ZIP download started', 'success');
}

async function generateCoverHandler(): Promise<void> {
  if (!State.baseImage) {
    showToast('Select a base image first', 'warning');
    return;
  }

  const overlayImg = await resolveOverlayImage();
  if (!overlayImg) {
    showToast(
      CONFIG.OVERLAYS[State.selectedOverlay] ? 'Failed to load overlay' : 'Overlay not found',
      'error'
    );
    return;
  }

  setGenerateBusy('Generating...');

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
    restoreGenerateButton();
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
  State.batchItems = [];
  State.batchZipBlob = null;
  State.batchCancelled = true;
  State.batchProcessing = false;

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

  if (Elements.batchFolderInput) Elements.batchFolderInput.value = '';
  if (Elements.batchFilesInput) Elements.batchFilesInput.value = '';
  if (Elements.batchDownloadBtn) Elements.batchDownloadBtn.disabled = true;
  if (Elements.batchProgressContainer) Elements.batchProgressContainer.classList.add('hidden');
  if (Elements.batchCancelBtn) Elements.batchCancelBtn.classList.add('hidden');
  renderBatchList();

  initOverlayOptions();
  setMode('single');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========================================
// Event Listeners Setup
// ========================================

function setupEventListeners(): void {
  Elements.dropZone.addEventListener('click', (e: MouseEvent) => {
    // In batch mode the drop zone is drag-only; folder/image selection
    // is done by the dedicated buttons below it.
    if (State.mode === 'batch') return;
    const target = e.target as HTMLElement;
    if (target === Elements.dropZone || target === Elements.dropZoneContent ||
        target.closest('.drop-zone-content') || target === Elements.browseBtn) {
      Elements.baseImageInput.click();
    }
  });

  Elements.browseBtn.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    if (State.mode === 'batch') return;
    Elements.baseImageInput.click();
  });

  Elements.baseImageInput.addEventListener('change', (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files?.[0]) {
      handleBaseImageFile(target.files[0]);
    }
  });

  Elements.modeSingleBtn?.addEventListener('click', () => setMode('single'));
  Elements.modeBatchBtn?.addEventListener('click', () => setMode('batch'));

  Elements.batchFolderBtn?.addEventListener('click', () => Elements.batchFolderInput?.click());
  Elements.batchFilesBtn?.addEventListener('click', () => Elements.batchFilesInput?.click());
  Elements.batchClearBtn?.addEventListener('click', () => {
    if (!State.batchProcessing) clearBatch();
  });
  Elements.batchCancelBtn?.addEventListener('click', () => {
    State.batchCancelled = true;
  });
  Elements.batchDownloadBtn?.addEventListener('click', downloadBatchZip);

  Elements.batchFolderInput?.addEventListener('change', (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files) {
      handleBatchFiles(Array.from(target.files).map(file => ({
        file,
        relativePath: file.webkitRelativePath || file.name
      })));
    }
    target.value = '';
  });

  Elements.batchFilesInput?.addEventListener('change', (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (target.files) {
      handleBatchFiles(Array.from(target.files).map(file => ({ file, relativePath: file.name })));
    }
    target.value = '';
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

  (['dragenter', 'dragover', 'dragleave', 'drop'] as const).forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    }, false);
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, () => {
      const canDrop = State.mode === 'batch' ? !State.batchProcessing : !State.baseImage;
      if (canDrop) Elements.dropZone.classList.add('drag-over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    Elements.dropZone.addEventListener(eventName, () => {
      Elements.dropZone.classList.remove('drag-over');
    }, false);
  });

  Elements.dropZone.addEventListener('drop', (e: DragEvent) => {
    if (State.mode === 'batch') {
      if (State.batchProcessing) return;
      collectDroppedFiles(e.dataTransfer).then(collected => {
        if (collected.length > 0) {
          handleBatchFiles(collected);
        } else {
          showToast('No files found in the dropped folder', 'warning');
        }
      }).catch(() => showToast('Failed to read the dropped folder', 'error'));
      return;
    }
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

  Elements.generateBtn.addEventListener('click', () => {
    if (State.mode === 'batch') {
      generateBatchHandler();
    } else {
      generateCoverHandler();
    }
  });
  Elements.downloadBtn.addEventListener('click', downloadResult);
  Elements.newBtn.addEventListener('click', resetApp);

  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (State.batchProcessing) {
        State.batchCancelled = true;
        showToast('Cancelling after the current image...', 'info');
        return;
      }
      if (!Elements.resultPanel.classList.contains('hidden')) {
        resetApp();
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (!Elements.generateBtn.disabled) {
        if (State.mode === 'batch') {
          generateBatchHandler();
        } else {
          generateCoverHandler();
        }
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
  setMode('single');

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
  setMode,
  handleBatchFiles,
  removeBatchItem,
  clearBatch,
  collectDroppedFiles,
  generateBatchHandler,
  downloadBatchZip,
  getBatchOutputPath,
  canvasToBlob,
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

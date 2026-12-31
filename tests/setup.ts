import { vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { Canvas, Image, ImageData, OffscreenCanvas } from 'canvas';

// Setup JSDOM for DOM APIs
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  url: 'http://localhost',
  pretendToBeVisual: true,
});

global.window = dom.window as unknown as Window & typeof globalThis;
global.document = dom.window.document;
// navigator is read-only on global, define it via Object.defineProperty
Object.defineProperty(global, 'navigator', {
  value: dom.window.navigator,
  writable: true,
  configurable: true,
});
global.HTMLElement = dom.window.HTMLElement;
global.HTMLCanvasElement = dom.window.HTMLCanvasElement;
global.CanvasRenderingContext2D = dom.window.CanvasRenderingContext2D;
global.HTMLImageElement = dom.window.HTMLImageElement;
global.HTMLInputElement = dom.window.HTMLInputElement;
global.File = dom.window.File;
global.FileReader = dom.window.FileReader;
global.Event = dom.window.Event;
global.MouseEvent = dom.window.MouseEvent;
global.KeyboardEvent = dom.window.KeyboardEvent;
global.DragEvent = dom.window.DragEvent;
global.DataTransfer = dom.window.DataTransfer;

// Use real canvas from canvas package for pixel-perfect testing
global.HTMLCanvasElement = Canvas as any;
global.OffscreenCanvas = OffscreenCanvas as any;
global.Image = Image as any;
global.ImageData = ImageData as any;
// Get CanvasRenderingContext2D constructor properly
const ctx = new Canvas(1, 1).getContext('2d');
global.CanvasRenderingContext2D = ctx.constructor as any;

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = vi.fn((id) => clearTimeout(id));

// Mock window.scrollTo (not implemented in JSDOM)
global.window.scrollTo = vi.fn();

// Mock FileReader for async file reading
const originalFileReader = global.FileReader;
global.FileReader = class extends originalFileReader {
  constructor() {
    super();
    this.onload = null;
    this.onerror = null;
  }
  readAsDataURL(file: File) {
    setTimeout(() => {
      const result = `data:${file.type};base64,${Buffer.from('fake').toString('base64')}`;
      this.onload?.({ target: { result } } as any);
    }, 0);
  }
} as any;

// Mock Image for async loading
const OriginalImage = global.Image;
global.Image = class extends OriginalImage {
  constructor() {
    super();
    this.crossOrigin = 'anonymous';
    setTimeout(() => {
      this.width = 100;
      this.height = 100;
      this.onload?.(new Event('load'));
    }, 0);
  }
} as any;

// Helper to create a real canvas with 2D context
export function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = new Canvas(width, height);
  return canvas as any;
}

export function createImageData(width: number, height: number): ImageData {
  return new ImageData(width, height);
}

// Override document.createElement to return real Canvas for canvas elements
const originalCreateElement = document.createElement.bind(document);
document.createElement = ((tagName: string, options?: ElementCreationOptions) => {
  if (tagName.toLowerCase() === 'canvas') {
    // Create a wrapper that behaves like a DOM element but uses real Canvas
    const realCanvas = new Canvas(300, 150);
    // Add DOM-like properties
    (realCanvas as any).style = {};
    (realCanvas as any).classList = {
      add: vi.fn(),
      remove: vi.fn(),
      toggle: vi.fn(),
      contains: vi.fn(() => false),
    };
    (realCanvas as any).getAttribute = vi.fn();
    (realCanvas as any).setAttribute = vi.fn();
    (realCanvas as any).hasAttribute = vi.fn(() => false);
    (realCanvas as any).removeAttribute = vi.fn();
    (realCanvas as any).addEventListener = vi.fn();
    (realCanvas as any).removeEventListener = vi.fn();
    (realCanvas as any).dispatchEvent = vi.fn(() => true);
    return realCanvas as any;
  }
  return originalCreateElement(tagName, options);
}) as any;

// Create all required DOM elements before app.ts imports
function createMockElements() {
  const elements = {
    dropZone: document.createElement('div'),
    dropZoneContent: document.createElement('div'),
    dropZonePrompt: document.createElement('span'),
    dropHint: document.createElement('span'),
    baseImageInput: document.createElement('input'),
    browseBtn: document.createElement('button'),
    baseImageUrlGroup: document.createElement('div'),
    baseImageUrlInput: document.createElement('input'),
    baseImageUrlBtn: document.createElement('button'),
    basePreviewContainer: document.createElement('div'),
    basePreview: document.createElement('img'),
    removeBaseBtn: document.createElement('button'),
    baseImageInfo: document.createElement('div'),
    modeSingleBtn: document.createElement('button'),
    modeBatchBtn: document.createElement('button'),
    batchControls: document.createElement('div'),
    batchFolderBtn: document.createElement('button'),
    batchFilesBtn: document.createElement('button'),
    batchClearBtn: document.createElement('button'),
    batchFolderInput: document.createElement('input'),
    batchFilesInput: document.createElement('input'),
    batchFileList: document.createElement('div'),
    batchProgressContainer: document.createElement('div'),
    batchProgressBar: document.createElement('div'),
    batchProgressText: document.createElement('p'),
    batchCancelBtn: document.createElement('button'),
    batchDownloadBtn: document.createElement('button'),
    overlayOptions: document.createElement('div'),
    customOverlayContainer: document.createElement('div'),
    customOverlayInput: document.createElement('input'),
    customOverlayBtn: document.createElement('button'),
    customOverlayName: document.createElement('div'),
    generateBtn: document.createElement('button'),
    generateHint: document.createElement('div'),
    resultPanel: document.createElement('div'),
    // Use div instead of canvas to avoid jsdom issues
    resultCanvas: document.createElement('div'),
    downloadBtn: document.createElement('button'),
    newBtn: document.createElement('button'),
    toastContainer: document.createElement('div'),
  };
  
  // Set IDs for querySelector
  elements.dropZone.id = 'dropZone';
  elements.dropZoneContent.id = 'dropZoneContent';
  elements.dropZonePrompt.id = 'dropZonePrompt';
  elements.dropHint.id = 'dropHint';
  elements.baseImageInput.id = 'baseImageInput';
  elements.browseBtn.id = 'browseBtn';
  elements.baseImageUrlGroup.id = 'baseImageUrlGroup';
  elements.baseImageUrlInput.id = 'baseImageUrlInput';
  elements.baseImageUrlBtn.id = 'baseImageUrlBtn';
  elements.basePreviewContainer.id = 'basePreviewContainer';
  elements.basePreview.id = 'basePreview';
  elements.removeBaseBtn.id = 'removeBaseBtn';
  elements.baseImageInfo.id = 'baseImageInfo';
  elements.modeSingleBtn.id = 'modeSingleBtn';
  elements.modeBatchBtn.id = 'modeBatchBtn';
  elements.batchControls.id = 'batchControls';
  elements.batchFolderBtn.id = 'batchFolderBtn';
  elements.batchFilesBtn.id = 'batchFilesBtn';
  elements.batchClearBtn.id = 'batchClearBtn';
  elements.batchFolderInput.id = 'batchFolderInput';
  elements.batchFilesInput.id = 'batchFilesInput';
  elements.batchFileList.id = 'batchFileList';
  elements.batchProgressContainer.id = 'batchProgressContainer';
  elements.batchProgressBar.id = 'batchProgressBar';
  elements.batchProgressText.id = 'batchProgressText';
  elements.batchCancelBtn.id = 'batchCancelBtn';
  elements.batchDownloadBtn.id = 'batchDownloadBtn';
  elements.overlayOptions.id = 'overlayOptions';
  elements.customOverlayContainer.id = 'customOverlayContainer';
  elements.customOverlayInput.id = 'customOverlayInput';
  elements.customOverlayBtn.id = 'customOverlayBtn';
  elements.customOverlayName.id = 'customOverlayName';
  elements.generateBtn.id = 'generateBtn';
  elements.generateHint.id = 'generateHint';
  elements.resultPanel.id = 'resultPanel';
  elements.resultCanvas.id = 'resultCanvas';
  elements.downloadBtn.id = 'downloadBtn';
  elements.newBtn.id = 'newBtn';
  elements.toastContainer.id = 'toastContainer';
  
  // Add to document body
  Object.values(elements).forEach(el => document.body.appendChild(el));
  
  // Mock classList methods
  const mockClassList = {
    add: vi.fn(),
    remove: vi.fn(),
    toggle: vi.fn(),
    contains: vi.fn(() => false),
  };
  
  Object.values(elements).forEach(el => {
    el.classList = mockClassList as any;
    el.scrollIntoView = vi.fn();
  });
  
  return elements;
}

// Create mock elements before any app.ts import
createMockElements();

// Suppress console.error in tests unless needed
const originalError = console.error;
console.error = (...args) => {
  if (args[0]?.includes?.('Warning:') || args[0]?.includes?.('act(...')) return;
  originalError.apply(console, args);
};
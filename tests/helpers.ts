import { Canvas, Image, ImageData } from 'canvas';
import { createCanvas, createImageData as createImageDataSetup } from './setup';

export interface Point {
  x: number;
  y: number;
}

// Re-export createCanvas and createImageData from setup
export { createCanvas, createImageDataSetup as createImageData };

export function createMockImage(width: number, height: number): HTMLImageElement {
  const img = new Image();
  img.width = width;
  img.height = height;
  return img as any;
}

export function createMockCanvas(width: number, height: number): HTMLCanvasElement {
  return createCanvas(width, height);
}

export function createMockFile(name: string, type: string, size: number): File {
  const file = new File(['test content'], name, { type, lastModified: Date.now() });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

export function createTestImageData(width: number, height: number, fillColor: [number, number, number, number] = [255, 0, 0, 255]): ImageData {
  const data = new ImageData(width, height);
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = fillColor[0];
    data.data[i + 1] = fillColor[1];
    data.data[i + 2] = fillColor[2];
    data.data[i + 3] = fillColor[3];
  }
  return data;
}

export function getPixelData(canvas: HTMLCanvasElement, x: number, y: number): Uint8ClampedArray {
  const ctx = canvas.getContext('2d')!;
  return ctx.getImageData(x, y, 1, 1).data;
}

export function fillCanvas(canvas: HTMLCanvasElement, color: [number, number, number, number]): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3] / 255})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

export function drawTestPattern(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d')!;
  const { width, height } = canvas;
  
  // Draw quadrants with different colors
  ctx.fillStyle = 'red';
  ctx.fillRect(0, 0, width / 2, height / 2);
  
  ctx.fillStyle = 'green';
  ctx.fillRect(width / 2, 0, width / 2, height / 2);
  
  ctx.fillStyle = 'blue';
  ctx.fillRect(0, height / 2, width / 2, height / 2);
  
  ctx.fillStyle = 'yellow';
  ctx.fillRect(width / 2, height / 2, width / 2, height / 2);
}

export function createOverlayCanvas(size: number): HTMLCanvasElement {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d')!;
  
  // Draw a simple overlay pattern (border + diagonal)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  return canvas;
}

// Import the actual functions from app.ts for testing
// We'll use dynamic import to avoid circular dependencies
export async function importAppFunctions() {
  const mod = await import('../src/app.ts');
  return {
    clamp: mod.clamp,
    validateImageFile: mod.validateImageFile,
    fileToDataURL: mod.fileToDataURL,
    loadImage: mod.loadImage,
    getPerspectiveTransform: mod.getPerspectiveTransform,
    solveLinearSystem: mod.solveLinearSystem,
    drawWarpedImage: mod.drawWarpedImage,
    drawTexturedTriangle: mod.drawTexturedTriangle,
    generateCover: mod.generateCover,
    alphaBlend: mod.alphaBlend,
    CONFIG: mod.CONFIG,
    State: mod.State,
    showToast: mod.showToast,
    selectOverlay: mod.selectOverlay,
    checkGenerateReady: mod.checkGenerateReady,
    handleBaseImageFile: mod.handleBaseImageFile,
    handleCustomOverlay: mod.handleCustomOverlay,
    generateCoverHandler: mod.generateCoverHandler,
    downloadResult: mod.downloadResult,
    resetApp: mod.resetApp,
    initOverlayOptions: mod.initOverlayOptions,
    setupEventListeners: mod.setupEventListeners,
    Elements: mod.Elements,
  };
}
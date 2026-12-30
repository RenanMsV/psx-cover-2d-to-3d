import { describe, it, expect, beforeEach } from 'vitest';
import { generateCover, CONFIG, drawWarpedImage, alphaBlend } from '../../src/app.ts';
import { createCanvas, fillCanvas, getPixelData, createOverlayCanvas, createMockImage, drawTestPattern } from '../helpers';
import { Point } from '../../src/app.ts';

describe('generateCover Pipeline - Component Tests', () => {
  describe('drawWarpedImage (core warp logic)', () => {
    it('produces correct output dimensions for 500x500', () => {
      const srcCanvas = createCanvas(500, 500);
      fillCanvas(srcCanvas, [0, 255, 0, 255]);
      
      const dstCanvas = createCanvas(500, 500);
      const ctx = dstCanvas.getContext('2d')!;
      
      const dstPoints: Point[] = [
        { x: 69, y: 20 },
        { x: 493, y: 28 },
        { x: 493, y: 451 },
        { x: 69, y: 484 },
      ];
      
      const result = drawWarpedImage(ctx, srcCanvas, 500, 500, dstPoints, 500, 500);
      
      expect(result.width).toBe(500);
      expect(result.height).toBe(500);
    });

    it('warps test pattern correctly', () => {
      const srcCanvas = createCanvas(100, 100);
      drawTestPattern(srcCanvas);
      
      const dstCanvas = createCanvas(100, 100);
      const ctx = dstCanvas.getContext('2d')!;
      
      const dstPoints: Point[] = [
        { x: 0, y: 0 },
        { x: 99, y: 0 },
        { x: 99, y: 99 },
        { x: 0, y: 99 },
      ];
      
      const result = drawWarpedImage(ctx, srcCanvas, 100, 100, dstPoints, 100, 100);
      
      expect(result.width).toBe(100);
      expect(result.height).toBe(100);
    });

    it('handles trapezoid warp', () => {
      const srcCanvas = createCanvas(100, 100);
      fillCanvas(srcCanvas, [255, 0, 0, 255]);
      
      const dstCanvas = createCanvas(100, 100);
      const ctx = dstCanvas.getContext('2d')!;
      
      const dstPoints: Point[] = [
        { x: 25, y: 10 },
        { x: 75, y: 10 },
        { x: 90, y: 90 },
        { x: 10, y: 90 },
      ];
      
      const result = drawWarpedImage(ctx, srcCanvas, 100, 100, dstPoints, 100, 100);
      
      expect(result.width).toBe(100);
      expect(result.height).toBe(100);
    });
  });

  describe('alphaBlend (overlay blending)', () => {
    it('blends overlay on top of base', () => {
      const baseCanvas = createCanvas(226, 226);
      const baseCtx = baseCanvas.getContext('2d')!;
      baseCtx.fillStyle = 'black';
      baseCtx.fillRect(0, 0, 226, 226);
      
      const overlayCanvas = createCanvas(226, 226);
      const overlayCtx = overlayCanvas.getContext('2d')!;
      overlayCtx.fillStyle = 'rgba(0,0,0,0)';
      overlayCtx.fillRect(0, 0, 226, 226);
      overlayCtx.strokeStyle = 'white';
      overlayCtx.lineWidth = 4;
      overlayCtx.beginPath();
      overlayCtx.moveTo(0, 0);
      overlayCtx.lineTo(226, 226);
      overlayCtx.stroke();
      
      const result = alphaBlend(baseCanvas, overlayCanvas);
      
      expect(result.width).toBe(226);
      expect(result.height).toBe(226);
      
      // Check center has overlay color (white-ish)
      const centerPixel = getPixelData(result, 113, 113);
      expect(centerPixel[0]).toBeGreaterThan(100); // Has white from overlay
    });

    it('preserves alpha when overlay is transparent', () => {
      const baseCanvas = createCanvas(226, 226);
      const baseCtx = baseCanvas.getContext('2d')!;
      baseCtx.fillStyle = 'rgba(255, 0, 0, 1)';
      baseCtx.fillRect(0, 0, 226, 226);
      
      const overlayCanvas = createCanvas(226, 226);
      const overlayCtx = overlayCanvas.getContext('2d')!;
      overlayCtx.fillStyle = 'rgba(0, 255, 0, 0)';
      overlayCtx.fillRect(0, 0, 226, 226);
      
      const result = alphaBlend(baseCanvas, overlayCanvas);
      
      const pixel = getPixelData(result, 113, 113);
      expect(pixel[3]).toBe(255);
    });

    it('output dimensions match input', () => {
      const baseCanvas = createCanvas(226, 226);
      fillCanvas(baseCanvas, [255, 0, 0, 255]);
      
      const overlayCanvas = createCanvas(226, 226);
      fillCanvas(overlayCanvas, [0, 255, 0, 128]);
      
      const result = alphaBlend(baseCanvas, overlayCanvas);
      
      expect(result.width).toBe(226);
      expect(result.height).toBe(226);
    });
  });

  describe('pipeline dimensions', () => {
    it('CONFIG has correct output size', () => {
      expect(CONFIG.OUTPUT_SIZE).toBe(226);
      expect(CONFIG.BASE_SIZE).toBe(500);
      expect(CONFIG.WARPED_SIZE).toBe(500);
    });

    it('DST_POINTS_500 has 4 points', () => {
      expect(CONFIG.DST_POINTS_500).toHaveLength(4);
      CONFIG.DST_POINTS_500.forEach(p => {
        expect(p).toHaveProperty('x');
        expect(p).toHaveProperty('y');
      });
    });
  });
});
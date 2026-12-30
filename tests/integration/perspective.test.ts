import { describe, it, expect, beforeEach } from 'vitest';
import { drawWarpedImage, drawTexturedTriangle, getPerspectiveTransform } from '../../src/app.ts';
import { createCanvas, fillCanvas, getPixelData, drawTestPattern } from '../helpers';
import { Point } from '../../src/app.ts';

describe('Perspective Transform Integration', () => {
  describe('drawTexturedTriangle', () => {
    it('executes without errors for basic triangle', () => {
      const srcCanvas = createCanvas(100, 100);
      fillCanvas(srcCanvas, [255, 0, 0, 255]);
      
      const dstCanvas = createCanvas(100, 100);
      const ctx = dstCanvas.getContext('2d')!;
      
      const p0: Point = { x: 10, y: 10 };
      const p1: Point = { x: 90, y: 10 };
      const p2: Point = { x: 10, y: 90 };
      
      const uv0: Point = { x: 0, y: 0 };
      const uv1: Point = { x: 99, y: 0 };
      const uv2: Point = { x: 0, y: 99 };
      
      // Should not throw
      expect(() => drawTexturedTriangle(ctx, srcCanvas, p0, p1, p2, uv0, uv1, uv2)).not.toThrow();
    });

    it('handles degenerate triangle (collinear points) without errors', () => {
      const srcCanvas = createCanvas(100, 100);
      fillCanvas(srcCanvas, [255, 0, 0, 255]);
      
      const dstCanvas = createCanvas(100, 100);
      const ctx = dstCanvas.getContext('2d')!;
      
      // Collinear points - should return early
      const p0: Point = { x: 10, y: 10 };
      const p1: Point = { x: 20, y: 20 };
      const p2: Point = { x: 30, y: 30 };
      
      const uv0: Point = { x: 0, y: 0 };
      const uv1: Point = { x: 50, y: 50 };
      const uv2: Point = { x: 100, y: 100 };
      
      // Should not throw
      expect(() => drawTexturedTriangle(ctx, srcCanvas, p0, p1, p2, uv0, uv1, uv2)).not.toThrow();
    });

    it('clamps to canvas boundaries without errors', () => {
      const srcCanvas = createCanvas(100, 100);
      fillCanvas(srcCanvas, [255, 0, 0, 255]);
      
      const dstCanvas = createCanvas(50, 50);
      const ctx = dstCanvas.getContext('2d')!;
      
      // Triangle extending beyond canvas
      const p0: Point = { x: -100, y: -100 };
      const p1: Point = { x: 200, y: -100 };
      const p2: Point = { x: -100, y: 200 };
      
      const uv0: Point = { x: 0, y: 0 };
      const uv1: Point = { x: 99, y: 0 };
      const uv2: Point = { x: 0, y: 99 };
      
      // Should not throw and should clamp
      expect(() => drawTexturedTriangle(ctx, srcCanvas, p0, p1, p2, uv0, uv1, uv2)).not.toThrow();
    });
  });

  describe('drawWarpedImage', () => {
    it('warps square to square (identity) with correct dimensions', () => {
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
      
      // Returns the temp canvas that was drawn to
      expect(result.width).toBe(100);
      expect(result.height).toBe(100);
    });

    it('warps to trapezoid (perspective) with correct dimensions', () => {
      const srcCanvas = createCanvas(100, 100);
      fillCanvas(srcCanvas, [255, 0, 0, 255]);
      
      const dstCanvas = createCanvas(100, 100);
      const ctx = dstCanvas.getContext('2d')!;
      
      // Trapezoid - top narrower than bottom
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

    it('produces output with correct dimensions for 500x500', () => {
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
  });

  describe('getPerspectiveTransform integration', () => {
    it('produces valid 3x3 homogeneous matrix', () => {
      const src: Point[] = [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ];
      const dst: Point[] = [
        { x: 10, y: 20 },
        { x: 90, y: 15 },
        { x: 95, y: 95 },
        { x: 5, y: 100 },
      ];
      
      const matrix = getPerspectiveTransform(src, dst);
      
      expect(matrix).toHaveLength(9);
      expect(matrix[8]).toBe(1);
      
      // Matrix should not have NaN or Infinity
      matrix.forEach(val => {
        expect(val).not.toBeNaN();
        expect(val).not.toBe(Infinity);
        expect(val).not.toBe(-Infinity);
      });
    });
  });
});
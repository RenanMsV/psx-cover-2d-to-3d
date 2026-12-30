import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CONFIG, getPerspectiveTransform, solveLinearSystem, Point } from '../../src/app.ts';

describe('Math Functions', () => {
  // Functions imported directly
  beforeEach(() => {
    // Functions are already imported
  });

  describe('solveLinearSystem', () => {
    it('solves 8x8 identity system', () => {
      // 8 equations, 8 unknowns - identity matrix
      const A = [
        [1, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 1],
      ];
      const B = [1, 2, 3, 4, 5, 6, 7, 8];
      
      const result = solveLinearSystem(A, B);
      
      expect(result).toHaveLength(8);
      expect(result).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('solves simple 2x2 system embedded in 8x8', () => {
      // x + y = 3
      // 2x - y = 0
      // Solution: x=1, y=2
      const A = [
        [1, 1, 0, 0, 0, 0, 0, 0],
        [2, -1, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 1],
      ];
      const B = [3, 0, 0, 0, 0, 0, 0, 0];
      
      const result = solveLinearSystem(A, B);
      
      expect(result[0]).toBeCloseTo(1, 5);
      expect(result[1]).toBeCloseTo(2, 5);
    });

    it('handles near-singular matrix (small pivot)', () => {
      // Nearly singular matrix
      const A = [
        [1e-12, 1, 0, 0, 0, 0, 0, 0],
        [1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 1],
      ];
      const B = [1, 2, 0, 0, 0, 0, 0, 0];
      
      const result = solveLinearSystem(A, B);
      
      // Should not throw, returns something (zeros for unsolvable)
      expect(result).toHaveLength(8);
    });

    it('returns zeros for completely singular system', () => {
      const A = [
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
      ];
      const B = [1, 2, 3, 4, 5, 6, 7, 8];
      
      const result = solveLinearSystem(A, B);
      
      expect(result).toEqual(new Array(8).fill(0));
    });
  });

  describe('getPerspectiveTransform', () => {
    it('returns identity matrix for identical src and dst', () => {
      const points: Point[] = [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ];
      
      const matrix = getPerspectiveTransform(points, points);
      
      expect(matrix).toHaveLength(9);
      // Identity matrix in homogeneous coordinates
      expect(matrix[0]).toBeCloseTo(1, 5);  // a
      expect(matrix[4]).toBeCloseTo(1, 5);  // e
      expect(matrix[8]).toBe(1);             // i (homogeneous)
      expect(matrix[1]).toBeCloseTo(0, 5);  // b
      expect(matrix[2]).toBeCloseTo(0, 5);  // c
      expect(matrix[3]).toBeCloseTo(0, 5);  // d
      expect(matrix[5]).toBeCloseTo(0, 5);  // f
      expect(matrix[6]).toBeCloseTo(0, 5);  // g
      expect(matrix[7]).toBeCloseTo(0, 5);  // h
    });

    it('computes correct matrix for translation', () => {
      const src: Point[] = [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ];
      const dst: Point[] = [
        { x: 10, y: 20 },
        { x: 110, y: 20 },
        { x: 110, y: 120 },
        { x: 10, y: 120 },
      ];
      
      const matrix = getPerspectiveTransform(src, dst);
      
      expect(matrix).toHaveLength(9);
      // Translation: c=10, f=20
      expect(matrix[2]).toBeCloseTo(10, 5);
      expect(matrix[5]).toBeCloseTo(20, 5);
      expect(matrix[0]).toBeCloseTo(1, 5);
      expect(matrix[4]).toBeCloseTo(1, 5);
      expect(matrix[8]).toBe(1);
    });

    it('computes correct matrix for scaling', () => {
      const src: Point[] = [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ];
      const dst: Point[] = [
        { x: 0, y: 0 },
        { x: 200, y: 0 },
        { x: 200, y: 200 },
        { x: 0, y: 200 },
      ];
      
      const matrix = getPerspectiveTransform(src, dst);
      
      // Scale 2x: a=2, e=2
      expect(matrix[0]).toBeCloseTo(2, 5);
      expect(matrix[4]).toBeCloseTo(2, 5);
      expect(matrix[8]).toBe(1);
    });

    it('computes matrix for CONFIG.DST_POINTS_500', () => {
      const src: Point[] = [
        { x: 0, y: 0 },
        { x: 499, y: 0 },
        { x: 499, y: 499 },
        { x: 0, y: 499 },
      ];
      
      const matrix = getPerspectiveTransform(src, CONFIG.DST_POINTS_500);
      
      expect(matrix).toHaveLength(9);
      expect(matrix[8]).toBe(1);
      // Should produce valid perspective transform
      expect(matrix[0]).not.toBe(0);
      expect(matrix[4]).not.toBe(0);
    });

    it('produces valid 3x3 homogeneous matrix', () => {
      const src: Point[] = [
        { x: 10, y: 20 },
        { x: 100, y: 30 },
        { x: 90, y: 120 },
        { x: 20, y: 110 },
      ];
      const dst: Point[] = [
        { x: 50, y: 60 },
        { x: 150, y: 55 },
        { x: 140, y: 160 },
        { x: 55, y: 165 },
      ];
      
      const matrix = getPerspectiveTransform(src, dst);
      
      expect(matrix).toHaveLength(9);
      // Last element (homogeneous coordinate) should be 1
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

// Type definitions for tests
interface Point {
  x: number;
  y: number;
}
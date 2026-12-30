import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CONFIG, clamp, validateImageFile, fileToDataURL, loadImage } from '../../src/app.ts';

describe('Utility Functions', () => {
  // Functions imported directly

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('clamp', () => {
    it('returns value unchanged when within bounds', () => {
      expect(clamp(50, 0, 100)).toBe(50);
      expect(clamp(0, 0, 100)).toBe(0);
      expect(clamp(100, 0, 100)).toBe(100);
    });

    it('returns min when value below min', () => {
      expect(clamp(-10, 0, 100)).toBe(0);
      expect(clamp(-100, 0, 100)).toBe(0);
      expect(clamp(0.5, 1, 10)).toBe(1);
    });

    it('returns max when value above max', () => {
      expect(clamp(150, 0, 100)).toBe(100);
      expect(clamp(1000, 0, 100)).toBe(100);
      expect(clamp(11, 1, 10)).toBe(10);
    });

    it('handles negative ranges', () => {
      expect(clamp(-5, -10, -1)).toBe(-5);
      expect(clamp(-15, -10, -1)).toBe(-10);
      expect(clamp(0, -10, -1)).toBe(-1);
    });

    it('handles floating point values', () => {
      expect(clamp(0.5, 0, 1)).toBe(0.5);
      expect(clamp(-0.1, 0, 1)).toBe(0);
      expect(clamp(1.1, 0, 1)).toBe(1);
    });
  });

  describe('validateImageFile', () => {
    it('accepts valid PNG', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('accepts valid JPEG', () => {
      const file = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('accepts valid WebP', () => {
      const file = new File(['test'], 'test.webp', { type: 'image/webp' });
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('rejects unsupported format', () => {
      const file = new File(['test'], 'test.gif', { type: 'image/gif' });
      expect(() => validateImageFile(file)).toThrow('Unsupported format');
    });

    it('rejects non-image files', () => {
      const file = new File(['test'], 'test.txt', { type: 'text/plain' });
      expect(() => validateImageFile(file)).toThrow('Unsupported format');
    });

    it('rejects oversized files', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      Object.defineProperty(file, 'size', { value: CONFIG.MAX_FILE_SIZE + 1 });
      expect(() => validateImageFile(file)).toThrow('File too large');
    });

    it('accepts files at max size limit', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      Object.defineProperty(file, 'size', { value: CONFIG.MAX_FILE_SIZE });
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('accepts files just under max size', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      Object.defineProperty(file, 'size', { value: CONFIG.MAX_FILE_SIZE - 1 });
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('error message mentions 5MB for oversized', () => {
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      Object.defineProperty(file, 'size', { value: 6 * 1024 * 1024 });
      try {
        validateImageFile(file);
      } catch (e) {
        expect((e as Error).message).toContain('5MB');
      }
    });
  });

  describe('fileToDataURL', () => {
    it('resolves with data URL for valid file', async () => {
      const file = new File(['test content'], 'test.png', { type: 'image/png' });
      const result = await fileToDataURL(file);
      
      expect(result).toBeTypeOf('string');
      expect(result).toMatch(/^data:image\/png;base64,/);
    });

    it('handles different file types', async () => {
      const pngFile = new File(['png'], 'test.png', { type: 'image/png' });
      const jpgFile = new File(['jpg'], 'test.jpg', { type: 'image/jpeg' });
      const webpFile = new File(['webp'], 'test.webp', { type: 'image/webp' });
      
      const pngResult = await fileToDataURL(pngFile);
      const jpgResult = await fileToDataURL(jpgFile);
      const webpResult = await fileToDataURL(webpFile);
      
      expect(pngResult).toMatch(/^data:image\/png;base64,/);
      expect(jpgResult).toMatch(/^data:image\/jpeg;base64,/);
      expect(webpResult).toMatch(/^data:image\/webp;base64,/);
    });

    it('rejects on read error', async () => {
      // Create a file that will fail to read
      const file = new File(['test'], 'test.png', { type: 'image/png' });
      
      // Mock FileReader to simulate error
      const originalFileReader = global.FileReader;
      global.FileReader = class extends originalFileReader {
        readAsDataURL() {
          setTimeout(() => this.onerror?.(new Error('Read failed')), 0);
        }
      } as any;
      
      await expect(fileToDataURL(file)).rejects.toThrow('Failed to read file');
      
      global.FileReader = originalFileReader;
    });
  });

  describe('loadImage', () => {
    it('resolves with HTMLImageElement on load', async () => {
      const result = await loadImage('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
      
      expect(result).toBeInstanceOf(Image);
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
    });

    it('sets crossOrigin to anonymous', async () => {
      const result = await loadImage('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
      
      expect(result.crossOrigin).toBe('anonymous');
    });

    it('rejects on load error', async () => {
      // Use invalid data URL that will fail to load
      await expect(loadImage('data:image/png;base64,invalid')).rejects.toThrow('Failed to load image');
    });
  });
});
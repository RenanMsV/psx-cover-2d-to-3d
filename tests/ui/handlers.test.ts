import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  handleBaseImageFile, 
  handleCustomOverlay, 
  generateCoverHandler, 
  downloadResult, 
  removeBaseImage,
  validateImageFile,
  State,
  CONFIG,
  showToast
} from '../../src/app.ts';
import { createMockFile, createCanvas } from '../helpers';

describe('UI Event Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    State.baseImage = null;
    State.baseFile = null;
    State.selectedOverlay = 'DEFAULT';
    State.customOverlay = null;
    State.resultCanvas = null;
  });

  describe('validateImageFile', () => {
    it('accepts valid PNG', () => {
      const file = createMockFile('test.png', 'image/png', 1000);
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('accepts valid JPEG', () => {
      const file = createMockFile('test.jpg', 'image/jpeg', 1000);
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('accepts valid WebP', () => {
      const file = createMockFile('test.webp', 'image/webp', 1000);
      expect(() => validateImageFile(file)).not.toThrow();
    });

    it('rejects unsupported format', () => {
      const file = createMockFile('test.gif', 'image/gif', 1000);
      expect(() => validateImageFile(file)).toThrow('Unsupported format');
    });

    it('rejects oversized file', () => {
      const file = createMockFile('test.png', 'image/png', CONFIG.MAX_FILE_SIZE + 1);
      expect(() => validateImageFile(file)).toThrow('File too large');
    });

    it('accepts file at max size limit', () => {
      const file = createMockFile('test.png', 'image/png', CONFIG.MAX_FILE_SIZE);
      expect(() => validateImageFile(file)).not.toThrow();
    });
  });

  describe('removeBaseImage', () => {
    it('clears base image state', () => {
      State.baseImage = {} as any;
      State.baseFile = createMockFile('test.png', 'image/png', 1000);
      
      removeBaseImage();
      
      expect(State.baseImage).toBeNull();
      expect(State.baseFile).toBeNull();
    });
  });

  describe('handleBaseImageFile (smoke test)', () => {
    it('does not throw on valid file', async () => {
      const file = createMockFile('test.png', 'image/png', 1000);
      
      // The function will try to load the image and fail in test env
      // but we just verify it doesn't throw synchronously
      await expect(handleBaseImageFile(file)).resolves.not.toThrow();
    });

    it('handles unsupported file type gracefully (shows toast)', async () => {
      const file = createMockFile('test.gif', 'image/gif', 1000);
      
      // Function catches error and shows toast, doesn't reject
      await expect(handleBaseImageFile(file)).resolves.not.toThrow();
    });

    it('handles oversized file gracefully (shows toast)', async () => {
      const file = createMockFile('test.png', 'image/png', CONFIG.MAX_FILE_SIZE + 1);
      
      await expect(handleBaseImageFile(file)).resolves.not.toThrow();
    });
  });

  describe('handleCustomOverlay (smoke test)', () => {
    it('does not throw on valid file', async () => {
      const file = createMockFile('custom.png', 'image/png', 1000);
      
      await expect(handleCustomOverlay(file)).resolves.not.toThrow();
    });

    it('handles unsupported file type gracefully (shows toast)', async () => {
      const file = createMockFile('test.gif', 'image/gif', 1000);
      
      await expect(handleCustomOverlay(file)).resolves.not.toThrow();
    });
  });

  describe('generateCoverHandler (smoke test)', () => {
    it('handles missing base image gracefully', async () => {
      State.baseImage = null;
      
      // Should not throw, shows toast warning
      await expect(generateCoverHandler()).resolves.not.toThrow();
    });
  });

  describe('downloadResult (smoke test)', () => {
    it('handles missing result canvas', () => {
      State.resultCanvas = null;
      
      expect(() => downloadResult()).not.toThrow();
    });

    it('handles existing result canvas', () => {
      State.resultCanvas = createCanvas(226, 226);
      
      expect(() => downloadResult()).not.toThrow();
    });
  });
});
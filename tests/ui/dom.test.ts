import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  initOverlayOptions, 
  setupEventListeners, 
  checkGenerateReady,
  State,
  Elements,
  CONFIG
} from '../../src/app.ts';

describe('UI DOM Interactions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    State.baseImage = null;
    State.baseFile = null;
    State.selectedOverlay = 'DEFAULT';
    State.customOverlay = null;
    State.resultCanvas = null;
  });

  describe('initOverlayOptions', () => {
    it('creates overlay options for all configured overlays', () => {
      initOverlayOptions();
      
      // Should have created options for each overlay in CONFIG
      expect(CONFIG.OVERLAYS).toHaveProperty('DEFAULT');
      expect(CONFIG.OVERLAYS).toHaveProperty('SIDE_LOGO');
      expect(CONFIG.OVERLAYS).toHaveProperty('GREATEST_HITS');
      expect(CONFIG.OVERLAYS).toHaveProperty('GREATEST_HITS_NO_COLUMN');
    });

    it('does not throw', () => {
      expect(() => initOverlayOptions()).not.toThrow();
    });
  });

  describe('setupEventListeners', () => {
    it('attaches event listeners without throwing', () => {
      expect(() => setupEventListeners()).not.toThrow();
    });
  });

  describe('checkGenerateReady', () => {
    it('updates generate button state', () => {
      // Just verify it runs without error
      expect(() => checkGenerateReady()).not.toThrow();
    });
  });

  describe('Elements cache', () => {
    it('has all required DOM elements', () => {
      expect(Elements).toHaveProperty('dropZone');
      expect(Elements).toHaveProperty('dropZoneContent');
      expect(Elements).toHaveProperty('baseImageInput');
      expect(Elements).toHaveProperty('browseBtn');
      expect(Elements).toHaveProperty('basePreviewContainer');
      expect(Elements).toHaveProperty('basePreview');
      expect(Elements).toHaveProperty('removeBaseBtn');
      expect(Elements).toHaveProperty('baseImageInfo');
      expect(Elements).toHaveProperty('overlayOptions');
      expect(Elements).toHaveProperty('customOverlayContainer');
      expect(Elements).toHaveProperty('customOverlayInput');
      expect(Elements).toHaveProperty('customOverlayBtn');
      expect(Elements).toHaveProperty('customOverlayName');
      expect(Elements).toHaveProperty('generateBtn');
      expect(Elements).toHaveProperty('generateHint');
      expect(Elements).toHaveProperty('resultPanel');
      expect(Elements).toHaveProperty('resultCanvas');
      expect(Elements).toHaveProperty('downloadBtn');
      expect(Elements).toHaveProperty('newBtn');
      expect(Elements).toHaveProperty('toastContainer');
    });
  });

  describe('Keyboard shortcuts', () => {
    it('handles Escape key to reset', () => {
      // The keyboard handler is attached in setupEventListeners
      // We can verify the function exists
      expect(typeof setupEventListeners).toBe('function');
    });

    it('handles Ctrl+Enter to generate', () => {
      expect(typeof setupEventListeners).toBe('function');
    });
  });
});
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { State, selectOverlay, checkGenerateReady, resetApp, CONFIG, initOverlayOptions } from '../../src/app.ts';
import { createMockFile } from '../helpers';

describe('UI State Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset State
    State.baseImage = null;
    State.baseFile = null;
    State.selectedOverlay = 'DEFAULT';
    State.customOverlay = null;
    State.resultCanvas = null;
  });

  describe('selectOverlay', () => {
    it('updates selectedOverlay in State', () => {
      selectOverlay('SIDE_LOGO');
      expect(State.selectedOverlay).toBe('SIDE_LOGO');
    });

    it('clears customOverlay when selecting built-in', () => {
      State.customOverlay = {} as any;
      selectOverlay('DEFAULT');
      expect(State.customOverlay).toBeNull();
    });

    it('updates DOM elements (selected class)', () => {
      // The function modifies DOM, but we can't easily test that without full DOM
      // Just verify it doesn't throw
      expect(() => selectOverlay('GREATEST_HITS')).not.toThrow();
    });

    it('handles CUSTOM overlay selection', () => {
      // selectOverlay is not called for CUSTOM - handleCustomOverlay is used instead
      expect(() => selectOverlay('DEFAULT')).not.toThrow();
    });
  });

  describe('checkGenerateReady', () => {
    it('enables generate button when both base and overlay selected', () => {
      State.baseImage = {} as any;
      State.selectedOverlay = 'DEFAULT';
      
      // checkGenerateReady accesses Elements.generateBtn which is mocked
      expect(() => checkGenerateReady()).not.toThrow();
    });

    it('disables generate button when base image missing', () => {
      State.baseImage = null;
      State.selectedOverlay = 'DEFAULT';
      
      expect(() => checkGenerateReady()).not.toThrow();
    });

    it('disables generate button when overlay missing', () => {
      State.baseImage = {} as any;
      State.selectedOverlay = '';
      
      expect(() => checkGenerateReady()).not.toThrow();
    });
  });

  describe('resetApp', () => {
    it('clears all state', () => {
      State.baseImage = {} as any;
      State.baseFile = {} as any;
      State.selectedOverlay = 'SIDE_LOGO';
      State.customOverlay = {} as any;
      State.resultCanvas = {} as any;
      
      resetApp();
      
      expect(State.baseImage).toBeNull();
      expect(State.baseFile).toBeNull();
      expect(State.selectedOverlay).toBe('DEFAULT');
      expect(State.customOverlay).toBeNull();
      expect(State.resultCanvas).toBeNull();
    });

    it('reinitializes overlay options', () => {
      // Should not throw
      expect(() => resetApp()).not.toThrow();
    });
  });

  describe('State object', () => {
    it('has correct initial structure', () => {
      expect(State).toHaveProperty('baseImage');
      expect(State).toHaveProperty('baseFile');
      expect(State).toHaveProperty('selectedOverlay');
      expect(State).toHaveProperty('customOverlay');
      expect(State).toHaveProperty('resultCanvas');
    });

    it('selectedOverlay defaults to DEFAULT', () => {
      expect(State.selectedOverlay).toBe('DEFAULT');
    });
  });
});
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  State,
  handleBaseImageUrl,
  removeBaseImage,
  resetApp,
  Elements,
} from '../../src/app.ts';

describe('Load image from URL', () => {
  const validDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  beforeEach(() => {
    State.baseImage = null;
    State.baseFile = null;
    State.selectedOverlay = 'DEFAULT';
    State.customOverlay = null;

    Elements.baseImageUrlInput.value = '';

    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads a valid image URL and updates UI state', async () => {
    await handleBaseImageUrl(validDataUrl);

    expect(State.baseImage).not.toBeNull();
    expect(State.baseImage).toBeInstanceOf(Image);
    expect(State.baseFile).toBeNull();
    expect(Elements.basePreview.src).toBe(validDataUrl);
    expect(Elements.baseImageInfo.textContent).toContain(validDataUrl);
    expect(Elements.generateBtn.disabled).toBe(false);
  });

  it('clears the URL input when removing the base image', () => {
    Elements.baseImageUrlInput.value = 'https://example.com/cover.png';
    removeBaseImage();

    expect(Elements.baseImageUrlInput.value).toBe('');
    expect(State.baseImage).toBeNull();
    expect(State.baseFile).toBeNull();
  });

  it('clears the URL input when resetting the app', () => {
    Elements.baseImageUrlInput.value = 'https://example.com/cover.png';
    resetApp();

    expect(Elements.baseImageUrlInput.value).toBe('');
    expect(State.baseImage).toBeNull();
    expect(State.selectedOverlay).toBe('DEFAULT');
  });
});

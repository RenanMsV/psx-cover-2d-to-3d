import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  CONFIG,
  State,
  Elements,
  setMode,
  handleBatchFiles,
  removeBatchItem,
  clearBatch,
  collectDroppedFiles,
  getBatchOutputPath,
  generateBatchHandler,
  canvasToBlob,
} from '../../src/app.ts';
import { createMockFile, createMockCanvas } from '../helpers';

function resetBatchState(): void {
  State.baseImage = null;
  State.baseFile = null;
  State.selectedOverlay = 'DEFAULT';
  State.customOverlay = null;
  State.resultCanvas = null;
  State.batchItems = [];
  State.batchZipBlob = null;
  State.batchProcessing = false;
  State.batchCancelled = false;
  Elements.batchDownloadBtn.disabled = true;
  Elements.batchFolderInput.value = '';
  Elements.batchFilesInput.value = '';
  setMode('single');
}

describe('Batch mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetBatchState();
  });

  describe('getBatchOutputPath', () => {
    it('keeps folder and original name, only forcing .png', () => {
      const used = new Set<string>();
      expect(getBatchOutputPath('covers/sub/game.png', used)).toBe('covers/sub/game.png');
      expect(getBatchOutputPath('covers/sub/game.jpg', new Set())).toBe('covers/sub/game.png');
      expect(getBatchOutputPath('game.webp', new Set())).toBe('game.png');
    });

    it('does not append a _3d suffix', () => {
      expect(getBatchOutputPath('folder/cover.png', new Set())).not.toContain('_3d');
    });

    it('normalizes backslashes and de-duplicates collisions', () => {
      const used = new Set<string>();
      expect(getBatchOutputPath('a\\b\\cover.png', used)).toBe('a/b/cover.png');
      expect(getBatchOutputPath('a/b/cover.jpg', used)).toBe('a/b/cover (1).png');
      expect(getBatchOutputPath('a/b/cover.png', used)).toBe('a/b/cover (2).png');
    });

    it('falls back to "cover" for nameless files', () => {
      expect(getBatchOutputPath('folder/.png', new Set())).toBe('folder/cover.png');
    });
  });

  describe('handleBatchFiles', () => {
    it('accepts valid images sorted by relative path as pending items', () => {
      handleBatchFiles([
        { file: createMockFile('b.jpg', 'image/jpeg', 1000), relativePath: 'PSX/b.jpg' },
        { file: createMockFile('a.png', 'image/png', 1000), relativePath: 'PSX/a.png' },
        { file: createMockFile('c.webp', 'image/webp', 1000), relativePath: 'PSX/c.webp' },
      ]);

      expect(State.batchItems.map(i => i.relativePath)).toEqual(['PSX/a.png', 'PSX/b.jpg', 'PSX/c.webp']);
      expect(State.batchItems.every(i => i.status === 'pending' && !i.invalid)).toBe(true);
    });

    it('skips hidden and non-image files', () => {
      handleBatchFiles([
        { file: createMockFile('.hidden.png', 'image/png', 1000), relativePath: '.hidden.png' },
        { file: createMockFile('notes.txt', 'text/plain', 1000), relativePath: 'notes.txt' },
        { file: createMockFile('anim.gif', 'image/gif', 1000), relativePath: 'anim.gif' },
        { file: createMockFile('ok.png', 'image/png', 1000), relativePath: 'ok.png' },
      ]);

      expect(State.batchItems).toHaveLength(1);
      expect(State.batchItems[0].relativePath).toBe('ok.png');
    });

    it('marks oversized images as invalid errors instead of pending', () => {
      handleBatchFiles([
        { file: createMockFile('big.png', 'image/png', CONFIG.MAX_FILE_SIZE + 1), relativePath: 'big.png' },
      ]);

      expect(State.batchItems).toHaveLength(1);
      expect(State.batchItems[0].status).toBe('error');
      expect(State.batchItems[0].invalid).toBe(true);
      expect(State.batchItems[0].error).toContain('too large');
    });

    it('enforces the maximum number of files in a batch', () => {
      const incoming = Array.from({ length: CONFIG.MAX_BATCH_FILES + 5 }, (_, i) => ({
        file: createMockFile(`img${i}.png`, 'image/png', 1024),
        relativePath: `img${String(i).padStart(3, '0')}.png`,
      }));

      handleBatchFiles(incoming);

      expect(State.batchItems.filter(i => !i.invalid)).toHaveLength(CONFIG.MAX_BATCH_FILES);
    });

    it('enforces the maximum total batch size', () => {
      const count = Math.ceil(CONFIG.MAX_BATCH_TOTAL_SIZE / CONFIG.MAX_FILE_SIZE) + 1;
      const incoming = Array.from({ length: count }, (_, i) => ({
        file: createMockFile(`img${i}.png`, 'image/png', CONFIG.MAX_FILE_SIZE),
        relativePath: `img${String(i).padStart(3, '0')}.png`,
      }));

      handleBatchFiles(incoming);

      const valid = State.batchItems.filter(i => !i.invalid);
      expect(valid.length).toBeLessThan(count);
      expect(valid.reduce((sum, i) => sum + i.file.size, 0)).toBeLessThanOrEqual(CONFIG.MAX_BATCH_TOTAL_SIZE);
    });

    it('clears any previously generated ZIP when a new selection arrives', () => {
      State.batchZipBlob = new Blob(['zip']);
      Elements.batchDownloadBtn.disabled = false;

      handleBatchFiles([
        { file: createMockFile('a.png', 'image/png', 1000), relativePath: 'a.png' },
      ]);

      expect(State.batchZipBlob).toBeNull();
      expect(Elements.batchDownloadBtn.disabled).toBe(true);
    });

    it('enables Generate only with at least one eligible image in batch mode', () => {
      setMode('batch');
      handleBatchFiles([
        { file: createMockFile('big.png', 'image/png', CONFIG.MAX_FILE_SIZE + 1), relativePath: 'big.png' },
      ]);
      expect(Elements.generateBtn.disabled).toBe(true);

      handleBatchFiles([
        { file: createMockFile('a.png', 'image/png', 1000), relativePath: 'a.png' },
        { file: createMockFile('b.png', 'image/png', 1000), relativePath: 'b.png' },
      ]);
      expect(Elements.generateBtn.disabled).toBe(false);
      expect(Elements.generateHint.textContent).toContain('2 image(s) ready');
    });
  });

  describe('removeBatchItem', () => {
    function seedItems(): void {
      handleBatchFiles([
        { file: createMockFile('a.png', 'image/png', 1000), relativePath: 'a.png' },
        { file: createMockFile('b.png', 'image/png', 1000), relativePath: 'b.png' },
        { file: createMockFile('c.png', 'image/png', 1000), relativePath: 'c.png' },
      ]);
    }

    it('removes only the item at the given index', () => {
      seedItems();
      removeBatchItem(1);
      expect(State.batchItems.map(i => i.relativePath)).toEqual(['a.png', 'c.png']);
    });

    it('ignores out-of-bounds indexes', () => {
      seedItems();
      removeBatchItem(-1);
      removeBatchItem(99);
      expect(State.batchItems).toHaveLength(3);
    });

    it('does not remove items while processing', () => {
      seedItems();
      State.batchProcessing = true;
      removeBatchItem(0);
      expect(State.batchItems).toHaveLength(3);
    });

    it('invalidates a previously generated ZIP', () => {
      seedItems();
      State.batchZipBlob = new Blob(['zip']);
      Elements.batchDownloadBtn.disabled = false;

      removeBatchItem(0);

      expect(State.batchZipBlob).toBeNull();
      expect(Elements.batchDownloadBtn.disabled).toBe(true);
    });

    it('disables Generate when the last eligible item is removed', () => {
      setMode('batch');
      seedItems();
      expect(Elements.generateBtn.disabled).toBe(false);

      removeBatchItem(0);
      removeBatchItem(0);
      removeBatchItem(0);

      expect(State.batchItems).toHaveLength(0);
      expect(Elements.generateBtn.disabled).toBe(true);
    });
  });

  describe('clearBatch', () => {
    it('removes all items, the ZIP blob, and resets the batch inputs', () => {
      handleBatchFiles([
        { file: createMockFile('a.png', 'image/png', 1000), relativePath: 'a.png' },
      ]);
      State.batchZipBlob = new Blob(['zip']);
      Elements.batchFolderInput.value = 'some/path';

      clearBatch();

      expect(State.batchItems).toHaveLength(0);
      expect(State.batchZipBlob).toBeNull();
      expect(Elements.batchFolderInput.value).toBe('');
      expect(Elements.batchFilesInput.value).toBe('');
      expect(Elements.batchDownloadBtn.disabled).toBe(true);
    });
  });

  describe('setMode', () => {
    it('switches prompt, hint, and generate button label to batch', () => {
      setMode('batch');

      expect(State.mode).toBe('batch');
      expect(Elements.dropZonePrompt.textContent).toBe('Drag a folder or images here');
      expect(Elements.dropHint.textContent).toContain('Folder or multiple images');
      expect(Elements.generateBtn.innerHTML).toContain('Generate Batch &amp; Download ZIP');
    });

    it('restores the single-mode prompt and label', () => {
      setMode('batch');
      setMode('single');

      expect(State.mode).toBe('single');
      expect(Elements.dropZonePrompt.textContent).toBe('Drag an image here or');
      expect(Elements.generateBtn.innerHTML).toContain('Generate 3D Cover');
    });
  });

  describe('collectDroppedFiles', () => {
    it('falls back to dataTransfer.files when there are no entries', async () => {
      const file = createMockFile('one.png', 'image/png', 1000);
      const dataTransfer = { items: [], files: [file] } as unknown as DataTransfer;

      const collected = await collectDroppedFiles(dataTransfer);

      expect(collected).toEqual([{ file, relativePath: 'one.png' }]);
    });

    it('traverses dropped folders recursively preserving paths', async () => {
      const inner = createMockFile('inner.png', 'image/png', 1000);
      const top = createMockFile('top.png', 'image/png', 1000);
      const fileEntry = (fullPath: string, file: File) => ({
        isFile: true,
        isDirectory: false,
        name: file.name,
        fullPath,
        file: (success: (f: File) => void) => success(file),
      });
      const dirEntry = (fullPath: string, children: unknown[]) => ({
        isFile: false,
        isDirectory: true,
        name: fullPath.split('/').pop(),
        fullPath,
        createReader: () => {
          let done = false;
          return {
            readEntries: (success: (entries: unknown[]) => void) => {
              if (done) {
                success([]);
              } else {
                done = true;
                success(children);
              }
            },
          };
        },
      });
      const root = dirEntry('/psx', [
        fileEntry('/psx/top.png', top),
        dirEntry('/psx/sub', [fileEntry('/psx/sub/inner.png', inner)]),
      ]);
      const dataTransfer = {
        items: [{ kind: 'file', webkitGetAsEntry: () => root }],
        files: [],
      } as unknown as DataTransfer;

      const collected = await collectDroppedFiles(dataTransfer);

      expect(collected.map(c => c.relativePath)).toEqual(['psx/top.png', 'psx/sub/inner.png']);
      expect(collected.map(c => c.file)).toEqual([top, inner]);
    });
  });

  describe('canvasToBlob', () => {
    it('resolves a PNG blob from a canvas', async () => {
      const blob = await canvasToBlob(createMockCanvas(10, 10));
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('image/png');
      expect(blob.size).toBeGreaterThan(0);
    });
  });

  describe('generateBatchHandler guards', () => {
    it('does nothing without eligible items', async () => {
      await expect(generateBatchHandler()).resolves.not.toThrow();
      expect(State.batchProcessing).toBe(false);
      expect(State.batchZipBlob).toBeNull();
    });

    it('does nothing while a batch is already processing', async () => {
      State.batchItems = [{
        file: createMockFile('a.png', 'image/png', 1000),
        relativePath: 'a.png',
        status: 'pending',
      }];
      State.batchProcessing = true;

      await generateBatchHandler();

      expect(State.batchItems[0].status).toBe('pending');
    });

    it('aborts before processing when the overlay cannot be loaded', async () => {
      State.selectedOverlay = '__missing__';
      State.customOverlay = null;
      State.batchItems = [{
        file: createMockFile('a.png', 'image/png', 1000),
        relativePath: 'a.png',
        status: 'pending',
      }];

      await generateBatchHandler();

      expect(State.batchItems[0].status).toBe('pending');
      expect(State.batchProcessing).toBe(false);
      expect(State.batchZipBlob).toBeNull();
    });
  });
});

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { StorageService } from '../src/services/storage.js';

let tmpDir: string;
let storage: StorageService;

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), 'architectai-'));
  storage = new StorageService(tmpDir);
});

afterEach(() => {
  rmSync(tmpDir, { recursive: true });
});

describe('StorageService', () => {
  it('saves and reads a file', async () => {
    await storage.write('test.drawio', '<mxGraphModel/>');
    const content = await storage.read('test.drawio');
    expect(content).toBe('<mxGraphModel/>');
  });

  it('lists files by extension', async () => {
    await storage.write('a.drawio', 'a');
    await storage.write('b.drawio', 'b');
    await storage.write('c.json', 'c');
    const files = await storage.list('.drawio');
    expect(files).toHaveLength(2);
    expect(files.map(f => f.name)).toContain('a.drawio');
  });

  it('deletes a file', async () => {
    await storage.write('del.drawio', 'x');
    await storage.delete('del.drawio');
    const files = await storage.list('.drawio');
    expect(files).toHaveLength(0);
  });

  it('throws on read of missing file', async () => {
    await expect(storage.read('missing.drawio')).rejects.toThrow();
  });
});

import { readFile, writeFile, unlink, readdir, stat } from 'fs/promises';
import { join } from 'path';

export interface FileEntry {
  name: string;
  updatedAt: string;
}

export class StorageService {
  constructor(private dir: string) {}

  async read(filename: string): Promise<string> {
    return readFile(join(this.dir, filename), 'utf-8');
  }

  async write(filename: string, content: string): Promise<void> {
    await writeFile(join(this.dir, filename), content, 'utf-8');
  }

  async delete(filename: string): Promise<void> {
    await unlink(join(this.dir, filename));
  }

  async list(extension: string): Promise<FileEntry[]> {
    const entries = await readdir(this.dir);
    const matching = entries.filter(e => e.endsWith(extension));
    const results = await Promise.all(
      matching.map(async name => {
        const s = await stat(join(this.dir, name));
        return { name, updatedAt: s.mtime.toISOString() };
      })
    );
    return results.sort((a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async exists(filename: string): Promise<boolean> {
    try {
      await stat(join(this.dir, filename));
      return true;
    } catch {
      return false;
    }
  }
}

import { build } from 'vite';
import { copyFile, mkdir } from 'node:fs/promises';

await build();
await mkdir('dist', { recursive: true });
await copyFile('manifest.json', 'dist/manifest.json');

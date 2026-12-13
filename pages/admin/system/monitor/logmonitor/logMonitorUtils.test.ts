import { describe, expect, it } from 'vitest';
import {
  buildLogTree,
  detectLogLevel,
  filterLogLines,
  filterLogTree,
  formatBytes,
} from './logMonitorUtils';

describe('logMonitorUtils', () => {
  it('formats byte sizes consistently', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2 MB');
  });

  it('builds tree metadata, directory counts, and totals', () => {
    const sample: any[] = [
      {
        id: 'app',
        name: 'app',
        sourceData: { isDir: true, size: 0, sizeStr: '0B' },
        children: [
          {
            id: 'app/info.log',
            name: 'info.log',
            sourceData: { isDir: false, size: '1024', sizeStr: '1 KB' },
          },
          {
            id: 'app/error.log',
            name: 'error.log',
            sourceData: { isDir: false, size: 2048, sizeStr: '2 KB' },
          },
        ],
      },
      {
        id: 'empty-dir',
        name: 'empty-dir',
        sourceData: { isDir: true, size: 0, sizeStr: '0B' },
        children: [],
      },
    ];

    const result = buildLogTree(sample);
    expect(result.totalFiles).toBe(2);
    expect(result.totalDirs).toBe(2);
    expect(result.totalSize).toBe(3072);
    expect(result.allDirKeys).toEqual(['app', 'empty-dir']);
    expect(result.tree[0].isDir).toBe(true);
    expect(result.tree[0].selectable).toBe(false);
    expect(result.tree[0].fileCount).toBe(2);
    expect(result.tree[0].children?.[0].isLeaf).toBe(true);
    expect(result.tree[0].children?.[0].selectable).toBe(true);
  });

  it('filters log tree by filename/path and collects expanded directory keys', () => {
    const built = buildLogTree([
      {
        id: '2026-12',
        name: '2026-12',
        sourceData: { isDir: true, size: 0, sizeStr: '0B' },
        children: [
          { id: '2026-12/app.log', name: 'app.log', sourceData: { isDir: false, size: 100, sizeStr: '100 B' } },
          { id: '2026-12/error.log', name: 'error.log', sourceData: { isDir: false, size: 200, sizeStr: '200 B' } },
        ],
      },
    ] as any[]);

    const filtered = filterLogTree(built.tree, 'error');
    expect(filtered.matchedFiles).toBe(1);
    expect(filtered.expandedKeys).toEqual(['2026-12']);
    expect(filtered.tree[0].fileCount).toBe(1);
    expect(filtered.tree[0].children).toHaveLength(1);
    expect(filtered.tree[0].children?.[0].key).toBe('2026-12/error.log');
  });

  it('detects log levels and filters lines preserving 1-based line numbers', () => {
    const lines = [
      '2026-12-13 10:00:00 INFO  [main] Server started',
      '2026-12-13 10:00:01 WARN  [http] Slow query detected',
      '2026-12-13 10:00:02 ERROR [http] Failed to connect',
      'Caused by: java.net.ConnectException: Connection refused',
    ];

    expect(detectLogLevel(lines[0])).toBe('INFO');
    expect(detectLogLevel(lines[1])).toBe('WARN');
    expect(detectLogLevel(lines[2])).toBe('ERROR');
    expect(detectLogLevel(lines[3])).toBe('ERROR');

    const errorLines = filterLogLines(lines, 'ERROR', 'connect');
    expect(errorLines).toEqual([
      { index: 3, text: lines[2], level: 'ERROR' },
      { index: 4, text: lines[3], level: 'ERROR' },
    ]);
  });
});

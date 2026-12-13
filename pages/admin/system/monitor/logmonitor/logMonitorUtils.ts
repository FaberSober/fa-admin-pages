import type { Fa } from '@fa/ui';
import type { DataNode } from 'antd/es/tree';

export interface LogFileMeta {
  isDir: boolean;
  size: number | string;
  sizeStr: string;
}

export type LogTreeNode = Omit<DataNode, 'title' | 'children'> & {
  key: string;
  title: string;
  path: string;
  isDir: boolean;
  size: number;
  sizeStr: string;
  fileCount: number;
  children?: LogTreeNode[];
};

export type LogLevel = 'ALL' | 'ERROR' | 'WARN' | 'INFO' | 'DEBUG';
export type DetectedLogLevel = Exclude<LogLevel, 'ALL'> | 'OTHER';

export interface FilteredLogLine {
  index: number;
  text: string;
  level: DetectedLogLevel;
}

export interface LogTreeBuildResult {
  tree: LogTreeNode[];
  totalFiles: number;
  totalDirs: number;
  totalSize: number;
  allDirKeys: string[];
}

export interface LogTreeFilterResult {
  tree: LogTreeNode[];
  matchedFiles: number;
  expandedKeys: string[];
}

/**
 * 格式化字节大小为可读字符串。
 */
export function formatBytes(bytes: number | string): string {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
  const value = num / 1024 ** index;
  return `${index === 0 ? Math.round(value) : Number(value.toFixed(1))} ${units[index]}`;
}

/**
 * 将后端返回的日志目录树转换为 Ant Design Tree 节点并统计文件数与总大小。
 */
export function buildLogTree(nodes: Fa.TreeNode<LogFileMeta>[] = []): LogTreeBuildResult {
  let totalFiles = 0;
  let totalDirs = 0;
  let totalSize = 0;
  const allDirKeys: string[] = [];

  const transform = (items: Fa.TreeNode<LogFileMeta>[]): LogTreeNode[] =>
    items.map((item) => {
      const meta = item.sourceData;
      const isDir = meta?.isDir ?? Array.isArray(item.children);
      const rawChildren = Array.isArray(item.children) ? item.children : [];

      if (isDir) {
        totalDirs += 1;
        allDirKeys.push(item.id);
        const children = transform(rawChildren);
        const fileCount = children.reduce((sum, child) => sum + (child.isDir ? child.fileCount : 1), 0);
        return {
          key: item.id,
          title: item.name,
          path: item.id,
          isDir: true,
          isLeaf: false,
          selectable: false,
          className: 'log-monitor-tree-directory',
          size: Number(meta?.size ?? 0) || 0,
          sizeStr: meta?.sizeStr ?? '',
          fileCount,
          children,
        };
      }

      const size = Number(meta?.size ?? 0) || 0;
      totalFiles += 1;
      totalSize += size;
      return {
        key: item.id,
        title: item.name,
        path: item.id,
        isDir: false,
        isLeaf: true,
        selectable: true,
        size,
        sizeStr: meta?.sizeStr || formatBytes(size),
        fileCount: 0,
      };
    });

  return {
    tree: transform(nodes),
    totalFiles,
    totalDirs,
    totalSize,
    allDirKeys,
  };
}

/**
 * 按文件名或相对路径关键词过滤日志树，并收集需要自动展开的目录 key。
 */
export function filterLogTree(nodes: LogTreeNode[], keyword: string): LogTreeFilterResult {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) {
    const totalFiles = nodes.reduce((sum, node) => sum + (node.isDir ? node.fileCount : 1), 0);
    return { tree: nodes, matchedFiles: totalFiles, expandedKeys: [] };
  }

  let matchedFiles = 0;
  const expandedKeys: string[] = [];

  const filterNodes = (items: LogTreeNode[]): LogTreeNode[] => {
    const result: LogTreeNode[] = [];
    for (const node of items) {
      const selfMatched =
        node.title.toLowerCase().includes(normalized) ||
        node.path.toLowerCase().includes(normalized);

      if (!node.isDir) {
        if (selfMatched) {
          matchedFiles += 1;
          result.push(node);
        }
        continue;
      }

      const filteredChildren = filterNodes(node.children ?? []);
      if (filteredChildren.length > 0 || selfMatched) {
        expandedKeys.push(node.key);
        const childrenToUse = filteredChildren.length > 0 ? filteredChildren : (node.children ?? []);
        if (filteredChildren.length === 0 && selfMatched) {
          matchedFiles += countFiles(childrenToUse);
        }
        const fileCount = childrenToUse.reduce((sum, child) => sum + (child.isDir ? child.fileCount : 1), 0);
        result.push({
          ...node,
          fileCount,
          children: childrenToUse,
        });
      }
    }
    return result;
  };

  return {
    tree: filterNodes(nodes),
    matchedFiles,
    expandedKeys,
  };
}

function countFiles(nodes: LogTreeNode[]): number {
  return nodes.reduce((sum, node) => sum + (node.isDir ? countFiles(node.children ?? []) : 1), 0);
}

/**
 * 识别单行日志的日志级别。
 */
export function detectLogLevel(line: string): DetectedLogLevel {
  if (/\b(ERROR|FATAL)\b|Exception:|Caused by:/.test(line)) return 'ERROR';
  if (/\bWARN\b/.test(line)) return 'WARN';
  if (/\bINFO\b/.test(line)) return 'INFO';
  if (/\b(DEBUG|TRACE)\b/.test(line)) return 'DEBUG';
  return 'OTHER';
}

/**
 * 按日志级别和关键词筛选日志行，并保留原始 1-based 行号。
 */
export function filterLogLines(logs: string[], level: LogLevel, keyword: string): FilteredLogLine[] {
  const normalized = keyword.trim().toLowerCase();
  const result: FilteredLogLine[] = [];

  for (let i = 0; i < logs.length; i += 1) {
    const text = logs[i];
    const detected = detectLogLevel(text);
    if (level !== 'ALL' && detected !== level) continue;
    if (normalized && !text.toLowerCase().includes(normalized)) continue;
    result.push({
      index: i + 1,
      text,
      level: detected,
    });
  }

  return result;
}

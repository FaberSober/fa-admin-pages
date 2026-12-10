type FolderId = string | number;

export interface FolderTreeNode<Id extends FolderId = number> {
  id: Id;
  name: string;
  children?: FolderTreeNode<Id>[];
}

export interface FolderTreePosChange {
  key: string;
  pid: string;
  index: number;
}

interface Located<T> {
  siblings: T[];
  index: number;
}

function locate<T extends FolderTreeNode<FolderId>>(items: T[], id: T['id']): Located<T> | undefined {
  for (let index = 0; index < items.length; index++) {
    if (items[index].id === id) return { siblings: items, index };
    const found = locate((items[index].children || []) as T[], id);
    if (found) return found;
  }
  return undefined;
}

function walk(items: FolderTreeNode<FolderId>[], pid: string, visit: (item: FolderTreeNode<FolderId>, pid: string, index: number) => void) {
  items.forEach((item, index) => {
    visit(item, pid, index);
    walk(item.children || [], String(item.id), visit);
  });
}

/**
 * 根据 antd Tree 的 onDrop 信息计算位置变更，重新编号顺序发生变化的同级节点。
 * @param position 相对放置节点的位置：-1 前，0 内，1 后
 */
export function folderDropChanges<T extends FolderTreeNode<FolderId>>(
  nodes: T[],
  dragId: T['id'],
  targetId: T['id'],
  dropToGap: boolean,
  position: number,
  targetExpanded: boolean,
): FolderTreePosChange[] {
  const clone = (items: T[]): T[] => items.map((item) => ({ ...item, children: clone((item.children || []) as T[]) }));
  const tree = clone(nodes);

  const drag = locate(tree, dragId);
  if (!drag || dragId === targetId) return [];
  const moving = drag.siblings[drag.index];
  // 不能拖入自己的子孙节点
  if (locate((moving.children || []) as T[], targetId)) return [];

  const before = new Map<FolderId, { pid: string; index: number }>();
  walk(tree, '0', (item, pid, index) => before.set(item.id, { pid, index }));

  drag.siblings.splice(drag.index, 1);
  const target = locate(tree, targetId);
  if (!target) return [];
  const targetNode = target.siblings[target.index];

  const intoChildren = !dropToGap || (position === 1 && targetExpanded && (targetNode.children?.length || 0) > 0);
  if (intoChildren) {
    targetNode.children = [moving, ...(targetNode.children || [])];
  } else {
    target.siblings.splice(target.index + (position < 0 ? 0 : 1), 0, moving);
  }

  const reorderedParents = new Set<string>();
  walk(tree, '0', (item, pid, index) => {
    const old = before.get(item.id);
    if (!old || old.pid !== pid || old.index !== index) reorderedParents.add(pid);
  });
  // 旧排序号可能不连续，保存受影响的一组兄弟节点才能保证重新读取后的顺序。
  const changes: FolderTreePosChange[] = [];
  walk(tree, '0', (item, pid, index) => {
    if (reorderedParents.has(pid)) changes.push({ key: String(item.id), pid, index });
  });
  return changes;
}

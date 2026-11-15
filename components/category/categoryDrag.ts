import type { CategoryNode, CategoryPosition } from './categoryApi';

/** 仅处理真实分类；返回变动节点及同级节点的新顺序。 */
export function categoryDropChanges(nodes: CategoryNode[], dragId: number, targetId: number, gap: boolean, position: number, expanded: boolean): CategoryPosition[] {
  const clone = (items: CategoryNode[]): CategoryNode[] => items.map(item => ({ ...item, children: clone(item.children || []) }));
  const tree = clone(nodes);
  function find(items: CategoryNode[], id: number): { siblings: CategoryNode[]; index: number; parentId: number } | undefined {
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (item.id === id) return { siblings: items, index, parentId: item.parentId || 0 };
      const found = find(item.children || [], id);
      if (found) return found;
    }
    return undefined;
  }
  const drag = find(tree, dragId);
  if (!drag || dragId === targetId || find(drag.siblings[drag.index].children || [], targetId)) return [];
  const original = new Map<number, { pid: number; index: number }>();
  function positions(items: CategoryNode[], pid: number, output: (item: CategoryNode, pid: number, index: number) => void) {
    items.forEach((item, index) => { output(item, pid, index); positions(item.children || [], item.id, output); });
  }
  positions(tree, 0, (item, pid, index) => original.set(item.id, { pid, index }));
  const [moving] = drag.siblings.splice(drag.index, 1);
  const target = find(tree, targetId);
  if (!target) return [];
  const targetNode = target.siblings[target.index];
  if (!gap || (position === 1 && expanded && (targetNode.children?.length || 0) > 0)) {
    targetNode.children = targetNode.children || [];
    targetNode.children.unshift(moving);
  } else {
    target.siblings.splice(target.index + (position < 0 ? 0 : 1), 0, moving);
  }
  const changes: CategoryPosition[] = [];
  positions(tree, 0, (item, pid, index) => {
    const old = original.get(item.id);
    if (!old || old.pid !== pid || old.index !== index) changes.push({ key: String(item.id), pid: String(pid), index });
  });
  return changes;
}

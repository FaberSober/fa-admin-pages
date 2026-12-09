import { describe, expect, it } from 'vitest';
import { folderDropChanges, type FolderTreeNode } from './folderTreeDrop';

const node = (id: number, children: FolderTreeNode[] = []): FolderTreeNode => ({ id, name: `目录${id}`, children });

describe('目录树拖拽', () => {
  it('同级重排只返回顺序变化的节点，且不修改入参', () => {
    const tree = [node(1), node(2), node(3)];
    expect(folderDropChanges(tree, 3, 1, true, -1, false)).toEqual([
      { key: '3', pid: '0', index: 0 },
      { key: '1', pid: '0', index: 1 },
      { key: '2', pid: '0', index: 2 },
    ]);
    expect(tree.map((item) => item.id)).toEqual([1, 2, 3]);
  });

  it('拖入节点内部时变更父节点', () => {
    const tree = [node(1, [node(2)]), node(3)];
    expect(folderDropChanges(tree, 3, 1, false, 0, false)).toEqual([
      { key: '3', pid: '1', index: 0 },
      { key: '2', pid: '1', index: 1 },
    ]);
  });

  it('不能拖入自己的子孙节点', () => {
    const tree = [node(1, [node(2)])];
    expect(folderDropChanges(tree, 1, 2, false, 0, false)).toEqual([]);
  });
});

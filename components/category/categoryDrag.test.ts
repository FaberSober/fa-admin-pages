import { describe, expect, it } from 'vitest';
import { folderDropChanges } from '../folder-tree/folderTreeDrop';
import type { CategoryNode } from './categoryApi';

const node = (id: number, children: CategoryNode[] = []): CategoryNode => ({
  id, name: `分类${id}`, parentId: 0, sourceData: { id, name: `分类${id}`, parentId: 0, module: 'JOB' }, children,
});

describe('分类树拖拽', () => {
  it('更新同级排序，并保持传入数据不变', () => {
    const tree = [node(1), node(2), node(3)];
    expect(folderDropChanges(tree, 3, 1, true, -1, false)).toEqual([
      { key: '3', pid: '0', index: 0 }, { key: '1', pid: '0', index: 1 }, { key: '2', pid: '0', index: 2 },
    ]);
    expect(tree.map(item => item.id)).toEqual([1, 2, 3]);
  });
  it('移动到分类内部时更新父分类及同级顺序', () => {
    const tree = [node(1, [node(2)]), node(3)];
    expect(folderDropChanges(tree, 3, 1, false, 0, false)).toEqual([
      { key: '3', pid: '1', index: 0 }, { key: '2', pid: '1', index: 1 },
    ]);
  });
  it('拒绝拖到自身或后代，以及不存在的节点', () => {
    const tree = [node(1, [node(2)])];
    expect(folderDropChanges(tree, 1, 1, false, 0, false)).toEqual([]);
    expect(folderDropChanges(tree, 1, 2, false, 0, false)).toEqual([]);
    expect(folderDropChanges(tree, 1, 99, true, 1, false)).toEqual([]);
  });
  it('从子分类移到根分类后更新两处排序', () => {
    const tree = [node(1, [node(2), node(3)]), node(4)];
    expect(folderDropChanges(tree, 2, 4, true, 1, false)).toEqual([
      { key: '1', pid: '0', index: 0 },
      { key: '3', pid: '1', index: 0 },
      { key: '4', pid: '0', index: 1 },
      { key: '2', pid: '0', index: 2 },
    ]);
  });
});

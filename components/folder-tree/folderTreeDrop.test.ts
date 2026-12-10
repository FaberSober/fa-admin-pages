import { describe, expect, it } from 'vitest';
import { folderDropChanges, type FolderTreeNode } from './folderTreeDrop';

const node = (id: number, children: FolderTreeNode[] = []): FolderTreeNode => ({ id, name: `目录${id}`, children });

describe('目录树拖拽', () => {
  it('同级重排重新编号受影响的目录组，且不修改入参', () => {
    const tree = [node(1), node(2), node(3)];
    expect(folderDropChanges(tree, 3, 1, true, -1, false)).toEqual([
      { key: '3', pid: '0', index: 0 },
      { key: '1', pid: '0', index: 1 },
      { key: '2', pid: '0', index: 2 },
    ]);
    expect(tree.map((item) => item.id)).toEqual([1, 2, 3]);
  });

  it('旧排序号不连续时，保存后读取仍保持拖拽顺序', () => {
    const rows = [node(1), node(2), node(3), node(4)].map((folder) => ({ ...folder, sort: folder.id * 10 }));
    const changes = folderDropChanges(rows, 3, 4, true, 1, false);
    const saved = rows.map((folder) => ({ ...folder, sort: changes.find((change) => change.key === String(folder.id))?.index ?? folder.sort }));
    expect(saved.sort((left, right) => left.sort - right.sort).map((folder) => folder.id)).toEqual([1, 2, 4, 3]);
  });

  it('拖入节点内部时变更父节点', () => {
    const tree = [node(1, [node(2)]), node(3)];
    expect(folderDropChanges(tree, 3, 1, false, 0, false)).toEqual([
      { key: '3', pid: '1', index: 0 },
      { key: '2', pid: '1', index: 1 },
    ]);
  });

  it('移动字符串 ID 的部门时保留节点和父节点 ID', () => {
    const tree = [
      { id: 'dept-office', name: '办公室' },
      { id: 'dept-support', name: '后勤组' },
    ];
    expect(folderDropChanges(tree, 'dept-support', 'dept-office', false, 0, false)).toEqual([
      { key: 'dept-support', pid: 'dept-office', index: 0 },
    ]);
  });

  it('不能拖入自己的子孙节点', () => {
    const tree = [node(1, [node(2)])];
    expect(folderDropChanges(tree, 1, 2, false, 0, false)).toEqual([]);
  });
});

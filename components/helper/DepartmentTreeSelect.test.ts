import { describe, expect, it } from 'vitest';
import {
  findDepartmentPath,
  matchDepartmentTreeNode,
  toDepartmentTreeData,
} from './DepartmentTreeSelect';

describe('DepartmentTreeSelect helpers', () => {
  const sampleTree: any[] = [
    {
      id: 'dept-1',
      parentId: '0',
      name: '销售部',
      sourceData: { id: 'dept-1', name: '销售部' },
      children: [
        {
          id: 'dept-1-1',
          parentId: 'dept-1',
          name: '华东区',
          sourceData: { id: 'dept-1-1', name: '华东区' },
        },
      ],
    },
    {
      id: 'dept-2',
      parentId: '0',
      name: '后勤部',
      sourceData: { id: 'dept-2', name: '后勤部' },
    },
  ];

  it('transforms department tree nodes with searchText and expandable keys', () => {
    const { treeData, expandableKeys } = toDepartmentTreeData(sampleTree, {
      disabledIds: ['dept-2'],
    });

    expect(expandableKeys).toEqual(['dept-1']);
    expect(treeData[0].searchText).toBe('销售部');
    expect(treeData[0].children?.[0].searchText).toBe('销售部 / 华东区');
    expect(treeData[1].disabled).toBe(true);
  });

  it('finds full department entity path by target department id', () => {
    const { treeData } = toDepartmentTreeData(sampleTree);
    const path = findDepartmentPath(treeData, 'dept-1-1');

    expect(path.map((item) => item.name)).toEqual(['销售部', '华东区']);
    expect(findDepartmentPath(treeData, 'non-existent')).toEqual([]);
  });

  it('matches nodes by name or ancestor path case-insensitively', () => {
    const { treeData } = toDepartmentTreeData(sampleTree);
    const childNode = treeData[0].children![0];

    expect(matchDepartmentTreeNode('华东', childNode)).toBe(true);
    expect(matchDepartmentTreeNode('销售部', childNode)).toBe(true);
    expect(matchDepartmentTreeNode('后勤', childNode)).toBe(false);
  });
});

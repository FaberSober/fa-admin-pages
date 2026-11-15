import { expect, it } from 'vitest';
import { categoryOptions } from './categoryOptions';
import type { CategoryNode } from './categoryApi';

it('保留层级并排除编辑分类及其后代，防止选择自身或子分类为上级', () => {
  const node = (id: number, children: CategoryNode[] = []): CategoryNode => ({
    id, name: `分类${id}`, parentId: 0, sourceData: { id, name: `分类${id}`, parentId: 0, module: 'JOB' }, children,
  });
  const tree = [node(1, [node(2, [node(3)]), node(4)])];
  expect(categoryOptions(tree, 2)).toEqual([{ title: '分类1', value: 1, key: 1, children: [
    { title: '分类4', value: 4, key: 4, children: [] },
  ] }]);
});

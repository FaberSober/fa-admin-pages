import type { CategoryNode } from './categoryApi';

export function categoryOptions(nodes: CategoryNode[], excluded?: number): any[] {
  return nodes
    .filter((node) => node.id !== excluded)
    .map((node) => ({
      title: node.name,
      value: node.id,
      key: node.id,
      children: categoryOptions(node.children || [], excluded),
    }));
}

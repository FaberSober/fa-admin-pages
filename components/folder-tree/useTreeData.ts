import type { BaseTreeApi, Fa } from '@fa/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

export type TreeData<T, Id extends string | number = number> = Fa.TreeNode<T, Id>[];
type TreeDataApi<T, Id> = Pick<BaseTreeApi<T, Id>, 'allTree' | 'remove' | 'changePos'>;

export interface TreeDataController<T, Id extends string | number = number> {
  api: TreeDataApi<T, Id>;
  /** 树形节点，sourceData 为实体 */
  nodes: TreeData<T, Id>;
  /** 深度优先展开的实体列表 */
  list: T[];
  loading: boolean;
  reload: () => Promise<void>;
}

function flatten<T, Id extends string | number>(nodes: TreeData<T, Id>): T[] {
  return nodes.flatMap((node) => [node.sourceData, ...flatten(node.children || [])]);
}

/** 基于 BaseTreeApi 加载整棵树，并提供刷新与平铺列表。 */
export function useTreeData<T, Id extends string | number = number>(api: TreeDataApi<T, Id>): TreeDataController<T, Id> {
  const [nodes, setNodes] = useState<TreeData<T, Id>>([]);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.allTree();
      setNodes(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const list = useMemo(() => flatten(nodes), [nodes]);
  return { api, nodes, list, loading, reload };
}

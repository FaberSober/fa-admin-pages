import type { BaseTreeApi, Fa } from '@fa/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

export type TreeData<T> = Fa.TreeNode<T, number>[];
type TreeDataApi<T> = Pick<BaseTreeApi<T, number>, 'allTree' | 'remove' | 'changePos'>;

export interface TreeDataController<T> {
  api: TreeDataApi<T>;
  /** 树形节点，sourceData 为实体 */
  nodes: TreeData<T>;
  /** 深度优先展开的实体列表 */
  list: T[];
  loading: boolean;
  reload: () => Promise<void>;
}

function flatten<T>(nodes: TreeData<T>): T[] {
  return nodes.flatMap((node) => [node.sourceData, ...flatten(node.children || [])]);
}

/** 基于 BaseTreeApi 加载整棵树，并提供刷新与平铺列表。 */
export function useTreeData<T>(api: TreeDataApi<T>): TreeDataController<T> {
  const [nodes, setNodes] = useState<TreeData<T>>([]);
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

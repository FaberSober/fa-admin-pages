import type { Admin } from '@/types';
import { Fa } from '@fa/ui';
import { departmentApi } from '@features/fa-admin-pages/services';
import { TreeSelect, type TreeSelectProps } from 'antd';
import { isNil } from 'lodash';
import React, { useCallback, useEffect, useState } from 'react';
import useBus from 'use-bus';

export interface DepartmentTreeOption {
  key: string;
  value: string;
  title: string;
  searchText: string;
  disabled?: boolean;
  sourceData?: Admin.Department;
  children?: DepartmentTreeOption[];
}

export interface DepartmentTreeSelectProps
  extends Omit<TreeSelectProps<any, DepartmentTreeOption>, 'treeData' | 'loadData'> {
  showRoot?: boolean;
  rootName?: string;
  disabledIds?: string[];
  extraEffectArgs?: any[];
  onChangeWithItem?: (value: any, item?: Admin.Department, path?: Admin.Department[]) => void;
}

/**
 * 将后端部门树转换为 Ant Design TreeSelect 所需结构，并附带完整路径检索文本。
 */
export function toDepartmentTreeData(
  nodes: Fa.TreeNode<Admin.Department, string>[] = [],
  options: { showRoot?: boolean; rootName?: string; disabledIds?: string[] } = {},
): { treeData: DepartmentTreeOption[]; expandableKeys: string[] } {
  const { showRoot = false, rootName = Fa.Constant.TREE_SUPER_ROOT_LABEL, disabledIds } = options;
  const disabledSet = new Set(disabledIds ?? []);
  const expandableKeys: string[] = [];

  const transform = (
    items: Fa.TreeNode<Admin.Department, string>[],
    parentPath: string[],
  ): DepartmentTreeOption[] =>
    items.map((item) => {
      const currentPath = [...parentPath, item.name];
      const children = item.children?.length ? transform(item.children, currentPath) : undefined;
      if (children?.length) {
        expandableKeys.push(item.id);
      }
      return {
        key: item.id,
        value: item.id,
        title: item.name,
        searchText: currentPath.join(' / '),
        disabled: disabledSet.has(item.id) ? true : undefined,
        sourceData: item.sourceData,
        children,
      };
    });

  let treeData = transform(nodes, []);
  if (showRoot) {
    const rootId = String(Fa.ROOT_DEFAULT.id);
    if (treeData.length) {
      expandableKeys.unshift(rootId);
    }
    treeData = [
      {
        key: rootId,
        value: rootId,
        title: rootName,
        searchText: rootName,
        disabled: disabledSet.has(rootId) ? true : undefined,
        children: treeData,
      },
    ];
  }

  return { treeData, expandableKeys };
}

/**
 * 按部门 ID 递归查找从根节点到目标节点的部门实体路径。
 */
export function findDepartmentPath(
  nodes: DepartmentTreeOption[] = [],
  targetValue?: string,
): Admin.Department[] {
  if (isNil(targetValue) || targetValue === '') return [];
  for (const node of nodes) {
    if (node.value === targetValue) {
      return node.sourceData ? [node.sourceData] : [];
    }
    if (node.children?.length) {
      const childPath = findDepartmentPath(node.children, targetValue);
      if (childPath.length > 0) {
        return node.sourceData ? [node.sourceData, ...childPath] : childPath;
      }
    }
  }
  return [];
}

/**
 * 大小写不敏感匹配部门名称或其完整层级路径。
 */
export function matchDepartmentTreeNode(
  inputValue: string,
  treeNode: { title?: unknown; searchText?: unknown },
): boolean {
  const keyword = inputValue.trim().toLowerCase();
  if (!keyword) return true;
  const title = typeof treeNode.title === 'string' ? treeNode.title.toLowerCase() : '';
  const searchText = typeof treeNode.searchText === 'string' ? treeNode.searchText.toLowerCase() : '';
  return title.includes(keyword) || searchText.includes(keyword);
}

/**
 * 支持搜索过滤的 Ant Design 部门 TreeSelect 组件
 */
export default function DepartmentTreeSelect({
  value,
  onChange,
  onChangeWithItem,
  showRoot = false,
  rootName = Fa.Constant.TREE_SUPER_ROOT_LABEL,
  disabledIds,
  extraEffectArgs = [],
  onSearch,
  treeExpandedKeys,
  onTreeExpand,
  ...props
}: DepartmentTreeSelectProps) {
  const [treeData, setTreeData] = useState<DepartmentTreeOption[]>([]);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [searchValue, setSearchValue] = useState('');

  const fetchTree = useCallback(() => {
    departmentApi.allTree({}).then((res) => {
      const { treeData: nextData, expandableKeys } = toDepartmentTreeData(res.data ?? [], {
        showRoot,
        rootName,
        disabledIds,
      });
      setTreeData(nextData);
      setExpandedKeys(expandableKeys);
    });
  }, [showRoot, rootName, disabledIds]);

  useEffect(() => {
    fetchTree();
  }, [fetchTree, ...extraEffectArgs]);

  useBus([Fa.Constant.TREE_REFRESH_BUS_KEY], () => fetchTree(), [fetchTree]);

  const handleChange: TreeSelectProps<any, DepartmentTreeOption>['onChange'] = (
    nextValue,
    labelList,
    extra,
  ) => {
    onChange?.(nextValue, labelList, extra);

    if (onChangeWithItem) {
      const targetId = Array.isArray(nextValue) ? nextValue[nextValue.length - 1] : nextValue;
      const path = targetId !== undefined && targetId !== null ? findDepartmentPath(treeData, String(targetId)) : [];
      const item = path[path.length - 1];
      onChangeWithItem(nextValue, item, path);
    }
  };

  return (
    <TreeSelect
      style={{ width: '100%' }}
      value={value}
      treeData={treeData}
      placeholder="请选择部门"
      allowClear
      showSearch={{
        searchValue,
        onSearch: (val) => {
          setSearchValue(val);
          onSearch?.(val);
        },
        filterTreeNode: (input, node) => matchDepartmentTreeNode(input, node as DepartmentTreeOption),
      }}
      treeLine={{ showLeafIcon: false }}
      treeExpandedKeys={treeExpandedKeys ?? (searchValue.trim() ? undefined : expandedKeys)}
      onTreeExpand={(keys) => {
        setExpandedKeys(keys);
        onTreeExpand?.(keys);
      }}
      styles={{ popup: { root: { maxHeight: 400, overflow: 'auto' } } }}
      onChange={handleChange}
      {...props}
    />
  );
}

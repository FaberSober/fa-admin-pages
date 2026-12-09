import { DeleteOutlined, FolderAddOutlined, FolderOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Popconfirm, Tooltip, Tree, message } from 'antd';
import { useEffect, useMemo, useRef, useState, type Key, type ReactNode } from 'react';
import { folderDropChanges, type FolderTreeNode } from './folderTreeDrop';
import type { TreeDataController } from './useTreeData';
import './FolderTree.scss';

export interface FolderTreePinnedItem {
  /** 选中值，与 value 对应 */
  value: number | undefined;
  label: string;
  icon?: ReactNode;
}

export interface FolderTreeEntry<T> extends FolderTreeNode {
  sourceData: T;
  children?: FolderTreeEntry<T>[];
}

type FolderTreeApi<T> = Pick<TreeDataController<T>['api'], 'remove'> & Partial<Pick<TreeDataController<T>['api'], 'changePos'>>;

export interface FolderTreeProps<T> {
  title?: ReactNode;
  tree: { nodes: FolderTreeEntry<T>[]; api: FolderTreeApi<T>; reload: () => Promise<void> };
  /** 当前选中的节点 id；与 pinned 项的 value 比较 */
  value?: number;
  onChange: (value: number | undefined) => void;
  /** 置顶的固定入口，例如“全部”“未分类” */
  pinned?: FolderTreePinnedItem[];
  /** 节点右侧计数 */
  countOf?: (node: T) => number | undefined;
  renderNodeMeta?: (node: T) => ReactNode;
  onCreate?: (parentId: number) => void;
  onEdit?: (node: T) => void;
  /** 删除成功后回调 */
  onRemoved?: (id: number) => void | Promise<void>;
  onMoved?: () => void | Promise<void>;
  /** 是否允许拖拽排序/移动，API 提供 changePos 时默认允许 */
  draggable?: boolean;
}

function collectKeys(nodes: FolderTreeNode[]): Key[] {
  return nodes.flatMap((node) => [String(node.id), ...collectKeys(node.children || [])]);
}

/** 通用目录树：固定入口 + 目录树 + 悬停操作 + 拖拽排序。 */
export default function FolderTree<T>({
  title,
  tree,
  value,
  onChange,
  pinned = [],
  countOf,
  renderNodeMeta,
  onCreate,
  onEdit,
  onRemoved,
  onMoved,
  draggable = true,
}: FolderTreeProps<T>) {
  const { nodes, api, reload } = tree;
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([]);
  const [moving, setMoving] = useState(false);
  const expandedInit = useRef(false);

  // 数据首次到达时默认展开全部
  useEffect(() => {
    if (expandedInit.current || nodes.length === 0) return;
    expandedInit.current = true;
    setExpandedKeys(collectKeys(nodes));
  }, [nodes]);

  const isPinnedValue = pinned.some((item) => item.value === value);

  const treeData = useMemo(() => {
    const build = (items: FolderTreeEntry<T>[]): any[] =>
      items.map((node) => ({
        key: String(node.id),
        children: build(node.children || []),
        title: (
          <div className="fa-folder-tree-node">
            <span className="fa-folder-tree-title" title={node.name}>
              <FolderOutlined className="fa-folder-tree-icon" />
              <span className="fa-folder-tree-name">{node.name}</span>
              {renderNodeMeta?.(node.sourceData)}
            </span>
            <span
              role="toolbar"
              className="fa-folder-tree-actions"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {onCreate && (
                <Tooltip title="新建子目录">
                  <Button type="text" size="small" icon={<FolderAddOutlined />} onClick={() => onCreate(node.id)} />
                </Tooltip>
              )}
              {onEdit && (
                <Tooltip title="编辑目录">
                  <Button type="text" size="small" icon={<SettingOutlined />} onClick={() => onEdit(node.sourceData)} />
                </Tooltip>
              )}
                <Popconfirm title={`确认删除目录「${node.name}」？`} onConfirm={() => handleRemove(node.id)}>
                <Button type="text" size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </span>
            {countOf && <span className="fa-folder-tree-count">{countOf(node.sourceData) ?? 0}</span>}
          </div>
        ),
      }));
    return build(nodes);
  }, [nodes, countOf, renderNodeMeta, onCreate, onEdit, onRemoved, api, reload]);

  async function handleRemove(id: number) {
    await api.remove(id);
    message.success('目录已删除');
    await reload();
    await onRemoved?.(id);
  }

  async function handleDrop(info: any) {
    if (!draggable || moving || !api.changePos) return;
    const parts = String(info.node.pos).split('-');
    const position = info.dropPosition - Number(parts[parts.length - 1]);
    const changes = folderDropChanges(
      nodes,
      Number(info.dragNode.key),
      Number(info.node.key),
      info.dropToGap,
      position,
      info.node.expanded,
    );
    if (!changes.length) return;
    setMoving(true);
    try {
      await api.changePos(changes);
      if (!info.dropToGap) setExpandedKeys((keys) => [...new Set([...keys, info.node.key])]);
      await reload();
      await onMoved?.();
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className="fa-folder-tree">
      {(title || onCreate) && (
        <div className="fa-folder-tree-header">
          <span>{title}</span>
          {onCreate && (
            <Button type="text" size="small" icon={<FolderAddOutlined />} onClick={() => onCreate(0)}>
              新建
            </Button>
          )}
        </div>
      )}
      <div className="fa-folder-tree-body">
        {pinned.map((item) => (
          <button
            key={String(item.value)}
            type="button"
            className={`fa-folder-tree-pinned${value === item.value ? ' is-active' : ''}`}
            onClick={() => onChange(item.value)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
        {nodes.length > 0 && (
          <Tree
            blockNode
            expandedKeys={expandedKeys}
            onExpand={setExpandedKeys}
            selectedKeys={!isPinnedValue && value !== undefined ? [String(value)] : []}
            onSelect={(keys) => keys.length > 0 && onChange(Number(keys[0]))}
            draggable={draggable && api.changePos ? { icon: false, nodeDraggable: () => !moving } : false}
            allowDrop={() => !moving}
            onDrop={handleDrop}
            treeData={treeData}
            style={{ background: 'transparent', marginTop: 4 }}
          />
        )}
      </div>
    </div>
  );
}

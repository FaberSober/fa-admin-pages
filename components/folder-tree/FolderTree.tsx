import { DeleteOutlined, FolderAddOutlined, FolderOutlined, MinusSquareOutlined, PlusSquareOutlined, ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Popconfirm, Space, Spin, Tooltip, Tree, message, theme, type TreeDataNode, type TreeProps } from 'antd';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Key, type ReactNode } from 'react';
import { folderDropChanges, type FolderTreeNode, type FolderTreePosChange } from './folderTreeDrop';
import type { TreeDataController } from './useTreeData';
import './FolderTree.scss';

export interface FolderTreePinnedItem<Id extends string | number = number> {
  /** 选中值，与 value 对应 */
  value: Id | undefined;
  label: string;
  icon?: ReactNode;
}

export interface FolderTreeEntry<T, Id extends string | number = number> extends FolderTreeNode<Id> {
  sourceData: T;
  children?: FolderTreeEntry<T, Id>[];
}

type FolderTreeApi<T, Id extends string | number> = Pick<TreeDataController<T, Id>['api'], 'remove'> & {
  changePos?: (changes: FolderTreePosChange[]) => Promise<unknown>;
};

export interface FolderTreeProps<T, Id extends string | number = number> {
  title?: ReactNode;
  tree: { nodes: FolderTreeEntry<T, Id>[]; api: FolderTreeApi<T, Id>; reload: () => Promise<void>; loading?: boolean };
  /** 当前选中的节点 id；与 pinned 项的 value 比较 */
  value?: Id;
  onChange: (value: Id | undefined) => void;
  /** 置顶的固定入口，例如“全部”“未分类” */
  pinned?: FolderTreePinnedItem<Id>[];
  itemLabel?: string;
  removeConfirmation?: ReactNode;
  showTreeControls?: boolean;
  /** 标题栏下方的筛选区。 */
  filterBar?: ReactNode;
  /** 受控展开状态，未提供时首次加载默认全部展开。 */
  expandedKeys?: Key[];
  onExpand?: (keys: Key[]) => void;
  /** 节点右侧计数 */
  countOf?: (node: T) => number | undefined;
  renderNodeMeta?: (node: T) => ReactNode;
  renderNodeActions?: (node: T) => ReactNode;
  onCreate?: (parentId: Id | 0) => void;
  onEdit?: (node: T) => void;
  /** 删除成功后回调 */
  onRemoved?: (id: Id) => void | Promise<void>;
  onMoved?: () => void | Promise<void>;
  /** 是否允许拖拽排序/移动，API 提供 changePos 时默认允许 */
  draggable?: boolean;
  readOnly?: boolean;
}

function collectBranchKeys(nodes: FolderTreeNode<string | number>[]): Key[] {
  return nodes.flatMap((node) => (node.children?.length ? [node.id, ...collectBranchKeys(node.children)] : []));
}

/** 通用目录树：固定入口 + 目录树 + 悬停操作 + 拖拽排序。 */
export default function FolderTree<T, Id extends string | number = number>({
  title,
  tree,
  value,
  onChange,
  pinned = [],
  itemLabel = '目录',
  removeConfirmation,
  showTreeControls = false,
  filterBar,
  expandedKeys: controlledKeys,
  onExpand,
  countOf,
  renderNodeMeta,
  renderNodeActions,
  onCreate,
  onEdit,
  onRemoved,
  onMoved,
  draggable = true,
  readOnly = false,
}: FolderTreeProps<T, Id>) {
  const { nodes, api, reload, loading } = tree;
  const { token } = theme.useToken();
  const [internalKeys, setInternalKeys] = useState<Key[]>([]);
  const expandedKeys = controlledKeys ?? internalKeys;
  function changeExpanded(keys: Key[]) {
    if (controlledKeys === undefined) setInternalKeys(keys);
    onExpand?.(keys);
  }
  const [moving, setMoving] = useState(false);
  const expandedInit = useRef(false);
  const branchKeys = useMemo(() => collectBranchKeys(nodes), [nodes]);
  const expandedSet = new Set(expandedKeys);
  const allExpanded = branchKeys.length > 0 && branchKeys.every((key) => expandedSet.has(key));
  const toggleLabel = allExpanded ? '全部折叠' : '全部展开';

  // 数据首次到达时默认展开全部
  useEffect(() => {
    if (expandedInit.current || nodes.length === 0) return;
    expandedInit.current = true;
    setInternalKeys(branchKeys);
  }, [nodes, branchKeys]);

  const isPinnedValue = pinned.some((item) => item.value === value);
  const hasBranches = branchKeys.length > 0;

  type DataNode = Omit<TreeDataNode, 'key' | 'children'> & { key: Id; children: DataNode[] };
  const treeData = useMemo(() => {
    const build = (items: FolderTreeEntry<T, Id>[]): DataNode[] =>
      items.map((node) => ({
        key: node.id,
        children: build(node.children || []),
        title: (
          <div className="fa-folder-tree-node">
            <span className="fa-folder-tree-title">
              <FolderOutlined className="fa-folder-tree-icon" />
              <span className="fa-folder-tree-name" title={node.name}>{node.name}</span>
              {renderNodeMeta?.(node.sourceData)}
            </span>
            {!readOnly && <span
              role="toolbar"
              aria-label={`${node.name}的操作`}
              className="fa-folder-tree-actions"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {onCreate && (
                <Tooltip title={`新建子${itemLabel}`}>
                  <Button type="text" size="small" aria-label={`新建子${itemLabel}`} icon={<FolderAddOutlined />} onClick={() => onCreate(node.id)} />
                </Tooltip>
              )}
              {onEdit && (
                <Tooltip title={`编辑${itemLabel}`}>
                  <Button type="text" size="small" aria-label={`编辑${itemLabel}`} icon={<SettingOutlined />} onClick={() => onEdit(node.sourceData)} />
                </Tooltip>
              )}
              {renderNodeActions?.(node.sourceData)}
              <Popconfirm
                title={removeConfirmation ?? `确认删除${itemLabel}「${node.name}」？`}
                openClassName="fa-folder-tree-confirm-open"
                onConfirm={() => handleRemove(node.id)}
              >
                <Button type="text" size="small" danger aria-label={`删除${itemLabel}`} icon={<DeleteOutlined />} />
              </Popconfirm>
            </span>}
            {countOf && <span className="fa-folder-tree-count">{countOf(node.sourceData) ?? 0}</span>}
          </div>
        ),
      }));
    return build(nodes);
  }, [nodes, countOf, renderNodeMeta, onCreate, onEdit, onRemoved, api, reload, itemLabel, removeConfirmation, renderNodeActions, readOnly]);

  async function handleRemove(id: Id) {
    await api.remove(id);
    message.success(`${itemLabel}已删除`);
    await reload();
    await onRemoved?.(id);
  }

  const handleDrop: NonNullable<TreeProps<DataNode>['onDrop']> = async (info) => {
    if (readOnly || !draggable || moving || !api.changePos) return;
    const parts = String(info.node.pos).split('-');
    const position = info.dropPosition - Number(parts[parts.length - 1]);
    const changes = folderDropChanges(
      nodes,
      info.dragNode.key,
      info.node.key,
      info.dropToGap,
      position,
      info.node.expanded,
    );
    if (!changes.length) return;
    setMoving(true);
    try {
      await api.changePos(changes);
      if (!info.dropToGap) changeExpanded([...new Set([...expandedKeys, info.node.key])]);
      await reload();
      await onMoved?.();
    } finally {
      setMoving(false);
    }
  };

  return (
    <div className="fa-folder-tree">
      {(title || (!readOnly && onCreate) || showTreeControls) && (
        <div className="fa-folder-tree-header">
          <span>{title}</span>
          <Space size={2}>
            {showTreeControls && (
              <>
                <Tooltip title="刷新">
                  <Button type="text" size="small" aria-label="刷新" icon={<ReloadOutlined />} loading={loading} onClick={reload} />
                </Tooltip>
                <Tooltip title={toggleLabel}>
                  <Button
                    type="text"
                    size="small"
                    aria-label={toggleLabel}
                    disabled={!hasBranches}
                    icon={allExpanded ? <MinusSquareOutlined /> : <PlusSquareOutlined />}
                    onClick={() => changeExpanded(allExpanded ? [] : branchKeys)}
                  />
                </Tooltip>
              </>
            )}
            {!readOnly && onCreate && (
              <Button type="text" size="small" icon={<FolderAddOutlined />} onClick={() => onCreate(0)}>
                新建
              </Button>
            )}
          </Space>
        </div>
      )}
      {filterBar}
      <div className={hasBranches ? 'fa-folder-tree-body' : 'fa-folder-tree-body is-flat'}>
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
        <Spin spinning={Boolean(loading)}>
          {nodes.length > 0 && (
            <Tree<DataNode>
              blockNode
              expandedKeys={expandedKeys}
              onExpand={changeExpanded}
              selectedKeys={!isPinnedValue && value !== undefined ? [value] : []}
              onSelect={(_, { node, selected }) => selected && onChange(node.key)}
              draggable={!readOnly && draggable && api.changePos ? { icon: false, nodeDraggable: () => !moving } : false}
              allowDrop={() => !moving}
              onDrop={handleDrop}
              treeData={treeData}
              className="fa-folder-tree-items"
              style={{
                background: 'transparent',
                marginTop: 4,
                '--fa-folder-tree-action-base': token.colorBgContainer,
                '--fa-folder-tree-action-hover': token.controlItemBgHover,
                '--fa-folder-tree-action-selected': token.controlItemBgActive,
              } as CSSProperties}
            />
          )}
        </Spin>
      </div>
    </div>
  );
}

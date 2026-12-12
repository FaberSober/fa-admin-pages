import { CloseOutlined, HolderOutlined, SearchOutlined } from '@ant-design/icons';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DragModal } from '@fa/ui';
import { App, Button, Empty, Input, Tree } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useState } from 'react';
import type { Fa, Rbac } from '@/types';

type MenuNode = Fa.TreeNode<Rbac.RbacMenu>;
export const maxPinned = 16;

interface EditorProps {
  tree: MenuNode[];
  pages: Map<string, Rbac.RbacMenu>;
  initial: string[];
  saving: boolean;
  onSave: (ids: string[]) => void;
  onCancel: () => void;
  getDefaults: () => Promise<string[]>;
}

function PinnedMenu({ menu, remove }: { menu: Rbac.RbacMenu; remove: () => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({ id: menu.id });
  return (
    <div ref={setNodeRef} className="quick-access-row" style={{ transform: CSS.Transform.toString(transform), transition }}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={'排序' + menu.name}>
        <HolderOutlined />
      </button>
      {menu.name}
      <Button size="small" type="text" icon={<CloseOutlined />} aria-label={'移除' + menu.name} onClick={remove} />
    </div>
  );
}

export default function QuickAccessEditor({ tree, pages, initial, saving, onSave, onCancel, getDefaults }: EditorProps) {
  const { message } = App.useApp();
  const [ids, setIds] = useState(initial);
  const [query, setQuery] = useState('');
  const [restoring, setRestoring] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const keyword = query.trim().toLowerCase();

  function buildTree(nodes: MenuNode[]): DataNode[] {
    const result: DataNode[] = [];
    for (const { sourceData: menu, children } of nodes) {
      const nested = buildTree(children ?? []);
      const page = pages.has(menu.id);
      if (!nested.length && !(page && menu.name.toLowerCase().includes(keyword))) continue;
      result.push({ key: menu.id, title: menu.name, children: nested, checkable: page,
        disableCheckbox: ids.length >= maxPinned && !ids.includes(menu.id) });
    }
    return result;
  }

  async function restore() {
    setRestoring(true);
    try {
      setIds(await getDefaults());
    } catch {
      message.error('默认入口加载失败，请重试');
    } finally {
      setRestoring(false);
    }
  }

  const nodes = buildTree(tree);
  const remove = (id: string) => setIds(ids.filter((key) => key !== id));
  return (
    <DragModal open title="管理常用模块" width={740} onCancel={onCancel} closable={!saving} mask={{ closable: false }} keyboard={!saving}
      footer={[
        <Button key="restore" style={{ float: 'left' }} loading={restoring} disabled={saving} onClick={restore}>恢复默认</Button>,
        <Button key="cancel" disabled={saving} onClick={onCancel}>取消</Button>,
        <Button key="save" type="primary" loading={saving} disabled={restoring} onClick={() => onSave(ids)}>保存</Button>,
      ]}>
      <div className="quick-access-editor" ref={(node) => { if (node) node.inert = saving || restoring; }}>
        <section>
          <strong>可选菜单</strong>
          <Input allowClear prefix={<SearchOutlined />} placeholder="搜索菜单名称" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div>
            {nodes.length ? (
              <Tree key={keyword} checkable checkStrictly selectable={false} defaultExpandAll={!!keyword}
                treeData={nodes} checkedKeys={ids} onCheck={(_, { node, checked }) => {
                  const id = String(node.key);
                  if (!checked) remove(id);
                  else if (ids.length < maxPinned && pages.has(id)) setIds([...ids, id]);
                }} />
            ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的菜单" />}
          </div>
        </section>
        <section>
          <strong>已固定（{ids.length} / {maxPinned}）</strong>
          <div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
              if (over && active.id !== over.id) setIds(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
            }}>
              <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                {ids.map((id) => {
                  const menu = pages.get(id);
                  return menu && <PinnedMenu key={id} menu={menu} remove={() => remove(id)} />;
                })}
              </SortableContext>
            </DndContext>
            {!ids.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请勾选常用菜单" />}
          </div>
        </section>
      </div>
    </DragModal>
  );
}

import { CloseOutlined, DownOutlined, HolderOutlined, SearchOutlined } from '@ant-design/icons';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DragModal } from '@fa/ui';
import { App, Button, Dropdown, Empty, Input, Popover, Tree } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useState } from 'react';
import type { Fa, Rbac } from '@/types';
import QuickAccessIcon from './QuickAccessIcon';
import { type IconColor, iconColorValue, iconPalette, type QuickAccessPreferences } from './quickAccessPreferences';

type MenuNode = Fa.TreeNode<Rbac.RbacMenu>;
export const maxPinned = 16;

const iconColorPresets: { key: string; label: string; colors: IconColor[] }[] = [
  { key: 'default', label: '主题默认色', colors: [] },
  { key: 'coast', label: '海岸晨光', colors: ['blue', 'sky', 'cyan', 'teal', 'sage', 'gold'] },
  { key: 'forest', label: '林间薄雾', colors: ['teal', 'green', 'sage', 'olive', 'slate'] },
  { key: 'iris', label: '蓝紫鸢尾', colors: ['sky', 'blue', 'indigo', 'violet', 'plum'] },
  { key: 'sunset', label: '落日晚霞', colors: ['gold', 'amber', 'coral', 'rose', 'plum', 'violet'] },
  { key: 'clay', label: '秋日枫林', colors: ['coral', 'amber', 'gold', 'olive', 'sage'] },
  { key: 'mist', label: '雾蓝青灰', colors: ['slate', 'sky', 'teal', 'sage'] },
  { key: 'garden', label: '春日花园', colors: ['violet', 'rose', 'coral', 'gold', 'green', 'cyan', 'sky', 'indigo'] },
];

interface EditorProps {
  tree: MenuNode[];
  pages: Map<string, Rbac.RbacMenu>;
  initial: QuickAccessPreferences;
  saving: boolean;
  onSave: (preferences: QuickAccessPreferences) => void;
  onCancel: () => void;
  getDefaults: () => Promise<string[]>;
}

function PinnedMenu({ menu, color, onColorChange, remove }: {
  menu: Rbac.RbacMenu;
  color?: IconColor;
  onColorChange: (color?: IconColor) => void;
  remove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({ id: menu.id });
  const [colorOpen, setColorOpen] = useState(false);

  function selectColor(next?: IconColor) {
    onColorChange(next);
    setColorOpen(false);
  }

  return (
    <div ref={setNodeRef} className="quick-access-row" style={{ transform: CSS.Transform.toString(transform), transition }}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={'排序' + menu.name}>
        <HolderOutlined />
      </button>
      {menu.name}
      <Popover open={colorOpen} onOpenChange={setColorOpen} trigger="click" placement="left"
        content={<div className="quick-access-palette">
          {(Object.keys(iconPalette) as IconColor[]).map((key) => (
            <Button key={key} size="small" aria-pressed={key === color} onClick={() => selectColor(key)}
              icon={<span className="quick-access-swatch" style={{ backgroundColor: iconColorValue(key) }} />}>
              {iconPalette[key]}
            </Button>
          ))}
          <Button size="small" aria-pressed={!color} onClick={() => selectColor()}>默认颜色</Button>
        </div>}>
        <Button className="quick-access-color" size="small" type="text"
          aria-label={`设置${menu.name}图标颜色，当前${color ? iconPalette[color] : '默认颜色'}`}
          aria-expanded={colorOpen} icon={<QuickAccessIcon menu={menu} color={color} size={16} />} />
      </Popover>
      <Button size="small" type="text" icon={<CloseOutlined />} aria-label={'移除' + menu.name} onClick={remove} />
    </div>
  );
}

export default function QuickAccessEditor({ tree, pages, initial, saving, onSave, onCancel, getDefaults }: EditorProps) {
  const { message } = App.useApp();
  const [ids, setIds] = useState(initial.ids);
  const [iconColors, setIconColors] = useState(initial.iconColors);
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
      setIconColors({});
    } catch {
      message.error('默认入口加载失败，请重试');
    } finally {
      setRestoring(false);
    }
  }

  const nodes = buildTree(tree);
  function setIconColor(id: string, color?: IconColor) {
    setIconColors((current) => {
      const next = { ...current, [id]: color };
      if (!color) delete next[id];
      return next;
    });
  }

  function remove(id: string) {
    setIds((current) => current.filter((key) => key !== id));
    setIconColor(id);
  }
  return (
    <DragModal open title="管理常用模块" width={740} onCancel={onCancel} closable={!saving} mask={{ closable: false }} keyboard={!saving}
      footer={[
        <Button key="restore" style={{ float: 'left' }} loading={restoring} disabled={saving} onClick={restore}>恢复默认</Button>,
        <Button key="cancel" disabled={saving} onClick={onCancel}>取消</Button>,
        <Button key="save" type="primary" loading={saving} disabled={restoring} onClick={() => onSave({ ids, iconColors })}>保存</Button>,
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
          <header className="quick-access-pinned-heading">
            <strong>已固定（{ids.length} / {maxPinned}）</strong>
            <Dropdown trigger={['click']} disabled={!ids.length || saving || restoring} menu={{
              items: iconColorPresets.map(({ key, label, colors }) => ({
                key,
                label: (
                  <span className="quick-access-preset">
                    <span>{label}</span>
                    {colors.map((color) => (
                      <span key={color} className="quick-access-swatch" style={{ backgroundColor: iconColorValue(color) }} />
                    ))}
                  </span>
                ),
              })),
              onClick: ({ key }) => {
                const preset = iconColorPresets.find((option) => option.key === key);
                if (!preset) return;
                const { colors } = preset;
                setIconColors(colors.length ? Object.fromEntries(ids.map((id, index) => [id, colors[index % colors.length]])) : {});
              },
            }}>
              <Button size="small" icon={<DownOutlined />} iconPlacement="end">配色方案</Button>
            </Dropdown>
          </header>
          <div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
              if (over && active.id !== over.id) setIds(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
            }}>
              <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                {ids.map((id) => {
                  const menu = pages.get(id);
                  return menu && <PinnedMenu key={id} menu={menu} color={iconColors[id]}
                    onColorChange={(color) => setIconColor(id, color)} remove={() => remove(id)} />;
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

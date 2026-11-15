import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, MinusCircleOutlined, PlusCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { DragModal, FaHref } from '@fa/ui';
import { Button, Form, Input, Popconfirm, Space, Tooltip, Tree, TreeSelect } from 'antd';
import { useEffect, useState, type Key } from 'react';
import { type CategoryNode, type Category, categoryApi } from './categoryApi';
import { categoryOptions } from './categoryOptions';
import { categoryDropChanges } from './categoryDrag';

/** 通用业务分类树；调用方按模块加载节点并处理“全部 / 未分类”的筛选。 */
export default function CategoryTree({
  module,
  selected,
  onSelect,
  nodes,
  reload,
}: {
  module: string;
  selected: string;
  onSelect: (key: string) => void;
  nodes: CategoryNode[];
  reload: () => void;
}) {
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category>();
  const [saving, setSaving] = useState(false);
  const [moving, setMoving] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([]);
  const [current, setCurrent] = useState<Category>();
  useEffect(() => {
    const find = (items: CategoryNode[]): Category | undefined => {
      for (const node of items) {
        if (String(node.id) === selected) return node.sourceData;
        const child = find(node.children || []);
        if (child) return child;
      }
      return undefined;
    };
    setCurrent(find(nodes));
  }, [nodes, selected]);
  function show(record?: Category) {
    setEditing(record);
    form.resetFields();
    form.setFieldsValue(record ? { name: record.name, parentId: record.parentId || 0 } : { parentId: current?.id || 0 });
    setOpen(true);
  }
  async function submit() {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editing) await categoryApi.update(editing.id, { ...editing, ...values });
      else await categoryApi.save({ ...values, module });
      setOpen(false);
      reload();
    } finally {
      setSaving(false);
    }
  }
  const treeNodes = (items: CategoryNode[]): any[] =>
    items.map((node) => ({ key: String(node.id), title: node.name, children: treeNodes(node.children || []) }));
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 12, display: 'flex', alignItems: 'center' }}>
        <div style={{ flex: 1 }}><FaHref onClick={() => show()} text="新增分类" /></div>
        <Space size={4}>
          <Tooltip title="刷新"><Button type="text" size="small" aria-label="刷新分类" icon={<ReloadOutlined />} onClick={reload} /></Tooltip>
          <Tooltip title="折叠"><Button type="text" size="small" aria-label="折叠分类" icon={<MinusCircleOutlined />} onClick={() => setExpandedKeys([])} /></Tooltip>
          <Tooltip title="展开"><Button type="text" size="small" aria-label="展开分类" icon={<PlusCircleOutlined />} onClick={() => {
            const keys = (items: CategoryNode[]): Key[] => items.flatMap(item => [String(item.id), ...keys(item.children || [])]);
            setExpandedKeys(keys(nodes));
          }} /></Tooltip>
        </Space>
      </div>
      {current && <Space size={4} style={{ padding: '0 12px 8px' }}>
        <Tooltip title="编辑分类"><Button type="text" size="small" aria-label="编辑分类" icon={<EditOutlined />} onClick={() => show(current)} /></Tooltip>
        <Popconfirm title="删除分类及其子分类？" onConfirm={async () => { await categoryApi.remove(current.id); onSelect('all'); reload(); }}>
          <Button type="text" size="small" danger aria-label="删除分类" icon={<DeleteOutlined />} />
        </Popconfirm>
        <Tooltip title="上移"><Button type="text" size="small" aria-label="分类上移" icon={<ArrowUpOutlined />} onClick={async () => { await categoryApi.moveUp(current.id); reload(); }} /></Tooltip>
        <Tooltip title="下移"><Button type="text" size="small" aria-label="分类下移" icon={<ArrowDownOutlined />} onClick={async () => { await categoryApi.moveDown(current.id); reload(); }} /></Tooltip>
      </Space>}
      <div className="fa-base-tree-div" style={{ flex: 1, overflowY: 'auto' }}>
        <Tree blockNode showLine={{ showLeafIcon: false }} expandedKeys={expandedKeys} onExpand={setExpandedKeys}
          draggable={{ icon: false, nodeDraggable: (node) => !moving && node.key !== 'all' && node.key !== 'unclassified' }}
          allowDrop={({ dropNode }) => !moving && dropNode.key !== 'all' && dropNode.key !== 'unclassified'}
          onDrop={async (info) => {
            const parts = info.node.pos.split('-');
            const position = info.dropPosition - Number(parts[parts.length - 1]);
            const changes = categoryDropChanges(nodes, Number(info.dragNode.key), Number(info.node.key), info.dropToGap, position, info.node.expanded);
            if (!changes.length) return;
            setMoving(true);
            try {
              await categoryApi.changePos(changes);
              if (!info.dropToGap) setExpandedKeys(keys => [...new Set([...keys, info.node.key])]);
            } finally { setMoving(false); reload(); }
          }}
          selectedKeys={[selected]} onSelect={(keys) => { if (keys.length) onSelect(String(keys[0])); }}
          treeData={[{ key: 'all', title: '全部' }, { key: 'unclassified', title: '未分类' }, ...treeNodes(nodes)]} />
      </div>
      <DragModal title={editing ? '编辑分类' : '新增分类'} open={open} onCancel={() => setOpen(false)} onOk={submit} confirmLoading={saving}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={64} />
          </Form.Item>
          <Form.Item name="parentId" label="上级分类">
            <TreeSelect treeData={[{ title: '无（顶级分类）', value: 0, key: 0 }, ...categoryOptions(nodes, editing?.id)]} treeDefaultExpandAll />
          </Form.Item>
        </Form>
      </DragModal>
    </div>
  );
}

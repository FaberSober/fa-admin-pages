import { AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, FolderOutlined } from '@ant-design/icons';
import { DragModal } from '@fa/ui';
import { Button, Form, Input, Space, Tooltip, TreeSelect } from 'antd';
import { useState } from 'react';
import { FolderTree } from '../folder-tree';
import { categoryApi, type Category, type CategoryNode } from './categoryApi';
import { categoryOptions } from './categoryOptions';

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
  reload: () => Promise<void>;
}) {
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category>();
  const [saving, setSaving] = useState(false);
  const value = selected === 'all' ? undefined : selected === 'unclassified' ? 0 : Number(selected);

  function show(parentId: number, record?: Category) {
    setEditing(record);
    form.resetFields();
    form.setFieldsValue({ name: record?.name, parentId });
    setOpen(true);
  }

  async function submit() {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editing) await categoryApi.update(editing.id, { ...editing, ...values });
      else await categoryApi.save({ ...values, module });
      setOpen(false);
      await reload();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <FolderTree
        title={
          <Space size={6}>
            <FolderOutlined style={{ color: 'var(--primary-color, #1677ff)' }} />
            分类目录
          </Space>
        }
        tree={{ nodes, api: categoryApi, reload }}
        value={value}
        onChange={(id) => onSelect(id === undefined ? 'all' : id === 0 ? 'unclassified' : String(id))}
        pinned={[
          { value: undefined, label: '全部任务', icon: <AppstoreOutlined /> },
          { value: 0, label: '未分类', icon: <FolderOutlined /> },
        ]}
        itemLabel="分类"
        showTreeControls
        onCreate={(parentId) => show(parentId || value || 0)}
        onEdit={(record) => show(record.parentId || 0, record)}
        removeConfirmation="删除分类及其子分类？"
        onRemoved={() => onSelect('all')}
        renderNodeActions={(record) => (
          <>
            <Tooltip title="上移">
              <Button
                type="text"
                size="small"
                aria-label="分类上移"
                icon={<ArrowUpOutlined />}
                onClick={() => categoryApi.moveUp(record.id).then(reload)}
              />
            </Tooltip>
            <Tooltip title="下移">
              <Button
                type="text"
                size="small"
                aria-label="分类下移"
                icon={<ArrowDownOutlined />}
                onClick={() => categoryApi.moveDown(record.id).then(reload)}
              />
            </Tooltip>
          </>
        )}
      />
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
    </>
  );
}

import { AppstoreOutlined, BookOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { Fa, FaEnums, FaFlexRestLayout, useApiLoading } from '@fa/ui';
import { FolderTree, useTreeData } from '@features/fa-admin-pages/components';
import { dictApi } from '@features/fa-admin-pages/services';
import type { Admin } from "@features/fa-admin-pages/types";
import { Button, Input, Space, Spin, Splitter, Tag, Tooltip, Typography } from 'antd';
import { useEffect, useState } from 'react';
import useBus, { dispatch } from 'use-bus';
import DictDataList from "./cube/DictDataList";
import DictDataOptions from "./cube/DictDataOptions";
import DictDataTree from "./cube/DictDataTree";
import DictOptionsEdit from './cube/DictOptionsEdit';
import './index.scss';
import DictModal from './modal/DictModal';


/**
 * 字典管理
 * @author xu.pengfei
 * @date 2020/12/25
 */
export default function DictManage() {
  const dictTree = useTreeData(dictApi);
  const [dictId, setDictId] = useState<number>();
  const [viewRecord, setViewRecord] = useState<Admin.Dict>();
  const [editor, setEditor] = useState<{ parentId: number } | { record: Admin.Dict }>();
  const editingRecord = editor && 'record' in editor ? editor.record : undefined;

  useBus([Fa.Constant.TREE_REFRESH_BUS_KEY], dictTree.reload, [dictTree.reload]);

  useEffect(() => {
    if (dictId === undefined) return;
    let active = true;
    dictApi
      .getById(dictId)
      .then(({ data }) => {
        if (!active) return;
        if (data) setViewRecord(data);
        else setDictId(undefined);
      })
      .catch(() => {
        if (active) setDictId(undefined);
      });
    return () => {
      active = false;
    };
  }, [dictId]);

  function onSelectDict(id: number | undefined) {
    if (id === dictId) return;
    setViewRecord(undefined);
    setDictId(id);
  }

  function applyRecord(record: Admin.Dict) {
    if (record) setViewRecord((current) => (current?.id === record.id ? record : current));
  }

  function refreshData() {
    if (!viewRecord) return;
    dictApi.getById(viewRecord.id).then(({ data }) => applyRecord(data));
  }

  function handleUpdate() {
    if (!viewRecord) return;
    dictApi.update(viewRecord.id, viewRecord).then(({ data }) => {
      dispatch({ type: Fa.Constant.TREE_REFRESH_BUS_KEY });
      applyRecord(data);
    });
  }

  function onDictSaved(record: Admin.Dict) {
    setEditor(undefined);
    applyRecord(record);
    void dictTree.reload();
  }

  const TYPE_TIPS = {
    [FaEnums.DictTypeEnum.LINK_OPTIONS]: '关联列表：dict表关联dict_data表，以列表形式存储',
    [FaEnums.DictTypeEnum.LINK_TREE]: '关联树：dict表关联dict_data表，以树形式存储',
    [FaEnums.DictTypeEnum.TEXT]: '字符串：dict表直接存储字典字符串',
    [FaEnums.DictTypeEnum.OPTIONS]: '选择列表：dict表直接存储列表项为json数组，不关联dict_data表',
  }

  const loading = useApiLoading([dictApi.getUrl('update')])
  return (
    <div className="fa-dict-page">
      <Splitter className="fa-dict-layout">
        <Splitter.Panel defaultSize={268} min={240} max="50%" collapsible style={{ overflow: 'hidden' }}>
          <aside className="fa-dict-sidebar" aria-label="字典分组导航">
            <FolderTree
              title={
                <Space size={6}>
                  <BookOutlined style={{ color: 'var(--primary-color, #1677ff)' }} />
                  字典分组
                </Space>
              }
              tree={dictTree}
              value={dictId}
              onChange={onSelectDict}
              pinned={[{ value: undefined, label: '全部字典', icon: <AppstoreOutlined /> }]}
              itemLabel="字典分组"
              showTreeControls
              onCreate={(parentId) => setEditor({ parentId })}
              onEdit={(record) => setEditor({ record })}
              onRemoved={() => {
                setViewRecord(undefined);
                setDictId(undefined);
              }}
            />
          </aside>
        </Splitter.Panel>

        <Splitter.Panel style={{ overflow: 'hidden' }}>
          <main className={dictId === undefined ? 'fa-dict-main' : 'fa-dict-main fa-dict-main-detail'}>
            {viewRecord ? (
              <div className="fa-dict-content" key={viewRecord.id}>
                <header className="fa-dict-toolbar">
                  <Typography.Title level={5} style={{ margin: 0 }}>{viewRecord.name}</Typography.Title>
                  <Typography.Text type="secondary">
                    {viewRecord.code}{viewRecord.description && ` / ${viewRecord.description}`}
                  </Typography.Text>
                  <Tooltip title={TYPE_TIPS[viewRecord.type]}>
                    <Tag icon={<InfoCircleOutlined />}>{FaEnums.DictTypeEnumMap[viewRecord.type]}</Tag>
                  </Tooltip>
                </header>

                <section className="fa-dict-table" aria-label="字典内容">
                  <FaFlexRestLayout className="fa-flex-column">
                    {viewRecord.type === FaEnums.DictTypeEnum.OPTIONS && <DictOptionsEdit dict={viewRecord} onChange={applyRecord} onRefresh={refreshData} />}
                    {viewRecord.type === FaEnums.DictTypeEnum.TEXT && (
                      <div>
                        <div className="fa-flex-row-center fa-mb12">
                          <div style={{width: 100}} className="fa-text-right">字典值：</div>
                          <Input style={{width: 300}} value={viewRecord.value} onChange={e => setViewRecord({...viewRecord, value: e.target.value})}/>
                        </div>
                        <div className="fa-flex-row-center">
                          <div style={{width: 100}}></div>
                          <Button type="primary" onClick={() => handleUpdate()} loading={loading}>提交</Button>
                        </div>
                      </div>
                    )}
                    {viewRecord.type === FaEnums.DictTypeEnum.LINK_OPTIONS && <DictDataOptions dictId={viewRecord.id} />}
                    {viewRecord.type === FaEnums.DictTypeEnum.LINK_TREE && <DictDataTree dictId={viewRecord.id} />}
                  </FaFlexRestLayout>
                </section>
              </div>
            ) : dictId !== undefined ? (
              <Spin />
            ) : (
              <DictDataList />
            )}
          </main>
        </Splitter.Panel>
      </Splitter>

      <DictModal
        title={editingRecord ? '编辑字典分组' : '新增字典分组'}
        open={Boolean(editor)}
        parentId={editor && 'parentId' in editor ? editor.parentId : undefined}
        record={editingRecord}
        onCancel={() => setEditor(undefined)}
        fetchFinish={onDictSaved}
        destroyOnHidden
      />
    </div>
  );
}

import { DownloadOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Form, Input, Space } from 'antd';
import { AuthDelBtn, BaseBizTable, BaseTableUtils, clearForm, type FaberTable, useDelete, useDeleteByQuery, useExport, useTableQueryParams } from '@fa/ui';
import { CommonExcelUploadModal } from '@/components';
import { dictDataApi as api } from '@/services';
import type { Admin } from '@/types';
import CompactSystemList, { compactSystemColumns } from '../../CompactSystemList';
import DictDataModal from '../modal/DictDataModal';
import DictDataIsDefaultSwitch from './DictDataIsDefaultSwitch';
import DictDataValidSwitch from './DictDataValidSwitch';

const serviceName = '字典值';
const biz = 'base_dict_data';

/**
 * BASE-字典值表格查询
 */
export default function DictDataList() {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.DictData>(api.page, {}, serviceName);

  const [handleDelete] = useDelete<number>(api.remove, fetchPageList, serviceName);
  const [exporting, fetchExportExcel] = useExport(api.exportExcel, queryParams);
  const [, deleteByQuery] = useDeleteByQuery(api.removeByQuery, queryParams, fetchPageList);

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    const columns: FaberTable.ColumnsProp<Admin.DictData>[] = [
      BaseTableUtils.genIdColumn('ID', 'id', 70, sorter),
      // BaseTableUtils.genSimpleSorterColumn('上级节点', 'parentId', 100, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('字典分类', 'dictId', 200, sorter),
        render: (_, r) => r.dictName,
      },
      BaseTableUtils.genSimpleSorterColumn('字典键', 'label', 100, sorter),
      BaseTableUtils.genSimpleSorterColumn('字典值', 'value', 100, sorter),
      {
        ...BaseTableUtils.genBoolSorterColumn('默认值', 'isDefault', 100, sorter),
        render: (_, r) => <DictDataIsDefaultSwitch item={r} onChange={fetchPageList} />,
        align: 'center',
      },
      {
        ...BaseTableUtils.genBoolSorterColumn('生效', 'valid', 100, sorter),
        render: (_, r) => <DictDataValidSwitch item={r} onChange={fetchPageList} />,
        align: 'center',
      },
      BaseTableUtils.genSimpleSorterColumn('描述', 'description', undefined, sorter),
      BaseTableUtils.genSimpleSorterColumn('排序', 'sortId', 100, sorter),
      ...BaseTableUtils.genCtrColumns(sorter),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, r) => (
          <Space size={4}>
            <DictDataModal dictId={r.dictId} type="list" editBtn title={`编辑${serviceName}信息`} record={r} fetchFinish={fetchPageList} />
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(r.id)} />
          </Space>
        ),
        width: 120,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ];
    return compactSystemColumns(columns, ['sortId']);
  }

  return (
    <CompactSystemList
      title={serviceName}
      embedded
      query={
        <Form form={form} layout="inline" onFinish={setFormValues} className="fa-system-list-query">
          <Form.Item name="_search">
            <Input placeholder="搜索字典内容" aria-label="搜索字典内容" allowClear />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>查询</Button>
            <Button onClick={() => clearForm(form)}>重置</Button>
          </Space>
        </Form>
      }
    >
      <BaseBizTable
        className="fa-system-list-table"
        columnConfigInToolbar
        topBtns={
          <Space className="fa-system-list-top-actions" wrap>
            <Button loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>导出</Button>
            <CommonExcelUploadModal fetchFinish={fetchPageList} apiDownloadTplExcel={api.exportTplExcel} apiImportExcel={api.importExcel} type={biz}>
              <Button icon={<UploadOutlined />}>上传</Button>
            </CommonExcelUploadModal>
          </Space>
        }
        rowKey="id"
        biz={biz}
        columns={genColumns()}
        pagination={paginationProps}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => api.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
        showDeleteByQuery
        onDeleteByQuery={deleteByQuery}
      />
    </CompactSystemList>
  );
}

import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Form, Input, Space } from 'antd';
import {
  TableActionButton,
  AuthDelBtn,
  BaseBizTable,
  BaseDrawer,
  BaseTableUtils,
  clearForm,
  type FaberTable,
  FaUtils,
  useDelete,
  useExport,
  useTableQueryParams
} from '@fa/ui';
import { fileSaveApi as api } from '@features/fa-admin-pages/services';
import type { Admin } from '@/types';
import FileSaveModal from './modal/FileSaveModal';
import FileSaveView from './cube/FileSaveView';
import FileSaveIcon from '@features/fa-admin-pages/components/file/FileSaveIcon';
import CompactSystemList, { compactSystemColumns } from '../CompactSystemList';

const serviceName = '附件管理';
const biz = 'base_file_save';

/**
 * BASE-用户文件表表格查询
 */
export default function FileSaveList() {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.FileSave>(api.page, { sorter: { field: 'crtTime', order: 'descend' } }, serviceName);

  const [handleDelete] = useDelete<string>(api.remove, fetchPageList, serviceName);
  const [exporting, fetchExportExcel] = useExport(api.exportExcel, queryParams);

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    const columns = [
      BaseTableUtils.genIdColumn('ID', 'id', 280, sorter, false),
      {
        ...BaseTableUtils.genSimpleSorterColumn('原始文件名', 'originalFilename', undefined, sorter),
        render: (_, r) => <FileSaveIcon file={r} width={25} style={{ columnGap: 8 }} />,
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('文件存储地址', 'url', undefined, sorter),
        ellipsis: { showTitle: false },
        render: (url: string) => (
          <a className="fa-word-ellipse" style={{ display: 'block' }} target="_blank" href={url} title={url}>
            {url}
          </a>
        ),
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('文件大小', 'size', 100, sorter),
        render: (v) => FaUtils.sizeToHuman(v),
      },
      BaseTableUtils.genSimpleSorterColumn('文件名', 'filename', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('基础存储路径', 'basePath', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('存储路径', 'path', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('扩展名', 'ext', 80, sorter),
      BaseTableUtils.genSimpleSorterColumn('MIME类型', 'contentType', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('存储平台', 'platform', 100, sorter),
      BaseTableUtils.genSimpleSorterColumn('缩略图访问路径', 'thUrl', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('缩略图名称', 'thFilename', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('缩略图大小，单位字节', 'thSize', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('缩略图MIME类型', 'thContentType', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('文件所属对象id', 'objectId', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('文件所属对象类型，例如用户头像，评价图片', 'objectType', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('附加属性', 'attr', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('文件MD5', 'md5', 100, sorter, false),
      ...BaseTableUtils.genCtrColumns(sorter),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, r) => (
          <Space>
            {/*<FileSaveModal editBtn title={`编辑${serviceName}信息`} record={r} fetchFinish={fetchPageList} />*/}
            <BaseDrawer triggerDom={<TableActionButton>查看</TableActionButton>} size={1000}>
              <FileSaveView item={r} />
            </BaseDrawer>
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(r.id)} />
          </Space>
        ),
        width: 120,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.FileSave>[];
    return compactSystemColumns(columns, ['size', 'thSize']);
  }

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <Form form={form} layout="inline" colon={false} className="fa-system-list-query" onFinish={setFormValues}>
          <Form.Item name="originalFilename" label="文件名">
            <Input placeholder="请输入原始文件名" allowClear />
          </Form.Item>
          <Form.Item name="url" label="存储地址">
            <Input placeholder="请输入存储地址" allowClear />
          </Form.Item>
          <Form.Item name="ext" label="扩展名">
            <Input placeholder="请输入扩展名" allowClear />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>
              查询
            </Button>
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
            <FileSaveModal addBtn title="上传附件" fetchFinish={fetchPageList} />
            <Button loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>
              导出
            </Button>
          </Space>
        }
        rowKey="id"
        biz={biz}
        columns={genColumns()}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => api.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
      />
    </CompactSystemList>
  );
}

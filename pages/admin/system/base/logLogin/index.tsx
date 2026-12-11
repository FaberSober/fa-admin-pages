import { SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Button, Form, Input, Space } from 'antd';
import { AuthDelBtn, BaseBizTable, CompactSystemList, BaseTableUtils, clearForm, type FaberTable, useDelete, ExportExcelButton, useTableQueryParams } from '@fa/ui';
import type { Admin } from '@/types';
import { logLoginApi } from '@features/fa-admin-pages/services';

const serviceName = '登录日志';
const biz = 'base_log_login_v1';
const commonSystems = ['Windows', 'OSX', 'macOS', 'Linux', 'Android', 'iOS'];

export default function LogLoginList() {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.LogLogin>(logLoginApi.page, {}, serviceName);

  const [handleDelete] = useDelete<number>(logLoginApi.remove, fetchPageList, serviceName);

  const systemOptions = [...new Set([...commonSystems, ...list.map((record) => record.os)])]
    .filter(Boolean)
    .map((value) => ({ value }));

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    return [
      { ...BaseTableUtils.genIdColumn('序号', 'id', 68, sorter), className: 'fa-system-list-number' },
      BaseTableUtils.genSimpleSorterColumn('访问客户端', 'agent', undefined, sorter, false),
      BaseTableUtils.genEllipsisSorterColumn('操作系统', 'os', 152, sorter),
      BaseTableUtils.genSimpleSorterColumn('浏览器', 'browser', 100, sorter),
      { ...BaseTableUtils.genSimpleSorterColumn('浏览器版本', 'version', 124, sorter), className: 'fa-system-list-number' },
      BaseTableUtils.genBoolSorterColumn('手机', 'mobile', 60, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('省', 'pro', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('市', 'city', 70, sorter),
      BaseTableUtils.genEllipsisSorterColumn('地址', 'addr', 168, sorter),
      ...BaseTableUtils.genCtrColumns(sorter, true, true).map((column) =>
        column.dataIndex === 'crtTime' ? { ...column, width: 184, className: 'fa-system-list-number' } : column,
      ),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'opr',
        render: (_, record) => <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />,
        width: 80,
        minWidth: 80,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.LogLogin>[];
  }

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <Form form={form} layout="inline" onFinish={setFormValues} colon={false} className="fa-system-list-query">
          <Form.Item name="crtName" label="创建用户">
            <Input placeholder="请输入创建用户" allowClear />
          </Form.Item>
          <Form.Item name="os" label="操作系统">
            <AutoComplete
              aria-label="操作系统"
              placeholder="全部"
              options={systemOptions}
              showSearch={{
                filterOption: (value, option) => Boolean(option?.value.toLowerCase().includes(value.toLowerCase())),
              }}
              allowClear
            />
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
        biz={biz}
        className="fa-system-list-table"
        scrollbarPosition="bottom"
        columnConfigInToolbar
        topBtns={
          <ExportExcelButton exportApi={logLoginApi.exportExcel} queryParams={queryParams} />
        }
        columns={genColumns()}
        pagination={paginationProps}
        loading={loading}
        dataSource={list}
        rowKey={(item) => item.id}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => logLoginApi.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
      />
    </CompactSystemList>
  );
}

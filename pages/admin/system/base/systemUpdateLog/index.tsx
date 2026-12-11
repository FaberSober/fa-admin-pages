import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { TableActionButton, BaseBizTable, BaseDrawer, BaseTableUtils, clearForm, type FaberTable, useExport, useTableQueryParams } from '@fa/ui';
import SystemUpdateLogView from '@features/fa-admin-pages/pages/admin/system/base/systemUpdateLog/cube/SystemUpdateLogView';
import { systemUpdateLogApi as api } from '@features/fa-admin-pages/services';
import { Button, Form, Input, InputNumber, Select, Space, Tag } from 'antd';
import type { Admin } from '@/types';
import CompactSystemList, { compactSystemColumns } from '../CompactSystemList';

const serviceName = '系统版本更新日志';
const biz = 'base_system_update_log';

/**
 * BASE-系统版本更新日志表表格查询
 */
export default function SystemUpdateLogList() {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.SystemUpdateLog>(api.page, {}, serviceName);

  const [exporting, fetchExportExcel] = useExport(api.exportExcel, queryParams);

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    const columns = [
      BaseTableUtils.genIdColumn('ID', 'id', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('模块编码', 'no', 100, sorter),
      BaseTableUtils.genEllipsisSorterColumn('模块名称', 'name', 130, sorter),
      BaseTableUtils.genSimpleSorterColumn('版本编码', 'verNo', 100, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('状态', 'status', 80, sorter),
        render: (status) => {
          if (status === 1) return <Tag color="success">成功</Tag>;
          if (status === 9) return <Tag color="error">失败</Tag>;
          return <Tag>未记录</Tag>;
        },
      },
      BaseTableUtils.genEllipsisSorterColumn('SQL文件', 'fileName', 200, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('耗时', 'durationMs', 100, sorter),
        render: (durationMs) => (durationMs == null ? '-' : `${durationMs} ms`),
      },
      BaseTableUtils.genEllipsisSorterColumn('备注信息', 'remark', 200, sorter),
      BaseTableUtils.genSimpleSorterColumn('执行时间', 'crtTime', 165, sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, r) => (
          <Space>
            <BaseDrawer triggerDom={<TableActionButton>查看</TableActionButton>} size={1000}>
              <SystemUpdateLogView record={r} />
            </BaseDrawer>
          </Space>
        ),
        width: 70,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.SystemUpdateLog>[];
    return compactSystemColumns(columns, ['ver', 'durationMs']);
  }

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <Form form={form} layout="inline" colon={false} onFinish={setFormValues} className="fa-system-list-query">
          <Form.Item name="no" label="模块编码">
            <Input placeholder="请输入模块编码" allowClear />
          </Form.Item>
          <Form.Item name="ver" label="版本号">
            <InputNumber placeholder="请输入版本号" min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="verNo" label="版本编码">
            <Input placeholder="请输入版本编码" allowClear />
          </Form.Item>
          <Form.Item name="status" label="执行状态">
            <Select
              placeholder="请选择执行状态"
              allowClear
              options={[
                { value: 1, label: '成功' },
                { value: 9, label: '失败' },
              ]}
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
        className="fa-system-list-table"
        columnConfigInToolbar
        topBtns={
          <Button icon={<DownloadOutlined />} loading={exporting} onClick={fetchExportExcel}>
            导出
          </Button>
        }
        rowKey="id"
        biz={biz}
        showCheckbox={false}
        showBatchDelBtn={false}
        columns={genColumns()}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
      />
    </CompactSystemList>
  );
}

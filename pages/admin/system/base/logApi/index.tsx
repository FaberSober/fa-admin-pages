import type { Admin } from '@/types';
import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import {
  AuthDelBtn,
  BaseBizTable,
  BaseDrawer,
  BaseTableUtils,
  clearForm,
  DictEnumApiSelector,
  type FaberTable,
  FaUtils,
  useDelete,
  useDeleteByQuery,
  useExport,
  useTableQueryParams,
} from '@fa/ui';
import { SearchGrid } from '@features/fa-admin-pages/components';
import LogApiView from '@features/fa-admin-pages/pages/admin/system/base/logApi/cube/LogApiView';
import { logApiApi as api } from '@features/fa-admin-pages/services';
import { Button, ConfigProvider, DatePicker, Form, Input, Modal, Space, theme, Typography } from 'antd';
import dayjs from 'dayjs';
import './index.scss';

const toolbarControlHeight = 28;
const numericColumns = new Set(['id', 'version', 'versionCode', 'reqSize', 'retSize', 'duration', 'retStatus', 'crtTime']);
const serviceName = '请求日志';
const biz = 'base_log_api';

export default function LogApiList() {
  const [form] = Form.useForm();
  const { token } = theme.useToken();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, dicts, paginationProps } =
    useTableQueryParams<Admin.LogApi>(api.page, {}, serviceName);

  const [handleDelete] = useDelete<string>(api.remove, fetchPageList, serviceName);
  const [, deleteByQuery] = useDeleteByQuery(api.removeByQuery, queryParams, fetchPageList);
  const [exporting, fetchExportExcel] = useExport(api.exportExcel, queryParams);

  function handleSearch(values: any) {
    const [startTime, endTime] = values.crtTimeRange || [];
    const nextValues = { ...values };
    delete nextValues.crtTimeRange;
    nextValues['crtTime#$min'] = startTime?.format('YYYY-MM-DD HH:mm:ss');
    nextValues['crtTime#$max'] = endTime?.format('YYYY-MM-DD HH:mm:ss');
    setFormValues(nextValues);
  }

  function handleDeleteAll() {
    Modal.confirm({
      title: '清空日志',
      content: '清空日志后不可恢复，是否确认清空？',
      okText: '清空',
      okButtonProps: { danger: true },
      onOk: () => api.deleteAll().then((res) => {
        FaUtils.showResponse(res, '清空日志');
        fetchPageList();
      }),
    });
  }

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    const columns = [
      BaseTableUtils.genIdColumn('序号', 'id', 70, sorter),
      BaseTableUtils.genEnumSorterColumn('类型', 'crud', 100, sorter, dicts, false),
      BaseTableUtils.genEllipsisSorterColumn('模块', 'biz', 100, sorter),
      BaseTableUtils.genEllipsisSorterColumn('操作', 'opr', 100, sorter),
      BaseTableUtils.genEllipsisSorterColumn('操作备注', 'oprRemark', 120, sorter),
      BaseTableUtils.genEllipsisSorterColumn('请求URL', 'url', 260, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('请求', 'method', 70, sorter),
      BaseTableUtils.genEllipsisSorterColumn('客户端', 'agent', 160, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('操作系统', 'os', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('浏览器', 'browser', 100, sorter),
      BaseTableUtils.genSimpleSorterColumn('浏览器版本', 'version', 120, sorter),
      BaseTableUtils.genBoolSorterColumn('手机', 'mobile', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('来源', 'faFrom', 80, sorter),
      BaseTableUtils.genSimpleSorterColumn('版本号', 'versionCode', 80, sorter),
      BaseTableUtils.genSimpleSorterColumn('版本名', 'versionName', 80, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('请求大小', 'reqSize', 104, sorter),
        render: (val) => FaUtils.sizeToHuman(val / 8, 0),
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('返回大小', 'retSize', 104, sorter),
        render: (val) => FaUtils.sizeToHuman(val / 8, 0),
      },
      BaseTableUtils.genSimpleSorterColumn('花费时间', 'duration', 104, sorter),
      BaseTableUtils.genSimpleSorterColumn('省', 'pro', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('市', 'city', 70, sorter),
      BaseTableUtils.genEllipsisSorterColumn('地址', 'addr', 150, sorter),
      BaseTableUtils.genSimpleSorterColumn('返回码', 'retStatus', 80, sorter),
      ...BaseTableUtils.genCtrColumns(sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, record) => (
          <Space size={4} className="fa-log-api-row-actions">
            <BaseDrawer triggerDom={<Button size="small" type="text" className="fa-log-api-view">查看</Button>}>
              <LogApiView record={record} />
            </BaseDrawer>
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />
          </Space>
        ),
        width: 120,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.LogApi>[];
    return columns.map((column) =>
      typeof column.dataIndex === 'string' && numericColumns.has(column.dataIndex)
        ? { ...column, className: 'fa-log-api-number', width: column.dataIndex === 'crtTime' ? 184 : column.width }
        : column,
    );
  }

  return (
    <ConfigProvider
      theme={{
        components: {
          Table: {
            headerBorderRadius: 0,
            headerBg: 'var(--fa-compact-log-table-header)',
            headerSortActiveBg: 'var(--fa-compact-log-table-header)',
            headerSortHoverBg: token.colorFillTertiary,
            bodySortBg: token.colorBgContainer,
            headerColor: token.colorTextSecondary,
            headerSplitColor: 'transparent',
            borderColor: token.colorBorderSecondary,
            cellPaddingInlineSM: 12,
          },
          Pagination: { itemActiveBg: token.colorPrimary },
        },
      }}
    >
      <section className="fa-full-content fa-log-api" aria-label={serviceName}>
        <header className="fa-log-api-header">
          <Typography.Title level={5}>{serviceName}</Typography.Title>
          <ConfigProvider theme={{ token: { controlHeight: toolbarControlHeight } }}>
            <SearchGrid
              form={form}
              onFinish={handleSearch}
              btns={
                <>
                  <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>
                    查询
                  </Button>
                  <Button onClick={() => clearForm(form)}>重置</Button>
                </>
              }
              layout="inline"
              labelCol={{}}
              colon={false}
              className="fa-log-api-query"
            >
              <Form.Item name="crud" label="类型">
                <DictEnumApiSelector enumName="LogCrudEnum" />
              </Form.Item>
              <Form.Item name="biz" label="模块">
                <Input placeholder="请输入模块" allowClear />
              </Form.Item>
              <Form.Item name="opr" label="操作">
                <Input placeholder="请输入操作" allowClear />
              </Form.Item>
              <Form.Item name="url" label="URL">
                <Input placeholder="请输入请求URL" allowClear />
              </Form.Item>
              <Form.Item name="crtTimeRange" label="请求时间" className="fa-log-api-time-range">
                <DatePicker.RangePicker
                  showTime
                  format="YYYY-MM-DD HH:mm:ss"
                  presets={[
                    { label: '今天', value: [dayjs().startOf('day'), dayjs()] },
                    { label: '最近7天', value: [dayjs().subtract(6, 'day').startOf('day'), dayjs()] },
                    { label: '本月', value: [dayjs().startOf('month'), dayjs()] },
                    { label: '上月', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] },
                  ]}
                />
              </Form.Item>
            </SearchGrid>
          </ConfigProvider>
        </header>

        <BaseBizTable
          biz={biz}
          className="fa-log-api-table"
          columnConfigInToolbar
          topBtns={
            <Button className="fa-log-api-export" size="small" loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>
              导出
            </Button>
          }
          columns={genColumns()}
          pagination={{ ...paginationProps, size: 'small' }}
          loading={loading}
          dataSource={list}
          rowKey={(item) => item.id}
          onChange={handleTableChange}
          refreshList={() => fetchPageList()}
          batchDelete={(ids) => api.removeBatchByIds(ids)}
          onSceneChange={(v) => setSceneId(v)}
          onConditionChange={(cL) => setConditionList(cL)}
          showDeleteByQuery
          onDeleteByQuery={deleteByQuery}
          renderQueryAll={() => (
            <Button type="primary" danger onClick={handleDeleteAll}>清空日志</Button>
          )}
        />
      </section>
    </ConfigProvider>
  );
}

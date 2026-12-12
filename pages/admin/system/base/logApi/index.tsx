import type { Admin } from '@/types';
import { DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import {
  TableActionButton,
  AuthDelBtn,
  BaseBizTable,
  CompactSystemList,
  BaseDrawer,
  BaseTableUtils,
  clearForm,
  DictEnumApiSelector,
  type FaberTable,
  isTableEmptyValue,
  TableEmptyValue,
  FaUtils,
  useDelete,
  useDeleteByQuery,
  ExportExcelButton,
  useTableQueryParams,
} from '@fa/ui';
import { SearchGrid } from '@features/fa-admin-pages/components';
import LogApiView from '@features/fa-admin-pages/pages/admin/system/base/logApi/cube/LogApiView';
import { logApiApi as api } from '@features/fa-admin-pages/services';
import { Button, DatePicker, Form, Input, Modal, Space } from 'antd';
import dayjs from 'dayjs';
import { useLocation } from 'react-router-dom';
import './request-method.css';

const numericColumns = new Set(['id', 'versionCode', 'versionName', 'reqSize', 'retSize', 'duration', 'retStatus']);
const monospaceColumns = new Set([...numericColumns, 'version', 'crtTime']);
const serviceName = '请求日志';
const biz = 'base_log_api';
const durationThresholdsMs = { warning: 500, slow: 2000 };

export default function LogApiList() {
  const [form] = Form.useForm();
  const params = new URLSearchParams(useLocation().search);
  const start = params.get('start');
  const end = params.get('end');
  const userId = params.get('userId');
  const range = start && end ? [dayjs(start).startOf('day'), dayjs(end).endOf('day')] : undefined;
  const initialQuery = range ? {
    'crtTime#$min': range[0].format('YYYY-MM-DD HH:mm:ss'),
    'crtTime#$max': range[1].format('YYYY-MM-DD HH:mm:ss'),
    ...(userId ? { crtUser: userId } : {}),
  } : {};

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, dicts, paginationProps } =
    useTableQueryParams<Admin.LogApi>(api.page, { formValues: initialQuery }, serviceName);

  const [handleDelete] = useDelete<string>(api.remove, fetchPageList, serviceName);
  const [, deleteByQuery] = useDeleteByQuery(api.removeByQuery, queryParams, fetchPageList);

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
      {
        ...BaseTableUtils.genSimpleSorterColumn('请求', 'method', 70, sorter),
        onCell: (record: Admin.LogApi) => ({
          className: record.method === 'GET' ? 'fa-log-api-method-get'
            : record.method === 'POST' ? 'fa-log-api-method-post' : undefined,
        }),
      },
      BaseTableUtils.genEllipsisSorterColumn('客户端', 'agent', 160, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('操作系统', 'os', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('浏览器', 'browser', 100, sorter),
      BaseTableUtils.genSimpleSorterColumn('浏览器版本', 'version', 120, sorter),
      BaseTableUtils.genBoolSorterColumn('手机', 'mobile', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('来源', 'faFrom', 80, sorter),
      BaseTableUtils.genSimpleSorterColumn('版本号', 'versionCode', 80, sorter),
      BaseTableUtils.genSimpleSorterColumn('版本名', 'versionName', 80, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('请求大小', 'reqSize', 100, sorter),
        render: (val) => isTableEmptyValue(val) ? <TableEmptyValue /> : FaUtils.sizeToHuman(val / 8, 0),
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('返回大小', 'retSize', 100, sorter),
        render: (val) => isTableEmptyValue(val) ? <TableEmptyValue /> : FaUtils.sizeToHuman(val / 8, 0),
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('耗时 ms', 'duration', 100, sorter),
        onCell: ({ duration }: Admin.LogApi) => {
          if (duration >= durationThresholdsMs.slow) return { className: 'fa-log-api-duration-slow' };
          if (duration >= durationThresholdsMs.warning) return { className: 'fa-log-api-duration-warning' };
          return {};
        },
      },
      BaseTableUtils.genSimpleSorterColumn('省', 'pro', 70, sorter),
      BaseTableUtils.genSimpleSorterColumn('市', 'city', 70, sorter),
      BaseTableUtils.genEllipsisSorterColumn('地址', 'addr', 150, sorter),
      BaseTableUtils.genSimpleSorterColumn('返回码', 'retStatus', 80, sorter),
      ...BaseTableUtils.genCtrColumns(sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, record) => (
          <Space size={2}>
            <BaseDrawer triggerDom={<TableActionButton>查看</TableActionButton>}>
              <LogApiView record={record} />
            </BaseDrawer>
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />
          </Space>
        ),
        width: 80,
        minWidth: 80,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.LogApi>[];
    return columns.map((column) =>
      typeof column.dataIndex === 'string' && monospaceColumns.has(column.dataIndex)
        ? {
            ...column,
            className: 'fa-system-list-number',
            width: column.dataIndex === 'crtTime' ? 184 : column.width,
            align: numericColumns.has(column.dataIndex) ? 'right' as const : column.align,
          }
        : column,
    );
  }

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <SearchGrid
          form={form}
          initialValues={{ crtTimeRange: range, crtUser: userId }}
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
          className="fa-system-list-query"
          style={{ flex: '1 1 640px', minHeight: 0 }}
        >
          {userId && <Form.Item name="crtUser" label="用户 ID"><Input allowClear /></Form.Item>}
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
          <Form.Item name="crtTimeRange" label="请求时间" style={{ maxWidth: '100%' }}>
            <DatePicker.RangePicker
              style={{ width: 368, maxWidth: '100%' }}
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
      }
    >

      <BaseBizTable
        biz={biz}
        className="fa-system-list-table"
        scrollbarPosition="bottom"
        columnConfigInToolbar
        topBtns={
          <ExportExcelButton exportApi={api.exportExcel} queryParams={queryParams} />
        }
        columns={genColumns()}
        pagination={paginationProps}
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
          <Button danger icon={<DeleteOutlined />} onClick={handleDeleteAll}>清空日志</Button>
        )}
      />
    </CompactSystemList>
  );
}

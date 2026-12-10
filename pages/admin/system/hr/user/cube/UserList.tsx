import { DownloadOutlined, SearchOutlined, TeamOutlined } from '@ant-design/icons';
import {
  AuthDelBtn,
  BaseBizTable,
  BaseTableUtils,
  clearForm,
  DictEnumApiSelector,
  type FaberTable,
  FaFullContentModal,
  useDelete,
  useExport,
  useTableQueryParams,
} from '@fa/ui';
import DepartmentCascade from '@features/fa-admin-pages/components/helper/DepartmentCascade';
import { fileSaveApi, userApi } from '@features/fa-admin-pages/services';
import { Avatar, Badge, Button, Form, Input, Space, Tag, Typography } from 'antd';
import { get } from 'lodash';
import { useEffect } from 'react';
import { SearchGrid } from '@/components';
import { type Admin, FaEnums } from '@/types';
import UserImportModal from '../modal/UserImportModal';
import UserModal from '../modal/UserModal';
import UserAdminAccessCol from './cube/UserAdminAccessCol';
import UserStatusCol from './cube/UserStatusCol';
import UserView from './cube/UserView';
import UsersChangeDeptModal from './modal/UsersChangeDeptModal';
import UsersChangePwdModal from './modal/UsersChangePwdModal';
import UsersChangeRoleModal from './modal/UsersChangeRoleModal';
import './UserList.css';

const serviceName = '';
const biz = 'UserList-v3';

function UserIdentityCell({ record, showAccountDetails }: { record: Admin.UserWeb; showAccountDetails: boolean }) {
  const accountInfo = [record.username, record.tel].filter(Boolean).join(' · ');

  return (
    <Space size={8} align="center">
      <Avatar size={showAccountDetails ? 32 : 24} src={record.img ? fileSaveApi.genLocalGetFilePreview(record.img) : undefined}>
        {record.name?.slice(0, 1)}
      </Avatar>
      <div style={{ minWidth: 0 }}>
        <Typography.Text strong ellipsis style={{ display: 'block' }}>
          {record.name || '-'}
        </Typography.Text>
        {showAccountDetails && (
          <Typography.Text type="secondary" ellipsis style={{ display: 'block' }}>
            {accountInfo || '-'}
          </Typography.Text>
        )}
      </div>
    </Space>
  );
}

function UserDetailModal({ record }: { record: Admin.UserWeb }) {
  return (
    <FaFullContentModal title="查看用户详情" triggerDom={
        <Button className="fa-user-row-action" type="text" size="small">
          查看
        </Button>
      } showOk={false} showCancel={false}>
      <UserView item={record} />
    </FaFullContentModal>
  );
}

interface IProps {
  departmentId?: string;
  departmentName?: string;
  superMode?: boolean;
}

export default function UserList({ departmentId, departmentName, superMode = false }: IProps) {
  const [form] = Form.useForm();
  const pageApi = superMode ? userApi.pageSuper : userApi.page;
  const extraParams = superMode ? {} : { departmentIdSuper: departmentId };
  const scopeDescription = superMode ? '全部用户（跨租户）' : departmentName ? `${departmentName}及下属部门` : '全部部门';

  const {
    queryParams,
    setFormValues,
    handleTableChange,
    setSceneId,
    setConditionList,
    setExtraParams,
    fetchPageList,
    loading,
    list,
    setList,
    dicts,
    paginationProps,
  } = useTableQueryParams<Admin.UserWeb>(pageApi, { extraParams, sorter: { field: 'crtTime', order: 'descend' } }, serviceName);

  const exportApi = superMode ? userApi.exportExcelSuper : userApi.exportExcel;
  const [exporting, fetchExportExcel] = useExport(exportApi, {
    ...queryParams,
    extraParams,
  });
  const [handleDelete] = useDelete<string>(userApi.remove, fetchPageList, serviceName);

  useEffect(() => setExtraParams(extraParams), [departmentId, superMode]);

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    return [
      BaseTableUtils.genSimpleSorterColumn('ID', 'id', 340, sorter, false),
      {
        ...BaseTableUtils.genSimpleSorterColumn('人员', 'name', superMode ? 220 : 160, sorter),
        render: (_, record) => <UserIdentityCell record={record} showAccountDetails={superMode} />,
      },
      BaseTableUtils.genEllipsisSorterColumn('账户', 'username', 130, sorter, !superMode),
      BaseTableUtils.genEllipsisSorterColumn('手机号', 'tel', 130, sorter, !superMode),
      {
        ...BaseTableUtils.genSimpleSorterColumn('部门', 'departmentId', 180, sorter),
        render: (_, record) => record.departmentName,
        tcCondComponent: ({ index, value, callback, ...props }: FaberTable.TcCondProp) => (
          <DepartmentCascade value={value} onChangeWithItem={(v: any, item: any) => callback(v, index, get(item, 'name'))} {...props} />
        ),
      },
      BaseTableUtils.genSimpleSorterColumn('角色', 'roleNames', 160, sorter),
      {
        ...BaseTableUtils.genEnumSorterColumn('工作状态', 'workStatus', 100, sorter, dicts),
        render: (_, record) => {
          switch (record.workStatus) {
            case FaEnums.UserWorkStatusEnum.ON_JOB:
              return <Badge status="success" text="在职" />;
            case FaEnums.UserWorkStatusEnum.ASK_LEAVE:
              return <Badge status="warning" text="请假" />;
            case FaEnums.UserWorkStatusEnum.DEPART:
              return <Badge status="error" text="离职" />;
            default:
              return null;
          }
        },
      },
      {
        ...BaseTableUtils.genBoolSorterColumn('账户有效', 'status', 100, sorter),
        render: (_v, r) => (
          <UserStatusCol
            item={r}
            onChange={(updated) => {
              setList(list.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
            }}
          />
        ),
      },
      {
        ...BaseTableUtils.genBoolSorterColumn('后台访问', 'adminEnabled', 100, sorter),
        render: (_v, record) => (
          <UserAdminAccessCol
            item={record}
            onChange={(updated) => {
              setList(list.map((user) => (user.id === record.id ? updated : user)));
            }}
          />
        ),
      },
      BaseTableUtils.genEnumSorterColumn('性别', 'sex', 100, sorter, dicts, false),
      BaseTableUtils.genTimeSorterColumn('最后在线时间', 'lastOnlineTime', 165, sorter),
      BaseTableUtils.genSimpleSorterColumn('邮箱', 'email', 150, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('地址', 'address', 200, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('描述', 'description', undefined, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('开放平台的唯一标识符', 'wxUnionId', 100, sorter, false),
      BaseTableUtils.genSimpleSorterColumn('微信小程序用户唯一标识', 'wxMaOpenid', 100, sorter, false),
      ...BaseTableUtils.genCtrColumns(sorter, false),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'opr',
        render: (_, record) => (
          <Space size={4} style={{ whiteSpace: 'nowrap' }}>
            <UserDetailModal record={record} />
            <UserModal editBtn title={`编辑${serviceName}信息`} record={record} fetchFinish={fetchPageList} />
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />
          </Space>
        ),
        width: 196,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.UserWeb>[];
  }

  return (
    <div className={`fa-full fa-flex-column ${superMode ? 'fa-islands-content' : 'fa-user-list-content'}`}>
      <header className={superMode ? 'fa-islands-toolbar' : 'fa-user-list-toolbar'}>
        {superMode ? (
          <div className="fa-islands-heading">
            <span className="fa-islands-heading-icon">
              <TeamOutlined />
            </span>
            <div className="fa-islands-heading-text">
              <Typography.Title level={4} style={{ margin: 0 }}>
                用户管理
              </Typography.Title>
              <Typography.Text type="secondary">当前范围：{scopeDescription} · 不受当前部门和租户范围限制</Typography.Text>
            </div>
            <Tag color="gold">超级用户</Tag>
          </div>
        ) : (
          <Typography.Title className="fa-user-list-scope" level={5} style={{ margin: 0 }} ellipsis={{ tooltip: scopeDescription }}>
            {scopeDescription}
          </Typography.Title>
        )}

        <SearchGrid
          form={form}
          onFinish={setFormValues}
          btns={
            <>
              <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>
                查询
              </Button>
              <Button onClick={() => clearForm(form)}>重置</Button>
            </>
          }
          defaultCount={4}
          className={superMode ? undefined : 'fa-user-list-search'}
          {...(!superMode && { labelCol: {} })}
          style={{
            gridTemplateColumns: superMode ? 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))' : 'var(--fa-user-search-columns)',
          }}
        >
          <Form.Item name="username" label="账户">
            <Input placeholder="请输入账户" allowClear />
          </Form.Item>
          <Form.Item name="name" label="姓名">
            <Input placeholder="请输入员工姓名" allowClear />
          </Form.Item>
          <Form.Item name="tel" label="手机号">
            <Input placeholder="请输入手机号" allowClear />
          </Form.Item>
          <Form.Item name="workStatus" label="工作状态">
            <DictEnumApiSelector enumName="UserWorkStatusEnum" />
          </Form.Item>
        </SearchGrid>
      </header>

      <section className={`fa-user-list-table ${superMode ? 'fa-islands-table' : 'fa-user-list-table-flat'}`} aria-label="用户列表">
        <BaseBizTable
          biz={biz}
          columns={genColumns()}
          pagination={paginationProps}
          loading={loading}
          dataSource={list}
          rowKey={(item) => item.id}
          onChange={handleTableChange}
          refreshList={() => fetchPageList()}
          batchDelete={(ids) => userApi.removeBatchByIds(ids)}
          showComplexQuery
          showTableColConfigBtn
          showBatchDelBtn={false}
          onSceneChange={(v) => setSceneId(v)}
          onConditionChange={(cL) => setConditionList(cL)}
          renderCheckBtns={(rowKeys) => (
            <Space>
              <UsersChangeDeptModal userIds={rowKeys} fetchFinish={fetchPageList} />
              <UsersChangeRoleModal userIds={rowKeys} fetchFinish={fetchPageList} />
              <UsersChangePwdModal userIds={rowKeys} fetchFinish={fetchPageList} />
            </Space>
          )}
          topBtns={
            <Space>
              <UserModal addBtn title="新增用户" defaultDepartmentId={departmentId} fetchFinish={fetchPageList} />
              <UserImportModal departmentId={departmentId} superMode={superMode} scopeDescription={scopeDescription} fetchFinish={fetchPageList} />
              <Button loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>
                导出
              </Button>
            </Space>
          }
        />
      </section>
    </div>
  );
}

import { PlusOutlined } from '@ant-design/icons';
import { TableActionButton, type CommonModalProps, DictEnumApiRadio, DictEnumApiSelector, Fa, FaFullContentModal, FaUtils, UploadImgLocal, useApiLoading } from '@fa/ui';
import DepartmentCascade from '@features/fa-admin-pages/components/helper/DepartmentCascade';
import RbacRoleSelect from '@features/fa-admin-pages/components/helper/RbacRoleSelect';
import ConfigLayoutContext from '@features/fa-admin-pages/layout/config/context/ConfigLayoutContext';
import UserLayoutContext from '@features/fa-admin-pages/layout/user/context/UserLayoutContext';
import { userApi as api, rbacUserRoleApi } from '@features/fa-admin-pages/services';
import { Alert, Button, Form, Input, message, Switch, Tag } from 'antd';
import { get } from 'lodash';
import { useContext, useRef, useState } from 'react';
import useBus from 'use-bus';
import { type Admin, FaEnums } from '@/types';
import './UserModal.css';

const serviceName = '';

interface UserModalProps extends CommonModalProps<Admin.User> {
  defaultDepartmentId?: string;
}

/**
 * 用户实体新增、编辑弹框
 */
export default function UserModal({ children, title, record, fetchFinish, addBtn, editBtn, defaultDepartmentId }: UserModalProps) {
  const [form] = Form.useForm();
  const [departmentName, setDepartmentName] = useState<string>();
  const [open, setOpen] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(false);
  const roleRequestId = useRef(0);
  const { systemConfig } = useContext(ConfigLayoutContext);
  const { user, selectedTenant } = useContext(UserLayoutContext);

  function getInitialValues(initialDepartmentId = defaultDepartmentId) {
    const isSuperAdmin = get(record, 'superAdmin', false) === true;
    const isNewUser = record === undefined;

    return {
      name: get(record, 'name'),
      username: get(record, 'username'),
      tel: get(record, 'tel'),
      email: get(record, 'email'),
      password: isNewUser ? '888888' : get(record, 'password'),
      departmentId: get(record, 'departmentId', initialDepartmentId),
      sex: get(record, 'sex'),
      status: isSuperAdmin ? true : get(record, 'status', true),
      adminEnabled: get(record, 'adminEnabled', isNewUser),
      description: get(record, 'description'),
      post: get(record, 'post'),
      img: get(record, 'img'),
      workStatus: isNewUser ? FaEnums.UserWorkStatusEnum.ON_JOB : get(record, 'workStatus'),
    };
  }

  async function prepareForm(initialDepartmentId = defaultDepartmentId) {
    const requestId = ++roleRequestId.current;
    const values = getInitialValues(initialDepartmentId);
    let roleIds: string[] = [];

    if (record) {
      setRolesLoading(true);
      try {
        const res = await rbacUserRoleApi.getUserRoles(record.id);
        if (roleRequestId.current !== requestId) return;
        if (res.status !== Fa.RES_CODE.OK) {
          message.error('加载用户角色失败，请重试');
          return;
        }
        roleIds = res.data
          .filter((role) => !systemConfig.tenantEnabled || user.superAdmin || (role.type === 3 && role.tenantId === selectedTenant?.tenantId))
          .map((role) => role.id);
      } catch {
        if (roleRequestId.current === requestId) message.error('加载用户角色失败，请重试');
        return;
      } finally {
        if (roleRequestId.current === requestId) setRolesLoading(false);
      }
    }

    form.resetFields();
    setDepartmentName(record?.departmentName);
    form.setFieldsValue({ ...values, roleIds });
    setOpen(true);
  }

  useBus(
    ['@@UserModal/SHOW_ADD'],
    ({ payload }) => {
      if (record === undefined) {
        void prepareForm(payload.departmentId);
      }
    },
    [record, defaultDepartmentId, selectedTenant?.tenantId, systemConfig.tenantEnabled, user.superAdmin],
  );

  /** 新增Item */
  function invokeInsertTask(params: any) {
    api.save(params).then((res) => {
      FaUtils.showResponse(res, `新增${serviceName}`);
      if (res?.status !== Fa.RES_CODE.OK) {
        message.error(res?.message || '新增用户失败');
        return;
      }
      form.resetFields();
      setOpen(false);
      fetchFinish?.();
    }).catch(() => message.error('新增用户失败，请重试'));
  }

  /** 更新Item */
  function invokeUpdateTask(params: any) {
    api.update(params.id, params).then((res) => {
      FaUtils.showResponse(res, `更新${serviceName}`);
      if (res?.status !== Fa.RES_CODE.OK) {
        message.error(res?.message || '更新用户失败');
        return;
      }
      form.resetFields();
      setOpen(false);
      fetchFinish?.();
    }).catch(() => message.error('更新用户失败，请重试'));
  }

  /** 提交表单 */
  function onFinish(fieldsValue: any) {
    if (rolesLoading) {
      message.info('角色权限加载完成后才能提交');
      return;
    }
    const values = {
      ...fieldsValue,
    };
    if (record) {
      invokeUpdateTask({ ...record, ...values });
    } else {
      invokeInsertTask({ ...values });
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      if (!rolesLoading && !open) void prepareForm();
      return;
    }

    roleRequestId.current += 1;
    setRolesLoading(false);
    setOpen(false);
    form.resetFields();
  }

  const loading = useApiLoading([api.getUrl('save'), api.getUrl('update')]);
  const triggerDom = (
    <span>
      {children}
      {addBtn && (
        <Button icon={<PlusOutlined />} type="primary">
          新增用户
        </Button>
      )}
      {editBtn && (
        <TableActionButton loading={rolesLoading}>
          {rolesLoading ? '加载中' : '编辑'}
        </TableActionButton>
      )}
    </span>
  );

  return (
    <FaFullContentModal
      title={record ? (
        <span className="user-form-title">
          编辑用户信息 <code title={record.username}>@{record.username}</code>
        </span>
      ) : title}
      triggerDom={triggerDom}
      open={open}
      onOpenChange={handleOpenChange}
      okText={record ? '保存修改' : '创建用户'}
      confirmLoading={loading || rolesLoading}
      onOk={() => {
        if (!loading && !rolesLoading) form.submit();
      }}
      onCancel={() => form.resetFields()}
    >
      <Form form={form} onFinish={onFinish} className="user-form" layout="vertical">
        <aside className="user-form-sidebar">
          <div className="user-form-profile">
            <Form.Item name="img" noStyle>
              <UploadImgLocal aria-label="上传头像" />
            </Form.Item>
            <Form.Item noStyle shouldUpdate>
              {() => (
                <>
                  <strong>{form.getFieldValue('name') || '未填写姓名'}</strong>
                  {departmentName && <span>{departmentName}</span>}
                  <div className="user-form-tags">
                    {form.getFieldValue('status') ? <Tag color="success">账户有效</Tag> : <Tag>账户停用</Tag>}
                    {record?.superAdmin && <Tag color="blue">超级管理员</Tag>}
                  </div>
                </>
              )}
            </Form.Item>
          </div>
          {record && (
            <section className="user-form-audit">
              <h4>账号审计信息</h4>
              <dl>
                <dt>用户 ID</dt><dd>{record.id}</dd>
                <dt>最后在线</dt><dd>{record.lastOnlineTime || '-'}</dd>
                <dt>创建时间</dt><dd>{record.crtTime || '-'}</dd>
                <dt>更新时间</dt><dd>{record.updTime || '-'}</dd>
              </dl>
            </section>
          )}
        </aside>
        <div className="user-form-shell">
          <section>
            <header>
              <h3>基础资料</h3>
              <span>带 * 为必填项</span>
            </header>
            <div className="user-form-grid">
              <Form.Item name="departmentId" label="所属部门" rules={[{ required: true }]}>
                <DepartmentCascade onChange={(_, __, ___, path) => setDepartmentName(path.map((dept) => dept.name).join(' / '))} />
              </Form.Item>
              <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
                <Input placeholder="请输入姓名" />
              </Form.Item>
              <Form.Item name="tel" label="手机号" rules={[{ required: true }]}>
                <Input placeholder="请输入手机号，手机号不可重复" />
              </Form.Item>
              <Form.Item name="workStatus" label="工作状态" rules={[{ required: true }]}>
                <DictEnumApiSelector enumName="UserWorkStatusEnum" />
              </Form.Item>
            </div>
          </section>
          <section>
            <h3>账号与权限</h3>
            {rolesLoading && <Alert type="info" showIcon title="正在加载角色权限，完成后才能提交表单" />}
            <div className="user-form-grid">
              <Form.Item name="username" label="登录账号" rules={[{ required: true }]}>
                <Input placeholder="请输入账户，账户不可重复" />
              </Form.Item>
              {!record && (
                <Form.Item name="password" label="密码" rules={[{ required: true }]}>
                  <Input.Password placeholder="请输入密码" />
                </Form.Item>
              )}
              <Form.Item name="roleIds" label="所属角色" className={!record ? 'user-form-wide' : undefined} rules={[{ required: true }]}>
                <RbacRoleSelect mode="multiple" />
              </Form.Item>
              <div className="user-form-toggle">
                <div>
                  账户有效
                  <small>{record?.superAdmin ? '超级管理员账户必须保持有效' : '关闭后该账户将无法登录系统'}</small>
                </div>
                <Form.Item name="status" rules={[{ required: true }]} valuePropName="checked" noStyle>
                  <Switch aria-label="账户有效" disabled={record?.superAdmin === true} />
                </Form.Item>
              </div>
              <div className="user-form-toggle">
                <div>
                  后台访问权限
                  <small>允许登录管理后台</small>
                </div>
                <Form.Item name="adminEnabled" rules={[{ required: true }]} valuePropName="checked" noStyle>
                  <Switch aria-label="后台访问权限" />
                </Form.Item>
              </div>
            </div>
          </section>
          <section>
            <h3>补充资料</h3>
            <div className="user-form-grid">
              <Form.Item name="email" label="电子邮箱">
                <Input placeholder="请输入邮箱" />
              </Form.Item>
              <Form.Item name="sex" label="性别">
                <DictEnumApiRadio enumName="SexEnum" />
              </Form.Item>
              <Form.Item name="post" label="职务">
                <Input placeholder="请输入职务" />
              </Form.Item>
              <Form.Item name="description" label="备注" className="user-form-wide">
                <Input.TextArea placeholder="请输入备注信息" autoSize={{ minRows: 3, maxRows: 8 }} />
              </Form.Item>
            </div>
          </section>
        </div>
      </Form>
    </FaFullContentModal>
  );
}

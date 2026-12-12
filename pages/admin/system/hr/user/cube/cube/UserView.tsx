import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Avatar, Badge, Tag, Typography } from 'antd';
import type { ReactNode } from 'react';
import './UserView.css';
import { type Admin, FaEnums } from '@/types';

export interface UserViewProps {
  item: Admin.User;
}

function renderSex(value: Admin.User['sex']) {
  switch (value) {
    case FaEnums.SexEnum.FEMALE:
      return '女';
    case FaEnums.SexEnum.MALE:
      return '男';
    default:
      return '未知';
  }
}

function renderWorkStatus(value: Admin.User['workStatus']) {
  switch (value) {
    case FaEnums.UserWorkStatusEnum.ON_JOB:
      return <Badge status="success" text="在职" />;
    case FaEnums.UserWorkStatusEnum.ASK_LEAVE:
      return <Badge status="warning" text="请假" />;
    case FaEnums.UserWorkStatusEnum.DEPART:
      return <Badge status="error" text="离职" />;
    default:
      return '-';
  }
}

function renderBoolean(value: boolean, enabled: string, disabled: string) {
  return <Tag color={value ? 'success' : 'default'}>{value ? enabled : disabled}</Tag>;
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'user-view-wide' : undefined}>
      <dt>{label}</dt>
      <dd>{children === '' ? '-' : (children ?? '-')}</dd>
    </div>
  );
}

export default function UserView({ item }: UserViewProps) {
  const departmentId = item.departmentId;
  const lastOnline = item.lastOnlineTime || '-';
  const deleted = item.deleted ? '是' : '否';

  return (
    <div className="user-view">
      <aside>
        <div className="user-view-profile">
          <Avatar shape="square" size={80} src={item.img ? fileSaveApi.genLocalGetFilePreview(item.img) : undefined}>
            {(item.name || item.username)?.slice(0, 1)}
          </Avatar>
          <strong>{item.name || '-'}</strong>
          <span>{item.departmentName || '-'}</span>
          <div className="user-view-tags">
            {renderBoolean(item.status, '账户有效', '账户停用')}
            {item.superAdmin && <Tag color="blue">超级管理员</Tag>}
            <Tag>{item.adminEnabled ? '后台允许' : '后台禁止'}</Tag>
          </div>
        </div>
        <section>
          <h4>在线与状态</h4>
          <dl>
            <Field label="最后在线"><code>{lastOnline}</code></Field>
            <Field label="工作状态">{renderWorkStatus(item.workStatus)}</Field>
            <Field label="删除标记">{deleted}</Field>
          </dl>
        </section>
        <section>
          <h4>系统标识</h4>
          <dl>
            <Field label="用户 ID"><code>{item.id}</code></Field>
            <Field label="部门 ID">
              <code title={departmentId}>{departmentId?.length > 16 ? `${departmentId.slice(0, 8)}…${departmentId.slice(-5)}` : departmentId || '-'}</code>
            </Field>
            <Field label="创建 IP"><code>{item.crtHost || '-'}</code></Field>
            <Field label="更新 IP"><code>{item.updHost || '-'}</code></Field>
          </dl>
        </section>
      </aside>
      <div className="user-view-details">
        <section>
          <h3>基本资料</h3>
          <dl>
            <Field label="姓名">{item.name}</Field>
            <Field label="登录账户">{item.username}</Field>
            <Field label="手机号">{item.tel}</Field>
            <Field label="电子邮箱">{item.email}</Field>
            <Field label="性别">{renderSex(item.sex)}</Field>
            <Field label="生日">{item.birthday}</Field>
            <Field label="地址">{item.address}</Field>
            <Field label="头像 URL / 资源 ID">{item.img}</Field>
            <Field label="描述">{item.description}</Field>
          </dl>
        </section>
        <section>
          <h3>组织与权限</h3>
          <dl>
            <Field label="所属部门">{item.departmentName}</Field>
            <Field label="部门 ID" wide>
              {departmentId ? <Typography.Text copyable>{departmentId}</Typography.Text> : '-'}
            </Field>
            <Field label="职位">{item.postName}</Field>
            <Field label="所属角色">{item.roleNames ? <Tag color="blue">{item.roleNames}</Tag> : '-'}</Field>
            <Field label="后台访问 / 超管权限">
              <div className="user-view-tags">
                {renderBoolean(item.adminEnabled, '允许访问', '禁止访问')}
                {renderBoolean(item.superAdmin, '超级管理员：是', '超级管理员：否')}
              </div>
            </Field>
          </dl>
        </section>
        <section>
          <h3>账号状态与第三方标识</h3>
          <dl>
            <Field label="账户状态">{renderBoolean(item.status, '有效', '停用')}</Field>
            <Field label="最后在线时间">{lastOnline}</Field>
            <Field label="工作状态 / 是否删除">{renderWorkStatus(item.workStatus)} / {deleted}</Field>
            <Field label="开放平台唯一标识">{item.wxUnionId}</Field>
            <Field label="微信小程序用户标识">{item.wxMaOpenid}</Field>
          </dl>
        </section>
        <section>
          <h3>审计信息</h3>
          <dl>
            <Field label="创建时间">{item.crtTime}</Field>
            <Field label="创建用户（ID）">{item.crtName || '-'}（{item.crtUser ?? '-'}）</Field>
            <Field label="创建 IP">{item.crtHost}</Field>
            <Field label="更新时间">{item.updTime}</Field>
            <Field label="更新用户（ID）">{item.updName || '-'}（{item.updUser ?? '-'}）</Field>
            <Field label="更新 IP">{item.updHost}</Field>
          </dl>
        </section>
      </div>
    </div>
  );
}

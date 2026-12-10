import { CheckCircleOutlined, CopyOutlined, FileTextOutlined, FolderOpenOutlined, ReloadOutlined } from '@ant-design/icons';
import { FaUtils, useApiLoading } from '@fa/ui';
import { licenseApi } from '@features/fa-admin-pages/services';
import { Alert, Button, Empty, message, Skeleton, Tag, Upload } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState, type DragEvent } from 'react';
import type { Admin } from '@/types';
import './index.scss';

const MAX_LICENSE_BYTES = 64 * 1024;

const STATUS_META: Record<Admin.LicenseState, { label: string; color: string }> = {
  ACTIVE: { label: '有效', color: 'success' },
  GRACE: { label: '宽限期', color: 'warning' },
  BYPASSED: { label: '已关闭校验', color: 'warning' },
  EXPIRED: { label: '已过期', color: 'error' },
  DISABLED: { label: '已停用', color: 'error' },
  MACHINE_MISMATCH: { label: '机器码不匹配', color: 'error' },
  INVALID: { label: '无效', color: 'error' },
  TIME_ANOMALY: { label: '时间异常', color: 'error' },
  BLOCKED: { label: '已阻断', color: 'error' },
  UNCONFIGURED: { label: '未配置', color: 'error' },
};

const USABLE_STATES = new Set<Admin.LicenseState>(['ACTIVE', 'GRACE', 'BYPASSED']);

function display(value?: string | null) {
  return value || '-';
}

function formatDateTime(value?: string | null) {
  if (!value) return '-';
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm:ss') : '-';
}

function modeLabel(mode?: Admin.LicenseMode) {
  if (mode === 'ONLINE') return '在线授权';
  if (mode === 'OFFLINE') return '离线授权';
  return '-';
}

export default function LicenseManagement() {
  const [license, setLicense] = useState<Admin.LicenseStatus>();
  const [file, setFile] = useState<File>();

  const loading = useApiLoading(licenseApi.getUrl('info'));
  const refreshing = useApiLoading(licenseApi.getUrl('refresh'));
  const importing = useApiLoading(licenseApi.getUrl('import'));

  useEffect(() => {
    void fetchLicense();
  }, []);

  function fetchLicense() {
    return licenseApi.info().then((response) => setLicense(response.data));
  }

  async function handleRefresh() {
    const response = await licenseApi.refresh();
    if (response.data) {
      setLicense(response.data);
      message.success('授权刷新完成');
    } else {
      await fetchLicense();
    }
  }

  function handleBeforeUpload(uploadFile: File) {
    if (!uploadFile.name.toLowerCase().endsWith('.lic')) {
      message.error('仅支持 .lic 授权文件');
      return Upload.LIST_IGNORE;
    }
    if (uploadFile.size > MAX_LICENSE_BYTES) {
      message.error('License 文件不能超过 64 KB');
      return Upload.LIST_IGNORE;
    }
    setFile(uploadFile);
    return false;
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (importing) return;

    const { files } = event.dataTransfer;
    if (files.length > 1) {
      message.error('请选择一个 .lic 授权文件');
    } else if (files.length === 1) {
      handleBeforeUpload(files[0]);
    }
  }

  async function handleImport() {
    if (!file) return;
    const response = await licenseApi.importLicense(file);
    if (response.data) {
      setLicense(response.data);
      message.success('License 导入成功');
    } else {
      await fetchLicense();
    }
    setFile(undefined);
  }

  function copyMachineId() {
    if (license?.machineId) FaUtils.copyToClipboard(license.machineId, 'Machine ID');
  }

  const statusMeta = license ? STATUS_META[license.status] : undefined;
  const usable = license ? USABLE_STATES.has(license.status) : false;

  return (
    <div className="fa-full-content fa-license-management">
      <section className="fa-license-section">
        <header className="fa-license-heading">
          <div className="fa-license-status-title">
            <h2>授权状态</h2>
            {license && (
              <Tag className="fa-license-status-tag" color={statusMeta?.color} role="status">
                {statusMeta?.label || license.status}
              </Tag>
            )}
          </div>
          <Button icon={<ReloadOutlined />} loading={refreshing} onClick={() => void handleRefresh()}>
            重新校验
          </Button>
        </header>

        {loading ? (
          <Skeleton active />
        ) : !license ? (
          <Empty description="暂无授权信息，请重新校验" />
        ) : (
          <>
            <dl className="fa-license-grid fa-license-summary">
              <div>
                <dt>授权开关</dt>
                <dd>{license.enabled ? '已启用' : '已关闭'}</dd>
              </div>
              <div>
                <dt>授权模式</dt>
                <dd className="fa-license-mode">{modeLabel(license.mode)}</dd>
              </div>
              <div>
                <dt>当前凭证</dt>
                <dd>{license.licenseId ? '已绑定 License' : '未绑定 License'}</dd>
              </div>
            </dl>

            {!usable && (
              <Alert type="warning" showIcon title="系统授权已失效" description="请重新校验在线授权，或上传有效的离线 License。" />
            )}
            {license.status === 'GRACE' && (
              <Alert type="info" showIcon title="当前处于授权宽限期，请尽快完成在线重新校验。" />
            )}

            <dl className="fa-license-grid">
              <div>
                <dt>License ID</dt>
                <dd>{display(license.licenseId)}</dd>
              </div>
              <div>
                <dt>产品名称</dt>
                <dd>{display(license.product)}</dd>
              </div>
              <div>
                <dt>所属客户</dt>
                <dd>{display(license.customer)}</dd>
              </div>
              <div>
                <dt>签发 / 到期时间</dt>
                <dd>{formatDateTime(license.issuedAt)} / {formatDateTime(license.expireAt)}</dd>
              </div>
              <div className="fa-license-machine">
                <dt>Machine ID</dt>
                <dd>
                  <code>{display(license.machineId)}</code>
                  <Button type="link" size="small" icon={<CopyOutlined />} disabled={!license.machineId} onClick={copyMachineId}>
                    复制
                  </Button>
                </dd>
              </div>
            </dl>
          </>
        )}
      </section>

      <section className="fa-license-section">
        <header className="fa-license-heading">
          <h2>导入离线 License</h2>
          <span>仅支持 .lic 文件，大小不超过 64 KB。导入后将提交授权校验。</span>
        </header>
        <div className="fa-license-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
          <div className="fa-license-file">
            <span className="fa-license-file-icon" aria-hidden="true"><FileTextOutlined /></span>
            <div>
              <strong>拖拽 .lic 授权文件到此处，或点击「选择文件」</strong>
              <div className="fa-license-file-status" role="status">{file ? file.name : '尚未选择文件'}</div>
            </div>
          </div>
          <div className="fa-license-actions">
            <Upload key={file?.name || 'license-upload'} accept=".lic" maxCount={1} showUploadList={false} disabled={importing} beforeUpload={handleBeforeUpload}>
              <Button icon={<FolderOpenOutlined />} disabled={importing}>
                选择文件
              </Button>
            </Upload>
            <Button type="primary" icon={<CheckCircleOutlined />} loading={importing} disabled={!file} onClick={() => void handleImport()}>
              导入并替换
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

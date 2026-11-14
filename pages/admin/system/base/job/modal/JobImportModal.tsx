import { UploadOutlined } from '@ant-design/icons';
import { FaFullContentModal, FaUtils, UploadFileLocal } from '@fa/ui';
import { jobApi } from '@features/fa-admin-pages/services';
import type { JobImportPreview } from '@features/fa-admin-pages/services/base/admin/job';
import { Alert, Button, Card, Space, Statistic, Table, Typography } from 'antd';
import { useState } from 'react';

export default function JobImportModal({ fetchFinish }: { fetchFinish: () => void }) {
  const [open, setOpen] = useState(false);
  const [fileId, setFileId] = useState<string>();
  const [preview, setPreview] = useState<JobImportPreview>();
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) { setFileId(undefined); setPreview(undefined); }
  }
  async function handlePreview() {
    if (!fileId) return;
    setLoading(true);
    try { const res = await jobApi.previewImport(fileId); if (res.status === 200) setPreview(res.data); }
    finally { setLoading(false); }
  }
  async function handleCommit() {
    if (!fileId || !preview || preview.errorCount) return;
    setCommitting(true);
    try {
      const res = await jobApi.commitImport(fileId);
      FaUtils.showResponse(res, '导入定时任务');
      if (res.status === 200) { changeOpen(false); fetchFinish(); }
    } finally { setCommitting(false); }
  }
  return <FaFullContentModal title="导入定时任务" triggerDom={<Button icon={<UploadOutlined />}>导入</Button>}
    open={open} onOpenChange={changeOpen} onCancel={() => changeOpen(false)} onOk={handleCommit}
    okText="确认导入" confirmLoading={committing} showOk={Boolean(preview && preview.errorCount === 0)}>
    <Space direction="vertical" size={16} style={{ display: 'flex' }}>
      <Card size="small" title="1. 上传导入文件">
        <Space wrap>
          <UploadFileLocal value={fileId} onChange={(value) => { setFileId(typeof value === 'string' ? value : undefined); setPreview(undefined); }} accept={FaUtils.FileAccept.EXCEL} />
          <Button type="primary" disabled={!fileId} loading={loading} onClick={handlePreview}>预览校验</Button>
          <Button type="link" onClick={() => jobApi.downloadImportTemplate()}>下载导入模板</Button>
        </Space>
        <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0' }}>
          仅新增任务，同名任务不能导入；所有任务导入后均为暂停状态，请检查后手动启动。
        </Typography.Paragraph>
      </Card>
      {!preview && <Alert type="info" showIcon title="上传文件后预览校验，确认无错误后才能导入。" />}
      {preview && <Card size="small" title="2. 预览结果">
        <Space wrap><Statistic title="总行数" value={preview.totalCount} /><Statistic title="可导入" value={preview.validCount} /><Statistic title="错误" value={preview.errorCount} /></Space>
        <Alert className="fa-mt12" type={preview.errorCount ? 'error' : 'success'} showIcon title={preview.errorCount ? '存在校验错误，请修正文件后重新上传。' : '校验通过，可以确认导入。'} />
        {preview.errors.length > 0 && <Table className="fa-mt12" size="small" rowKey="rowNumber" pagination={{ pageSize: 10 }} dataSource={preview.errors} columns={[
          { title: '行号', dataIndex: 'rowNumber', width: 80 }, { title: '任务名称', dataIndex: 'jobName', width: 180 }, { title: '错误信息', dataIndex: 'message' },
        ]} />}
      </Card>}
    </Space>
  </FaFullContentModal>;
}

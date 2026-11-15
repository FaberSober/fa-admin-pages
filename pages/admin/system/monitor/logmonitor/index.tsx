import React, { useEffect, useRef, useState } from 'react';
import { Card, Tree, Empty, Spin, Button, Space, Form, DatePicker, Select } from 'antd';
import useBus from 'use-bus';
import { logMonitorApi } from '@/services';
import { DragModal, Fa, useApiLoading } from '@fa/ui';
import { sendMessage } from '@features/fa-admin-pages/layout/websocket';
import './index.scss'

/**
 * Log monitor page
 * @author xu.pengfei
 * @date 2024/11/27 17:39
 */
export default function LogMonitor() {
  const [treeData, setTreeData] = useState<Fa.TreeNode<any>[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isTail, setIsTail] = useState(true);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadForm] = Form.useForm();
  const downloading = useApiLoading([logMonitorApi.getUrl('downloadLogZip')]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastScrollTopRef = useRef<number>(0);

  useEffect(() => {
    fetchTree();
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  const toBottom = () => {
    const timer = setTimeout(scrollToBottom, 50);
  }

  const handleScroll = () => {
    if (!scrollRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;

    // Detect if scrolling up
    if (scrollTop < lastScrollTopRef.current) {
      setIsTail(false);
    }

    // Detect if scrolled to bottom (with some buffer)
    if (scrollHeight - scrollTop - clientHeight < 10) {
      setIsTail(true);
    }

    lastScrollTopRef.current = scrollTop;
  };

  // WebSocket message handler
  useBus(
    ['@@ws/RECEIVE/log-tail'],
    ({ channel, payload }: any) => {
      if (channel === selectedFile) {
        setLogs((prev) => [...prev, payload]);
        if (isTail) {
          toBottom();
        }
      }
    },
    [selectedFile, isTail]
  );

  const fetchTree = async () => {
    setLoading(true);
    try {
      const res = await logMonitorApi.listLogFiles();
      setTreeData(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (keys: any, info: any) => {
    if (keys.length > 0) {
      const node = info.node;
      // If it has children and children is not empty, it's a directory
      if (node.children && node.children.length > 0) {
        return;
      }

      const filePath = keys[0];

      // Stop previous tail
      if (selectedFile) {
        sendMessage({ type: 'log-tail', data: { action: 'stop' } });
      }

      setSelectedFile(filePath);
      setIsTail(true);
      setLoading(true);
      try {
        const res = await logMonitorApi.readLogFile(filePath, 200);
        setLogs(res.data);
        toBottom()

        // Start new tail
        sendMessage({ type: 'log-tail', data: { action: 'start', filePath } });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDownload = () => {
    if (selectedFile) {
      logMonitorApi.downloadLogFile(selectedFile);
    }
  };

  const handleBatchDownload = async (values: any) => {
    try {
      await logMonitorApi.downloadLogZip(values.type, values.dates[0].format('YYYY-MM-DD'), values.dates[1].format('YYYY-MM-DD'));
      setDownloadOpen(false);
    } catch {
      // 请求层统一提示下载错误。
    }
  };

  const handleViewAll = async () => {
    if (selectedFile) {
      setIsTail(true);
      setLoading(true);
      try {
        // Read 10,000 lines as "all" for safety, or increase as needed
        const res = await logMonitorApi.readLogFile(selectedFile, 10000);
        setLogs(res.data);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="fa-full-content-p12 fa-flex-row fa-gap12">
      {/* 左侧展示目录文件树 */}
      <Card
        className="fa-content fa-flex-column fa-spin-full"
        style={{ width: 350 }}
        title="日志文件"
        extra={<Button size="small" onClick={() => setDownloadOpen(true)}>批量下载</Button>}
        styles={{ body: { padding: 0, overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column' } }}
      >
        <Spin spinning={loading} wrapperClassName="fa-flex-1 fa-flex-column fa-overflow-hidden fa-full fa-relative" style={{ height: '100%' }}>
          <div className="fa-full fa-scroll" style={{ padding: 12 }}>
            {treeData.length > 0 ? (
              <Tree
                treeData={treeData}
                fieldNames={{ title: 'name', key: 'id', children: 'children' }}
                onSelect={handleSelect}
                // defaultExpandAll
                titleRender={(node: any) => (
                  <Space>
                    <span>{node.name}</span>
                    {!node.children && node.sourceData?.sizeStr && (
                      <span style={{ color: '#999', fontSize: 12 }}>({node.sourceData.sizeStr})</span>
                    )}
                  </Space>
                )}
              />
            ) : (
              <Empty />
            )}
          </div>
        </Spin>
      </Card>

      <DragModal title="批量下载日志" open={downloadOpen} onOk={() => downloadForm.submit()} confirmLoading={downloading} onCancel={() => setDownloadOpen(false)}>
        <Form form={downloadForm} layout="vertical" initialValues={{ type: 'error' }} onFinish={handleBatchDownload}>
          <Form.Item name="type" label="日志类型" rules={[{ required: true, message: '请选择日志类型' }]}>
            <Select options={[{ value: 'error', label: 'ERROR 日志' }, { value: 'total', label: '全部日志' }]} />
          </Form.Item>
          <Form.Item name="dates" label="日期范围（包含起止日期）" rules={[{ required: true, message: '请选择日期范围' }]}>
            <DatePicker.RangePicker />
          </Form.Item>
        </Form>
      </DragModal>

      {/* 右侧展示选中的日志文件 */}
      <Card
        className="fa-content fa-flex-1 fa-flex-column"
        title={selectedFile || '请选择日志文件'}
        extra={
          <Space>
            <Button size="small" disabled={!selectedFile} onClick={handleViewAll}>查看全部</Button>
            <Button size="small" disabled={!selectedFile} onClick={handleDownload}>下载</Button>
            <Button size="small" type={isTail ? 'primary' : 'default'} onClick={() => setIsTail(!isTail)}>
              {isTail ? '自动出屏: 开' : '自动出屏: 关'}
            </Button>
            <Button size="small" onClick={() => setLogs([])}>清屏</Button>
          </Space>
        }
        styles={{
          body: { padding: 0, position: 'relative', display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }
        }}
      >
        <div
          ref={scrollRef}
          className="fa-log-monitor-container fa-full-content"
          onScroll={handleScroll}
        >
          {logs.length > 0 ? (
            logs.map((log, index) => (
              <div key={index} className="fa-log-line fa-break-word fa-hover">
                {log}
              </div>
            ))
          ) : (
            <div className="fa-log-empty">暂无日志信息...</div>
          )}
        </div>
      </Card>
    </div>
  );
}

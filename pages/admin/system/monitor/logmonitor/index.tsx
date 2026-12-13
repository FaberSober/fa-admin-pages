import { logMonitorApi } from '@/services';
import {
  CaretDownOutlined,
  ClearOutlined,
  CopyOutlined,
  DownloadOutlined,
  DownOutlined,
  FileTextOutlined,
  FilterOutlined,
  FolderOpenOutlined,
  FolderOutlined,
  ReloadOutlined,
  SearchOutlined,
  UpOutlined,
  VerticalAlignBottomOutlined,
} from '@ant-design/icons';
import { DragModal, FaUtils, useApiLoading } from '@fa/ui';
import { sendMessage } from '@features/fa-admin-pages/layout/websocket';
import { Button, DatePicker, Empty, Form, Input, Segmented, Select, Space, Spin, Splitter, Tag, Tree } from 'antd';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import useBus from 'use-bus';
import {
  type LogLevel,
  type LogTreeNode,
  buildLogTree,
  filterLogLines,
  filterLogTree,
  formatBytes,
} from './logMonitorUtils';
import './index.scss';

const DEFAULT_LINES = 200;
const VIEW_ALL_LINES = 10000;

const LOG_LEVEL_OPTIONS: { label: string; value: LogLevel }[] = [
  { label: '全部', value: 'ALL' },
  { label: 'ERROR', value: 'ERROR' },
  { label: 'WARN', value: 'WARN' },
  { label: 'INFO', value: 'INFO' },
];

function findNodeByPath(nodes: LogTreeNode[], path?: string): LogTreeNode | undefined {
  if (!path) return undefined;
  for (const node of nodes) {
    if (node.path === path) return node;
    if (node.children?.length) {
      const matched = findNodeByPath(node.children, path);
      if (matched) return matched;
    }
  }
  return undefined;
}

/**
 * 日志监控页
 * @author xu.pengfei
 * @date 2024/11/27 17:39
 */
export default function LogMonitor() {
  const [rawTree, setRawTree] = useState<LogTreeNode[]>([]);
  const [treeStats, setTreeStats] = useState({ totalFiles: 0, totalDirs: 0, totalSize: 0, allDirKeys: [] as string[] });
  const [loadingTree, setLoadingTree] = useState(false);
  const [treeError, setTreeError] = useState(false);

  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);

  const [selectedFile, setSelectedFile] = useState<string>();
  const [readLines, setReadLines] = useState(DEFAULT_LINES);
  const [logs, setLogs] = useState<string[]>([]);
  const [loadingLog, setLoadingLog] = useState(false);
  const [logError, setLogError] = useState(false);
  const [isTail, setIsTail] = useState(true);

  const [logLevel, setLogLevel] = useState<LogLevel>('ALL');
  const [contentFilter, setContentFilter] = useState('');

  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadForm] = Form.useForm();
  const downloading = useApiLoading([logMonitorApi.getUrl('downloadLogZip')]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastScrollTopRef = useRef(0);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const logRequestRef = useRef(0);
  const selectedFileRef = useRef<string | undefined>(undefined);

  const filteredTree = useMemo(() => filterLogTree(rawTree, keyword), [rawTree, keyword]);
  const selectedNode = useMemo(() => findNodeByPath(rawTree, selectedFile), [rawTree, selectedFile]);
  const visibleLogs = useMemo(() => filterLogLines(logs, logLevel, contentFilter), [logs, logLevel, contentFilter]);

  useEffect(() => {
    selectedFileRef.current = selectedFile;
  }, [selectedFile]);

  useEffect(() => {
    fetchTree();
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      if (selectedFileRef.current) {
        sendMessage({ type: 'log-tail', data: { action: 'stop' } });
      }
    };
  }, []);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior,
      });
    }
  };

  const scheduleScrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => scrollToBottom(behavior), 50);
  };

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;

    if (scrollTop < lastScrollTopRef.current) {
      setIsTail(false);
    }
    if (scrollHeight - scrollTop - clientHeight < 10) {
      setIsTail(true);
    }
    lastScrollTopRef.current = scrollTop;
  };

  useBus(
    ['@@ws/RECEIVE/log-tail'],
    ({ channel, payload }: any) => {
      if (channel === selectedFile) {
        setLogs((prev) => [...prev, payload]);
        if (isTail) {
          scheduleScrollToBottom();
        }
      }
    },
    [selectedFile, isTail],
  );

  const fetchTree = async () => {
    setLoadingTree(true);
    setTreeError(false);
    try {
      const res = await logMonitorApi.listLogFiles();
      const built = buildLogTree(res.data || []);
      setRawTree(built.tree);
      setTreeStats({
        totalFiles: built.totalFiles,
        totalDirs: built.totalDirs,
        totalSize: built.totalSize,
        allDirKeys: built.allDirKeys,
      });
    } catch {
      setTreeError(true);
    } finally {
      setLoadingTree(false);
    }
  };

  const loadLogContent = async (filePath: string, lines = DEFAULT_LINES, restartTail = true) => {
    const requestId = ++logRequestRef.current;
    if (restartTail && selectedFileRef.current && selectedFileRef.current !== filePath) {
      sendMessage({ type: 'log-tail', data: { action: 'stop' } });
    }

    setSelectedFile(filePath);
    setReadLines(lines);
    setIsTail(true);
    setLoadingLog(true);
    setLogError(false);

    try {
      const res = await logMonitorApi.readLogFile(filePath, lines);
      if (requestId !== logRequestRef.current) return;
      setLogs(res.data || []);
      scheduleScrollToBottom('auto');
      if (restartTail) {
        sendMessage({ type: 'log-tail', data: { action: 'start', filePath } });
      }
    } catch {
      if (requestId === logRequestRef.current) {
        setLogError(true);
      }
    } finally {
      if (requestId === logRequestRef.current) {
        setLoadingLog(false);
      }
    }
  };

  const handleSearch = (nextValue = keywordInput) => {
    const trimmed = nextValue.trim();
    setKeyword(trimmed);
    if (trimmed) {
      const filtered = filterLogTree(rawTree, trimmed);
      setExpandedKeys(filtered.expandedKeys);
    }
  };

  const handleSelect = (keys: React.Key[], info: any) => {
    if (!keys.length) return;
    const node = info.node as LogTreeNode;
    if (node.isDir) return;
    loadLogContent(node.path, DEFAULT_LINES, true);
  };

  const handleBatchDownload = async (values: any) => {
    try {
      await logMonitorApi.downloadLogZip(
        values.type,
        values.dates[0].format('YYYY-MM-DD'),
        values.dates[1].format('YYYY-MM-DD'),
      );
      setDownloadOpen(false);
    } catch {
      // 请求层统一提示下载错误。
    }
  };

  const handleCopyVisibleLogs = () => {
    const content = visibleLogs.map((item) => item.text).join('\n');
    FaUtils.copyToClipboard(content, '日志内容');
  };

  const toggleTail = () => {
    setIsTail((prev) => {
      const next = !prev;
      if (next) scheduleScrollToBottom();
      return next;
    });
  };

  const hasKeyword = keyword.length > 0;
  const displayedTree = filteredTree.tree;
  const treeEmptyDescription = loadingTree
    ? '正在加载日志文件列表'
    : treeError
      ? '读取日志文件列表失败'
      : hasKeyword
        ? '未找到匹配的日志文件'
        : '暂无日志文件';

  return (
    <div className="fa-full-content log-monitor-page">
      <header className="log-monitor-toolbar">
        <h1 className="log-monitor-title">日志监控</h1>
        <div className="log-monitor-search">
          <Input
            allowClear
            aria-label="搜索日志文件"
            value={keywordInput}
            onChange={(e) => {
              const val = e.target.value;
              setKeywordInput(val);
              if (!val.trim() && keyword) {
                handleSearch('');
              }
            }}
            onPressEnter={() => handleSearch()}
            placeholder="搜索日志文件名或路径"
            prefix={<SearchOutlined />}
          />
          <Button type="primary" loading={loadingTree} onClick={() => handleSearch()}>搜索</Button>
        </div>
        <Space wrap size={8}>
          <Button icon={<ReloadOutlined />} loading={loadingTree} onClick={fetchTree}>刷新</Button>
          <Button icon={<DownloadOutlined />} onClick={() => setDownloadOpen(true)}>批量下载</Button>
        </Space>
        <div className="log-monitor-stats">
          <Tag>文件数 <code>{treeStats.totalFiles.toLocaleString('zh-CN')}</code></Tag>
          {hasKeyword && <Tag color="gold">匹配文件 <code>{filteredTree.matchedFiles.toLocaleString('zh-CN')}</code></Tag>}
          <Tag color="blue">总大小 <code>{formatBytes(treeStats.totalSize)}</code></Tag>
        </div>
      </header>

      <Splitter className="log-monitor-splitter">
        <Splitter.Panel defaultSize="29%" min="22%" max="45%">
          <section className="log-monitor-list" aria-label="日志文件列表">
            <div className="log-monitor-list-header">
              <div className="log-monitor-list-actions">
                <span>日志文件</span>
                <Space size={4}>
                  <Button
                    size="small"
                    icon={<DownOutlined />}
                    disabled={!treeStats.allDirKeys.length || expandedKeys.length >= treeStats.allDirKeys.length}
                    onClick={() => setExpandedKeys(treeStats.allDirKeys)}
                  >
                    展开全部
                  </Button>
                  <Button
                    size="small"
                    icon={<UpOutlined />}
                    disabled={!expandedKeys.length}
                    onClick={() => setExpandedKeys([])}
                  >
                    收起全部
                  </Button>
                </Space>
              </div>
            </div>

            <div className="log-monitor-tree">
              <Spin spinning={loadingTree}>
                {displayedTree.length ? (
                  <Tree
                    switcherIcon={({ isLeaf }) => (isLeaf ? null : <CaretDownOutlined />)}
                    blockNode
                    expandAction="click"
                    expandedKeys={expandedKeys}
                    autoExpandParent={false}
                    selectedKeys={selectedFile ? [selectedFile] : []}
                    treeData={displayedTree}
                    onExpand={(keys) => setExpandedKeys(keys)}
                    onSelect={handleSelect}
                    titleRender={(data) => {
                      const node = data as LogTreeNode;
                      const isErrorFile = !node.isDir && /error/i.test(node.title);
                      return (
                        <span className="log-monitor-tree-main" title={node.path}>
                          {node.isDir ? (
                            expandedKeys.includes(node.key)
                              ? <FolderOpenOutlined className="log-monitor-folder" />
                              : <FolderOutlined className="log-monitor-folder" />
                          ) : (
                            <FileTextOutlined className="log-monitor-file-icon" />
                          )}
                          <span className="log-monitor-tree-name">{node.title}</span>
                          {node.isDir && (
                            <span className="log-monitor-group-count">{node.fileCount.toLocaleString('zh-CN')}</span>
                          )}
                          {!node.isDir && (
                            <>
                              <span className="log-monitor-tree-metadata">
                                {isErrorFile && <Tag color="red">ERROR</Tag>}
                                <Tag className="log-monitor-tree-size">{node.sizeStr || '--'}</Tag>
                              </span>
                              <span className="log-monitor-tree-actions">
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<ReloadOutlined />}
                                  aria-label="重新读取日志"
                                  title="重新读取"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    loadLogContent(node.path, DEFAULT_LINES, true);
                                  }}
                                />
                                <Button
                                  type="text"
                                  size="small"
                                  icon={<DownloadOutlined />}
                                  aria-label="下载日志文件"
                                  title="下载"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    logMonitorApi.downloadLogFile(node.path);
                                  }}
                                />
                              </span>
                            </>
                          )}
                        </span>
                      );
                    }}
                  />
                ) : (
                  <Empty description={treeEmptyDescription}>
                    {treeError && <Button onClick={fetchTree}>重试</Button>}
                  </Empty>
                )}
              </Spin>
            </div>

            <footer className="log-monitor-list-footer">
              <span aria-live="polite">
                {hasKeyword
                  ? `匹配 ${filteredTree.matchedFiles.toLocaleString('zh-CN')} / ${treeStats.totalFiles.toLocaleString('zh-CN')} 个文件`
                  : `共 ${treeStats.totalDirs.toLocaleString('zh-CN')} 个目录 · ${treeStats.totalFiles.toLocaleString('zh-CN')} 个文件`}
              </span>
            </footer>
          </section>
        </Splitter.Panel>

        <Splitter.Panel>
          <section className="log-monitor-detail" aria-label="日志内容">
            {selectedFile && (
              <header className="log-monitor-detail-header">
                <h2 title={selectedFile}>{selectedFile}</h2>
                <Button size="small" icon={<CopyOutlined />} onClick={() => FaUtils.copyToClipboard(selectedFile, '文件路径')}>复制</Button>
                <Space wrap size={8} className="log-monitor-detail-actions">
                  <Button
                    size="small"
                    icon={<ReloadOutlined />}
                    loading={loadingLog}
                    onClick={() => loadLogContent(selectedFile, readLines, false)}
                  >
                    刷新
                  </Button>
                  <Button
                    size="small"
                    loading={loadingLog && readLines === VIEW_ALL_LINES}
                    onClick={() => loadLogContent(selectedFile, VIEW_ALL_LINES, false)}
                  >
                    查看全部
                  </Button>
                  <Button
                    size="small"
                    icon={<DownloadOutlined />}
                    onClick={() => logMonitorApi.downloadLogFile(selectedFile)}
                  >
                    下载
                  </Button>
                </Space>
              </header>
            )}

            <div className="log-monitor-detail-body">
              {!selectedFile ? (
                <Empty description="选择左侧日志文件后查看实时日志" className="log-monitor-empty" />
              ) : (
                <>
                  <dl className="log-monitor-metadata">
                    <div><dt>大小</dt><dd>{selectedNode?.sizeStr || '--'}</dd></div>
                    <div>
                      <dt>已加载</dt>
                      <dd>
                        {logLevel !== 'ALL' || contentFilter.trim()
                          ? `${visibleLogs.length.toLocaleString('zh-CN')} / ${logs.length.toLocaleString('zh-CN')} 行`
                          : `${logs.length.toLocaleString('zh-CN')} 行`}
                      </dd>
                    </div>
                    <div>
                      <dt>实时追踪</dt>
                      <dd>
                        <Tag color={isTail ? 'green' : undefined}>{isTail ? '自动滚屏中' : '已暂停滚屏'}</Tag>
                      </dd>
                    </div>
                  </dl>

                  <header className="log-monitor-detail-toolbar">
                    <strong>日志内容</strong>
                    <Segmented
                      size="small"
                      aria-label="日志级别筛选"
                      value={logLevel}
                      options={LOG_LEVEL_OPTIONS}
                      onChange={(val) => setLogLevel(val as LogLevel)}
                    />
                    <Input
                      className="log-monitor-content-filter"
                      size="small"
                      allowClear
                      prefix={<FilterOutlined />}
                      aria-label="筛选日志内容"
                      placeholder="筛选日志内容"
                      value={contentFilter}
                      onChange={(e) => setContentFilter(e.target.value)}
                    />
                    <Space size={6} className="log-monitor-viewer-actions">
                      <Button
                        size="small"
                        type={isTail ? 'primary' : 'default'}
                        icon={<VerticalAlignBottomOutlined />}
                        onClick={toggleTail}
                      >
                        自动滚屏
                      </Button>
                      <Button
                        size="small"
                        icon={<CopyOutlined />}
                        disabled={!visibleLogs.length}
                        onClick={handleCopyVisibleLogs}
                      >
                        复制
                      </Button>
                      <Button
                        size="small"
                        icon={<ClearOutlined />}
                        disabled={!logs.length}
                        onClick={() => setLogs([])}
                      >
                        清屏
                      </Button>
                    </Space>
                  </header>

                  <Spin spinning={loadingLog} classNames={{ root: 'log-monitor-viewer-spin' }}>
                    <div
                      ref={scrollRef}
                      className="log-monitor-viewer"
                      onScroll={handleScroll}
                    >
                      {logError ? (
                        <Empty description="读取日志内容失败" className="log-monitor-empty">
                          <Button onClick={() => loadLogContent(selectedFile, readLines, false)}>重试</Button>
                        </Empty>
                      ) : visibleLogs.length > 0 ? (
                        visibleLogs.map((line) => (
                          <div
                            key={line.index}
                            className={`log-monitor-line${line.level !== 'OTHER' ? ` log-monitor-line-${line.level.toLowerCase()}` : ''}`}
                          >
                            <span className="log-monitor-line-no">{line.index}</span>
                            <span className="log-monitor-line-text">{line.text}</span>
                          </div>
                        ))
                      ) : (
                        <Empty
                          description={logs.length > 0 ? '当前筛选条件下暂无匹配日志' : '暂无日志信息'}
                          className="log-monitor-empty"
                        />
                      )}
                    </div>
                  </Spin>
                </>
              )}
            </div>
          </section>
        </Splitter.Panel>
      </Splitter>

      <DragModal
        title="批量下载日志"
        open={downloadOpen}
        onOk={() => downloadForm.submit()}
        confirmLoading={downloading}
        onCancel={() => setDownloadOpen(false)}
      >
        <Form form={downloadForm} layout="vertical" initialValues={{ type: 'error' }} onFinish={handleBatchDownload}>
          <Form.Item name="type" label="日志类型" rules={[{ required: true, message: '请选择日志类型' }]}>
            <Select options={[{ value: 'error', label: 'ERROR 日志' }, { value: 'total', label: '全部日志' }]} />
          </Form.Item>
          <Form.Item name="dates" label="日期范围（包含起止日期）" rules={[{ required: true, message: '请选择日期范围' }]}>
            <DatePicker.RangePicker />
          </Form.Item>
        </Form>
      </DragModal>
    </div>
  );
}

import {
  CaretDownOutlined,
  CopyOutlined,
  DeleteOutlined,
  FolderOpenOutlined,
  FolderOutlined,
  MinusSquareOutlined,
  PlusSquareOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { FaDateUtils, FaUtils } from '@fa/ui';
import { redisApi } from '@features/fa-admin-pages/services';
import { Button, Empty, Input, Modal, message, Space, Spin, Splitter, Table, Tabs, Tag, Tooltip, Tree } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { DataNode } from 'antd/es/tree';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Admin } from '@/types';
import { RedisEntries, RedisStringValue } from './components/RedisValue';
import './index.scss';

type RedisTreeNode = Omit<DataNode, 'title' | 'children'> & {
  title: string;
  children?: RedisTreeNode[];
  prefix?: string;
  keyCount?: number;
  metadata?: NonNullable<Admin.RedisKeyTreePage['keyMetadata']>[string];
  more?: { prefix: string; cursor: string };
};

const TYPE_COLORS: Record<string, string> = {
  string: 'blue',
  hash: 'orange',
  list: 'cyan',
  set: 'gold',
  zset: 'geekblue',
  stream: 'lime',
};

function formatStreamTime(timestamp: number | string) {
  const date = new Date(Number(timestamp));
  return Number.isNaN(date.getTime()) ? '--' : date.toLocaleString('zh-CN', { hour12: false });
}

function formatTtl(value?: number | string) {
  if (value === undefined || (typeof value === 'string' && !value.trim())) return '--';
  const ttlSeconds = Number(value);
  if (ttlSeconds === -1) return '永久';
  if (!Number.isFinite(ttlSeconds) || ttlSeconds < 0) return '--';
  const precision = ttlSeconds >= 86400 ? 3600 : ttlSeconds >= 3600 ? 60 : 1;
  return FaDateUtils.formatDuration(Math.floor(ttlSeconds / precision) * precision);
}

function buildTreeData(pages: Record<string, Admin.RedisKeyTreePage>, prefix = ''): RedisTreeNode[] {
  const page = pages[prefix];
  if (!page) return [];

  const nodes = page.nodes.map<RedisTreeNode>((node) => {
    if (node.prefix == null) {
      return {
        key: node.id,
        title: node.name || '（空）',
        isLeaf: true,
        metadata: page.keyMetadata?.[node.id],
      };
    }
    return {
      key: node.id,
      className: 'redis-monitor-tree-directory',
      title: node.name || '（空）',
      prefix: node.prefix,
      keyCount: node.keyCount ?? 0,
      isLeaf: false,
      selectable: false,
      disableCheckbox: true,
      children: buildTreeData(pages, node.prefix),
    };
  });
  if (page.nextCursor) {
    nodes.push({
      key: `more:${prefix}`,
      title: '加载更多',
      isLeaf: true,
      selectable: false,
      checkable: false,
      more: { prefix, cursor: page.nextCursor },
    });
  }
  return nodes;
}

function collectDirNodes(nodes: RedisTreeNode[]): Array<{ key: React.Key; prefix: string }> {
  return nodes.flatMap((node) => (node.prefix !== undefined ? [{ key: node.key, prefix: node.prefix }, ...collectDirNodes(node.children || [])] : []));
}

/**
 * Redis本地管理页
 * @author xu.pengfei
 * @date 2022/11/29
 */
export default function Redis() {
  const [overview, setOverview] = useState<Admin.RedisOverview>();
  const [keyword, setKeyword] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [pages, setPages] = useState<Record<string, Admin.RedisKeyTreePage>>({});
  const [pendingBranches, setPendingBranches] = useState<Set<string>>(new Set());
  const [gettingAll, setGettingAll] = useState(false);
  const treeData = useMemo(() => buildTreeData(pages), [pages]);
  const treeRequest = useRef(0);
  const pendingRequests = useRef(new Set<string>());
  const detailRequest = useRef(0);
  const [selectedKey, setSelectedKey] = useState<string>();
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [detail, setDetail] = useState<Admin.RedisKeyDetail>();
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [listError, setListError] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const discoveredPrefixes = ['', ...Object.values(pages).flatMap((page) => page.nodes.flatMap((node) => (node.prefix == null ? [] : [node.prefix])))];
  const nextPrefix = pages[''] && discoveredPrefixes.find((prefix) => !pages[prefix] || pages[prefix].nextCursor);
  const loadedKeys = Object.values(pages).reduce((total, page) => total + page.nodes.filter((node) => node.key != null).length, 0);

  useEffect(() => {
    fetchOverview();
    fetchKeys('');
  }, []);

  async function fetchOverview() {
    const res = await redisApi.overview();
    setOverview(res.data);
  }

  async function fetchKeys(nextKeyword = keyword, refresh = false) {
    const request = ++treeRequest.current;
    pendingRequests.current.clear();
    setGettingAll(false);
    setPendingBranches(new Set());
    setLoadingList(true);
    setListError(false);
    setPages({});
    setExpandedKeys([]);
    setCheckedKeys([]);
    detailRequest.current += 1;
    setLoadingDetail(false);
    setSelectedKey(undefined);
    setDetail(undefined);
    try {
      const { data } = await redisApi.keyTree(nextKeyword, '', undefined, refresh);
      if (!data) throw new Error('读取 Key 目录失败');
      if (request === treeRequest.current) setPages({ '': data });
    } catch {
      if (request === treeRequest.current) setListError(true);
    } finally {
      if (request === treeRequest.current) setLoadingList(false);
    }
  }

  async function fetchBranch(prefix: string, cursor?: string, refresh = false) {
    if (pendingRequests.current.has(prefix)) return;
    const request = treeRequest.current;
    pendingRequests.current.add(prefix);
    setPendingBranches(new Set(pendingRequests.current));
    try {
      const { data } = await redisApi.keyTree(keyword, prefix, cursor, refresh);
      if (!data) throw new Error('读取 Key 目录失败');
      if (request !== treeRequest.current) return;
      setPages((current) => {
        const previous = cursor ? (current[prefix]?.nodes ?? []) : [];
        const nodes = new Map([...previous, ...data.nodes].map((node) => [node.id, node]));
        const pages = refresh ? Object.fromEntries(Object.entries(current).filter(([path]) => !path.startsWith(prefix))) : current;
        const keyMetadata = { ...(cursor ? current[prefix]?.keyMetadata : undefined), ...data.keyMetadata };
        return { ...pages, [prefix]: { ...data, nodes: [...nodes.values()], keyMetadata } };
      });
      if (refresh) {
        setExpandedKeys((keys) => keys.filter((key) => key === `group:${prefix}` || !String(key).startsWith(`group:${prefix}`)));
      }
      return data;
    } catch {
      if (request !== treeRequest.current) return;
      if (!cursor) {
        setExpandedKeys((current) => current.filter((key) => key !== `group:${prefix}`));
      }
      message.error('读取 Key 目录失败，请重试');
    } finally {
      if (request === treeRequest.current) {
        pendingRequests.current.delete(prefix);
        setPendingBranches(new Set(pendingRequests.current));
      }
    }
  }

  async function fetchAllBranches() {
    const request = treeRequest.current;
    const queue = new Set(discoveredPrefixes);
    setGettingAll(true);
    try {
      for (const prefix of queue) {
        let page = pages[prefix];
        while (!page || page.nextCursor) {
          if (request !== treeRequest.current) return;
          const result = await fetchBranch(prefix, page?.nextCursor ?? undefined);
          if (!result) return;
          page = result;
          for (const node of result.nodes) {
            if (node.prefix != null) queue.add(node.prefix);
          }
        }
      }
    } finally {
      if (request === treeRequest.current) setGettingAll(false);
    }
  }

  async function fetchDetail(key: string) {
    const request = ++detailRequest.current;
    setLoadingDetail(true);
    try {
      const res = await redisApi.detail(key);
      if (request === detailRequest.current) setDetail(res.data);
    } catch (e: any) {
      if (request !== detailRequest.current) return;
      setDetail(undefined);
      message.error(e?.message || '读取详情失败');
    } finally {
      if (request === detailRequest.current) setLoadingDetail(false);
    }
  }

  function handleSearch() {
    const nextKeyword = keywordInput.trim();
    setKeyword(nextKeyword);
    fetchKeys(nextKeyword);
  }

  function handleSelect(keys: React.Key[]) {
    const nodeKey = keys[0];
    if (typeof nodeKey !== 'string' || !nodeKey.startsWith('key:')) return;
    const key = nodeKey.slice(4);
    if (selectedKey === key) return;
    setSelectedKey(key);
    setDetail(undefined);
    fetchDetail(key);
  }

  function handleCheck(keys: React.Key[] | { checked: React.Key[] }) {
    const nodeKeys = Array.isArray(keys) ? keys : keys.checked;
    setCheckedKeys(nodeKeys.flatMap((key) => (typeof key === 'string' && key.startsWith('key:') ? [key.slice(4)] : [])));
  }

  async function deleteOne(key: string) {
    setDeleting(true);
    try {
      await redisApi.deleteKey(key);
      message.success('删除成功');
      if (selectedKey === key) {
        setSelectedKey(undefined);
        setDetail(undefined);
      }
      await Promise.all([fetchOverview(), fetchKeys()]);
    } finally {
      setDeleting(false);
    }
  }

  function confirmDeleteOne(key: string) {
    Modal.confirm({
      title: '确认删除当前 Key？',
      content: key,
      okButtonProps: { danger: true },
      onOk: () => deleteOne(key),
    });
  }

  function confirmDeleteBatch(keys = checkedKeys, prefix?: string) {
    Modal.confirm({
      title: `确认批量删除 ${keys.length} 个 Key？`,
      content:
        prefix === undefined ? '该操作不可恢复，请确认当前筛选结果和选中项。' : `将删除目录 ${prefix} 下当前搜索匹配的 ${keys.length} 个 Key，操作不可恢复。`,
      okButtonProps: { danger: true },
      onOk: async () => {
        setDeleting(true);
        try {
          await redisApi.batchDelete(keys);
          message.success('批量删除成功');
          setSelectedKey(undefined);
          setDetail(undefined);
          await Promise.all([fetchOverview(), fetchKeys()]);
        } finally {
          setDeleting(false);
        }
      },
    });
  }

  async function confirmDeleteDirectory(prefix: string) {
    const request = treeRequest.current;
    const keys = new Set<string>();
    const directories = new Set([prefix]);
    setDeleting(true);
    try {
      for (const directory of directories) {
        let cursor: string | undefined;
        do {
          const { data } = await redisApi.keyTree(keyword, directory, cursor);
          if (request !== treeRequest.current) return;
          if (!data) throw new Error('读取目录失败');
          for (const node of data.nodes) {
            if (node.prefix != null) directories.add(node.prefix);
            if (node.key != null && node.key.startsWith(prefix)) keys.add(node.key);
          }
          cursor = data.nextCursor ?? undefined;
        } while (cursor);
      }
      if (keys.size) confirmDeleteBatch([...keys], prefix);
      else message.info('目录中没有匹配的 Key');
    } catch {
      if (request === treeRequest.current) message.error('读取目录失败，请重试');
    } finally {
      setDeleting(false);
    }
  }

  const streamFieldNames = Array.from(new Set((detail?.streamEntries || []).flatMap((entry) => Object.keys(entry.fields || {}))));
  const streamColumns: ColumnsType<Admin.RedisStreamEntry> = [
    {
      title: 'Entry ID',
      dataIndex: 'id',
      fixed: 'left',
      width: 190,
      render: (id: string, record) => (
        <div className="redis-monitor-stream-id">
          <span>{formatStreamTime(record.timestamp)}</span>
          <span>{id}</span>
        </div>
      ),
    },
    ...streamFieldNames.map((field) => ({
      title: field,
      key: field,
      width: 180,
      render: (_: unknown, record: Admin.RedisStreamEntry) => (
        <div className="redis-monitor-cell" title={record.fields?.[field]}>
          {record.fields?.[field] || '--'}
        </div>
      ),
    })),
  ];
  const streamTableWidth = 190 + streamFieldNames.length * 180;
  const consumerGroupColumns: ColumnsType<Admin.RedisStreamConsumerGroup> = [
    { title: '消费组', dataIndex: 'name', fixed: 'left', width: 180 },
    { title: '消费者', dataIndex: 'consumers', width: 100 },
    { title: 'Pending', dataIndex: 'pending', width: 100 },
    { title: '最后投递 ID', dataIndex: 'lastDeliveredId', width: 190, render: (value?: string) => value || '--' },
    { title: '已读取', dataIndex: 'entriesRead', width: 100 },
    { title: 'Lag', dataIndex: 'lag', width: 100 },
  ];

  const dirNodes = useMemo(() => collectDirNodes(treeData), [treeData]);
  const branchKeys = useMemo(() => dirNodes.map((n) => n.key), [dirNodes]);
  const hasBranches = branchKeys.length > 0;
  const expandedSet = new Set(expandedKeys);
  const allExpanded = hasBranches && branchKeys.every((key) => expandedSet.has(key));
  const toggleLabel = allExpanded ? '全部折叠' : '全部展开';

  function toggleExpandAll() {
    if (allExpanded) {
      setExpandedKeys([]);
      return;
    }
    setExpandedKeys(branchKeys);
    if (!gettingAll) {
      for (const { prefix } of dirNodes) {
        if (!pages[prefix]) void fetchBranch(prefix);
      }
    }
  }

  return (
    <div className="fa-full-content redis-monitor-page">
      <header className="redis-monitor-toolbar">
        <h1 className="redis-monitor-title">Redis 管理</h1>
        <div className="redis-monitor-search">
          <Input
            allowClear
            aria-label="搜索 Redis Key"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onPressEnter={handleSearch}
            placeholder="输入 key 关键字或 * 通配符"
            prefix={<SearchOutlined />}
          />
          <Button type="primary" loading={loadingList} onClick={handleSearch}>
            搜索
          </Button>
        </div>
        <Space wrap size={8}>
          <Button
            icon={<ReloadOutlined />}
            loading={loadingList}
            onClick={() => {
              fetchOverview();
              fetchKeys(keyword, true);
            }}
          >
            刷新
          </Button>
          <Button danger icon={<DeleteOutlined />} disabled={!checkedKeys.length} loading={deleting} onClick={() => confirmDeleteBatch()}>
            {checkedKeys.length ? `删除选中 (${checkedKeys.length})` : '删除选中'}
          </Button>
        </Space>
        <div className="redis-monitor-stats">
          <Tag color="blue">
            前缀 <code>{overview?.redisPrefix || '--'}</code>
          </Tag>
          <Tag>
            总 Key <code>{overview?.dbSize.toLocaleString('zh-CN') ?? '--'}</code>
          </Tag>
          <Tag color="gold">
            匹配 Key <code>{pages['']?.matchedKeys.toLocaleString('zh-CN') ?? '--'}</code>
          </Tag>
        </div>
      </header>

      <Splitter className="redis-monitor-splitter">
        <Splitter.Panel defaultSize="29%" min="22%" max="45%">
          <section className="redis-monitor-list" aria-label="Key 列表">
            <div className="redis-monitor-list-header">
              <div className="redis-monitor-list-actions">
                <span>Key 列表</span>
                <Space size={2}>
                  <Tooltip title="刷新">
                    <Button
                      type="text"
                      size="small"
                      aria-label="刷新"
                      icon={<ReloadOutlined />}
                      loading={loadingList}
                      onClick={() => {
                        fetchOverview();
                        fetchKeys(keyword, true);
                      }}
                    />
                  </Tooltip>
                  <Tooltip title={toggleLabel}>
                    <Button
                      type="text"
                      size="small"
                      aria-label={toggleLabel}
                      disabled={!hasBranches || gettingAll}
                      icon={allExpanded ? <MinusSquareOutlined /> : <PlusSquareOutlined />}
                      onClick={toggleExpandAll}
                    />
                  </Tooltip>
                </Space>
              </div>
            </div>
            <div className="redis-monitor-tree">
              <Spin spinning={loadingList}>
                {treeData.length ? (
                  <Tree
                    switcherIcon={({ isLeaf }) => (isLeaf ? null : <CaretDownOutlined />)}
                    blockNode
                    expandAction="click"
                    checkable
                    checkStrictly
                    expandedKeys={expandedKeys}
                    autoExpandParent={false}
                    selectedKeys={selectedKey !== undefined ? [`key:${selectedKey}`] : []}
                    checkedKeys={checkedKeys.map((key) => `key:${key}`)}
                    treeData={treeData}
                    onExpand={(keys, { expanded, node }) => {
                      setExpandedKeys(keys);
                      const { prefix } = node as RedisTreeNode;
                      if (expanded && prefix !== undefined && !pages[prefix] && !gettingAll) fetchBranch(prefix);
                    }}
                    onSelect={handleSelect}
                    onCheck={handleCheck}
                    titleRender={(data) => {
                      const node = data as RedisTreeNode;
                      if (node.more) {
                        const { prefix, cursor } = node.more;
                        return (
                          <Button
                            type="link"
                            size="small"
                            disabled={gettingAll}
                            loading={pendingBranches.has(prefix)}
                            onClick={() => fetchBranch(prefix, cursor)}
                          >
                            加载更多
                          </Button>
                        );
                      }
                      const prefix = node.prefix;
                      const key = String(node.key).slice(4);
                      return (
                        <span className="redis-monitor-tree-main" title={node.isLeaf ? String(node.key).slice(4) : node.title}>
                          {node.prefix !== undefined &&
                            (expandedKeys.includes(node.key) ? (
                              <FolderOpenOutlined className="redis-monitor-folder" />
                            ) : (
                              <FolderOutlined className="redis-monitor-folder" />
                            ))}
                          <span className="redis-monitor-tree-key">{node.title}</span>
                          {node.prefix !== undefined &&
                            (pendingBranches.has(node.prefix) ? (
                              <Spin size="small" />
                            ) : (
                              <span className="redis-monitor-group-count">{node.keyCount?.toLocaleString('zh-CN')}</span>
                            ))}
                          {node.metadata && (
                            <span className="redis-monitor-tree-metadata">
                              <Tag color={node.metadata.type === 'string' ? 'green' : TYPE_COLORS[node.metadata.type]}>{node.metadata.type}</Tag>
                              <Tag className={Number(node.metadata.ttlSeconds) === -1 ? 'redis-monitor-tree-ttl-permanent' : undefined}>
                                {formatTtl(node.metadata.ttlSeconds)}
                              </Tag>
                            </span>
                          )}
                          <span className="redis-monitor-tree-actions">
                            <Button
                              type="text"
                              size="small"
                              icon={<ReloadOutlined />}
                              aria-label={prefix === undefined ? '刷新 Key' : '刷新目录'}
                              disabled={gettingAll || pendingBranches.size > 0 || deleting}
                              onClick={(event) => {
                                event.stopPropagation();
                                if (prefix !== undefined) {
                                  fetchBranch(prefix, undefined, true);
                                } else {
                                  setSelectedKey(key);
                                  setDetail(undefined);
                                  fetchDetail(key);
                                }
                              }}
                            />
                            <Button
                              type="text"
                              size="small"
                              danger
                              icon={<DeleteOutlined />}
                              aria-label={prefix === undefined ? '删除 Key' : '删除目录中的 Key'}
                              disabled={deleting}
                              onClick={(event) => {
                                event.stopPropagation();
                                if (prefix === undefined) confirmDeleteOne(key);
                                else confirmDeleteDirectory(prefix);
                              }}
                            />
                          </span>
                        </span>
                      );
                    }}
                  />
                ) : (
                  <Empty description={loadingList ? '正在扫描 Key 名' : listError ? '读取 Key 目录失败' : '未找到匹配的 Redis Key'}>
                    {listError && <Button onClick={() => fetchKeys()}>重试</Button>}
                  </Empty>
                )}
              </Spin>
            </div>
            <footer className="redis-monitor-list-footer">
              <span aria-live="polite">
                {pages[''] && `已加载 ${loadedKeys.toLocaleString('zh-CN')} / ${pages[''].matchedKeys.toLocaleString('zh-CN')} 个 Key`}
              </span>
              <div>
                <Button
                  size="small"
                  disabled={nextPrefix === undefined || pendingBranches.size > 0 || gettingAll}
                  onClick={() => {
                    if (nextPrefix !== undefined) fetchBranch(nextPrefix, pages[nextPrefix]?.nextCursor ?? undefined);
                  }}
                >
                  获取更多
                </Button>
                <Button size="small" loading={gettingAll} disabled={nextPrefix === undefined || pendingBranches.size > 0} onClick={fetchAllBranches}>
                  获取全部
                </Button>
              </div>
            </footer>
          </section>
        </Splitter.Panel>

        <Splitter.Panel>
          <section className="redis-monitor-detail" aria-label="Key 详情">
            {selectedKey !== undefined && (
              <header className="redis-monitor-detail-header">
                <h2 title={selectedKey}>{selectedKey}</h2>
                <Button size="small" icon={<CopyOutlined />} onClick={() => FaUtils.copyToClipboard(selectedKey, 'Key')}>
                  复制
                </Button>
                <Space wrap size={8} className="redis-monitor-detail-actions">
                  <Button size="small" icon={<ReloadOutlined />} onClick={() => fetchDetail(selectedKey)} loading={loadingDetail}>
                    刷新详情
                  </Button>
                  <Button size="small" danger icon={<DeleteOutlined />} onClick={() => confirmDeleteOne(selectedKey)} loading={deleting}>
                    删除当前 Key
                  </Button>
                </Space>
              </header>
            )}
            <div className="redis-monitor-detail-body">
              {loadingDetail ? (
                <Spin className="redis-monitor-empty" />
              ) : detail ? (
                <>
                  <dl className="redis-monitor-metadata">
                    <div>
                      <dt>类型</dt>
                      <dd>
                        <Tag color={TYPE_COLORS[detail.type]}>{detail.type}</Tag>
                      </dd>
                    </div>
                    <div className="redis-monitor-ttl">
                      <dt>TTL:</dt>
                      <dd>{formatTtl(detail.persistent ? -1 : detail.ttlSeconds)}</dd>
                    </div>
                    <div>
                      <dt>{detail.type === 'string' ? '大小' : '项数'}</dt>
                      <dd>
                        {detail.size.toLocaleString('zh-CN')}
                        {detail.type === 'string' ? ' B' : ' 项'}
                      </dd>
                    </div>
                  </dl>

                  {detail.type === 'string' ? (
                    <RedisStringValue key={detail.key} value={detail.valueText ?? ''} />
                  ) : detail.type === 'stream' ? (
                    <section className="redis-monitor-detail-table redis-monitor-stream-card" aria-label="Stream 详情">
                      <Tabs
                        className="redis-monitor-stream-tabs"
                        items={[
                          {
                            key: 'data',
                            label: `Stream 数据 (${detail.streamEntries?.length || 0}/${detail.size || 0})`,
                            children: (
                              <Table
                                rowKey="id"
                                columns={streamColumns}
                                dataSource={detail.streamEntries || []}
                                size="small"
                                pagination={{ pageSize: 20, showSizeChanger: false }}
                                scroll={{ x: Math.max(streamTableWidth, 1000) }}
                                sticky
                              />
                            ),
                          },
                          {
                            key: 'groups',
                            label: `消费组 (${detail.consumerGroups?.length || 0})`,
                            children: (
                              <Table
                                rowKey="name"
                                columns={consumerGroupColumns}
                                dataSource={detail.consumerGroups || []}
                                size="small"
                                pagination={false}
                                scroll={{ x: 770 }}
                                sticky
                              />
                            ),
                          },
                        ]}
                      />
                    </section>
                  ) : (
                    <RedisEntries key={detail.key} detail={detail} />
                  )}
                </>
              ) : (
                <Empty description={selectedKey !== undefined ? '详情加载失败，请刷新重试' : '选择左侧 Key 后查看详情'} className="redis-monitor-empty" />
              )}
            </div>
          </section>
        </Splitter.Panel>
      </Splitter>
    </div>
  );
}

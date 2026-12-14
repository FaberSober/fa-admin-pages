import './FaIconSelect.scss';
import { Button, Flex, Input, Pagination, Select, Typography, theme } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import React, { useEffect, useState } from 'react';
import { trim } from 'lodash';
import { Icon } from '@iconify/react/offline';
import { loadMdiIcons } from './mdi';

export interface FaIconSelectProps {
  compact?: boolean;
  selectedColor?: string;
  search?: string;
  value?: any;
  onChange?: (v: string | undefined) => void;
}

const featured = [
  'rocket-launch', 'home', 'view-dashboard', 'account', 'account-group', 'cog', 'shield-check', 'key-variant', 'folder', 'file-document', 'cloud-upload', 'chart-bar',
  'chart-line', 'database', 'server', 'console', 'code-tags', 'robot', 'bell', 'email', 'calendar', 'clock-outline', 'check-circle', 'package-variant',
  'cart', 'credit-card', 'web', 'link-variant', 'share-variant', 'star', 'bookmark', 'lightning-bolt', 'tune', 'filter', 'magnify', 'refresh',
  'download', 'upload', 'pencil', 'delete', 'shield-account', 'eye', 'lock', 'cloud-check', 'layers', 'dns', 'puzzle', 'help-circle-outline',
];
const featuredSet = new Set(featured);
const categories = {
  全部图标: null,
  常用操作: /^(rocket|home|view|account|chart|robot|bell|email|calendar|clock|check|cart|credit|link|share|star|filter|magnify|eye|help|plus|minus|arrow|close|heart|play|stop)(-|$)/,
  系统配置: /^(cog|shield|key|chart-line|database|server|console|code|web|lightning|tune|refresh|lock|layers|dns|puzzle|monitor|network|security|settings|tools)(-|$)/,
  文档媒体: /^(folder|file|cloud|package|bookmark|download|upload|pencil|delete|image|camera|music|video|movie|book|text|document)(-|$)/,
};

/**
 * 基于@iconify-json/mdi的图标选择
 * @author xu.pengfei
 * @date 2026-03-09 14:04:52
 */
export default function FaIconSelect({ compact, selectedColor, value, search, onChange }: FaIconSelectProps) {
  const { token } = theme.useToken();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<keyof typeof categories>('全部图标');
  const [page, setPage] = useState(1);
  const [iconList, setIconList] = useState<string[]>();
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    void loadMdiIcons().then((icons) => {
      if (!active) return;
      setIconList(compact ? [...featured.filter(name => icons.includes(name)), ...icons.filter(name => !featuredSet.has(name))] : icons);
    }).catch((error) => {
      if (!active) return;
      console.error('本地图标加载失败', error);
      setLoadError(true);
    });

    return () => {
      active = false;
    };
  }, [compact]);

  // 搜索词变化时重置到第一页
  useEffect(() => {
    setPage(1);
  }, [search, query, category]);

  function handleClick(v: string | undefined) {
    if (onChange) onChange(v);
  }

  const keyword = trim(search ?? query).toLowerCase().replace(/^mdi:/, '');
  const filter = categories[category];
  const filteredList = (iconList ?? []).filter(name => (!filter || filter.test(name)) && name.includes(keyword));
  const pageSize = compact ? 48 : 36;
  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const pageList = filteredList.slice((page - 1) * pageSize, page * pageSize);

  if (loadError) return <div className="fa-p12">图标加载失败，请重新打开重试</div>;
  if (!iconList) return <div className="fa-p12">图标加载中...</div>;

  if (compact) {
    return (
      <Flex vertical gap={8}>
        <Flex gap={8}>
          {search === undefined && <Input allowClear prefix={<SearchOutlined style={{ color: token.colorTextPlaceholder }} />}
            placeholder="搜索图标名称，如 rocket、user、settings..." value={query} onChange={e => setQuery(e.target.value)} />}
          <Select aria-label="图标分类" style={{ minWidth: 104 }} value={category} onChange={setCategory}
            options={Object.keys(categories).map(label => ({ label, value: label }))} />
        </Flex>
        <div className="fa-icon-picker-grid">
          {pageList.map(name => {
            const icon = 'mdi:' + name;
            const selected = value === icon;
            return (
              <Button key={icon} title={icon} aria-label={icon} aria-pressed={selected}
                variant="text" color="default"
                style={{
                  width: token.controlHeight, maxWidth: '100%', height: token.controlHeight, justifySelf: 'center', padding: 0, borderRadius: 6,
                  ...(selected && { borderColor: token.colorPrimaryText, background: token.colorPrimaryBg }),
                }}
                onClick={() => handleClick(icon)}>
                <Icon icon={icon} fontSize={18} style={{ color: selected ? selectedColor ?? token.colorText : undefined }} />
              </Button>
            );
          })}
          {!pageList.length && (
            <Typography.Text type="secondary" style={{ gridColumn: '1 / -1', textAlign: 'center', lineHeight: '124px' }}>
              未找到匹配的图标
            </Typography.Text>
          )}
        </div>
        <Flex align="center" justify="space-between" gap={4} wrap style={{ borderTop: '1px solid ' + token.colorSplit, paddingTop: 8 }}>
          <Typography.Text type="secondary">共 {filteredList.length.toLocaleString()} 个图标</Typography.Text>
          <Pagination simple size="small" current={page} pageSize={pageSize} total={filteredList.length}
            showSizeChanger={false} showLessItems hideOnSinglePage onChange={setPage} />
        </Flex>
      </Flex>
    );
  }

  return (
    <div className="fa-flex-column">
      <div className="fa-ui-icon-grid">
        {pageList.map((i) => {
          const iconName = `mdi:${i}`;
          return (
            <button type="button" aria-label={iconName} style={{ border: 0, padding: 0 }}
              key={iconName}
              onClick={() => handleClick(iconName)}
              className={`fa-ui-icon-item${value === iconName ? ' selected' : ''}`}
            >
              <Icon icon={iconName} fontSize={24} />
            </button>
          );
        })}
      </div>
      <div className="fa-ui-icon-pagination">
        <button type="button" disabled={page <= 1} onClick={() => setPage(1)} title="首页">«</button>
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} title="上一页">‹</button>
        {(() => {
          const items: React.ReactNode[] = [];
          let lastRendered = 0;
          for (let p = 1; p <= totalPages; p++) {
            const isEdge = p === 1 || p === totalPages;
            const isNearCurrent = Math.abs(p - page) <= 1;
            if (isEdge || isNearCurrent) {
              if (lastRendered && p - lastRendered > 1) {
                items.push(<span key={`e-${p}`} className="fa-ui-icon-pagination-ellipsis">…</span>);
              }
              items.push(
                <button type="button" key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
              );
              lastRendered = p;
            }
          }
          return items;
        })()}
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} title="下一页">›</button>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage(totalPages)} title="尾页">»</button>
      </div>
    </div>
  );
}

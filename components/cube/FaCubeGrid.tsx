import { LockOutlined, SearchOutlined } from '@ant-design/icons';
import { Empty, Input, Segmented } from 'antd';
import { isNil } from 'lodash';
import { useMemo, useState } from 'react';
import './FaCubeGrid.scss';

export interface FaCubeGridItem {
  i: string; // 组件唯一key
}

export interface FaCubeGridProps {
  groups?: { title: string; ids: string[] }[];
  /** 所有可用组件列表 */
  allLayout: FaCubeGridItem[];
  /** cubes 模块，key 对应 FaCubeGridItem.i */
  cubes: Record<string, any>;
  /** 已选中的组件 key 列表 */
  selectedIds: string[];
  /** 点击添加 */
  onAdd: (id: string) => void;
  /** 点击移除 */
  onRemove: (id: string) => void;
}

type CubeFilter = 'all' | 'added' | 'available';

/**
 * 工作台组件选择网格
 * @author xu.pengfei
 * @date 2026-03-03
 */
export default function FaCubeGrid({ groups, allLayout, cubes, selectedIds, onAdd, onRemove }: FaCubeGridProps) {
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<CubeFilter>('all');

  const selectedCount = allLayout.filter((item) => selectedIds.includes(item.i)).length;
  const filteredLayout = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return allLayout.filter((item) => {
      const Component = cubes[item.i];
      if (isNil(Component)) return false;

      const selected = selectedIds.includes(item.i);
      if (filter === 'added' && !selected) return false;
      if (filter === 'available' && selected) return false;

      if (!normalizedKeyword) return true;
      return [Component.title, Component.description].filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedKeyword));
    });
  }, [allLayout, cubes, filter, keyword, selectedIds]);

  const sections = useMemo(() => {
    if (!groups) return [];
    const remaining = new Map(filteredLayout.map((item) => [item.i, item]));
    const result = groups.map(({ title, ids }) => {
      const items: FaCubeGridItem[] = [];
      for (const id of ids) {
        const item = remaining.get(id);
        if (!item) continue;
        items.push(item);
        remaining.delete(id);
      }
      return { title, items };
    });
    if (remaining.size) result.push({ title: '其他', items: [...remaining.values()] });
    return result.filter(({ items }) => items.length > 0);
  }, [groups, filteredLayout]);

  function renderGrid(items: FaCubeGridItem[]) {
    return (
      <div className="fa-cube-grid">
        {items.map((item) => {
          const Component = cubes[item.i];
          if (isNil(Component)) return null;
          const required = Component.requiredInLayout;
          const sel = selectedIds.indexOf(item.i) > -1;
          return (
            <button
              type="button"
              key={item.i}
              className={`fa-cube-grid-item${sel ? ' selected' : ''}`}
              disabled={required && sel}
              title={required ? '必选组件，不可移除' : undefined}
              aria-label={`${required ? '必选' : sel ? '移除' : '添加'}组件：${Component.title}${Component.description ? `，${Component.description}` : ''}`}
              aria-pressed={sel}
              onClick={() => {
                if (sel) {
                  onRemove(item.i);
                } else {
                  onAdd(item.i);
                }
              }}
            >
              {sel && (
                <span className="fa-cube-grid-item-check" aria-hidden="true">
                  {required ? <LockOutlined /> : '✓'}
                </span>
              )}
              {Component.libraryIcon}
              <span className={`fa-cube-grid-item-title${sel ? ' has-check' : ''}`}>{Component.title}</span>
              {Component.description && <span className="fa-cube-grid-item-desc">{Component.description}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <div className="fa-cube-grid-toolbar">
        <Input allowClear prefix={<SearchOutlined />} placeholder="搜索组件名称或说明" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
        <Segmented
          block
          value={filter}
          options={[
            { label: `全部 ${allLayout.length}`, value: 'all' },
            { label: `未添加 ${allLayout.length - selectedCount}`, value: 'available' },
            { label: `已添加 ${selectedCount}`, value: 'added' },
          ]}
          onChange={(value) => setFilter(value as CubeFilter)}
        />
        <div className="fa-cube-grid-summary">
          已添加 {selectedCount} / {allLayout.length} 个组件
        </div>
      </div>

      {filteredLayout.length > 0 ? (
        groups ? (
          sections.map(({ title, items }) => (
            <details className="fa-cube-group" key={title} open>
              <summary>{title}<span>{items.length}</span></summary>
              {renderGrid(items)}
            </details>
          ))
        ) : (
          renderGrid(filteredLayout)
        )
      ) : (
        <div className="fa-cube-grid-empty" aria-live="polite">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              keyword.trim() ? '没有找到匹配的组件' : filter === 'added' ? '暂无已添加组件' : filter === 'available' ? '暂无未添加组件' : '暂无可用组件'
            }
          />
        </div>
      )}
    </>
  );
}

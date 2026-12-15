import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import FolderTree from './FolderTree';

const tree = {
  nodes: [
    {
      id: 1,
      name: '技术文件',
      sourceData: { count: 3 },
      children: [{ id: 2, name: '施工方案', sourceData: { count: 2 } }],
    },
  ],
  api: { remove: vi.fn() },
  reload: vi.fn(),
};

describe('FolderTree 侧栏', () => {
  it('默认侧栏保留标题、树控件与全部入口', () => {
    const html = renderToStaticMarkup(
      <FolderTree tree={tree} title="字典分组" showTreeControls pinned={[{ value: undefined, label: '全部字典' }]} onChange={vi.fn()} />,
    );
    expect(html).toContain('全部字典');
    expect(html).toContain('aria-label="刷新"');
    expect(html).toContain('aria-label="全部展开"');
    expect(html).not.toContain('搜索目录');
  });

  it('受控展开可显示筛选栏、未分类入口、子目录和计数', () => {
    const render = (keys: number[]) =>
      renderToStaticMarkup(
        <FolderTree
          tree={tree}
          showTreeControls
          value={0}
          pinned={[{ value: 0, label: '未分类' }]}
          filterBar={<input aria-label="搜索目录" />}
          expandedKeys={keys}
          countOf={(row) => row.count}
          onChange={vi.fn()}
        />,
      );
    const html = render([1]);
    expect(html).toContain('搜索目录');
    expect(html).toContain('fa-folder-tree-pinned is-active');
    expect(html).toContain('aria-label="全部折叠"');
    expect(html).toContain('施工方案');
    expect(html).toContain('fa-folder-tree-count">2');
    expect(render([])).not.toContain('施工方案');
  });
});

import { AppstoreAddOutlined, CloseOutlined, HolderOutlined } from '@ant-design/icons';
import { FaFlashCard, PageLoading } from '@fa/ui';
import FaWorkbenchConfigDrawer from '@features/fa-admin-pages/components/cube/FaWorkbenchConfigDrawer';
import { FaGridLayout } from '@features/fa-admin-pages/components/grid/FaGridLayout';
import { FaGridLayoutUtils } from '@features/fa-admin-pages/components/utils';
import { Alert, Button, Spin } from 'antd';
import { type ComponentType, type ReactNode, useState } from 'react';
import type { Layout } from 'react-grid-layout';
import * as cubes from '@/cubes/homecubes';
import './Desktop.scss';

type DesktopCube = ComponentType<{ onCustomize?: () => void }> & {
  title: string;
  showTitle: boolean;
  requiredInLayout?: boolean;
  titleRender?: () => ReactNode;
};

const desktopCubes: Partial<Record<string, DesktopCube>> = cubes;
const libraryGroups = [
  { title: '工作台概览', ids: ['HelloBanner', 'QuickAccessCube', 'ApiActivityHeatmapCube', 'AlertHomeCube'] },
  { title: '消息与资讯', ids: ['AdminNoticeCube', 'AdminSysNewsCube'] },
];

const biz = 'HOME_LAYOUT';
const type = 'LAYOUT';
const defaultCubeIds = ['HelloBanner', 'QuickAccessCube', 'AdminNoticeCube', 'AlertHomeCube'];

/** 将发布前保存的 16 列全局首页默认布局适配到当前 24 列网格。 */
function normalizeLegacyGlobalLayout(layout: Layout): Layout {
  const banner = layout.find((item) => item.i === 'HelloBanner');
  const notice = layout.find((item) => item.i === 'AdminNoticeCube');
  const alert = layout.find((item) => item.i === 'AlertHomeCube');

  const isLegacyDefault = banner?.x === 0 && banner.w === 16 && notice?.x === 0 && notice.w === 8 && alert?.x === 8 && alert.w === 8;

  return isLegacyDefault ? layout.map((item) => ({ ...item, x: (item.x * 3) / 2, w: (item.w * 3) / 2 })) : layout;
}

function normalizeQuickAccessHeight(layout: Layout): Layout {
  const quickAccess = layout.find((item) => item.i === 'QuickAccessCube');
  const activity = layout.find((item) => item.i === 'ApiActivityHeatmapCube');
  if (!quickAccess || !activity || quickAccess.y !== activity.y || quickAccess.x !== activity.x + activity.w
    || quickAccess.h !== 9 || activity.h !== 8) return layout;

  return layout.map((item) => item === quickAccess ? { ...item, h: activity.h } : item);
}

/**
 * 工作台
 * @author xu.pengfei
 * @date 2023/1/3 16:13
 */
export default function Desktop() {
  const defaultLayout = FaGridLayoutUtils.createDefaultLayout({
    ...cubes,
    AdminNoticeCube: { ...cubes.AdminNoticeCube, w: 8, h: 9 },
    AlertHomeCube: { ...cubes.AlertHomeCube, w: 8, h: 9 },
  } as any, defaultCubeIds);
  const {
    layout,
    initializing,
    initializationError,
    saveError,
    saveStatus,
    loading,
    retryInitialization,
    retryLayout,
    onLayoutChange,
    handleAdd,
    handleDel,
    handleRestoreDefault,
    handleClearLayout,
    handleSaveCurAsDefault,
    handleClearAllUserConfig,
  } = FaGridLayoutUtils.useGridLayoutConfig(cubes, biz, type, [...defaultLayout], normalizeLegacyGlobalLayout, normalizeQuickAccessHeight);

  const { allLayout } = FaGridLayoutUtils.useAllLayout(cubes as any);
  const [editing, setEditing] = useState(false);


  const inIds: string[] = layout.map((i) => i.i);
  const availableCubeIds = new Set(allLayout.map((item) => item.i));
  const hasWelcome = inIds.includes('HelloBanner') && availableCubeIds.has('HelloBanner');

  if (initializing || initializationError) {
    return (
      <div className="fa-full-content-p12">
        {initializing ? (
          <PageLoading tip="正在加载工作台..." />
        ) : (
          <Alert
            type="error"
            showIcon
            title="工作台加载失败"
            description="请重试，加载成功后再进行布局调整。"
            action={<Button onClick={retryInitialization}>重试</Button>}
          />
        )}
      </div>
    );
  }

  return (
    <div className={editing ? 'desktop-editor' : 'fa-full-content-p12'}>
      <div className={editing ? 'desktop-preview' : undefined}>
        {editing && (
          <header>
            <HolderOutlined />
            <strong>布局编辑</strong>
            <span>拖动卡片排序，拖动右下角调整大小</span>
            <span>已添加 {layout.length} 个组件</span>
          </header>
        )}
        {saveError && !editing && (
          <Alert
            type="error"
            showIcon
            title="工作台布局保存失败"
            description="当前调整尚未成功保存，请重试。"
            action={<Button onClick={retryLayout}>重试</Button>}
            style={{ marginBottom: 12 }}
          />
        )}
        {!editing && !hasWelcome && (
          <div style={{ textAlign: 'right', marginBottom: 12 }}>
            <Button icon={<AppstoreAddOutlined />} onClick={() => setEditing(true)}>自定义工作台</Button>
          </div>
        )}
        <Spin spinning={loading}>
          <FaGridLayout
            layout={layout}
            renderItem={(item) => {
              const Component = desktopCubes[item.i];
              const available = Component && availableCubeIds.has(item.i);
              const label = available ? Component.title : item.i;
              return (
                <>
                  {editing && Component !== cubes.HelloBanner && (
                    <div className="desktop-preview-bar">
                      <HolderOutlined />
                      <strong>{label}</strong>
                      <span>{item.w} × {item.h}</span>
                      {!Component?.requiredInLayout && (
                        <Button
                          className="no-drag"
                          type="text"
                          size="small"
                          aria-label={`移除${label}`}
                          icon={<CloseOutlined />}
                          onClick={() => handleDel(item.i)}
                        />
                      )}
                    </div>
                  )}
                  <div className="desktop-widget" ref={(node) => { if (node) node.inert = editing; }}>
                    {available ? (
                      <FaFlashCard title={label} titleRender={Component.titleRender} hideTitle={editing || !Component.showTitle}>
                        {Component === cubes.HelloBanner ? <Component onCustomize={() => setEditing(true)} /> : <Component />}
                      </FaFlashCard>
                    ) : (
                      <FaFlashCard>组件 {item.i} 当前不可用</FaFlashCard>
                    )}
                  </div>
                </>
              );
            }}
            onLayoutChange={onLayoutChange}
            isDraggable={editing}
            isResizable={editing}
          />
        </Spin>
        {editing && !layout.length && <div className="desktop-empty">从组件库中选择卡片添加到工作台</div>}
      </div>
      <FaWorkbenchConfigDrawer
        inline
        open={editing}
        onClose={() => setEditing(false)}
        filename="工作台"
        layout={layout}
        allLayout={allLayout}
        groups={libraryGroups}
        cubes={cubes}
        selectedIds={inIds}
        onLayoutChange={onLayoutChange}
        onAdd={handleAdd}
        onRemove={handleDel}
        saveStatus={saveStatus}
        retryLayout={retryLayout}
        handleRestoreDefault={handleRestoreDefault}
        handleClearLayout={handleClearLayout}
        handleSaveCurAsDefault={handleSaveCurAsDefault}
        handleClearAllUserConfig={handleClearAllUserConfig}
      />
    </div>
  );
}

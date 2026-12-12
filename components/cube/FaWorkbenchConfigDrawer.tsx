import { BaseDrawer, FaUtils } from '@fa/ui';
import ExportAndImportBtn from '@features/fa-admin-pages/components/utils/ExportAndImportBtn';
import type { FaGridLayoutSaveStatus } from '@features/fa-admin-pages/components/utils/FaGridLayoutUtils';
import { AppstoreAddOutlined, CheckCircleOutlined, CloseOutlined, LoadingOutlined, SaveOutlined } from '@ant-design/icons';
import { Alert, Button, Divider, Space } from 'antd';
import type { Layout } from 'react-grid-layout';
import FaCubeGrid, { type FaCubeGridProps } from './FaCubeGrid';

export interface FaWorkbenchConfigDrawerProps {
  open: boolean;
  inline?: boolean;
  onClose: () => void;
  filename: string;
  layout: Layout;
  groups?: FaCubeGridProps['groups'];
  allLayout: FaCubeGridProps['allLayout'];
  cubes: FaCubeGridProps['cubes'];
  selectedIds: string[];
  onLayoutChange: (layout: Layout) => void;
  onAdd: FaCubeGridProps['onAdd'];
  onRemove: FaCubeGridProps['onRemove'];
  saveStatus: FaGridLayoutSaveStatus;
  retryLayout: () => void;
  handleRestoreDefault?: () => void;
  handleClearLayout: () => void;
  handleSaveCurAsDefault: () => void;
  handleClearAllUserConfig: () => void;
}

export default function FaWorkbenchConfigDrawer({
  open,
  inline,
  onClose,
  filename,
  layout,
  groups,
  allLayout,
  cubes,
  selectedIds,
  onLayoutChange,
  onAdd,
  onRemove,
  saveStatus,
  retryLayout,
  handleRestoreDefault,
  handleClearLayout,
  handleSaveCurAsDefault,
  handleClearAllUserConfig,
}: FaWorkbenchConfigDrawerProps) {
  if (inline && !open) return null;

  const configActions = (
    <ExportAndImportBtn
      compact={inline}
      filename={filename}
      layout={FaUtils.tryFormatJson(JSON.stringify(layout))}
      allowedIds={Object.keys(cubes)}
      onUpload={onLayoutChange}
    />
  );

  const content = (
    <>
      {inline ? (
        <div className="desktop-library-actions">
          <div>
            <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveCurAsDefault}>设为默认布局</Button>
            {handleRestoreDefault && <Button onClick={handleRestoreDefault}>恢复默认</Button>}
            <Button danger onClick={handleClearLayout}>清空布局</Button>
          </div>
          <div>
            <span>高级操作</span>
            {configActions}
            <Button type="text" size="small" title="清空全部用户缓存" danger onClick={handleClearAllUserConfig}>清缓存</Button>
          </div>
        </div>
      ) : (
        <Space orientation="vertical" size="small" className="fa-p12">
          <Space wrap>
            <Button onClick={handleClearLayout} danger>
              清空当前布局
            </Button>
            <Button onClick={handleSaveCurAsDefault}>保存当前为默认</Button>
          </Space>
          <Divider titlePlacement="start" plain style={{ margin: '4px 0' }}>
            高级操作
          </Divider>
          <Space wrap>
            {configActions}
            <Button onClick={handleClearAllUserConfig} danger>
              清空全部用户缓存
            </Button>
          </Space>
        </Space>
      )}
      <FaCubeGrid groups={groups} allLayout={allLayout} cubes={cubes} selectedIds={selectedIds} onAdd={onAdd} onRemove={onRemove} />
    </>
  );

  const status = (
      <div className="fa-p12" aria-live="polite">
        {saveStatus === 'saving' && (inline ? <Space><LoadingOutlined />保存中</Space> : <Alert type="info" showIcon title="保存中..." />)}
        {saveStatus === 'error' && (
          <Alert
            type="error"
            showIcon
            title="保存失败"
            description="当前布局未成功保存，请重试。"
            action={
              <Button size="small" type="link" onClick={retryLayout}>
                重试
              </Button>
            }
          />
        )}
        {saveStatus === 'saved' && (inline ? <Space><CheckCircleOutlined />已保存</Space> : <Alert type="success" showIcon title="已保存" />)}
      </div>
  );

  if (inline) {
    return (
      <aside className="desktop-library" aria-label="自定义工作台组件">
        <header>
          <Space><AppstoreAddOutlined />自定义工作台组件</Space>
          <Button type="text" icon={<CloseOutlined />} aria-label="关闭布局编辑" onClick={onClose} />
        </header>
        <div className="desktop-library-body">{content}</div>
        <footer>
          {status}
          <Button type="primary" onClick={onClose}>完成</Button>
        </footer>
      </aside>
    );
  }

  return (
    <BaseDrawer open={open} title="添加组件" bodyStyle={{ padding: 0 }} onClose={onClose}>
      {content}
      {status}
    </BaseDrawer>
  );
}

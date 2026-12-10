import { CloseCircleOutlined, CloseOutlined, CloseSquareOutlined, LeftSquareOutlined, PushpinFilled, PushpinOutlined, ReloadOutlined, RightSquareOutlined, SendOutlined } from '@ant-design/icons';
import { Button, Divider } from 'antd';
import { useContext } from 'react';
import MenuLayoutContext from '../context/MenuLayoutContext';
import { getCloseableTabKeys, getTabCloseKeys, setOpenTabPinned } from '../tabPolicy';

export interface OpenTabsMenuProps {
  targetTabKey: string;
  batch?: boolean;
  onAction?: () => void;
}

/**
 * @author xu.pengfei
 * @date 2026-03-03 16:01:06
 */
export default function OpenTabsMenu({ targetTabKey, batch = false, onAction }: OpenTabsMenuProps) {
  const { openTabs, homeTabKey, setOpenTabs, closeTabs, reloadTab } = useContext(MenuLayoutContext);

  const currentKeys = getTabCloseKeys(openTabs, targetTabKey, 'current');
  const leftKeys = getTabCloseKeys(openTabs, targetTabKey, 'left');
  const rightKeys = getTabCloseKeys(openTabs, targetTabKey, 'right');
  const otherKeys = getTabCloseKeys(openTabs, targetTabKey, 'others');
  const allKeys = getCloseableTabKeys(openTabs, openTabs.map((tab) => tab.key));
  const target = openTabs.find((tab) => tab.key === targetTabKey);

  function reload() {
    reloadTab(targetTabKey);
    onAction?.();
  }

  function close(keys: string[]) {
    closeTabs?.(keys);
    onAction?.();
  }

  function togglePinned() {
    if (!target) return;
    setOpenTabs((tabs) => setOpenTabPinned(tabs, target.key, !target.pinned, homeTabKey));
    onAction?.();
  }

  function openAnotherWindow() {
    window.open(window.location.href, '_blank');
  }

  if (batch) {
    return (
      <div className="fa-menu-tab-context-menu">
        <Button type="text" block disabled={!target} icon={<ReloadOutlined />} onClick={reload}>刷新当前</Button>
        <Button type="text" block disabled={!otherKeys.length} icon={<CloseSquareOutlined />} onClick={() => close(otherKeys)}>关闭其他</Button>
        <Button type="text" block disabled={!rightKeys.length} icon={<RightSquareOutlined />} onClick={() => close(rightKeys)}>关闭右侧</Button>
        <Button type="text" block disabled={!allKeys.length} icon={<CloseCircleOutlined />} onClick={() => close(allKeys)}>关闭全部</Button>
      </div>
    );
  }

  return (
    <div className="fa-menu-tab-context-menu">
      {target && target.key !== homeTabKey && (
        <Button type="text" block icon={target.pinned ? <PushpinFilled /> : <PushpinOutlined />} onClick={togglePinned}>
          {target.pinned ? '取消固定' : '固定到左侧'}
        </Button>
      )}
      {(!target?.pinned || target.key === homeTabKey) && (
        <Button type="text" block disabled={!currentKeys.length} icon={<CloseOutlined />} onClick={() => closeTabs?.(currentKeys)}>
          关闭
        </Button>
      )}
      <Button type="text" block icon={<ReloadOutlined />} onClick={() => reload()}>
        重新加载
      </Button>
      <Button type="text" block icon={<SendOutlined />} onClick={() => openAnotherWindow()}>
        在新窗口打开
      </Button>
      <Divider />
      <Button type="text" block disabled={!leftKeys.length} icon={<LeftSquareOutlined />} onClick={() => closeTabs?.(leftKeys)}>
        关闭左侧
      </Button>
      <Button type="text" block disabled={!rightKeys.length} icon={<RightSquareOutlined />} onClick={() => closeTabs?.(rightKeys)}>
        关闭右侧
      </Button>
      <Button type="text" block disabled={!otherKeys.length} icon={<CloseSquareOutlined />} onClick={() => closeTabs?.(otherKeys)}>
        关闭其他
      </Button>
    </div>
  );
}

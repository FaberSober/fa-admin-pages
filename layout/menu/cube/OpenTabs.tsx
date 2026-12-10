import React, { useContext, useEffect, useRef } from 'react';
import { Menu, useContextMenu } from 'react-contexify';
import 'react-contexify/ReactContexify.css';
import MenuLayoutContext, { type OpenTabsItem } from '../context/MenuLayoutContext';
import './OpenTabs.scss';
import { AppstoreOutlined, CloseOutlined, FullscreenExitOutlined, FullscreenOutlined, HomeOutlined, ReloadOutlined } from '@ant-design/icons';
import OpenTabsMenu, { useTabOperations } from './OpenTabsMenu';
import { Popover } from 'antd';
import FaIconPro from '@features/fa-admin-pages/components/icons/FaIconPro';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { reorderOpenTabs } from '../tabPolicy';

type MenuTab = OpenTabsItem & { iconSvg?: string | null };

/**
 * 可排序的Tab项组件
 */
function SortableTabItem({ item, isActive, onClick, onClose, onContextMenu }: {
  item: MenuTab;
  isActive: boolean;
  onClick: () => void;
  onClose: (e: React.MouseEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.key });

  // 只保留水平轴的变换，将垂直轴设置为0
  const horizontalTransform = transform
    ? {
        ...transform,
        y: 0,
      }
    : null;

  const style = {
    transform: CSS.Transform.toString(horizontalTransform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleClick = (e: React.MouseEvent) => {
    // 避免点击在关闭按钮上时执行切换
    if ((e.target as HTMLElement).closest('.fa-tab-menu-item-close') === null) {
      onClick();
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isActive ? 'fa-tab-menu-item active' : 'fa-tab-menu-item'}
      onClick={handleClick}
      {...attributes}
      {...listeners}
    >
      <div className='fa-tab-menu-item-bg'>
        {/* 圆弧向主体内重叠 2px，避免缩放时出现像素接缝。 */}
        <svg className='fa-tab-menu-item-left-cornor' width="9" height="7" viewBox="0 0 9 7" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 7A7 7 0 0 0 7 0H9V7Z" fill="var(--fa-tab-active-bg-color)"></path>
        </svg>
        <svg className='fa-tab-menu-item-right-cornor' width="9" height="7" viewBox="0 0 9 7" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 0A7 7 0 0 0 9 7H0V0Z" fill="var(--fa-tab-active-bg-color)"></path>
        </svg>
      </div>
      <div className="fa-tab-menu-item-main" onContextMenu={(e) => {
        e.stopPropagation();
        onContextMenu(e);
      }}>
        {(item.icon || item.iconSvg) && (
          <FaIconPro className='fa-tab-menu-item-icon' icon={item.icon as string} iconSvg={item.iconSvg} fontSize={16} />
        )}
        <span>{item.name}</span>
        {item.closeable !== false && !item.pinned && <div className='fa-tab-menu-item-close' onClick={(e) => {
          e.stopPropagation();
          onClose(e);
        }}>
          <CloseOutlined style={{ fontSize: '.775rem' }} />
        </div>}
      </div>
    </div>
  );
}

/**
 * @author xu.pengfei
 * @date 2022/9/23
 */
export default function OpenTabs() {
  const { openTabs, menuList, curTab, selTab, reloadTab, menuContentFull, setMenuContentFull, setOpenTabs } = useContext(MenuLayoutContext);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [contextTabKey, setContextTabKey] = React.useState<string>('');
  const { remove } = useTabOperations();
  const tabs: MenuTab[] = openTabs.map((item) => {
    const menu = menuList.find((menu) => menu.id === item.key);
    return menu ? { ...item, icon: menu.icon, iconSvg: menu.iconSvg } : item;
  });
  const pinnedTabs = tabs.filter((item) => item.pinned);
  const sortableTabs = tabs.filter((item) => !item.pinned);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 需要拖拽至少8像素才能触发拖拽
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const next = reorderOpenTabs(openTabs, String(active.id), String(over.id));
      if (next !== openTabs) setOpenTabs(next);
    }
  }

  // 切换 tab 时，丝滑滚动使当前激活的标签进入视野
  useEffect(() => {
    if (!curTab?.key || !tabsRef.current) return;
    const activeEl = tabsRef.current.querySelector<HTMLDivElement>('.fa-tab-menu-item.active');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [curTab?.key]);

  function reloadCurTab() {
    if (curTab?.key) {
      reloadTab(curTab.key);
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (tabsRef.current) {
      e.preventDefault();
      tabsRef.current.scrollLeft += e.deltaY;
    }
  }

  // ------------------------------- context menu -------------------------------
  const { show } = useContextMenu({
    id: 'menu_context_tab_item',
  });

  function handleContextMenu(event: any, props: OpenTabsItem) {
    setContextTabKey(props.key);
    show({ event, props });
  }

  // console.log('openTabs', openTabs, 'curTab', curTab)
  return (
    <div className="fa-menu-open-tabs fa-border-b">
      {pinnedTabs.length > 0 && (
        <div className="fa-menu-pinned-tabs">
          {pinnedTabs.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`fa-tab-menu-item${item.key === curTab?.key ? ' active' : ''}`}
              aria-current={item.key === curTab?.key ? 'page' : undefined}
              title={`${item.name}（固定）`}
              onClick={() => selTab(item.key)}
              onContextMenu={(event) => { event.stopPropagation(); handleContextMenu(event, item); }}
            >
              {item.icon || item.iconSvg
                ? <FaIconPro className="fa-tab-menu-item-icon" icon={item.icon as string} iconSvg={item.iconSvg} fontSize={16} />
                : <HomeOutlined className="fa-tab-menu-item-icon" />}
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      )}
      <div ref={tabsRef} className='fa-flex-1 fa-full-h fa-menu-top' onWheel={handleWheel}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sortableTabs.map(item => item.key)} strategy={horizontalListSortingStrategy}>
            <div className='fa-tab-menu-item-container'>
              {sortableTabs.map((item) => {
                const isActive = item.key === curTab?.key;
                return (
                  <SortableTabItem
                    key={item.key}
                    item={item}
                    isActive={isActive}
                    onClick={() => selTab(item.key)}
                    onClose={(e) => {
                      e.stopPropagation();
                      remove(item.key);
                    }}
                    onContextMenu={(e) => handleContextMenu(e, item)}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      <Popover
        content={<OpenTabsMenu targetTabKey={curTab?.key || ''} />}
        trigger="click"
        styles={{
          container: {padding: 4, width: 180},
        }}
      >
        <div className='fa-menu-tab-right-btn'>
          <AppstoreOutlined />
        </div>
      </Popover>
      <div className='fa-menu-tab-right-btn' onClick={reloadCurTab}>
        <ReloadOutlined />
      </div>
      {/* 需要修改为网页内全屏，即隐藏header、menu */}
      {menuContentFull ? (
        <div className='fa-menu-tab-right-btn' onClick={() => setMenuContentFull(false)}>
          <FullscreenExitOutlined />
        </div>
      ) : (
        <div className='fa-menu-tab-right-btn' onClick={() => setMenuContentFull(true)}>
          <FullscreenOutlined />
        </div>
      )}

      <Menu id="menu_context_tab_item" className="fa-border fa-tabs-context-menu" style={{minWidth: 180, zIndex: 9999}}>
        <OpenTabsMenu targetTabKey={contextTabKey} />
      </Menu>
    </div>
  );
}

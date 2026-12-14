import type { FaIconValue } from '@features/fa-admin-pages/components/icons/FaIconDisplay';
import { CloseOutlined, DesktopOutlined, DownOutlined, FileOutlined, FullscreenExitOutlined, FullscreenOutlined, LeftOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons';
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import RbacMenuIcon from '@features/fa-admin-pages/components/icons/RbacMenuIcon';
import { Dropdown, Popover, theme } from 'antd';
import { type ReactElement, useContext, useEffect, useRef, useState } from 'react';
import MenuLayoutContext, { type OpenTabsItem } from '../context/MenuLayoutContext';
import { reorderOpenTabs } from '../tabPolicy';
import OpenTabsMenu from './OpenTabsMenu';
import './OpenTabs.scss';

type MenuTab = OpenTabsItem & { iconConfig?: FaIconValue | null };

function TabIcon({ item, home = false }: { item: MenuTab; home?: boolean }) {
  const icon = typeof item.icon === 'string' ? item.icon : undefined;
  return (
    <span className="fa-tab-menu-item-icon" aria-hidden="true">
      {icon || item.iconConfig
        ? <RbacMenuIcon menu={{ icon, iconConfig: item.iconConfig }} size={14} />
        : item.icon ?? (home ? <DesktopOutlined /> : <FileOutlined />)}
    </span>
  );
}

function TabDropdown({ tabKey, children }: { tabKey: string; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  const { token } = theme.useToken();

  return (
    <Dropdown
      trigger={['contextMenu']}
      open={open}
      onOpenChange={setOpen}
      popupRender={() => (
        <div style={{
          minWidth: 180,
          padding: token.paddingXXS,
          background: token.colorBgElevated,
          borderRadius: token.borderRadiusLG,
          boxShadow: token.boxShadowSecondary,
        }}>
          <OpenTabsMenu targetTabKey={tabKey} onAction={() => setOpen(false)} />
        </div>
      )}
    >
      {children}
    </Dropdown>
  );
}

function SortableTabItem({ item, isActive, onSelect, onClose }: {
  item: MenuTab;
  isActive: boolean;
  onSelect: () => void;
  onClose: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.key });
  const closeable = !item.pinned && item.closeable !== false;

  return (
    <TabDropdown tabKey={item.key}>
      <div
        ref={setNodeRef}
        className={`fa-tab-menu-item${isActive ? ' active' : ''}`}
        style={{
          transform: CSS.Translate.toString(transform && { ...transform, y: 0 }),
          transition,
          opacity: isDragging ? 0.55 : undefined,
        }}
      >
        <button
          {...attributes}
          {...listeners}
          ref={setActivatorNodeRef}
          type="button"
          className="fa-tab-menu-item-main"
          aria-current={isActive ? 'page' : undefined}
          title={item.pinned ? `${item.name}（固定）` : item.name}
          onClick={onSelect}
          onMouseDown={(event) => { if (event.button === 1 && closeable) event.preventDefault(); }}
          onAuxClick={(event) => {
            if (event.button !== 1 || !closeable) return;
            event.preventDefault();
            onClose();
          }}
        >
          <TabIcon item={item} />
          <span className="fa-tab-menu-item-label">{item.name}</span>
        </button>
        {closeable && (
          <button type="button" className="fa-tab-menu-item-close" aria-label={`关闭${item.name}`} onClick={onClose}>
            <CloseOutlined />
          </button>
        )}
      </div>
    </TabDropdown>
  );
}

function handleTabWheel(event: WheelEvent) {
  const scroll = event.currentTarget;
  if (!(scroll instanceof HTMLElement) || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? scroll.clientWidth : 1;
  const maxOffset = scroll.scrollWidth - scroll.clientWidth;
  const nextOffset = Math.max(0, Math.min(maxOffset, scroll.scrollLeft + event.deltaY * step));
  if (Math.abs(scroll.scrollLeft - nextOffset) < 1) return;
  event.preventDefault();
  scroll.scrollLeft = nextOffset;
}

export default function OpenTabs() {
  const { openTabs, homeTabKey, menuList, curTab, selTab, reloadTab, menuContentFull, setMenuContentFull, setOpenTabs, closeTabs } = useContext(MenuLayoutContext);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedScrollRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState({ left: false, right: false });
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const activeKey = curTab?.key;
  const tabs: MenuTab[] = openTabs.map((item) => {
    const menu = menuList.find((entry) => entry.id === item.key);
    return menu ? { ...item, icon: menu.icon || (typeof item.icon === 'string' ? undefined : item.icon), iconConfig: menu.iconConfig } : item;
  });
  const homeTab = tabs.find((item) => item.key === homeTabKey);
  const pinnedTabs = tabs.filter((item) => item.pinned && item.key !== homeTabKey);
  const sortableTabs = tabs.filter((item) => !item.pinned);
  const hasPinnedTabs = pinnedTabs.length > 0;
  const activeIsPinned = pinnedTabs.some((item) => item.key === activeKey);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    }),
  );

  useEffect(() => {
    const scroll = scrollRef.current;
    const list = tabListRef.current;
    if (!scroll || !list) return;

    function updateScrollEdges() {
      if (!scroll) return;
      const left = scroll.scrollLeft > 1;
      const right = scroll.scrollLeft + scroll.clientWidth < scroll.scrollWidth - 1;
      setScrollEdges((current) => current.left === left && current.right === right ? current : { left, right });
    }

    const observer = new ResizeObserver(updateScrollEdges);
    observer.observe(scroll);
    observer.observe(list);
    updateScrollEdges();
    scroll.addEventListener('scroll', updateScrollEdges, { passive: true });
    scroll.addEventListener('wheel', handleTabWheel, { passive: false });
    return () => {
      observer.disconnect();
      scroll.removeEventListener('scroll', updateScrollEdges);
      scroll.removeEventListener('wheel', handleTabWheel);
    };
  }, []);

  useEffect(() => {
    const pinnedScroll = pinnedScrollRef.current;
    if (!hasPinnedTabs || !pinnedScroll) return;
    pinnedScroll.addEventListener('wheel', handleTabWheel, { passive: false });
    return () => pinnedScroll.removeEventListener('wheel', handleTabWheel);
  }, [hasPinnedTabs]);

  useEffect(() => {
    const scroll = activeIsPinned ? pinnedScrollRef.current : scrollRef.current;
    const activeTab = scroll?.querySelector('.fa-tab-menu-item.active');
    if (!scroll || !activeTab) return;
    const viewport = scroll.getBoundingClientRect();
    const tab = activeTab.getBoundingClientRect();
    const padding = getComputedStyle(scroll);
    const left = viewport.left + (parseFloat(padding.scrollPaddingLeft) || 0);
    const right = viewport.right - (parseFloat(padding.scrollPaddingRight) || 0);
    if (tab.left < left) scroll.scrollBy({ left: tab.left - left });
    else if (tab.right > right) scroll.scrollBy({ left: tab.right - right });
  }, [activeKey, activeIsPinned]);

  function scrollTabs(direction: -1 | 1) {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroll.scrollBy({ left: direction * scroll.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over) return;
    setOpenTabs((current) => reorderOpenTabs(current, String(active.id), String(over.id), homeTabKey));
  }

  function renderSortableTabs(items: MenuTab[], listRef?: typeof tabListRef) {
    return (
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map((item) => item.key)} strategy={horizontalListSortingStrategy}>
          <div ref={listRef} className="fa-tab-menu-item-container">
            {items.map((item) => (
              <SortableTabItem
                key={item.key}
                item={item}
                isActive={item.key === activeKey}
                onSelect={() => selTab(item.key)}
                onClose={() => closeTabs?.([item.key])}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    );
  }

  return (
    <nav className="fa-menu-open-tabs" aria-label="工作区页签">
      {(homeTab || hasPinnedTabs) && (
        <div className="fa-menu-pinned-tabs">
          {homeTab && (
            <TabDropdown tabKey={homeTab.key}>
              <button
                type="button"
                className={`fa-tab-menu-item fa-tab-menu-item-main${homeTab.key === activeKey ? ' active' : ''}`}
                aria-current={homeTab.key === activeKey ? 'page' : undefined}
                title={`${homeTab.name}（固定）`}
                onClick={() => selTab(homeTab.key)}
              >
                <TabIcon item={homeTab} home />
                <span className="fa-tab-menu-item-label">{homeTab.name}</span>
              </button>
            </TabDropdown>
          )}
          {hasPinnedTabs && (
            <div ref={pinnedScrollRef} className="fa-menu-tab-scroll fa-menu-pinned-tab-scroll">
              {renderSortableTabs(pinnedTabs)}
            </div>
          )}
        </div>
      )}

      <div ref={scrollRef} className="fa-menu-tab-scroll">
        {renderSortableTabs(sortableTabs, tabListRef)}
      </div>

      <div className="fa-menu-tab-navigation">
        <button type="button" className="fa-menu-tab-control" aria-label="向左滚动页签" title="向左滚动页签" disabled={!scrollEdges.left} onClick={() => scrollTabs(-1)}>
          <LeftOutlined />
        </button>
        <button type="button" className="fa-menu-tab-control" aria-label="向右滚动页签" title="向右滚动页签" disabled={!scrollEdges.right} onClick={() => scrollTabs(1)}>
          <RightOutlined />
        </button>
        <Popover
          content={<OpenTabsMenu targetTabKey={activeKey ?? ''} batch onAction={() => setBatchMenuOpen(false)} />}
          trigger="click"
          placement="bottomRight"
          open={batchMenuOpen}
          onOpenChange={setBatchMenuOpen}
          styles={{ container: { padding: 4, minWidth: 144 } }}
        >
          <button type="button" className="fa-menu-tab-control" aria-label="批量管理页签" aria-expanded={batchMenuOpen} title="批量管理页签">
            <DownOutlined />
          </button>
        </Popover>
      </div>

      <div className="fa-menu-tab-tools">
        <button type="button" className="fa-menu-tab-control" aria-label="刷新当前页签" title="刷新当前页签" disabled={!activeKey} onClick={() => { if (activeKey) reloadTab(activeKey); }}>
          <ReloadOutlined />
        </button>
        <button
          type="button"
          className="fa-menu-tab-control"
          aria-label={menuContentFull ? '退出工作区最大化' : '最大化工作区'}
          aria-pressed={Boolean(menuContentFull)}
          title={menuContentFull ? '退出工作区最大化' : '最大化工作区'}
          onClick={() => setMenuContentFull(!menuContentFull)}
        >
          {menuContentFull ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
        </button>
      </div>
    </nav>
  );
}

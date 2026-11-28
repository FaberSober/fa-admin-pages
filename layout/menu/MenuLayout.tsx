import React, { type SetStateAction, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Empty } from 'antd';
import { find, isNil } from 'lodash';
import { useBlocker, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useLocalStorage, useSessionStorage } from 'react-use';
import { type Fa, FaEnums, FaFlexRestLayout, FaUiContext, type FaUiContextProps, findTreePath, flatTreeList } from '@fa/ui';
import { HelpCube, Logo, MenuAppHorizontal, MsgBadgeCube, OpenTabs, SideMenu, UserAvatar, WxMiniApp } from './cube';
import type { Rbac } from '@/types';
import { rbacUserRoleApi } from '@features/fa-admin-pages/services';
import useRoutePermission from '../../hooks/useRoutePermission';
import * as FaRouteUtils from '../../components/utils/FaRouteUtils';
import MenuLayoutContext, { type MenuLayoutContextProps, type OpenTabsItem } from './context/MenuLayoutContext';
import TabContentCache from './TabContentCache';
import { createTabLeaveGuards } from './tabLeaveGuards';
import { routeLeaveKeys } from './routeLeavePolicy';
import { getCloseableTabKeys, normalizeOpenTabs } from './tabPolicy';
import { ConfigLayoutContext } from '../config/context/ConfigLayoutContext';
import UserLayoutContext from '../user/context/UserLayoutContext';
import './MenuLayout.scss';
import { SITE_INFO } from '@/configs';
import MenuCollapse from './cube/MenuCollapse';
import MenuRefresh from './cube/MenuRefresh';
import MenuSearch from './cube/MenuSearch';
import FullScreenToggle from './cube/FullScreenToggle';
import ThemeToggle from './cube/ThemeToggle';
import TenantSelect from './cube/TenantSelect';


export interface MenuLayoutProps {
  embedMode?: boolean;
  renderHeaderExtra?: () => React.ReactNode;
  renderContentExtra?: () => React.ReactNode;
}

/**
 * 厂字形菜单布局
 * @author xu.pengfei
 * @date 2022/9/22 22:23
 */
export default function MenuLayout({ embedMode = false, renderHeaderExtra, renderContentExtra }: MenuLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const { systemConfig } = useContext(ConfigLayoutContext);
  const { user } = useContext(UserLayoutContext);

  // 以用户 id 为维度的会话缓存 key，保证多账户隔离；不跨浏览器会话恢复历史标签页
  const openTabsCacheKey = useMemo(() => `fa-open-tabs-${user?.id || 'guest'}`, [user?.id]);

  // 将tree平铺的menu list
  const [menuList, setMenuList] = useState<Rbac.RbacMenu[]>([]);
  // 精确的权限菜单集合，不包含为导航树补出的父级结构节点
  const [permissionMenuList, setPermissionMenuList] = useState<Rbac.RbacMenu[]>([]);
  const homeTab = useMemo<OpenTabsItem | undefined>(() => {
    const menu = permissionMenuList.find((item) => item.linkUrl === SITE_INFO.HOME_LINK);
    return menu ? { key: menu.id, path: menu.linkUrl, name: menu.name, icon: menu.icon, closeable: false, pinned: true } : undefined;
  }, [permissionMenuList]);
  // 完整的menu tree
  const [menuFullTree, setMenuFullTree] = useState<Fa.TreeNode<Rbac.RbacMenu>[]>([]);
  // 当前选中block下的menu tree
  const [menuTree, setMenuTree] = useState<Fa.TreeNode<Rbac.RbacMenu>[]>([]);

  const [menuSelAppId, setMenuSelAppId] = useState<string>(); // 当前选中顶部模块blockId
  const [menuSelMenuId, setMenuSelMenuId] = useState<string>(); // 当前选中的左侧菜单menu id
  const [menuSelPath, setMenuSelPath] = useState<string[]>([]); // 当前选中的菜单ID数组（不包含顶部block菜单）
  const [collapse, setCollapse] = useLocalStorage<boolean>('MenuLayout.collapse', false); // 是否折叠左侧菜单
  const [showTabs, setShowTabs] = useLocalStorage<boolean>('MenuLayout.showTabs', SITE_INFO.SHOW_TABS ?? true); // 是否展示标签栏
  const [menuContentFull, setMenuContentFull] = useLocalStorage<boolean>('MenuLayout.menuContentFull', false); // 是否网页内全屏
  const [openSideMenuKeys, setOpenSideMenuKeys] = useState<string[]>([]); // 受控-左侧菜单打开的menu id数组
  const [sessionTabs, setSessionTabs] = useSessionStorage<OpenTabsItem[]>(openTabsCacheKey, []); // 当前浏览器会话的标签页数组
  const openTabs = useMemo(() => normalizeOpenTabs(sessionTabs || [], homeTab), [homeTab, sessionTabs]);
  const tabLeaveGuards = useMemo(() => createTabLeaveGuards(), []);
  const tabsRef = useRef(openTabs);
  tabsRef.current = openTabs;
  const setOpenTabs = useCallback((value: SetStateAction<OpenTabsItem[]>) => {
    const next = normalizeOpenTabs(typeof value === 'function' ? value(tabsRef.current) : value, homeTab);
    tabsRef.current = next;
    setSessionTabs(next);
  }, [homeTab, setSessionTabs]);
  const currentTabRef = useRef<OpenTabsItem>();
  const [curTab, setCurTab] = useState<OpenTabsItem>(); // 受控-当前选中的tab
  currentTabRef.current = curTab;
  const [tabReloadKeys, setTabReloadKeys] = useState<Record<string, number>>({}); // 每个tab的reload版本号

  const [breadcrumbs, setBreadcrumbs] = useState<{title:string}[]>([])

  const currentRouteKey = `${location.pathname}${location.search}${location.hash}`;
  const locationTab = useMemo(() => {
    const tabs = openTabs || [];
    return (
      find(tabs, (item) => item.type !== 'iframe' && item.path === currentRouteKey) ||
      find(tabs, (item) => item.type !== 'iframe' && item.path === location.pathname)
    );
  }, [currentRouteKey, location.pathname, openTabs]);
  // 自定义详情路由没有独立菜单 Tab 时，必须使用当前路由作为内容缓存键，不能回退到上一个菜单 Tab。
  const activeTabKey = locationTab?.key ?? currentRouteKey;
  const cachedRoutes = useRef(new Map<string, string>());
  useEffect(() => {
    cachedRoutes.current.set(activeTabKey, currentRouteKey);
  }, [activeTabKey, currentRouteKey]);

  const routeBlocker = useBlocker(({ currentLocation, nextLocation }) => {
    const registeredKeys = tabLeaveGuards.keys();
    const keys = routeLeaveKeys(currentLocation, nextLocation, openTabs || [], activeTabKey, registeredKeys, cachedRoutes.current);
    return keys.some(key => registeredKeys.includes(key));
  });
  useEffect(() => {
    if (routeBlocker.state !== 'blocked') return;
    let active = true;
    const keys = routeLeaveKeys(location, routeBlocker.location, openTabs || [], activeTabKey, tabLeaveGuards.keys(), cachedRoutes.current);
    void tabLeaveGuards.run(keys, () => { if (active) routeBlocker.proceed(); })
      .then(allowed => { if (active && !allowed) routeBlocker.reset(); })
      .catch(() => { if (active) routeBlocker.reset(); });
    return () => { active = false; };
  }, [routeBlocker, tabLeaveGuards]);

  // 浏览器前进/后退或直接通过 URL 导航时，同步 Tab 高亮状态。
  useEffect(() => {
    if (locationTab && (locationTab.key !== curTab?.key || locationTab.path !== curTab.path || locationTab.name !== curTab.name)) {
      setCurTab(locationTab);
    }
  }, [curTab?.key, curTab?.name, curTab?.path, locationTab]);


  const [hasPermission] = useRoutePermission(permissionMenuList, openTabs || []);

  useEffect(() => {
    if (openTabs !== sessionTabs) {
      setSessionTabs(openTabs);
    }
  }, [openTabs, sessionTabs, setSessionTabs]);

  useEffect(() => {
    Promise.all([rbacUserRoleApi.getMyMenusTree(), rbacUserRoleApi.getMyMenus()]).then(([treeRes, menuRes]) => {
      setMenuFullTree(treeRes.data);
      const menuArr = flatTreeList(treeRes.data);
      setMenuList(menuArr);
      const permissionMenus = menuRes.data || [];
      setPermissionMenuList(permissionMenus);
      const navigableMenuArr = menuArr.filter(
        (i) => i.level !== FaEnums.RbacMenuLevelEnum.APP && i.level !== FaEnums.RbacMenuLevelEnum.BUTTON,
      );
      const navigablePermissionMenus = permissionMenus.filter(
        (i) => i.level !== FaEnums.RbacMenuLevelEnum.APP && i.level !== FaEnums.RbacMenuLevelEnum.BUTTON,
      );

      // 刷新或直接进入自定义页面时，选中当前会话中与地址匹配的 Tab。
      // 仅匹配 sessionStorage 内已打开的标签，不恢复旧 localStorage 中的历史标签。
      const currentPathTab = find(openTabs || [], (item) => item.path === location.pathname);
      if (currentPathTab) {
        const nearestMenu = (
          FaRouteUtils.matchNearestPathMenu(location.pathname, navigableMenuArr) ||
          FaRouteUtils.matchNearestPathMenu(location.pathname, menuArr)
        ) as Rbac.RbacMenu | undefined;
        const linkedMenu = currentPathTab.linkMenuId ? find(menuArr, (i) => i.id === currentPathTab.linkMenuId) : undefined;
        const resolvedMenuId =
          linkedMenu && linkedMenu.level === FaEnums.RbacMenuLevelEnum.APP && nearestMenu
            ? nearestMenu.id
            : currentPathTab.linkMenuId || nearestMenu?.id;
        syncOpenMenuById(resolvedMenuId, treeRes.data, { navigate: false, openTab: false });
        setCurTab(currentPathTab);
        return;
      }

      // 初始化选中的菜单（优先匹配非顶部模块的菜单节点）
      const menu = (
        find(navigablePermissionMenus, (i) => i.linkUrl === location.pathname) ||
        find(permissionMenus, (i) => i.linkUrl === location.pathname)
      ) as Rbac.RbacMenu | undefined;
      if (menu) {
        // 找到菜单
        syncOpenMenuById(menu.id, treeRes.data, { navigate: !embedMode });
      } else {
        const nearestMenu = (
          FaRouteUtils.matchNearestPathMenu(location.pathname, navigableMenuArr) ||
          FaRouteUtils.matchNearestPathMenu(location.pathname, menuArr)
        ) as Rbac.RbacMenu | undefined;
        // 未找到精确菜单时，仅同步至所属菜单。自定义 Tab 不再从 localStorage 自动恢复，
        // 避免旧项目页、标注页在新会话中被重新打开。
        syncOpenMenuById(nearestMenu?.id, treeRes.data, { navigate: false, openTab: false });
      }
    });
  }, []);


  function transMenuToTabItem(menu: Rbac.RbacMenu): OpenTabsItem {
    return {
      key: menu.id,
      path: menu.linkUrl,
      name: menu.name,
      icon: menu.icon,
      closeable: menu.linkUrl !== SITE_INFO.HOME_LINK,
      pinned: menu.linkUrl === SITE_INFO.HOME_LINK,
    };
  }

  /**
   * 同步打开的菜单到页面布局
   * @param openMenuId
   * @param tree
   */
  function syncOpenMenuById(openMenuId: string | undefined, tree: Fa.TreeNode<Rbac.RbacMenu>[], options: { navigate?: boolean; openTab?: boolean } = {}) {
    // console.log('syncOpenMenuById', curTab)
    if (openMenuId === undefined) return;

    const menuArr = flatTreeList(tree);
    const menu = find(menuArr, (i) => i.id === openMenuId) as Rbac.RbacMenu;
    if (menu === undefined) {
      // 未找到对应的菜单，说明不是菜单页，是新开的自定义tab，无需同步菜单
      const tabItem = find(openTabs || [], (i) => i.key === openMenuId);
      setCurTab(tabItem);
      syncOpenMenuById(tabItem?.linkMenuId, tree, { navigate: false, openTab: false });
      if (tabItem) {
        navigateTab(tabItem);
      } else {
        setMenuSelPath([]);
      }
      return;
    }

    // 设置选中的menuId，
    setMenuSelMenuId(openMenuId);
    // 打开页面
    if (options.navigate !== false) {
      navigate(menu.linkUrl);
    }

    const menuPath = findTreePath(tree, (menu) => menu.sourceData.id === openMenuId);
    const [id0, ...restIds] = menuPath;

    // 顶部模块同步打开位置
    const blocks = tree.filter((i) => i.sourceData.level === FaEnums.RbacMenuLevelEnum.APP);
    const blockFind = find(blocks, (i) => i.id === id0.id);
    if (blockFind) {
      setMenuSelAppId(blockFind.id);
      setMenuTree(blockFind.children || []);
    } else {
      setMenuTree([]);
    }

    // sider同步打开位置
    const menuIds = restIds.map((i) => i.id);
    setMenuSelPath(menuIds);
    setBreadcrumbs(menuPath.map(m=>({title:m.name})))

    setOpenSideMenuKeys(collapse ? [] : menuIds);

    if (options.openTab !== false) {
      // 加入已经打开的tabs
      const tab = find(openTabs || [], (i) => i.key === menu.id);
      if (isNil(tab)) {
        const tabItem = transMenuToTabItem(menu);
        setOpenTabs([...(openTabs || []), tabItem]);
        setCurTab(tabItem);
      } else {
        setCurTab(tab);
      }
    }
  }

  function navigateTab(tabItem: OpenTabsItem | undefined) {
    if (tabItem === undefined) return;
    if (tabItem.type === 'iframe') {
      window.FaIframeUrl = tabItem.path;
      navigate(`/admin/iframe`);
    } else {
      navigate(tabItem.path);
    }
  }

  function closeTabs(keys: string[]) {
    const closeableKeys = getCloseableTabKeys(tabsRef.current || [], keys);
    if (!closeableKeys.length) return;
    void tabLeaveGuards.run(closeableKeys, () => {
      const currentTabs = tabsRef.current || [];
      const closing = getCloseableTabKeys(currentTabs, closeableKeys);
      const remaining = currentTabs.filter(tab => !closing.includes(tab.key));
      const selected = currentTabRef.current;
      if (selected && closing.includes(selected.key)) {
        const index = currentTabs.findIndex(tab => tab.key === selected.key);
        const previous = currentTabs.slice(0, index).reverse().find(tab => !closing.includes(tab.key));
        const next = previous ?? remaining[0];
        setCurTab(next);
        if (next) syncOpenMenuById(next.key, menuFullTree);
        else navigate(SITE_INFO.HOME_LINK);
      }
      setOpenTabs(remaining);
    });
  }

  const contextValue: MenuLayoutContextProps = {
    menuFullTree,
    menuList,
    menuTree,
    menuSelAppId,
    menuSelPath,
    menuSelMenuId,
    setMenuSelMenuId: (id) => {
      // console.log('setMenuSelMenuId')
      syncOpenMenuById(id, menuFullTree);
    },
    setMenuSelPath: (key: string) => {
      syncOpenMenuById(key, menuFullTree);
    },
    setMenuSelAppId: (id) => {
      setMenuSelAppId(id);
      const selTree = find(menuFullTree, (i) => i.sourceData.id === id);
      setMenuTree(selTree && selTree.children ? selTree.children : []);
      setMenuSelPath([]);
    },
    collapse,
    setCollapse: setCollapse,
    openSideMenuKeys,
    setOpenSideMenuKeys,
    showTabs,
    setShowTabs,
    menuContentFull,
    setMenuContentFull,
    openTabs: openTabs || [],
    curTab,
    setCurTab: (tab: OpenTabsItem | undefined) => {
      // console.log('setCurTab')
      syncOpenMenuById(tab?.key, menuFullTree);
    },
    setOpenTabs,
    addTab: (tab1: OpenTabsItem) => {
      const newTab: OpenTabsItem = { ...tab1, linkMenuId: menuSelMenuId };
      const tabFind = find(openTabs || [], (i) => i.key === newTab.key); // 查找已打开的tab
      if (tabFind) {
        syncOpenMenuById(tabFind.key, menuFullTree);
      } else {
        setOpenTabs((prev) => {
          const tabs = prev || [];
          return find(tabs, (i) => i.key === newTab.key) ? tabs : [...tabs, newTab];
        });
        setCurTab(newTab);
        navigateTab(newTab);
        syncOpenMenuById(newTab.linkMenuId, menuFullTree, { navigate: false, openTab: false });
      }
    },
    closeTabs,
    registerTabLeaveGuard: tabLeaveGuards.register,
    removeTab: (tabKey: string) => closeTabs([tabKey]),
    selTab: (tabKey: string) => {
      // console.log('selTab')
      syncOpenMenuById(tabKey, menuFullTree);
    },
    reloadKey: tabReloadKeys[activeTabKey] ?? 0,
    reloadTab: (tabKey: string) => {
      void tabLeaveGuards.run([tabKey], () => {
        setTabReloadKeys((prev) => ({
          ...prev,
          [tabKey]: (prev[tabKey] ?? 0) + 1,
        }));
      });
    },
  };

  const faUiContextValue: FaUiContextProps = {
    permissions: permissionMenuList.map((m) => m.linkUrl),
  };

  const showFrame = !embedMode && !menuContentFull;
  const width = collapse ? 'calc(100% - 44px)' : 'calc(100% - 200px)';
  return (
    <MenuLayoutContext.Provider value={contextValue}>
      <FaUiContext.Provider value={faUiContextValue}>
        <div style={{ height: '100vh', width: '100vw' }} className="fa-full fa-flex-column">
          <Helmet title={`${curTab ? curTab.name + ' | ' : ''}${systemConfig.title}`} />

          <div className="fa-menu-header fa-border-b" style={{ display: showFrame ? undefined : 'none' }}>
            <Logo />
            <div className='fa-flex-row fa-gap6'>
              <MenuCollapse />
              <MenuRefresh />
            </div>
            <div style={{ flex: 1, marginLeft: 6 }}>
              <MenuAppHorizontal />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <TenantSelect />
              <MenuSearch />
              {renderHeaderExtra && renderHeaderExtra()}
              {/*<LangToggle />*/}
              <WxMiniApp />
              <HelpCube />
              <ThemeToggle />
              <FullScreenToggle />
              <MsgBadgeCube />
              <UserAvatar />
            </div>
          </div>

          <FaFlexRestLayout style={{ display: 'flex', flexDirection: 'row' }}>
            <div style={{ display: showFrame ? undefined : 'none', height: '100%' }}>
              <SideMenu />
            </div>

            <FaFlexRestLayout >
              <div className="fa-full fa-flex-column fa-relative">
                {!embedMode && showTabs && <OpenTabs />}
                <FaFlexRestLayout>
                  <div className="fa-full fa-main" style={{ padding: 0 }}>
                    {hasPermission ? (
                      <>
                        <TabContentCache
                          activeKey={activeTabKey}
                          currentPathname={location.pathname}
                          currentRouteKey={currentRouteKey}
                          currentOutlet={outlet}
                          openTabs={openTabs || []}
                          reloadKeys={tabReloadKeys}
                          onReload={contextValue.reloadTab}
                        />
                        {renderContentExtra && renderContentExtra()}
                      </>
                    ) : (
                      <Empty description="页面丢失了" />
                    )}
                  </div>
                </FaFlexRestLayout>
              </div>
            </FaFlexRestLayout>
          </FaFlexRestLayout>
        </div>
      </FaUiContext.Provider>
    </MenuLayoutContext.Provider>
  );
}

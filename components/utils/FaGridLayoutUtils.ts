import { Fa, FaUtils, useApiLoading } from '@fa/ui';
import MenuLayoutContext from '@features/fa-admin-pages/layout/menu/context/MenuLayoutContext';
import { configApi } from '@features/fa-admin-pages/services';
import { message, Modal } from 'antd';
import { each, isEqual } from 'lodash';
import { useContext, useEffect, useRef, useState } from 'react';
import { collides, type Layout, type LayoutItem } from 'react-grid-layout';
import type { Admin } from '@/types';

/**
 * HelloBanner.displayName = 'HelloBanner'; // 必须与方法名称一致
HelloBanner.title = '欢迎';
HelloBanner.description = '欢迎组件';
HelloBanner.showTitle = false; // 是否展示Card的Title
HelloBanner.permission = ''; // 需要的权限-对应RbacMenu.linkUrl
HelloBanner.w = 24; // 宽度-网格-max=24
HelloBanner.h = 3; // 高度-每个单位20px
 */
export interface CubeItem {
  displayName: string;
  title: string;
  description: string;
  showTitle: boolean;
  requiredInLayout?: boolean;
  permission?: string;
  w: number;
  h: number;
}

export type FaGridLayoutSaveStatus = 'saved' | 'saving' | 'error';

/**
 * 解析homecubes类似组件输出全部布局配置
 * @param cubes
 */
export function parseAllLayout(cubes: CubeItem[]) {
  const allLayout: LayoutItem[] = [];
  each(cubes, (k) => {
    allLayout.push({
      i: k.displayName,
      w: k.w,
      h: k.h,
      x: 0,
      y: 0,
    });
  });
  return allLayout;
}

export function useAllLayout(cubes: CubeItem[]): { allLayout: LayoutItem[] } {
  const { menuList } = useContext(MenuLayoutContext);
  const permissions = menuList.map((i) => i.linkUrl);

  const allLayout: LayoutItem[] = [];
  each(cubes, (k) => {
    if (!FaUtils.hasPermission(permissions, k.permission)) {
      return;
    }

    allLayout.push({
      i: k.displayName,
      w: k.w,
      h: k.h,
      x: 0,
      y: 0,
    });
  });

  return { allLayout };
}

export function calAddLayout(cubes: CubeItem[], layout: Layout, addId: string | number): Layout {
  const Component = (cubes as any)[addId];
  if (
    !Component ||
    typeof Component.displayName !== 'string' ||
    !Number.isInteger(Component.w) ||
    !Number.isInteger(Component.h) ||
    Component.w <= 0 ||
    Component.w > 24 ||
    Component.h <= 0
  ) {
    return layout;
  }

  // ponytail: first-fit scan is O(rows * cols * layout.length), sufficient for the small workbench layout.
  for (let y = 0; ; y += 1) {
    for (let x = 0; x + Component.w <= 24; x += 1) {
      const candidate = {
        i: Component.displayName,
        w: Component.w,
        h: Component.h,
        x,
        y,
      };
      if (!layout.some((item) => collides(item, candidate))) {
        return [...layout, Object.assign(candidate, { id: FaUtils.uuid() })];
      }
    }
  }
}

/** 按组件声明的尺寸生成默认布局。 */
export function createDefaultLayout(cubes: CubeItem[], ids: Array<string | number>): Layout {
  return ids.reduce<Layout>((layout, id) => {
    return (cubes as any)[id] ? calAddLayout(cubes, layout, id) : layout;
  }, []);
}

export function useGridLayoutConfig(cubes: any, biz: string, type: string, defaultLayout: LayoutItem[], normalizeGlobalLayout?: (layout: Layout) => Layout, normalizeLoadedLayout?: (layout: Layout) => Layout) {
  const loading = useApiLoading([configApi.getUrl('save'), configApi.getUrl('update')]);

  const [config, setConfig] = useState<Admin.Config<LayoutItem[]>>();
  const [layout, setLayout] = useState<Layout>([]);
  const [initializing, setInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saveStatus, setSaveStatus] = useState<FaGridLayoutSaveStatus>('saved');
  const configRef = useRef<Admin.Config<LayoutItem[]>>();
  const initializingRef = useRef(true);
  const skipInitialLayoutChangeRef = useRef(false);
  const controlledLayoutRef = useRef<Layout | undefined>(undefined);
  const savingRef = useRef(false);
  const pendingLayoutRef = useRef<Layout | undefined>(undefined);
  const failedLayoutRef = useRef<Layout | undefined>(undefined);

  const requiredItems = defaultLayout.filter((item) => cubes[item.i]?.requiredInLayout);

  function ensureRequiredItems(next: Layout): Layout {
    const missing = requiredItems.filter((required) => !next.some((item) => item.i === required.i));
    if (!missing.length) return next;
    const offset = Math.max(...missing.map((item) => item.y + item.h));
    return [...missing, ...next.map((item) => ({ ...item, y: item.y + offset }))];
  }

  function applyLayout(incoming: Layout, nextConfig?: Admin.Config<LayoutItem[]>) {
    const nextLayout = ensureRequiredItems(normalizeLoadedLayout?.(incoming) ?? incoming);
    skipInitialLayoutChangeRef.current = nextLayout.length > 0;
    configRef.current = nextConfig;
    setConfig(nextConfig);
    setLayout(nextLayout);
    setInitializationError(false);
    setSaveError(false);
    setSaveStatus('saved');
    setInitializing(false);
    initializingRef.current = false;
  }

  function loadInitialLayout() {
    initializingRef.current = true;
    setInitializing(true);
    setInitializationError(false);
    setSaveError(false);
    setSaveStatus('saved');
    skipInitialLayoutChangeRef.current = false;
    controlledLayoutRef.current = undefined;
    pendingLayoutRef.current = undefined;
    failedLayoutRef.current = undefined;
    configRef.current = undefined;
    setConfig(undefined);

    configApi
      .getOne(biz, type)
      .then((res) => {
        if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
        if (res.data) {
          applyLayout(res.data.data, res.data);
          return;
        }

        // 未找到，去查找全局是否有配置
        return loadDefaultLayout().then((next) => applyLayout(next));
      })
      .catch(() => {
        setInitializationError(true);
        setInitializing(false);
        initializingRef.current = false;
      });
  }

  useEffect(() => {
    loadInitialLayout();
  }, []);

  function submitLayout(nextLayout: Layout) {
    savingRef.current = true;
    setSaveStatus('saving');
    const currentConfig = configRef.current;
    const params = {
      biz,
      type,
      data: nextLayout,
    };
    const request = currentConfig ? configApi.update(currentConfig.id, { id: currentConfig.id, ...params }) : configApi.save(params);

    request
      .then((res) => {
        if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
        if (!currentConfig && res.data) {
          configRef.current = res.data;
          setConfig(res.data);
        }
        failedLayoutRef.current = undefined;
        setSaveError(false);
        setSaveStatus('saved');
      })
      .catch(() => {
        failedLayoutRef.current = nextLayout;
        setSaveError(true);
        setSaveStatus('error');
      })
      .finally(() => {
        savingRef.current = false;
        const pendingLayout = pendingLayoutRef.current;
        pendingLayoutRef.current = undefined;
        if (pendingLayout !== undefined) {
          submitLayout(pendingLayout);
        }
      });
  }

  function commitLayout(incoming: Layout) {
    const nextLayout = ensureRequiredItems(incoming);
    controlledLayoutRef.current = nextLayout;
    setLayout(nextLayout);
    if (savingRef.current) {
      pendingLayoutRef.current = nextLayout;
      return;
    }
    failedLayoutRef.current = undefined;
    setSaveError(false);
    submitLayout(nextLayout);
  }

  function retryLayout() {
    const failedLayout = failedLayoutRef.current;
    if (failedLayout === undefined || savingRef.current) return;

    failedLayoutRef.current = undefined;
    commitLayout(failedLayout);
  }

  function onLayoutChange(nextLayout: Layout) {
    if (initializingRef.current) return;
    if (skipInitialLayoutChangeRef.current) {
      skipInitialLayoutChangeRef.current = false;
      setLayout(ensureRequiredItems(nextLayout));
      return;
    }

    if (controlledLayoutRef.current !== undefined) {
      const controlledLayout = controlledLayoutRef.current;
      controlledLayoutRef.current = undefined;
      if (isEqual(controlledLayout, nextLayout)) return;
    }

    commitLayout(nextLayout);
  }

  /**
   * 添加item到布局中
   * @param id
   */
  function handleAdd(id: string | number) {
    const newLayout = calAddLayout(cubes, layout, id);
    setLayout(newLayout);
  }

  function handleDel(id: string) {
    if (cubes[id]?.requiredInLayout) return;
    setLayout(layout.filter((i) => i.i !== id));
  }

  async function loadDefaultLayout(): Promise<Layout> {
    const res = await configApi.getOneGlobal(biz, type);
    if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
    const globalLayout = res.data?.data;
    return globalLayout ? (normalizeGlobalLayout?.(globalLayout) ?? globalLayout) : defaultLayout;
  }

  function handleRestoreDefault() {
    Modal.confirm({
      title: '恢复默认布局？',
      content: '将替换并自动保存你的当前布局，不影响其他用户。',
      okText: '恢复默认',
      cancelText: '取消',
      onOk: async () => {
        try {
          commitLayout(await loadDefaultLayout());
        } catch {
          message.error('获取默认布局失败，请稍后重试');
        }
      },
    });
  }

  function handleClearLayout() {
    Modal.confirm({
      title: '确认清空当前布局？',
      content: requiredItems.length ? '将保留必选组件，移除其他组件并立即保存。' : '当前页面的全部组件将被移除并立即保存，不影响其他页面。',
      okText: '确认清空',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => onLayoutChange(layout.filter((item) => cubes[item.i]?.requiredInLayout)),
    });
  }

  function handleSaveCurAsDefault() {
    Modal.confirm({
      title: '确认',
      content: '确认保存当前为默认配置，全局生效？',
      okText: '保存为默认',
      cancelText: '取消',
      onOk: () => {
        const params = {
          biz,
          type,
          data: layout,
        };
        return configApi.saveGlobal(params).then((res) => FaUtils.showResponse(res, '保存当前为默认配置'));
      },
    });
  }

  function handleClearAllUserConfig() {
    Modal.confirm({
      title: '确认清空全部用户缓存？',
      content: '此操作会删除当前页面的全部用户布局缓存，并恢复全局或默认布局。',
      okText: '确认清空',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => {
        const params = {
          query: { biz, type },
        };
        return configApi.removeByQuery(params).then((res) => {
          FaUtils.showResponse(res, '清空全部用户缓存');
          if (res.status !== Fa.RES_CODE.OK) return;

          initializingRef.current = true;
          skipInitialLayoutChangeRef.current = false;
          controlledLayoutRef.current = undefined;
          pendingLayoutRef.current = undefined;
          failedLayoutRef.current = undefined;
          configRef.current = undefined;
          setConfig(undefined);

          return configApi
            .getOneGlobal(biz, type)
            .then((globalRes) => {
              const globalLayout = globalRes.data?.data;
              applyLayout(globalLayout ? (normalizeGlobalLayout?.(globalLayout) ?? globalLayout) : defaultLayout);
            })
            .catch(() => {
              applyLayout(defaultLayout);
            });
        });
      },
    });
  }

  return {
    config,
    layout,
    initializing,
    initializationError,
    saveError,
    saveStatus,
    setLayout,
    loading,
    onLayoutChange,
    retryInitialization: loadInitialLayout,
    retryLayout,
    handleAdd,
    handleDel,
    handleRestoreDefault,
    handleClearLayout,
    handleSaveCurAsDefault,
    handleClearAllUserConfig,
  };
}

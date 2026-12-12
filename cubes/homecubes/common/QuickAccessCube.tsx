import { AppstoreOutlined, SettingOutlined } from '@ant-design/icons';
import { Fa, FaEnums } from '@fa/ui';
import MenuLayoutContext from '@features/fa-admin-pages/layout/menu/context/MenuLayoutContext';
import { configApi } from '@features/fa-admin-pages/services';
import { Alert, App, Button, Spin } from 'antd';
import { useContext, useEffect, useMemo, useState } from 'react';
import type { Rbac } from '@/types';
import QuickAccessEditor, { maxPinned } from './QuickAccessEditor';
import QuickAccessIcon from './QuickAccessIcon';
import { type QuickAccessPreferences, parsePreferences, readIconColors } from './quickAccessPreferences';
import './QuickAccess.scss';

const biz = 'HOME_QUICK_ACCESS';
const type = 'MENU_IDS';
const defaultPaths = ['hr/user', 'hr/department', 'base/menu', 'base/dict', 'base/job', 'base/logApi', 'base/license', 'base/config'];

interface Preferences extends Partial<QuickAccessPreferences> {
  id?: number;
}

async function readPreferences(global: boolean): Promise<Preferences> {
  const res = await (global ? configApi.getOneGlobal(biz, type) : configApi.getOne(biz, type));
  if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
  if (!res.data) return {};
  return { id: res.data.id, ...parsePreferences(res.data.data) };
}

export function QuickAccessCube() {
  const { message } = App.useApp();
  const { menuList, menuFullTree, setMenuSelPath } = useContext(MenuLayoutContext);
  const [prefs, setPrefs] = useState<Preferences>();
  const [defaults, setDefaults] = useState<string[]>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    readPreferences(false).then(async (personal) => {
      const global = personal.ids ? undefined : await readPreferences(true);
      if (!active) return;
      setDefaults(global?.ids);
      setPrefs(personal);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [retry]);

  const pages = useMemo(() => {
    const result = new Map<string, Rbac.RbacMenu>();
    const parents = new Set(menuList.filter((menu) => menu.level !== FaEnums.RbacMenuLevelEnum.BUTTON).map((menu) => menu.parentId));
    for (const menu of menuList) {
      if (!menu.status || !menu.linkUrl || menu.level === FaEnums.RbacMenuLevelEnum.APP ||
        menu.level === FaEnums.RbacMenuLevelEnum.BUTTON || parents.has(menu.id)) continue;
      result.set(menu.id, menu);
    }
    return result;
  }, [menuList]);

  function available(ids?: string[]) {
    if (!ids) {
      const byPath = new Map(Array.from(pages.values(), (menu) => [menu.linkUrl, menu.id]));
      ids = defaultPaths.flatMap((path) => byPath.get('/admin/system/' + path) ?? []);
    }
    return [...new Set(ids)].filter((id) => pages.has(id)).slice(0, maxPinned);
  }

  async function save(draft: QuickAccessPreferences) {
    if (!prefs || saving) return;
    setSaving(true);
    try {
      const ids = available(draft.ids);
      const params = { biz, type, data: { ids, iconColors: readIconColors(ids, draft.iconColors) } };
      const res = prefs.id == null ? await configApi.save(params) : await configApi.update(prefs.id, { ...params, id: prefs.id });
      if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
      const id = prefs.id ?? res.data?.id;
      setPrefs({ id, ...params.data });
      if (id == null) setRetry((value) => value + 1);
      setEditing(false);
      message.success('常用入口已保存');
    } catch {
      message.error('保存常用入口失败，请重试');
    } finally {
      setSaving(false);
    }
  }

  if (failed) return <Alert type="error" title="常用入口加载失败" action={<Button onClick={() => setRetry(retry + 1)}>重试</Button>} />;
  if (!prefs) return <Spin />;
  const ids = available(prefs.ids ?? defaults);

  return (
    <section className="quick-access">
      <div className="quick-access-heading">
        <AppstoreOutlined />
        <strong>常用模块入口</strong>
        <Button type="text" size="small" icon={<SettingOutlined />} aria-label="管理常用模块" onClick={() => setEditing(true)} />
      </div>
      {ids.length ? (
        <div className="quick-access-links">
          {ids.map((id) => {
            const menu = pages.get(id);
            if (!menu) return null;
            return (
              <button key={id} type="button" title={menu.name} onClick={() => setMenuSelPath(id)}>
                <QuickAccessIcon menu={menu} color={prefs.iconColors?.[id]} size={24} />
                <span>{menu.name}</span>
              </button>
            );
          })}
        </div>
      ) : <Button type="link" onClick={() => setEditing(true)}>添加常用入口</Button>}
      {editing && (
        <QuickAccessEditor
          pages={pages}
          tree={menuFullTree}
          initial={{ ids, iconColors: prefs.iconColors ?? {} }}
          saving={saving}
          onCancel={() => setEditing(false)}
          onSave={save}
          getDefaults={async () => available((await readPreferences(true)).ids)}
        />
      )}
    </section>
  );
}

QuickAccessCube.displayName = 'QuickAccessCube';
QuickAccessCube.title = '常用模块入口';
QuickAccessCube.description = '固定常用菜单，快速打开模块';
QuickAccessCube.showTitle = false;
QuickAccessCube.permission = '';
QuickAccessCube.w = 8;
QuickAccessCube.h = 8;
QuickAccessCube.libraryIcon = (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#688aff" opacity=".16" />
    <g fill="#689aff">
      <rect x="6" y="6" width="9" height="9" rx="2" />
      <rect x="17" y="6" width="9" height="9" rx="2" fill="#a084ff" />
      <rect x="6" y="17" width="9" height="9" rx="2" fill="#a084ff" />
      <rect x="17" y="17" width="9" height="9" rx="2" />
    </g>
  </svg>
);

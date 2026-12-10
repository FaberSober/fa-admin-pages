import { DoubleLeftOutlined, DoubleRightOutlined, LockOutlined } from '@ant-design/icons';
import { ConfigProvider, Menu, type MenuProps, type ThemeConfig } from 'antd';
import { type Fa, FaEnums, treeUtils } from '@fa/ui';
import { useContext, useState } from 'react';
import type { Rbac } from '@/types';
import FaIconPro from '@features/fa-admin-pages/components/icons/FaIconPro';
import MenuLayoutContext from '../context/MenuLayoutContext';
import './SideMenu.scss';

const sideMenuTheme: ThemeConfig = {
  components: {
    Menu: {
      collapsedWidth: 'var(--fa-side-nav-collapsed-size)',
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemColor: 'var(--fa-text-color)',
      itemHoverColor: 'var(--fa-text-color-hover)',
      itemHoverBg: 'var(--fa-side-menu-hover)',
      itemActiveBg: 'var(--fa-side-menu-selected-bg)',
      itemSelectedBg: 'var(--fa-side-menu-selected-bg)',
      itemSelectedColor: 'var(--fa-side-menu-selected-color)',
      subMenuItemSelectedColor: 'var(--fa-side-menu-selected-color)',
      itemDisabledColor: 'var(--fa-text-color-disable)',
      itemHeight: 32,
      itemMarginInline: 0,
      itemMarginBlock: 2,
      itemBorderRadius: 6,
      itemPaddingInline: 10,
      iconSize: 16,
      iconMarginInlineEnd: 8,
      activeBarBorderWidth: 0,
    },
  },
};

function buildMenuItems(nodes: Fa.TreeNode<Rbac.RbacMenu>[] | undefined, selectedPath: string[], root = true): NonNullable<MenuProps['items']> {
  return (nodes ?? [])
    .filter(({ sourceData }) => sourceData.level !== FaEnums.RbacMenuLevelEnum.BUTTON)
    .map(({ id, name, children, sourceData }) => {
      const subItems = buildMenuItems(children, selectedPath, false);
      const disabled = sourceData.status === false;
      const item = {
        key: id,
        label: name,
        disabled,
        icon: sourceData.icon || sourceData.iconSvg ? (
          <span className="fa-side-menu-icon">
            <FaIconPro icon={sourceData.icon} iconSvg={sourceData.iconSvg} />
          </span>
        ) : undefined,
      };

      if (subItems.length === 0) {
        return { ...item, extra: disabled ? <LockOutlined aria-hidden="true" /> : undefined };
      }

      return {
        ...item,
        className: selectedPath.includes(id) ? 'fa-side-menu-active-group' : undefined,
        children: subItems,
        popupClassName: root ? 'fa-side-menu-popup fa-side-menu-popup-root' : 'fa-side-menu-popup',
        popupRender: (menu) => (
          <div className="fa-side-menu-flyout">
            <div className="fa-side-menu-flyout-title" aria-hidden="true">
              {item.icon}
              <span className="fa-side-menu-flyout-label">{name}</span>
            </div>
            {menu}
          </div>
        ),
      };
    });
}

export default function SideMenu() {
  const { menuTree, collapse, setCollapse, openSideMenuKeys, setOpenSideMenuKeys, menuSelPath, setMenuSelPath } = useContext(MenuLayoutContext);
  const [popupKeys, setPopupKeys] = useState<string[]>([]);
  const items = buildMenuItems(menuTree, menuSelPath);
  const toggleLabel = collapse ? '展开侧边栏' : '收起侧边栏';

  const onOpenChange = (keys: string[]) => {
    if (collapse) {
      setPopupKeys(keys);
      return;
    }

    const openedKey = keys.find((key) => !openSideMenuKeys.includes(key));
    const openedRoot = openedKey && menuTree.some((item) => item.id === openedKey);
    setOpenSideMenuKeys(openedRoot ? [openedKey] : keys);
  };

  return (
    <aside className="fa-side-nav" data-collapsed={!!collapse} aria-label="侧边导航">
      <div className="fa-side-nav-scroll">
        <ConfigProvider theme={sideMenuTheme}>
          <Menu
            className="fa-side-menu"
            mode="inline"
            inlineIndent={12}
            items={items}
            inlineCollapsed={collapse}
            openKeys={collapse ? popupKeys : openSideMenuKeys}
            onOpenChange={onOpenChange}
            selectedKeys={menuSelPath}
            subMenuCloseDelay={0.18}
            onClick={({ key }) => {
              if (collapse) setPopupKeys([]);
              const menuItem = treeUtils.findTreeNode(menuTree, (item) => item.id === key);
              if (menuItem?.sourceData.linkType === FaEnums.RbacLinkTypeEnum.OUT) {
                window.open(menuItem.sourceData.linkUrl, '_blank');
                return;
              }
              setMenuSelPath(key);
            }}
          />
        </ConfigProvider>
      </div>
      <div className="fa-side-nav-footer">
        <button
          type="button"
          className="fa-side-nav-toggle"
          aria-label={toggleLabel}
          aria-expanded={!collapse}
          title={collapse ? toggleLabel : undefined}
          onClick={() => setCollapse(!collapse)}
        >
          {collapse ? <DoubleRightOutlined /> : <DoubleLeftOutlined />}
        </button>
      </div>
    </aside>
  );
}

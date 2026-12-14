import { useContext, useEffect, useRef } from 'react';
import { FaEnums } from '@fa/ui';
import clsx from 'clsx';
import MenuLayoutContext from '../context/MenuLayoutContext';
import { handleHorizontalWheel } from './horizontalWheel';
import './MenuAppHorizontal.scss';
import RbacMenuIcon from '@features/fa-admin-pages/components/icons/RbacMenuIcon';

/**
 * 顶部水平的菜单
 * @author xu.pengfei
 * @date 2022/9/23
 */
export default function MenuAppHorizontal() {
  const { menuFullTree, menuSelAppId, setMenuSelAppId } = useContext(MenuLayoutContext);

  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    nav.addEventListener('wheel', handleHorizontalWheel, { passive: false });
    return () => nav.removeEventListener('wheel', handleHorizontalWheel);
  }, []);

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [menuSelAppId, menuFullTree]);

  const blocks = menuFullTree.filter((i) => i.sourceData.level === FaEnums.RbacMenuLevelEnum.APP);

  return (
    <nav ref={navRef} className="fa-menu-top-container" aria-label="主模块">
      {blocks.map(bl => {
        const isActive = bl.id === menuSelAppId;
        return (
          <button
            key={bl.id}
            type="button"
            aria-current={isActive || undefined}
            className={clsx('fa-menu-top-item', isActive && 'fa-menu-top-item-active')}
            onClick={() => setMenuSelAppId(bl.id)}
          >
            {(bl.sourceData.icon || bl.sourceData.iconConfig) && (
              <span className="fa-menu-top-item-icon" aria-hidden="true">
                <RbacMenuIcon menu={bl.sourceData} />
              </span>
            )}
            <span className="fa-menu-top-item-text">{bl.name}</span>
          </button>
        )
      })}
    </nav>
  );
}

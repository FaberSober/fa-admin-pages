import { useContext } from 'react';
import { FaEnums } from '@fa/ui';
import clsx from 'clsx';
import MenuLayoutContext from '../context/MenuLayoutContext';
import './MenuAppHorizontal.scss';
import FaIconPro from '@features/fa-admin-pages/components/icons/FaIconPro';

/**
 * 顶部水平的菜单
 * @author xu.pengfei
 * @date 2022/9/23
 */
export default function MenuAppHorizontal() {
  const { menuFullTree, menuSelAppId, setMenuSelAppId } = useContext(MenuLayoutContext);

  const blocks = menuFullTree.filter((i) => i.sourceData.level === FaEnums.RbacMenuLevelEnum.APP);

  return (
    <nav className="fa-menu-top-container" aria-label="主模块">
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
            {(bl.sourceData.icon || bl.sourceData.iconSvg) && (
              <span className="fa-menu-top-item-icon" aria-hidden="true">
                <FaIconPro icon={bl.sourceData.icon} iconSvg={bl.sourceData.iconSvg} fontSize={16} />
              </span>
            )}
            <span className="fa-menu-top-item-text">{bl.name}</span>
          </button>
        )
      })}
    </nav>
  );
}

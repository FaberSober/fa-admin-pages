import { useContext } from 'react';
import MenuLayoutContext from '../context/MenuLayoutContext';
import { Button } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';

/**
 * @author xu.pengfei
 * @date 2026-03-03 09:57:17
 */
export default function MenuCollapse() {
  const { collapse, setCollapse } = useContext(MenuLayoutContext);

  return (
    <div className='fa-flex-center'>
      {collapse ? (
        <Button type="text" aria-label="展开侧边栏" title="展开侧边栏" aria-expanded={false} icon={<MenuUnfoldOutlined />} onClick={() => setCollapse(false)} />
      ) : (
        <Button type="text" aria-label="折叠侧边栏" title="折叠侧边栏" aria-expanded={true} icon={<MenuFoldOutlined />} onClick={() => setCollapse(true)} />
      )}
    </div>
  );
}

import { Icon as MdiIcon } from '@iconify/react/offline';
import mdi from '@features/fa-admin-pages/components/icons/mdi-common.json';
import { useFullscreen } from 'ahooks';
import { Tooltip } from 'antd';

/**
 * 顶部导航栏全屏切换按钮
 * @author xu.pengfei
 * @date 2026-03-11
 */
export default function FullScreenToggle() {
  const [isFullscreen, { toggleFullscreen }] = useFullscreen(document.body);

  return (
    <div className="fa-flex-center">
      <Tooltip title={isFullscreen ? '退出全屏' : '全屏'} placement="bottomRight">
        <button type="button" className="fa-menu-anim-button" aria-label={isFullscreen ? '退出全屏' : '全屏'} onClick={toggleFullscreen}>
          {isFullscreen ? <MdiIcon icon={mdi["fullscreen-exit"]} fontSize={18} /> : <MdiIcon icon={mdi["fullscreen"]} fontSize={18} />}
        </button>
      </Tooltip>
    </div>
  );
}

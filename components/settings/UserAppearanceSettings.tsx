import { BgColorsOutlined, ColumnHeightOutlined, LayoutOutlined, MoonOutlined, TableOutlined, ReloadOutlined } from '@ant-design/icons';
import { DEFAULT_TABLE_EMPTY_DISPLAY, DEFAULT_TABLE_TEXT_ELLIPSIS, InputColor, type TableEmptyDisplay, TableTextEllipsisContext, ThemeLayoutContext } from '@fa/ui';
import { Button, Drawer, Segmented, Switch } from 'antd';
import { useContext, useId } from 'react';
import { SITE_INFO } from '@/configs';
import MenuLayoutContext from '../../layout/menu/context/MenuLayoutContext';
import { DEFAULT_PAGE_DENSITY, type PageDensity, PageDensityContext } from '../../layout/menu/PageDensityLayout';
import './UserAppearanceSettings.scss';

const pageDensityOptions: { value: PageDensity; label: string }[] = [
  { value: 'compact', label: '紧凑' },
  { value: 'standard', label: '标准' },
  { value: 'spacious', label: '宽松' },
];

export interface UserAppearanceSettingsProps {
  open: boolean;
  onClose: () => void;
}

export default function UserAppearanceSettings({ open, onClose }: UserAppearanceSettingsProps) {
  const settingsId = useId();
  const { colorPrimary, setColorPrimary, themeDark, setThemeDark } = useContext(ThemeLayoutContext);
  const { showTabs, setShowTabs } = useContext(MenuLayoutContext);
  const { pageDensity, setPageDensity } = useContext(PageDensityContext);

  const { tableTextEllipsis, setTableTextEllipsis, tableEmptyDisplay, setTableEmptyDisplay } = useContext(TableTextEllipsisContext);

  function handleReset() {
    setColorPrimary(SITE_INFO.PRIMARY_COLOR);
    setThemeDark(SITE_INFO.THEME === 'dark');
    setShowTabs(SITE_INFO.SHOW_TABS ?? true);
    setPageDensity(DEFAULT_PAGE_DENSITY);
    setTableTextEllipsis(DEFAULT_TABLE_TEXT_ELLIPSIS);
    setTableEmptyDisplay(DEFAULT_TABLE_EMPTY_DISPLAY);
  }

  return (
    <Drawer
      title="界面设置"
      placement="right"
      size={320}
      open={open}
      onClose={onClose}
      footer={
        <Button block icon={<ReloadOutlined />} onClick={handleReset}>
          恢复默认
        </Button>
      }
    >
      <div className="fa-user-appearance-settings">
        <section className="fa-user-appearance-settings__section" aria-labelledby={`${settingsId}-theme`}>
          <h3 id={`${settingsId}-theme`} className="fa-user-appearance-settings__section-title">
            外观
          </h3>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <MoonOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">暗色模式</div>
                <div className="fa-user-appearance-settings__row-description">使用深色界面主题</div>
              </div>
            </div>
            <Switch checked={themeDark} onChange={setThemeDark} />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <BgColorsOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">主题色</div>
                <div className="fa-user-appearance-settings__row-description">自定义系统强调色</div>
              </div>
            </div>
            <InputColor value={colorPrimary} onChange={setColorPrimary} />
          </div>
        </section>

        <section className="fa-user-appearance-settings__section" aria-labelledby={`${settingsId}-layout`}>
          <h3 id={`${settingsId}-layout`} className="fa-user-appearance-settings__section-title">
            布局
          </h3>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <LayoutOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">显示标签栏</div>
                <div className="fa-user-appearance-settings__row-description">保留页面顶部的快速切换标签</div>
              </div>
            </div>
            <Switch checked={showTabs ?? true} onChange={setShowTabs} />
          </div>
          <div className="fa-user-appearance-settings__row fa-user-appearance-settings__row--density">
            <div className="fa-user-appearance-settings__row-info">
              <ColumnHeightOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-page-density`} className="fa-user-appearance-settings__row-label">
                页面密度
              </div>
            </div>
            <Segmented<PageDensity>
              aria-labelledby={`${settingsId}-page-density`}
              name={`${settingsId}-page-density`}
              size="small"
              styles={{ label: { paddingInline: 5, fontSize: 'var(--fa-font-size-sm)' } }}
              value={pageDensity}
              options={pageDensityOptions}
              onChange={setPageDensity}
            />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <TableOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-table-ellipsis`} className="fa-user-appearance-settings__row-label">
                表格文字截断
              </div>
            </div>
            <Switch aria-labelledby={`${settingsId}-table-ellipsis`} checked={tableTextEllipsis} onChange={setTableTextEllipsis} />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <TableOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-table-empty`} className="fa-user-appearance-settings__row-label">
                表格空值显示
              </div>
            </div>
            <Segmented<TableEmptyDisplay>
              aria-labelledby={`${settingsId}-table-empty`}
              name={`${settingsId}-table-empty`}
              size="small"
              value={tableEmptyDisplay}
              options={[
                { value: 'dash', label: '短横线（—）' },
                { value: 'blank', label: '留空' },
              ]}
              onChange={setTableEmptyDisplay}
            />
          </div>
        </section>
      </div>
    </Drawer>
  );
}

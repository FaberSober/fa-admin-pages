import { BgColorsOutlined, ColumnHeightOutlined, LayoutOutlined, MoonOutlined, TableOutlined, ReloadOutlined } from '@ant-design/icons';
import { DEFAULT_TABLE_EMPTY_DISPLAY, DEFAULT_TABLE_TEXT_ELLIPSIS, InputColor, type TableEmptyDisplay, TableTextEllipsisContext, ThemeLayoutContext } from '@fa/ui';
import { Button, Drawer, Segmented, Switch } from 'antd';
import { useContext, useId } from 'react';
import { useIntl } from 'react-intl';
import { SITE_INFO } from '@/configs';
import MenuLayoutContext from '../../layout/menu/context/MenuLayoutContext';
import { DEFAULT_PAGE_DENSITY, type PageDensity, PageDensityContext } from '../../layout/menu/PageDensityLayout';
import './UserAppearanceSettings.scss';

const pageDensityOptions: PageDensity[] = ['compact', 'standard', 'spacious'];

export interface UserAppearanceSettingsProps {
  open: boolean;
  onClose: () => void;
}

export default function UserAppearanceSettings({ open, onClose }: UserAppearanceSettingsProps) {
  const intl = useIntl();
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
      title={intl.formatMessage({ id: 'menu.account.settings' })}
      placement="right"
      size={320}
      open={open}
      onClose={onClose}
      footer={
        <Button block icon={<ReloadOutlined />} onClick={handleReset}>
          {intl.formatMessage({ id: 'settings.reset' })}
        </Button>
      }
    >
      <div className="fa-user-appearance-settings">
        <section className="fa-user-appearance-settings__section" aria-labelledby={`${settingsId}-theme`}>
          <h3 id={`${settingsId}-theme`} className="fa-user-appearance-settings__section-title">
            {intl.formatMessage({ id: 'settings.appearance' })}
          </h3>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <MoonOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">{intl.formatMessage({ id: 'settings.theme.dark' })}</div>
                <div className="fa-user-appearance-settings__row-description">{intl.formatMessage({ id: 'settings.theme.dark.description' })}</div>
              </div>
            </div>
            <Switch checked={themeDark} onChange={setThemeDark} />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <BgColorsOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">{intl.formatMessage({ id: 'settings.theme.primary' })}</div>
                <div className="fa-user-appearance-settings__row-description">{intl.formatMessage({ id: 'settings.theme.primary.description' })}</div>
              </div>
            </div>
            <InputColor value={colorPrimary} onChange={setColorPrimary} />
          </div>
        </section>

        <section className="fa-user-appearance-settings__section" aria-labelledby={`${settingsId}-layout`}>
          <h3 id={`${settingsId}-layout`} className="fa-user-appearance-settings__section-title">
            {intl.formatMessage({ id: 'settings.layout' })}
          </h3>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <LayoutOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div>
                <div className="fa-user-appearance-settings__row-label">{intl.formatMessage({ id: 'settings.layout.tabs' })}</div>
                <div className="fa-user-appearance-settings__row-description">{intl.formatMessage({ id: 'settings.layout.tabs.description' })}</div>
              </div>
            </div>
            <Switch checked={showTabs ?? true} onChange={setShowTabs} />
          </div>
          <div className="fa-user-appearance-settings__row fa-user-appearance-settings__row--density">
            <div className="fa-user-appearance-settings__row-info">
              <ColumnHeightOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-page-density`} className="fa-user-appearance-settings__row-label">
                {intl.formatMessage({ id: 'settings.layout.density' })}
              </div>
            </div>
            <Segmented<PageDensity>
              aria-labelledby={`${settingsId}-page-density`}
              name={`${settingsId}-page-density`}
              size="small"
              styles={{ label: { paddingInline: 5, fontSize: 'var(--fa-font-size-sm)' } }}
              value={pageDensity}
              options={pageDensityOptions.map((value) => ({ value, label: intl.formatMessage({ id: `settings.layout.density.${value}` }) }))}
              onChange={setPageDensity}
            />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <TableOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-table-ellipsis`} className="fa-user-appearance-settings__row-label">
                {intl.formatMessage({ id: 'settings.layout.tableEllipsis' })}
              </div>
            </div>
            <Switch aria-labelledby={`${settingsId}-table-ellipsis`} checked={tableTextEllipsis} onChange={setTableTextEllipsis} />
          </div>
          <div className="fa-user-appearance-settings__row">
            <div className="fa-user-appearance-settings__row-info">
              <TableOutlined className="fa-user-appearance-settings__row-icon" aria-hidden="true" />
              <div id={`${settingsId}-table-empty`} className="fa-user-appearance-settings__row-label">
                {intl.formatMessage({ id: 'settings.layout.tableEmpty' })}
              </div>
            </div>
            <Segmented<TableEmptyDisplay>
              aria-labelledby={`${settingsId}-table-empty`}
              name={`${settingsId}-table-empty`}
              size="small"
              value={tableEmptyDisplay}
              options={[
                { value: 'dash', label: intl.formatMessage({ id: 'settings.layout.tableEmpty.dash' }) },
                { value: 'blank', label: intl.formatMessage({ id: 'settings.layout.tableEmpty.blank' }) },
              ]}
              onChange={setTableEmptyDisplay}
            />
          </div>
        </section>
      </div>
    </Drawer>
  );
}

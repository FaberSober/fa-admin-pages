import { Fa, FaUiContext } from '@fa/ui';
import MenuLayoutContext from '@features/fa-admin-pages/layout/menu/context/MenuLayoutContext';
import api, { type ActivityReport, type ActivityRange } from '@features/fa-admin-pages/services/base/telemetry/apiActivity';
import dayjs from 'dayjs';
import { useContext, useEffect, useState } from 'react';

export const dateFormat = 'YYYY-MM-DD';
export function recent(months: number) {
  const now = dayjs();
  return { start: now.subtract(months, 'month').add(1, 'day').format(dateFormat), end: now.format(dateFormat) };
}

export function useActivityLinks() {
  const { menuList, addTab } = useContext(MenuLayoutContext);
  const log = menuList.find((m) => m.linkUrl === '/admin/system/base/logApi');
  const { permissions } = useContext(FaUiContext);
  const has = (path: string) => permissions.includes(path);
  return {
    canViewAll: has('/admin/system/telemetry/apiActivity'),
    canRebuild: has('/api/base/telemetry/apiActivity/rebuild#POST'),
    openLog: log ? (range: ActivityRange, userId?: string) => {
      const query = new URLSearchParams({ ...range, ...(userId ? { userId } : {}) });
      const path = log.linkUrl + '?' + query;
      addTab({ key: path, path, name: '请求日志 · ' + range.start, icon: log.icon, closeable: true });
    } : undefined,
  };
}

export function useApiActivity({ start, end }: ActivityRange, all: boolean, ranking = false, userId?: string, enabled = true) {
  const [version, setVersion] = useState(0);
  const [report, setReport] = useState<ActivityReport>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setReport(undefined);
    setError(false);
    api.daily({ start, end, all, ranking, userId }).then((res) => {
      if (!active) return;
      if (res.status !== Fa.RES_CODE.OK || !res.data) throw new Error(res.message);
      const counts = (row: ActivityReport['days'][number] | ActivityReport['ranking'][number]) => ({
        total: Number(row.total), errors: Number(row.errors), duration: Number(row.duration),
      });
      setReport({
        days: res.data.days.map((row) => ({ ...row, ...counts(row), users: Number(row.users) })),
        ranking: res.data.ranking.map((row) => ({ ...row, ...counts(row) })),
        users: Number(res.data.users),
      });
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [start, end, all, ranking, userId, version, enabled]);
  return { report, error, refresh: () => setVersion((v) => v + 1) };
}

import { Fa } from '@fa/ui';
import { rbacMenuApi } from '@features/fa-admin-pages/services';
import { Button } from 'antd';
import { useEffect, useState } from 'react';
import type { Rbac } from '@/types';

interface MenuStatusSwitchProps {
  item: Rbac.RbacMenu;
  field?: 'status' | 'tenantRequired';
  onChange: (value: boolean) => void;
}

type StatusFeedback = 'idle' | 'success' | 'error';

export default function MenuStatusSwitch({ item, field = 'status', onChange }: MenuStatusSwitchProps) {
  const [checked, setChecked] = useState(item[field]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<StatusFeedback>('idle');

  useEffect(() => {
    setChecked(item[field]);
  }, [field, item[field]]);

  const isStatus = field === 'status';
  const label = isStatus ? '菜单状态' : '租户必选';

  function handleChange(status: boolean) {
    const prevStatus = checked;
    setChecked(status);
    setFeedback('idle');
    setLoading(true);

    rbacMenuApi
      .update(item.id, { ...item, [field]: status })
      .then((res) => {
        if (res.status !== Fa.RES_CODE.OK) {
          setChecked(prevStatus);
          setFeedback('error');
          return;
        }

        onChange(status);
        setFeedback('success');
      })
      .catch(() => {
        setChecked(prevStatus);
        setFeedback('error');
      })
      .finally(() => {
        setLoading(false);
      });
  }

  return (
    <span className="fa-menu-status-control">
      <Button
        type="text"
        size="small"
        className={isStatus ? 'fa-menu-status-pill' : 'fa-menu-tenant-option'}
        aria-label={`${item.name} ${label}`}
        aria-pressed={Boolean(checked)}
        loading={loading}
        onClick={() => handleChange(!checked)}
      >
        {isStatus ? (checked ? '启用' : '禁用') : (checked ? '必选' : '可选')}
      </Button>
      {feedback === 'success' && (
        <output className="fa-menu-status-control__feedback fa-menu-status-control__feedback--success" aria-live="polite">
          已保存
        </output>
      )}
      {feedback === 'error' && (
        <output className="fa-menu-status-control__feedback fa-menu-status-control__feedback--error" aria-live="assertive" title="保存失败，已恢复">
          保存失败
        </output>
      )}
    </span>
  );
}

import { AppstoreOutlined } from '@ant-design/icons';
import { Button, Input, Popover, Space } from 'antd';
import { type MouseEvent, useState } from 'react';
import FaIconPro from './FaIconPro';
import FaIconSelect from './FaIconSelect';

export interface IconSelectProps {
  value?: string;
  onChange?: (v: string | undefined) => void;
}

/**
 * @author xu.pengfei
 * @date 2023/1/6 10:49
 */
export default function IconSelect({ value, onChange }: IconSelectProps) {
  const [open, setOpen] = useState(false);

  function openPicker(event: MouseEvent) {
    event.stopPropagation();
    setOpen(true);
  }

  function handleChange(v: string | undefined) {
    if (onChange) onChange(v);
    setOpen(false);
  }

  return (
    <Popover
      content={open && <FaIconSelect compact value={value?.trim()} onChange={handleChange} />}
      styles={{
        container: {
          boxSizing: 'border-box',
          width: 'min(456px, calc(100vw - 24px))',
          padding: 12,
          border: '1px solid var(--fa-border-color)',
          borderRadius: 12,
        },
      }}
      placement="topLeft"
      arrow={false}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
    >
      <div>
        <Space.Compact style={{ width: '100%' }}>
          <Input value={value} allowClear onChange={e => onChange?.(e.target.value)} onFocus={() => setOpen(true)}
            onClick={openPicker} />
          <Button aria-label="选择图标" onClick={openPicker} icon={value ? <FaIconPro icon={value} /> : <AppstoreOutlined />} />
        </Space.Compact>
      </div>
    </Popover>
  );
}

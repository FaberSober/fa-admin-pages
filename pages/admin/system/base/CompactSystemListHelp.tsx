import { QuestionCircleOutlined } from '@ant-design/icons';
import { Button, Popover, Space } from 'antd';
import type { ReactNode } from 'react';

export default function CompactSystemListHelp({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Popover
      title={title}
      trigger="click"
      placement="bottomLeft"
      content={
        <Space orientation="vertical" size={4} style={{ maxWidth: 'min(360px, calc(100vw - 48px))' }}>
          {children}
        </Space>
      }
    >
      <Button type="text" size="small" icon={<QuestionCircleOutlined />} aria-label={title} />
    </Popover>
  );
}

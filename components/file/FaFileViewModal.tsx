import { cloneElement, useState } from 'react';
import { DragModal, type DragModalProps } from '@fa/ui';
import FaFileView from './FaFileView';

interface FaFileViewModalModal extends DragModalProps {
  fileId: string;
  waterMark?: boolean;
}

/**
 * 通用JSON编辑配置
 */
export default function FaFileViewModal({ children, title, fileId, waterMark, ...props }: FaFileViewModalModal) {
  const [open, setOpen] = useState(false);

  return (
    <span>
      {children && cloneElement(children, {
        onClick: (event: React.MouseEvent) => {
          children.props.onClick?.(event);
          setOpen(true);
        },
      })}
      <DragModal title={title || '查看文件'} open={open} onCancel={() => setOpen(false)} width={1000} {...props}>
        <div style={{ height: 600 }}>
          {(props.open ?? open) && <FaFileView fileId={fileId} waterMark={waterMark} />}
        </div>
      </DragModal>
    </span>
  );
}

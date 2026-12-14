import { AppstoreOutlined, CloseOutlined, CloudUploadOutlined, CodeOutlined, CopyOutlined, DeleteOutlined, FileAddOutlined, PictureOutlined, StarOutlined, BgColorsOutlined } from '@ant-design/icons';
import { DragModal, FaUtils } from '@fa/ui';
import { Button, ColorPicker, Flex, Input, Segmented, Space, Typography, Upload, message, theme } from 'antd';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import fileSaveApi from '../../services/base/admin/fileSave';
import FaIconDisplay, { type FaIconValue } from './FaIconDisplay';
import FaIconSelect from './FaIconSelect';
import { getSvgError, maxSvgBytes, readIconImage } from './iconFile';

type Kind = FaIconValue['type'];
const labels = { builtin: '内置图标', svg: '自定义 SVG', image: '自定义图片' };
const tabIcons = { builtin: <AppstoreOutlined />, svg: <CodeOutlined />, image: <PictureOutlined /> };
const sample = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#4096ff" stroke-width="2"><path d="M12 2L15 8.5L22 9.3L17 14L18.2 21L12 17.5L5.8 21L7 14L2 9.3L9 8.5L12 2Z"/></svg>';
const colors = ['#4096FF', '#10B981', '#F59E0B', '#F87171', '#A1AABF'];

interface Props {
  value?: FaIconValue | null;
  onChange?: (value: FaIconValue | null) => void;
  types?: Kind[];
  allowColor?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  id?: string;
}

export default function FaIconPicker({ value, onChange, disabled, readOnly, id, ...options }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const label = value?.type === 'builtin' ? value.value : value && labels[value.type];
  return (
    <Space.Compact block>
      <Button ref={trigger} id={id} disabled={disabled} aria-haspopup="dialog" aria-expanded={open} onClick={() => !readOnly && setOpen(true)}
        style={{ flex: 1, minWidth: 0, justifyContent: 'flex-start' }}>
        {value ? <FaIconDisplay value={value} /> : <AppstoreOutlined />}
        <Typography.Text ellipsis type={value ? undefined : 'secondary'}>{label || '请选择图标'}</Typography.Text>
      </Button>
      {value && !readOnly && <Button aria-label="清除图标" icon={<CloseOutlined />} disabled={disabled} onClick={() => onChange?.(null)} />}
      {open && <IconEditor {...options} anchor={trigger.current} value={value} onCancel={() => setOpen(false)}
        onChange={(next) => { onChange?.(next); setOpen(false); }} />}
    </Space.Compact>
  );
}

function IconEditor({ value, types = ['builtin', 'svg', 'image'], allowColor = true, onChange, onCancel, anchor }: Props & { onCancel: () => void; anchor: HTMLElement | null }) {
  const { token } = theme.useToken();
  const [panelBody, setPanelBody] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const modal = panelBody?.closest<HTMLElement>('.fa-icon-panel');
    const panel = panelBody?.closest<HTMLElement>('.ant-modal-container');
    if (!anchor || !modal || !panel) return;

    function updatePosition() {
      if (!anchor || !modal || !panel || modal.closest('.fa-full-screen-modal-wrap')) return;
      const gap = 8;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      const rect = anchor.getBoundingClientRect();
      const below = rect.bottom + gap;
      const above = rect.top - gap - panel.offsetHeight;
      const fitsBelow = below + panel.offsetHeight <= viewportHeight - gap;
      const fitsAbove = above >= gap;
      const preferBelow = fitsBelow || (!fitsAbove && viewportHeight - rect.bottom >= rect.top);
      const preferredTop = preferBelow ? below : above;
      const top = Math.max(gap, Math.min(preferredTop, viewportHeight - gap - panel.offsetHeight));
      const left = Math.max(gap, Math.min(rect.left, viewportWidth - gap - modal.offsetWidth));
      modal.style.setProperty('--fa-icon-panel-top', `${top}px`);
      modal.style.setProperty('--fa-icon-panel-left', `${left}px`);
      modal.style.setProperty('--fa-icon-panel-origin', `${rect.left + rect.width / 2 - left}px ${rect.top + rect.height / 2 - top}px`);
    }

    updatePosition();
    const observer = new ResizeObserver(updatePosition);
    observer.observe(panel);
    observer.observe(anchor);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchor, panelBody]);
  const [type, setType] = useState<Kind>(value && types.includes(value.type) ? value.type : types[0]);
  const [builtin, setBuiltin] = useState(value?.type === 'builtin' ? value.value : '');
  const [svg, setSvg] = useState(value?.type === 'svg' ? value.value : '');
  const [imageId, setImageId] = useState(value?.type === 'image' ? value.value : '');
  const [image, setImage] = useState<{ file: File; url: string }>();
  const [builtinColor, setBuiltinColor] = useState(allowColor && value?.type === 'builtin' ? value.color : undefined);
  const [svgColor, setSvgColor] = useState(allowColor && value?.type === 'svg' ? value.color : undefined);
  const color = type === 'svg' ? svgColor : builtinColor;
  const setColor = type === 'svg' ? setSvgColor : setBuiltinColor;
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  const error = type === 'svg' ? getSvgError(svg) : undefined;
  const draft: FaIconValue = type === 'image'
    ? { type, value: imageId }
    : { type, value: type === 'svg' ? svg.trim() : builtin.trim(), ...(color && { color }) };
  const localImage = type === 'image' && image;
  const valid = !error && !!(localImage || draft.value);

  const byteCount = new TextEncoder().encode(svg).length;
  const summary = type === 'svg'
    ? (svg ? '自定义 SVG' : '等待输入 SVG')
    : image?.file.name || (imageId ? '自定义图片' : '待上传');

  function replaceSvg(source: string) {
    setSvg(source);
    setSvgColor(undefined);
  }

  function clearDraft() {
    if (type === 'svg') replaceSvg('');
    if (type === 'image') {
      setImage(undefined);
      setImageId('');
    }
  }

  async function readFile(file: File) {
    setBusy(true);
    try {
      if (type === 'image') {
        setImage({ file, url: await readIconImage(file) });
      } else {
        if (!/\.svg$/i.test(file.name) || file.size > maxSvgBytes) throw new Error('请选择不超过 16 KB 的 SVG 文件');
        const source = await file.text();
        const reason = getSvgError(source);
        if (!source.trim() || reason) throw new Error(reason || 'SVG 文件内容为空');
        replaceSvg(source);
      }
    } catch (e) {
      message.error(e instanceof Error ? e.message : '读取图标失败');
    } finally {
      setBusy(false);
    }
    return Upload.LIST_IGNORE;
  }

  async function confirm() {
    if (!valid || busy) return;
    if (!localImage) return onChange?.(draft);
    setBusy(true);
    try {
      const res = await fileSaveApi.uploadIcon(localImage.file);
      if (res.status !== 200 || !res.data?.id) throw new Error(res.message || '图片上传失败');
      onChange?.({ type: 'image', value: res.data.id });
    } catch (e) {
      message.error(e instanceof Error ? e.message : '图片上传失败');
    } finally {
      setBusy(false);
    }
  }

  const preview = (
    <Flex vertical align="center" justify="space-between" gap={8} className="fa-icon-preview"
      style={{ borderColor: token.colorBorder, background: token.colorFillQuaternary }}>
      <Typography.Text strong>{type === 'svg' ? '实时预览' : '图标预览'}</Typography.Text>
      <Flex align="center" justify="center" style={{ width: 64, height: 64, borderRadius: 8, background: 'var(--fa-bg-color)',
        border: '1px solid ' + token.colorBorderSecondary, fontSize: 22, color: token.colorTextDisabled }}>
        {!valid ? tabIcons[type] : localImage
          ? <img alt="图标预览" src={localImage.url} width={32} height={32} style={{ objectFit: 'contain' }} />
          : <FaIconDisplay value={draft} size={28} />}
      </Flex>
      <Typography.Text type={error ? 'danger' : 'secondary'} ellipsis style={{ maxWidth: '100%' }}>
        {type === 'svg' ? byteCount + ' B / 16 KB' : image?.file.name || (imageId ? '已上传图片' : '未选择文件')}
      </Typography.Text>
    </Flex>
  );

  return (
    <DragModal open title="选择图标" width={456} className="fa-icon-panel" onOk={confirm} onCancel={() => !busy && onCancel()}
      confirmLoading={busy} okButtonProps={{ disabled: !valid }} cancelButtonProps={{ disabled: busy }}
      footer={(_, { OkBtn, CancelBtn }) => (
        <Flex align="center" gap={8} style={{ whiteSpace: 'nowrap', overflowX: 'auto', borderTop: '1px solid ' + token.colorSplit, paddingTop: 12 }}>
          {type === 'builtin' ? (
            <Input className="fa-icon-selection" allowClear maxLength={255} placeholder="图标标识" value={builtin}
              prefix={valid ? <FaIconDisplay value={draft} size={16} /> : tabIcons.builtin}
              onChange={e => setBuiltin(e.target.value)} />
          ) : (
            <Flex align="center" gap={6} className="fa-icon-selection" style={{ background: 'var(--fa-bg-color)', border: '1px solid ' + token.colorBorder }}>
              {type === 'image' && tabIcons.image}
              <Typography.Text ellipsis title={summary} style={{ minWidth: 0 }}>
                {type === 'svg' ? (svg ? 'SVG' : '待输入') : summary}
              </Typography.Text>
              <Button type="text" size="small" aria-label="清除选择" disabled={busy || (type === 'svg' ? !svg : !valid)}
                icon={<CloseOutlined />} onClick={clearDraft} />
            </Flex>
          )}
          {allowColor && type !== 'image' && (
            <Flex align="center" gap={6} role="group" aria-label="颜色" style={{ flexShrink: 0 }}>
              {type === 'svg' && (
                <Button size="small" aria-pressed={!color}
                  style={{ background: 'transparent', borderColor: color ? undefined : token.colorPrimaryText, boxShadow: 'none' }}
                  title="保留 SVG 自带的颜色和渐变" onClick={() => setSvgColor(undefined)}>原色</Button>
              )}
              {colors.map(hex => (
                <button type="button" key={hex} className="fa-icon-swatch" aria-label={'颜色 ' + hex}
                  title={hex} aria-pressed={color?.toUpperCase() === hex}
                  style={{ background: hex, color: token.colorPrimaryText }} onClick={() => setColor(hex)} />
              ))}
              <ColorPicker disabledAlpha allowClear value={color ?? null}
                onChange={c => setColor(c.cleared ? undefined : c.toHexString())}>
                <Button size="small" type="text" title="自定义颜色或恢复默认" aria-label="自定义颜色或恢复默认"
                  icon={<BgColorsOutlined style={{ color }} />} />
              </ColorPicker>
            </Flex>
          )}
          <Space style={{ marginLeft: 'auto', flexShrink: 0 }}><CancelBtn /><OkBtn /></Space>
        </Flex>
      )}>
      <Flex ref={setPanelBody} vertical gap={10} style={{ paddingTop: 12, borderTop: '1px solid ' + token.colorSplit, maxHeight: '65vh', overflowY: 'auto' }}>
        {types.length > 1 && <Segmented block disabled={busy} value={type} onChange={setType}
          options={types.map(kind => ({ icon: tabIcons[kind], label: labels[kind], value: kind }))} />}
        {type === 'builtin' && <FaIconSelect compact value={builtin.trim()} selectedColor={color} onChange={v => setBuiltin(v || '')} />}
        {type === 'svg' && <>
          <Flex justify="space-between" wrap gap={8}>
            <Space>
              <Upload accept=".svg" showUploadList={false} disabled={busy} beforeUpload={readFile}>
                <Button disabled={busy} icon={<FileAddOutlined />}>上传 SVG</Button>
              </Upload>
              <Button disabled={busy} icon={<StarOutlined />} onClick={() => replaceSvg(sample)}>填充示例</Button>
            </Space>
            <Space>
              <Button icon={<CopyOutlined />} disabled={!valid || busy} onClick={() => FaUtils.copyToClipboard(svg.trim(), 'SVG 源码')}>复制源码</Button>
              <Button icon={<DeleteOutlined />} disabled={busy || !svg} onClick={clearDraft}>清除</Button>
            </Space>
          </Flex>
          <div className="fa-icon-split">
            <Input.TextArea disabled={busy} value={svg} onChange={e => e.target.value.trim() ? setSvg(e.target.value) : replaceSvg(e.target.value)}
              style={{ background: 'var(--fa-bg-color)', resize: 'none', fontFamily: token.fontFamilyCode, padding: 10 }}
              placeholder="粘贴 SVG 源码（≤ 16 KB），右侧将实时预览" status={error ? 'error' : undefined} />
            {preview}
          </div>
          {error && <Typography.Text type="danger">{error}</Typography.Text>}
        </>}
        {type === 'image' && (
          <div className="fa-icon-split">
            <Upload.Dragger style={{ background: 'var(--fa-bg-color)', borderRadius: 8, borderColor: token.colorTextSecondary }} accept=".png,.jpg,.jpeg,.webp" disabled={busy} showUploadList={false} beforeUpload={readFile}>
              <Flex vertical align="center" gap={10}>
                <CloudUploadOutlined style={{ fontSize: 22, padding: 10, borderRadius: 8, background: token.colorFillSecondary, color: token.colorPrimaryText }} />
                <Typography.Text strong>点击或拖拽{valid ? '替换' : '上传'}图片</Typography.Text>
                <Typography.Text>PNG、JPEG、WebP · ≤ 100 KB · 最大 512 × 512 px</Typography.Text>
              </Flex>
            </Upload.Dragger>
            {preview}
          </div>
        )}
      </Flex>
    </DragModal>
  );
}

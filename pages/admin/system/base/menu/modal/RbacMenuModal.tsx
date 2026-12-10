import { BaseBoolRadio, type CommonModalProps, DictEnumApiRadio, DragModal, Fa, FaEnums, FaUtils, useApiLoading } from '@fa/ui';
import FaIconPro from '@features/fa-admin-pages/components/icons/FaIconPro';
import IconSelect from '@features/fa-admin-pages/components/icons/IconSelect';
import RouteCascader from '@features/fa-admin-pages/components/route/RouteCascader';
import { rbacMenuApi as api } from '@features/fa-admin-pages/services';
import { Button, Flex, Form, Input, message, Segmented, Select, Space, Upload } from 'antd';
import { get } from 'lodash';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Rbac } from '@/types';
import RbacFlowMenuSelect from '../helper/RbacFlowMenuSelect';
import RbacMenuCascader from '../helper/RbacMenuCascader';

const serviceName = '菜单';
const maxSvgBytes = 16 * 1024;

function getSvgError(source: string) {
  if (new TextEncoder().encode(source).length > maxSvgBytes) return 'SVG 源码不能超过 16 KB';
  if (!source.trim()) return undefined;

  const document = new DOMParser().parseFromString(source.trim(), 'image/svg+xml');
  if (document.doctype
      || document.documentElement.localName !== 'svg'
      || document.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg'
      || document.getElementsByTagName('parsererror').length > 0) {
    return '请输入有效的 SVG 源码';
  }
  return undefined;
}

interface RbacMenuModalProps extends CommonModalProps<Rbac.RbacMenu> {
  scope: FaEnums.RbacMenuScopeEnum;
  parentId?: string;
}

/**
 * BASE-权限表实体新增、编辑弹框
 */
export default function RbacMenuModal({
  children,
  title,
  record,
  scope,
  parentId,
  fetchFinish,
  open: controlledOpen,
  onCancel,
  onOpen,
  ...props
}: RbacMenuModalProps) {
  const [form] = Form.useForm();

  const [internalOpen, setInternalOpen] = useState(false);
  const modalOpen = controlledOpen ?? internalOpen;
  const isWeb = scope === FaEnums.RbacMenuScopeEnum.WEB;
  const [iconMode, setIconMode] = useState<'builtin' | 'svg'>('builtin');
  const [iconSvg, setIconSvg] = useState('');
  const svgError = useMemo(() => getSvgError(iconSvg), [iconSvg]);
  const hasSvg = !!iconSvg.trim();
  const [readingSvg, setReadingSvg] = useState(false);
  const svgReadId = useRef(0);
  const [level, setLevel] = useState<FaEnums.RbacMenuLevelEnum | undefined>(() => {
    return record ? record.level : FaEnums.RbacMenuLevelEnum.MENU;
  });
  const [linkType, setLinkType] = useState<FaEnums.RbacLinkTypeEnum | undefined>(() => {
    return record ? record.linkType : FaEnums.RbacLinkTypeEnum.INNER;
  });

  /** 新增Item */
  function invokeInsertTask(params: any) {
    api.save(params).then((res) => {
      if (res.status !== Fa.RES_CODE.OK) {
        message.error(res.message || '新增菜单失败');
        return;
      }
      FaUtils.showResponse(res, `新增${serviceName}`);
      closeModal();
      if (fetchFinish) fetchFinish();
    }).catch(() => undefined);
  }

  /** 更新Item */
  function invokeUpdateTask(params: any) {
    api.update(params.id, params).then((res) => {
      if (res.status !== Fa.RES_CODE.OK) {
        message.error(res.message || '更新菜单失败');
        return;
      }
      FaUtils.showResponse(res, `更新${serviceName}`);
      closeModal();
      if (fetchFinish) fetchFinish();
    }).catch(() => undefined);
  }

  /** 提交表单 */
  function onFinish(fieldsValue: any) {
    if (readingSvg) return;
    const formLevel = fieldsValue.level as FaEnums.RbacMenuLevelEnum;
    if (isWeb && formLevel !== FaEnums.RbacMenuLevelEnum.BUTTON && iconMode === 'svg' && svgError) return;
    const values = {
      ...fieldsValue,
      ...(isWeb && formLevel !== FaEnums.RbacMenuLevelEnum.BUTTON && {
        icon: iconMode === 'builtin' ? fieldsValue.icon ?? '' : '',
        iconSvg: iconMode === 'svg' ? iconSvg.trim() : '',
      }),
      scope,
      parentId: formLevel === FaEnums.RbacMenuLevelEnum.APP ? Fa.Constant.TREE_SUPER_ROOT_ID : fieldsValue.parentId,
      linkType: formLevel === FaEnums.RbacMenuLevelEnum.BUTTON ? FaEnums.RbacLinkTypeEnum.PATH : fieldsValue.linkType,
    };
    if (record) {
      invokeUpdateTask({ ...record, ...values });
    } else {
      invokeInsertTask({ ...values });
    }
  }

  function getInitialValues() {
    return {
      parentId: get(record, 'parentId', parentId),
      name: get(record, 'name'),
      level: get(record, 'level', FaEnums.RbacMenuLevelEnum.MENU),
      icon: get(record, 'icon'),
      status: get(record, 'status', true),
      tenantRequired: get(record, 'tenantRequired', false),
      linkType: get(record, 'linkType', FaEnums.RbacLinkTypeEnum.INNER),
      linkUrl: get(record, 'linkUrl'),
    };
  }

  function showModal() {
    if (controlledOpen === undefined) {
      setInternalOpen(true);
    }
    onOpen?.();
    setLevel(record ? record.level : FaEnums.RbacMenuLevelEnum.MENU);
    setLinkType(record ? record.linkType : FaEnums.RbacLinkTypeEnum.INNER);
    form.resetFields();
    form.setFieldsValue(getInitialValues());
  }

  function closeModal() {
    if (controlledOpen === undefined) {
      setInternalOpen(false);
    }
  }

  async function readSvg(file: File) {
    const readId = ++svgReadId.current;
    setReadingSvg(false);
    if (!/\.svg$/i.test(file.name) || file.size > maxSvgBytes) {
      message.error('请选择大小不超过 16 KB 的 SVG 文件');
      return Upload.LIST_IGNORE;
    }

    setReadingSvg(true);
    try {
      const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (readId !== svgReadId.current) return Upload.LIST_IGNORE;
      const error = getSvgError(source);
      if (error || !source.trim()) {
        message.error(error ?? 'SVG 文件内容为空');
        return Upload.LIST_IGNORE;
      }
      setIconSvg(source.trim());
    } catch {
      if (readId === svgReadId.current) message.error('无法读取 SVG，请上传有效的 UTF-8 SVG 文件');
    } finally {
      if (readId === svgReadId.current) setReadingSvg(false);
    }
    return Upload.LIST_IGNORE;
  }

  function handleValuesChange(changedValues: Record<string, any>) {
    if ('level' in changedValues) {
      const nextLevel = changedValues.level as FaEnums.RbacMenuLevelEnum;
      const previousLevel = level;
      setLevel(nextLevel);

      if (nextLevel === FaEnums.RbacMenuLevelEnum.BUTTON) {
        setLinkType(FaEnums.RbacLinkTypeEnum.PATH);
        form.setFieldsValue({ parentId: undefined, linkType: FaEnums.RbacLinkTypeEnum.PATH, linkUrl: '' });
      } else if (previousLevel === FaEnums.RbacMenuLevelEnum.BUTTON) {
        setLinkType(FaEnums.RbacLinkTypeEnum.INNER);
        form.setFieldsValue({ linkType: FaEnums.RbacLinkTypeEnum.INNER, linkUrl: '' });
      }

      if (nextLevel === FaEnums.RbacMenuLevelEnum.APP) {
        form.setFieldValue('parentId', Fa.Constant.TREE_SUPER_ROOT_ID);
      } else if (previousLevel === FaEnums.RbacMenuLevelEnum.APP) {
        form.setFieldValue('parentId', undefined);
      }
    }

    if ('linkType' in changedValues) {
      setLinkType(changedValues.linkType as FaEnums.RbacLinkTypeEnum);
    }
  }

  useEffect(() => {
    if (!modalOpen) return;
    setIconMode(record?.iconSvg ? 'svg' : 'builtin');
    setIconSvg(record?.iconSvg ?? '');
    setReadingSvg(false);
    setLevel(record ? record.level : FaEnums.RbacMenuLevelEnum.MENU);
    setLinkType(record ? record.linkType : FaEnums.RbacLinkTypeEnum.INNER);
    form.resetFields();
    form.setFieldsValue(getInitialValues());
    return () => { svgReadId.current += 1; };
  }, [modalOpen, record]);

  const loading = useApiLoading([api.getUrl('save'), api.getUrl('update')]);
  const isModule = level === FaEnums.RbacMenuLevelEnum.APP;
  const isButton = level === FaEnums.RbacMenuLevelEnum.BUTTON;

  return (
    <span>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: The wrapper delegates interaction to the child trigger control. */}
      <span onClick={showModal}>{children}</span>
      <DragModal
        title={title}
        open={modalOpen}
        onOk={() => form.submit()}
        okButtonProps={{ disabled: readingSvg || (isWeb && !isButton && iconMode === 'svg' && !!svgError) }}
        confirmLoading={loading}
        onCancel={(event) => {
          closeModal();
          onCancel?.(event);
        }}
        width={700}
        {...props}
      >
        <Form form={form} onFinish={onFinish} onValuesChange={handleValuesChange} {...FaUtils.formItemFullLayout}>
          <Form.Item name="level" label="菜单等级" rules={[{ required: true }]}>
            <DictEnumApiRadio enumName="RbacMenuLevelEnum" />
          </Form.Item>
          {!isModule && (
            <Form.Item name="parentId" label="上级菜单" rules={[{ required: true }]}>
              <RbacMenuCascader
                showRoot={false}
                childLevel={level}
                onChangeWithItem={(_: any, raw: Rbac.RbacMenu | undefined) => {
                  if (!isButton) {
                    form.setFieldValue('linkUrl', raw ? raw.linkUrl : '');
                  }
                }}
                disabledIds={record ? [record.id] : undefined}
                scope={scope}
              />
            </Form.Item>
          )}
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="status" label="是否启用" rules={[{ required: true }]}>
            <BaseBoolRadio />
          </Form.Item>
          <Form.Item name="tenantRequired" label="租户必选权限" rules={[{ required: true }]}>
            <BaseBoolRadio />
          </Form.Item>
          {isButton ? (
            <Form.Item name="linkType" hidden>
              <Input type="hidden" />
            </Form.Item>
          ) : (
            <Form.Item name="linkType" label="链接类型" rules={[{ required: true }]}>
              <Select>
                <Select.Option value={FaEnums.RbacLinkTypeEnum.INNER}>内部链接</Select.Option>
                <Select.Option value={FaEnums.RbacLinkTypeEnum.OUT}>外部链接</Select.Option>
                <Select.Option value={FaEnums.RbacLinkTypeEnum.PATH}>自定义路径</Select.Option>
                <Select.Option value={FaEnums.RbacLinkTypeEnum.FA_FORM}>自定义表单</Select.Option>
              </Select>
            </Form.Item>
          )}

          <Form.Item name="linkUrl" label={isButton ? '权限标识' : '链接地址'} rules={[{ required: true }]}>
            {isButton && <Input placeholder="请输入按钮权限标识，如：system:user:add" />}
            {!isButton && linkType === FaEnums.RbacLinkTypeEnum.INNER && <RouteCascader />}
            {!isButton && linkType === FaEnums.RbacLinkTypeEnum.OUT && <Input placeholder="请输入完整的外部链接地址，如：https://www.example.com/page" />}
            {!isButton && linkType === FaEnums.RbacLinkTypeEnum.PATH && <Input placeholder="请输入自定义路径，如：/custom/path" />}
            {!isButton && linkType === FaEnums.RbacLinkTypeEnum.FA_FORM && <RbacFlowMenuSelect />}
          </Form.Item>

          {!isButton && (
            isWeb ? (
              <Form.Item label="图标标识">
                <Space orientation="vertical" style={{ width: '100%' }}>
                  <Flex align="center" gap="small" wrap>
                    <Segmented
                      aria-label="图标来源"
                      value={iconMode}
                      onChange={setIconMode}
                      options={[
                        { label: '内置图标', value: 'builtin' },
                        { label: '自定义 SVG', value: 'svg' },
                      ]}
                    />
                    {iconMode === 'builtin' ? (
                      <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                        <Form.Item name="icon" noStyle>
                          <IconSelect />
                        </Form.Item>
                      </div>
                    ) : (
                      <Flex align="center" gap="small" wrap>
                        {hasSvg && !svgError && <FaIconPro iconSvg={iconSvg.trim()} fontSize={24} />}
                        <Upload accept=".svg,image/svg+xml" showUploadList={false} beforeUpload={readSvg} disabled={readingSvg}>
                          <Button loading={readingSvg}>上传 SVG</Button>
                        </Upload>
                        {hasSvg && (
                          <>
                            <Button disabled={readingSvg || !!svgError} onClick={() => FaUtils.copyToClipboard(iconSvg.trim(), 'SVG 源码')}>
                              复制源码
                            </Button>
                            <Button type="text" disabled={readingSvg} onClick={() => setIconSvg('')}>清除</Button>
                          </>
                        )}
                      </Flex>
                    )}
                  </Flex>
                  {iconMode === 'svg' && (
                    <Form.Item validateStatus={svgError ? 'error' : undefined} help={svgError} style={{ marginBottom: 0 }}>
                      <Input.TextArea
                        aria-label="SVG 源码"
                        placeholder="粘贴 SVG 源码（≤16 KB）"
                        value={iconSvg}
                        onChange={(event) => setIconSvg(event.target.value)}
                        disabled={readingSvg}
                        autoSize={{ minRows: 3, maxRows: 6 }}
                        style={{ fontFamily: 'monospace' }}
                      />
                    </Form.Item>
                  )}
                </Space>
              </Form.Item>
            ) : (
              <Form.Item name="icon" label="图标标识">
                <IconSelect />
              </Form.Item>
            )
          )}
        </Form>
      </DragModal>
    </span>
  );
}

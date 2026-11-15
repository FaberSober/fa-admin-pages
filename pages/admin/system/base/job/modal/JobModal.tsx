import type { Admin } from '@/types';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { type CommonModalProps, CronModal, DragModal, FaHref, FaUtils, useApiLoading } from '@fa/ui';
import { jobApi as api } from '@features/fa-admin-pages/services';
import { Button, Form, Input, Select, Switch, TreeSelect } from 'antd';
import { categoryOptions, type CategoryNode } from '@features/fa-admin-pages/components';
import { find, get } from 'lodash';
import { useState } from 'react';

const serviceName = '';

/**
 * 系统定时任务实体新增、编辑弹框
 */
export default function JobModal({ children, title, record, fetchFinish, addBtn, editBtn, categories = [], ...props }: CommonModalProps<Admin.Job> & { categories?: CategoryNode[] }) {
  const [form] = Form.useForm();

  const [open, setOpen] = useState(false);
  const [jobs, setJobs] = useState<any[]>([]);

  /** 新增Item */
  function invokeInsertTask(params: any) {
    api.save(params).then((res) => {
      FaUtils.showResponse(res, `新增${serviceName}`);
      setOpen(false);
      if (fetchFinish) fetchFinish();
    });
  }

  /** 更新Item */
  function invokeUpdateTask(params: any) {
    api.update(params.id, params).then((res) => {
      FaUtils.showResponse(res, `更新${serviceName}`);
      setOpen(false);
      if (fetchFinish) fetchFinish();
    });
  }

  /** 提交表单 */
  function onFinish(fieldsValue: any) {
    const values = {
      ...fieldsValue,
      categoryId: fieldsValue.categoryId ?? null,
    };
    if (record) {
      // 仅提交可编辑配置，避免回传打开弹窗时的执行统计快照。
      invokeUpdateTask({ id: record.id, ...values });
    } else {
      invokeInsertTask({ ...values });
    }
  }

  function getInitialValues() {
    return {
      jobName: get(record, 'jobName'),
      categoryId: get(record, 'categoryId'),
      cron: get(record, 'cron', '0 * * * * ?'),
      clazzPath: get(record, 'clazzPath'),
      jobDesc: get(record, 'jobDesc'),
      detailLogEnabled: get(record, 'detailLogEnabled', false),
    };
  }

  function showModal() {
    setOpen(true);
    api.getIdleJobs().then((res) => setJobs(res.data.map((i) => ({ ...i, name: i.label, label: `${i.label}_${i.value}` }))));
    form.setFieldsValue(getInitialValues());
  }

  const loading = useApiLoading([ api.getUrl('save'), api.getUrl('update')]);
  return (
    <span>
      <span onClick={showModal}>
        {children}
        {addBtn && (
          <Button icon={<PlusOutlined />} type="primary">
            新增
          </Button>
        )}
        {editBtn && <FaHref icon={<EditOutlined />} text="编辑" />}
      </span>
      <DragModal title={title} open={open} onOk={() => form.submit()} confirmLoading={loading} onCancel={() => setOpen(false)} width={700} {...props}>
        <Form
          form={form}
          onFinish={onFinish}
          onValuesChange={(v) => {
            // 同步设置任务名称
            if (v.clazzPath) {
              const job = find(jobs, (i) => i.value === v.clazzPath);
              if (job) {
                form.setFieldValue('jobName', job.name);
              }
            }
          }}
        >
          <Form.Item name="clazzPath" label="任务执行方法" rules={[{ required: true }]} {...FaUtils.formItemFullLayout}>
            <Select
              options={jobs}
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
          <Form.Item name="categoryId" label="所属分类" {...FaUtils.formItemFullLayout}>
            <TreeSelect allowClear placeholder="未分类" treeData={categoryOptions(categories)} treeDefaultExpandAll />
          </Form.Item>
          <Form.Item name="jobName" label="任务名称" rules={[{ required: true }]} {...FaUtils.formItemFullLayout}>
            <Input />
          </Form.Item>
          <Form.Item name="cron" label="cron表达式" rules={[{ required: true }]} {...FaUtils.formItemFullLayout}>
            <Input addonAfter={<CronModal initialValue={get(record, 'cron')} onChange={(v) => form.setFieldValue('cron', v)} />} />
          </Form.Item>
          <Form.Item name="jobDesc" label="任务描述" {...FaUtils.formItemFullLayout}>
            <Input.TextArea maxLength={255} />
          </Form.Item>
          <Form.Item name="detailLogEnabled" label="记录详细日志" valuePropName="checked" extra="从下一次执行生效，记录任务开始、结束、异常及已接入的业务步骤。" {...FaUtils.formItemFullLayout}>
            <Switch checkedChildren="开启" unCheckedChildren="关闭" />
          </Form.Item>
        </Form>
      </DragModal>
    </span>
  );
}

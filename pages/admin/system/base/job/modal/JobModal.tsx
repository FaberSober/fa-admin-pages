import type { Admin } from '@/types';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { type CommonModalProps, CronModal, DragModal, FaHref, FaUtils, useApiLoading } from '@fa/ui';
import { jobApi as api } from '@features/fa-admin-pages/services';
import { Button, Form, Input, Select, Switch, TreeSelect } from 'antd';
import { categoryOptions, type CategoryNode } from '@features/fa-admin-pages/components';
import { get } from 'lodash';
import { useState } from 'react';
import { catalogGroup } from '../flow/jobCatalog';

type JobOption = { value: string; label: string; searchText: string };
type JobGroup = { label: string; options: JobOption[] };

const serviceName = '';

/**
 * 系统定时任务实体新增、编辑弹框
 */
export default function JobModal({ children, title, record, fetchFinish, addBtn, editBtn, categories = [], ...props }: CommonModalProps<Admin.Job> & { categories?: CategoryNode[] }) {
  const [form] = Form.useForm();

  const [open, setOpen] = useState(false);
  const [jobGroups, setJobGroups] = useState<JobGroup[]>([]);
  const jobsLoading = useApiLoading([api.getUrl('getIdleJobs'), api.getUrl('getRegisteredJobs')]);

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
    setJobGroups([]);
    Promise.all([api.getIdleJobs(), api.getRegisteredJobs()]).then(([idle, catalog]) => {
      const idleJobs: { value: string; label: string }[] = idle.data;
      const available = new Set(idleJobs.map((job) => job.value));
      if (record?.clazzPath) available.add(record.clazzPath);

      const groups = new Map<string, JobOption[]>();
      function addOption(group: string, option: JobOption) {
        const options = groups.get(group) ?? [];
        options.push(option);
        groups.set(group, options);
      }

      for (const job of catalog.data) {
        if (!available.delete(job.clazzPath)) continue;
        const group = catalogGroup(job);
        addOption(group, {
          value: job.clazzPath,
          label: job.name,
          searchText: [group, job.name, job.clazzPath, ...job.tags].join(' '),
        });
      }
      // 已保存的任务在类移除后仍可回显。
      for (const value of available) {
        const label = idleJobs.find((job) => job.value === value)?.label || value;
        addOption('未分组', { value, label, searchText: `未分组 ${label} ${value}` });
      }
      setJobGroups(Array.from(groups, ([label, options]) => ({ label, options })));
    });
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
          onValuesChange={({ clazzPath }) => {
            if (!clazzPath) return;
            const job = jobGroups.flatMap((group) => group.options).find((option) => option.value === clazzPath);
            if (job) form.setFieldValue('jobName', job.label);
          }}

        >
          <Form.Item name="clazzPath" label="任务执行方法" rules={[{ required: true }]} {...FaUtils.formItemFullLayout}>
            <Select<string, JobOption | JobGroup>
              options={jobGroups}
              loading={jobsLoading}
              placeholder="选择或搜索任务"
              showSearch={{
                filterOption: (input, option) =>
                  !!option && 'searchText' in option && option.searchText.toLowerCase().includes(input.trim().toLowerCase()),
              }}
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

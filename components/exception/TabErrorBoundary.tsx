import { CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { telemetry } from '@features/fa-admin-pages/telemetry';
import { Alert, Button, Collapse, message, Result, Space, Typography } from 'antd';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface TabErrorBoundaryProps {
  children: ReactNode;
  /** 重新加载当前 Tab，由 MenuLayout 注入（调用 reloadTab 使 key 变化重建边界与内容） */
  onReload?: () => void;
}

interface TabErrorBoundaryState {
  error: Error | null;
  componentStack?: string;
}

/**
 * Tab 内容区错误边界：页面异常时仅在当前 Tab 内容区展示兜底，不影响顶栏/侧边菜单/Tab 栏等框架布局。
 *
 * 仅捕获当前 React 子树的渲染和生命周期异常。
 * 全局运行时异常和 Promise rejection 由 Telemetry SDK 上报，不据此替换当前页面。
 * 全局错误无法可靠归属当前 Tab，可能来自第三方脚本或其他业务任务。
 *
 * 需按 Tab 隔离使用：外层以 `tabKey-版本号` 作为 key，切换 Tab 或重新加载时边界随之重建。
 * 内层边界截获后的渲染异常需主动交给 Telemetry 上报；全局异常由 Telemetry SDK 统一监听。
 */
export default class TabErrorBoundary extends Component<TabErrorBoundaryProps, TabErrorBoundaryState> {
  state: TabErrorBoundaryState = {
    error: null,
    componentStack: undefined,
  };

  static getDerivedStateFromError(error: Error): Partial<TabErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    telemetry.captureException(error, { react: { componentStack: info.componentStack } });
    if (import.meta.env.DEV) {
      this.setState({ componentStack: info.componentStack || undefined });
      console.error('[TabErrorBoundary] 页面渲染异常', error, info);
    }
  }

  private handleCopyError = () => {
    const { error, componentStack } = this.state;
    if (!error) return;
    const detail = [
      `[${error.name}] ${error.message}`,
      error.stack ? `\n--- Error Stack ---\n${error.stack}` : '',
      componentStack ? `\n--- Component Stack ---\n${componentStack.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(detail).then(
        () => message.success('已复制报错信息'),
        () => message.error('复制失败，请手动复制'),
      );
    }
  };

  render() {
    const { error, componentStack } = this.state;
    if (!error) return this.props.children;

    const isDev = import.meta.env.DEV;

    return (
      <div
        style={{
          height: '100%',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: isDev ? 'flex-start' : 'center',
          padding: isDev ? '32px 24px' : 24,
        }}
      >
        <Result
          status="error"
          title="页面渲染异常"
          subTitle="当前页面发生未处理异常，请重新加载后重试。"
          extra={
            <Space>
              <Button type="primary" icon={<ReloadOutlined />} onClick={this.props.onReload}>
                重新加载当前页
              </Button>
              {isDev && (
                <Button icon={<CopyOutlined />} onClick={this.handleCopyError}>
                  复制报错信息
                </Button>
              )}
            </Space>
          }
        />

        {isDev && (
          <div style={{ width: '100%', maxWidth: 880, marginTop: 8 }}>
            <Alert
              type="error"
              showIcon
              message={
                <Typography.Text strong>
                  {error.name}: {error.message || 'Unknown error'}
                </Typography.Text>
              }
              description={
                <Collapse
                  ghost
                  size="small"
                  defaultActiveKey={['stack']}
                  items={[
                    ...(error.stack
                      ? [
                          {
                            key: 'stack',
                            label: 'Error Stack（开发模式可见）',
                            children: (
                              <pre
                                style={{
                                  margin: 0,
                                  padding: 12,
                                  borderRadius: 6,
                                  maxHeight: 280,
                                  overflow: 'auto',
                                  fontSize: 12,
                                  lineHeight: 1.55,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                  background: 'rgba(0, 0, 0, 0.25)',
                                }}
                              >
                                {error.stack}
                              </pre>
                            ),
                          },
                        ]
                      : []),
                    ...(componentStack
                      ? [
                          {
                            key: 'componentStack',
                            label: 'React Component Stack',
                            children: (
                              <pre
                                style={{
                                  margin: 0,
                                  padding: 12,
                                  borderRadius: 6,
                                  maxHeight: 240,
                                  overflow: 'auto',
                                  fontSize: 12,
                                  lineHeight: 1.55,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                  background: 'rgba(0, 0, 0, 0.25)',
                                }}
                              >
                                {componentStack.trim()}
                              </pre>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              }
            />
          </div>
        )}
      </div>
    );
  }
}

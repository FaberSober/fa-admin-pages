# 管理端页面嵌入

创建时间：2026-11-09。

使用客户可访问的管理端域名，将现有页面 URL 增加 `embed=1&token=<账号Token>`：

```
https://admin.example.com/admin/elec/hqd/quality/rule?embed=1&token=<账号Token>&source=PROVINCIAL&category=MONITOR
```

```html
<iframe
  src="https://admin.example.com/admin/elec/hqd/quality/rule?embed=1&amp;token=客户Token"
  title="评价规则"
  style="width:100%;height:900px;border:0"
></iframe>
```

- 在 `/admin/system/account/token` 获取账号 token。页面复用现有 `auth/loginByToken` 接口换取正常登录 token；后续接口、权限、租户及会话失效处理均沿用普通后台逻辑。
- `embed=1` 隐藏框架顶部导航、左侧菜单和后台标签栏；页面内部业务 tabs 保留。原有业务查询参数正常保留。
- 可追加 `theme=light` 或 `theme=dark` 指定明暗模式，追加 `themeColor=1677ff` 指定六位十六进制主题色（不带 `#`）。例如 `&theme=dark&themeColor=1677ff`。两项可独立使用，缺省或无效时沿用本地主题设置；仅对当前嵌入页面生效，不保存到本地主题设置。
- 登录成功后从当前 URL 移除账号 token，保留 embed 参数；刷新使用已有登录状态。无有效登录态时需重新使用完整链接访问。
- 普通后台页面也可使用 `?token=<账号Token>&theme=dark&themeColor=1677ff` 直接登录，例如 `/admin/home/desktop?token=<账号Token>&theme=dark`；显示完整后台布局，登录成功后移除地址中的 token。主题参数可选，规则与嵌入页面一致。
- 与普通后台共享登录状态，不提供多账号 iframe 隔离。禁用账号 token 只阻止再次换取登录态，已签发的会话按现有过期、登出及强制下线规则处理。
- 账号权限决定实际可访问的页面、数据及操作；隐藏菜单不等于只读或单页面授权。

跨域 iframe 需由实际提供 HTML 的 Nginx/网关配置客户来源白名单，例如 `Content-Security-Policy: frame-ancestors 'self' https://customer.example.com`，并处理冲突的 `X-Frame-Options`。客户若配置 `frame-src`，也需允许管理端域名。此处仅说明部署要求，不修改在线配置。

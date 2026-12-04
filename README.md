# dsh-xhs-chat-widget

小红书聊天悬浮窗 —— DeepSeek Harness (DSH) 客户端插件。

在 DSH Web 界面右下角放一个**不显眼的小红书红圆点**（默认 45% 透明度，悬停放大变亮），
点击后在**屏幕右下角弹出一个微信式独立聊天小窗口**（420×640），加载小红书官方聊天页
（`https://www.xiaohongshu.com/chat`），直接复用浏览器里的小红书登录态 ——
可以随时瞄一眼会话列表、读消息、回消息，不打断当前对话。

![icon](icon.svg)

## 功能

- 右下角 14px 小圆点，常驻但不碍眼
- 点击弹出**独立顶层聊天窗口**（微信式位置：屏幕右下角）——
  独立窗口共享浏览器正常登录态，不存在 iframe 跨站登录异常问题
- 重复点击聚焦已打开的窗口，不会重复弹出
- 窗口可正常缩放（resizable），自带关闭按钮

## 安装

```powershell
dsh plugin --profile desktop add "file:D:\Alan\插件\dsh-xhs-chat-widget"
```

安装后**重启 DSH** 生效。安装发布版 tarball：

```powershell
dsh plugin --profile desktop add <path-to-dsh-xhs-chat-widget.tgz>
```

## 已知限制

- 无法跨源读取小红书页面未读数，因此**没有未读徽标/新消息提醒**；
  未读与否以窗口内小红书自身显示为准
- 小红书登录态依赖你在本机浏览器里登录过 xiaohongshu.com；未登录时窗口内是登录页

## 与浏览器扩展版的关系

`xhs-chat-widget/`（Chrome MV3 扩展）是本插件的原型：扩展版只能在小红书网页里用，
靠同源 iframe 读标题实现未读徽标。本插件改为 DSH 客户端插件 + 独立弹窗方案，
跨源限制下的未读功能移除，其余交互一致。

## License

MIT

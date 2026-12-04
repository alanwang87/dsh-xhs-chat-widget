# dsh-xhs-chat-widget

小红书聊天悬浮窗 —— DeepSeek Harness (DSH) 客户端插件。

在 DSH Web 界面右下角放一个**不显眼的小红书红圆点**（默认 45% 透明度，悬停放大变亮），
点开后在右下角展开一个**微信式悬浮聊天面板**，内嵌小红书官方聊天页
（`https://www.xiaohongshu.com/chat`），直接复用浏览器里的小红书登录态 ——
可以随时瞄一眼会话列表、读消息、回消息，不打断当前对话。

![icon](icon.svg)

## 功能

- 右下角 14px 小圆点，常驻但不碍眼；点击展开/收起面板
- 面板内嵌小红书官方聊天页：会话列表、阅读消息、输入回复
- 按住面板头部可拖动位置（限制在屏幕内）
- `⟵` 返回会话列表 · `↗` 在新标签页打开 · `✕` 收起 · `Esc` 收起
- 面板首次点开才加载聊天页，不拖慢启动

## 安装

```powershell
dsh plugin --profile desktop add "file:D:\Alan\插件\dsh-xhs-chat-widget"
```

安装后**重启 DSH** 生效。安装插件同样走这个仓库的 Release tarball：

```powershell
dsh plugin --profile desktop add <path-to-dsh-xhs-chat-widget.tgz>
```

## 已知限制

- 浏览器同源策略限制，插件读不到内嵌页内部的未读数，因此**没有未读徽标/新消息提醒**
  （浏览器扩展版可以在同源页面里读 iframe 标题，DSH 里做不到）；未读与否以面板内小红书自身显示为准
- 小红书登录态依赖你在本机浏览器里登录过 xiaohongshu.com；未登录时面板内是登录页

## 与浏览器扩展版的关系

`xhs-chat-widget/`（Chrome MV3 扩展）是本插件的原型：扩展版只能在小红书网页里用，
且靠同源轮询 iframe 标题实现未读徽标。本插件把它移植成 DSH 客户端插件，
跨源限制下的未读功能暂时移除，其余交互一致。

## License

MIT

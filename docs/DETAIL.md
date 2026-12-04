# 小红书聊天悬浮窗

在 DSH Web 界面右下角显示一个**不显眼的小圆点**（小红书红 `#ff2442`，默认半透明，悬停放大变亮）。
点击圆点在右下角展开一个**微信式悬浮聊天面板**：

- 面板内嵌小红书官方聊天页（`https://www.xiaohongshu.com/chat`），直接复用浏览器里的小红书登录态
- 可查看会话列表、阅读消息、输入回复
- 面板头部提供 `⟵`（返回会话列表）/ `↗`（新标签页打开）/ `✕`（收起）按钮
- 按住头部可拖动面板（pointer capture，拖过 iframe 不丢）；位置限制在屏幕内
- `Esc` 收起面板；面板首次点开才加载聊天页

## 实现说明

- 纯 DOM 实现（与 dsh-weread-moyu 同一套客户端契约）：
  `window.__ModuleLoader__.load({ id, factory })` → `exports.apply(ctx)` 挂载，
  清理走 `ctx.effect(() => () => dispose)`，无 React / 无 slots 依赖
- 挂载 3 个节点：`<style id="xhs-chat-style">`（追加到 head 末尾）、
  `#xhs-chat-dot`（z-index 2147483000）、`#xhs-chat-panel`（z-index 2147483001）
- 颜色走 DSH 主题 token（`--dsw-alias-bg-layer-*` / `--dsw-alias-label-*` /
  `--dsw-alias-border-l*`，带 fallback），深浅主题自动跟随
- HMR / 重复 apply 时先清同 id 残留 DOM（`removeLeftovers()`）并调用旧
  `window.__xhsChatDispose` 再建新实例，不会叠加节点/监听器

## 已知限制

- 受浏览器同源策略限制，插件无法读取 iframe 内部的未读数，因此暂不能在圆点上显示未读徽标；
  未读提示依赖小红书页面自身显示
- 小红书登录态依赖本机浏览器对 xiaohongshu.com 的既有登录

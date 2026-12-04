# 小红书聊天悬浮窗

在 DSH Web 界面右下角显示一个**不显眼的小圆点**（小红书红 `#ff2442`，默认 45% 透明，悬停放大变亮）。
点击圆点**弹出独立聊天小窗口**：

- 微信式位置：屏幕右下角（`screen.availWidth/availHeight` 推算），420×640，resizable
- 窗口加载小红书官方聊天页（`https://www.xiaohongshu.com/chat`），复用浏览器登录态
- 独立顶层窗口共享正常登录态，**没有 iframe 跨站登录异常问题**（v0.1.1 从 iframe 内嵌方案改来）
- 重复点击：`window.open` 复用同一窗口名 `xhs-chat-window` 并 `focus()`，不会重复弹出
- 窗口自带关闭按钮，无需 Esc 处理

## 实现说明

- 纯 DOM 实现（与 dsh-weread-moyu 同一套客户端契约）：
  `window.__ModuleLoader__.load({ id, factory })` → `exports.apply(ctx)` 挂载，
  清理走 `ctx.effect(() => () => dispose)`，无 React / 无 slots 依赖
- 挂载 2 个节点：`<style id="xhs-chat-style">`（追加到 head 末尾）、`#xhs-chat-dot`（z-index 2147483000）
- 圆点样式跟随主题无关（纯色红点），无需 token
- HMR / 重复 apply 时先清同 id 残留 DOM（`removeLeftovers()`）并调用旧
  `window.__xhsChatDispose` 再建新实例，不会叠加节点/监听器
- dispose 只需移除 dot 与 style、解绑 click（弹窗是独立窗口，不随插件生命周期关闭）

## 已知限制

- 无法跨源读取小红书页面未读数，因此没有未读徽标；未读提示以弹窗内小红书自身显示为准
- 小红书登录态依赖本机浏览器对 xiaohongshu.com 的既有登录
- 弹窗依赖宿主允许 `window.open`（Electron `setWindowOpenHandler`）；
  若宿主策略禁止弹窗，点击无反应

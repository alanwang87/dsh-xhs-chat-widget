/**
 * dsh-xhs-chat-widget —— DSH 客户端 bundle
 *
 * 格式：window.__ModuleLoader__.load({ id, factory })（与 dsh-weread-moyu 相同契约）
 *   - factory 内不 require 任何包（纯 DOM 实现，不依赖 React/slots）
 *   - exports.apply(ctx) 挂载；清理走 ctx.effect 返回清理器语义
 *
 * 功能（移植自浏览器扩展版 content.js/content.css）：
 *   - 右下角不显眼小红书红圆点（悬停放大变亮）
 *   - 点开微信式悬浮聊天面板：内嵌 https://www.xiaohongshu.com/chat（复用登录态）
 *   - 面板可拖动（按住头部），⟵ 返回会话列表 / ↗ 新标签页打开 / ✕ 收起
 *   - Esc 收起面板
 *
 * 已知限制：跨源 iframe 无法读取内部未读数，因此没有未读徽标/弹提醒
 * （浏览器扩展版靠同源读取 iframe 标题，DSH 内嵌页做不到）。
 */
!function () {
  "use strict";

  if (!window.__ModuleLoader__ || typeof window.__ModuleLoader__.load !== "function") {
    console.warn("[xhs-chat] window.__ModuleLoader__.load 不存在，跳过注册");
    return;
  }

  var VERSION = "0.1.0";
  var CLIENT_NAME = "dsh-xhs-chat-widget";
  var CHAT_URL = "https://www.xiaohongshu.com/chat";

  var IDS = {
    style: "xhs-chat-style",
    dot: "xhs-chat-dot",
    badge: "xhs-chat-badge",
    panel: "xhs-chat-panel",
    hint: "xhs-chat-hint",
    frame: "xhs-chat-frame"
  };

  var STYLE_TEXT = [
    "#" + IDS.style + " { all: initial; }", /* 防继承干扰（节点自身不显示） */
    "#" + IDS.dot + " {",
    "  position: fixed; right: 18px; bottom: 22px; z-index: 2147483000;",
    "  width: 14px; height: 14px; border-radius: 50%;",
    "  background: #ff2442; opacity: .45; cursor: pointer; pointer-events: auto;",
    "  box-shadow: 0 1px 4px rgba(0,0,0,.25);",
    "  transition: transform .15s ease, opacity .15s ease;",
    "}",
    "#" + IDS.dot + ":hover { opacity: 1; transform: scale(1.3); }",
    "#" + IDS.dot + ".xhs-open { opacity: .9; transform: scale(1.2); }",
    "#" + IDS.dot + ".xhs-open:hover { opacity: 1; transform: scale(1.3); }",
    "#" + IDS.badge + " {",
    "  display: none; position: absolute; top: -6px; right: -8px;",
    "  min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px;",
    "  background: #ff2442; color: #fff; font: 600 10px/16px system-ui, sans-serif;",
    "  text-align: center;",
    "}",
    "#" + IDS.panel + " {",
    "  position: fixed; right: 44px; bottom: 44px; z-index: 2147483001;",
    "  width: 380px; height: 560px; max-height: calc(100vh - 70px);",
    "  display: none; flex-direction: column; overflow: hidden;",
    "  background: var(--dsw-alias-bg-layer-1, #ffffff);",
    "  color: var(--dsw-alias-label-primary, #1f2329);",
    "  border: 1px solid var(--dsw-alias-border-l2, #e5e6eb);",
    "  border-radius: 12px; box-shadow: 0 8px 40px rgba(0,0,0,.25);",
    "  font: 13px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif;",
    "  pointer-events: auto;",
    "}",
    "#" + IDS.panel + ".xhs-open { display: flex; }",
    "#" + IDS.panel + " .xhs-header {",
    "  height: 38px; flex: none; display: flex; align-items: center;",
    "  justify-content: space-between; padding: 0 8px 0 12px;",
    "  background: var(--dsw-alias-bg-layer-2, #f7f7f9);",
    "  border-bottom: 1px solid var(--dsw-alias-border-l1, #ececec);",
    "  user-select: none; cursor: move; touch-action: none;",
    "}",
    "#" + IDS.panel + " .xhs-title { font-weight: 600; white-space: nowrap; }",
    "#" + IDS.panel + " .xhs-btns { display: flex; gap: 2px; }",
    "#" + IDS.panel + " .xhs-btn {",
    "  width: 26px; height: 26px; border: none; background: transparent;",
    "  border-radius: 6px; cursor: pointer; font-size: 13px; line-height: 26px;",
    "  padding: 0; color: var(--dsw-alias-label-secondary, #666);",
    "}",
    "#" + IDS.panel + " .xhs-btn:hover {",
    "  background: var(--dsw-alias-border-l1, rgba(0,0,0,.06));",
    "  color: var(--dsw-alias-label-primary, #1f2329);",
    "}",
    "#" + IDS.panel + " .xhs-body { flex: 1; position: relative;",
    "  background: var(--dsw-alias-bg-layer-1, #fff); }",
    "#" + IDS.frame + " { position: absolute; inset: 0; width: 100%; height: 100%;",
    "  border: none; }",
    "#" + IDS.hint + " { position: absolute; inset: 0; display: flex;",
    "  align-items: center; justify-content: center; pointer-events: none;",
    "  color: var(--dsw-alias-label-tertiary, #999); font-size: 12px; }",
    "#" + IDS.panel + ".xhs-loaded #" + IDS.hint + " { display: none; }"
  ].join("\n");

  function removeLeftovers() {
    // HMR / 重复 apply：先清掉同 id 残留 DOM
    [IDS.style, IDS.dot, IDS.panel].forEach(function (id) {
      var old = document.getElementById(id);
      if (old && old.parentNode) old.parentNode.removeChild(old);
    });
  }

  function el(tag, id, className, text) {
    var node = document.createElement(tag);
    if (id) node.id = id;
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function createInstance() {
    removeLeftovers();

    var disposed = false;
    var panelOpen = false;
    var frameLoaded = false;

    var style = el("style", IDS.style);
    style.textContent = STYLE_TEXT;

    var dot = el("div", IDS.dot);
    dot.title = "小红书聊天";
    var badge = el("span", IDS.badge);
    dot.appendChild(badge);

    var panel = el("div", IDS.panel);
    var header = el("div", null, "xhs-header");
    var title = el("span", null, "xhs-title", "💬 小红书聊天");
    var btns = el("div", null, "xhs-btns");
    var backBtn = el("button", null, "xhs-btn", "⟵");
    backBtn.title = "返回会话列表";
    var openBtn = el("button", null, "xhs-btn", "↗");
    openBtn.title = "在新标签页打开";
    var closeBtn = el("button", null, "xhs-btn", "✕");
    closeBtn.title = "收起";
    btns.appendChild(backBtn);
    btns.appendChild(openBtn);
    btns.appendChild(closeBtn);
    header.appendChild(title);
    header.appendChild(btns);

    var body = el("div", null, "xhs-body");
    var hint = el("div", IDS.hint, null, "正在加载小红书聊天页…");
    var frame = el("iframe", IDS.frame);
    frame.title = "小红书聊天";
    frame.setAttribute("referrerpolicy", "no-referrer");
    body.appendChild(hint);
    body.appendChild(frame);

    panel.appendChild(header);
    panel.appendChild(body);

    function mount() {
      document.head.appendChild(style);
      document.body.appendChild(dot);
      document.body.appendChild(panel);
    }

    /* ---------- 面板开关 ---------- */

    function openPanel() {
      if (!frameLoaded && !frame.src) frame.src = CHAT_URL; // 首次点开才加载
      panel.classList.add("xhs-open");
      dot.classList.add("xhs-open");
      panelOpen = true;
    }

    function closePanel() {
      panel.classList.remove("xhs-open");
      dot.classList.remove("xhs-open");
      panelOpen = false;
    }

    function togglePanel() {
      if (panelOpen) closePanel();
      else openPanel();
    }

    function openInTab() {
      window.open(CHAT_URL, "_blank", "noopener");
    }

    /* ---------- 面板拖动（按住头部；pointer capture 保证拖过 iframe 也不丢） ---------- */

    var dragging = null;

    function onHeaderDown(ev) {
      if (ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest(".xhs-btn")) return;
      var rect = panel.getBoundingClientRect();
      dragging = { dx: ev.clientX - rect.left, dy: ev.clientY - rect.top };
      try {
        header.setPointerCapture(ev.pointerId);
      } catch (e) { /* ignore */ }
      ev.preventDefault();
    }

    function onHeaderMove(ev) {
      if (!dragging || disposed) return;
      var width = panel.offsetWidth;
      var height = panel.offsetHeight;
      var left = Math.min(
        Math.max(8, ev.clientX - dragging.dx),
        Math.max(8, window.innerWidth - 8 - width)
      );
      var top = Math.min(
        Math.max(8, ev.clientY - dragging.dy),
        Math.max(8, window.innerHeight - 8 - height)
      );
      panel.style.left = left + "px";
      panel.style.top = top + "px";
      panel.style.right = "auto";
      panel.style.bottom = "auto";
    }

    function onHeaderUp() {
      dragging = null;
    }

    function onKeyDown(ev) {
      if (disposed || !panelOpen) return;
      if (ev.key === "Escape") {
        closePanel();
        ev.stopPropagation();
      }
    }

    function onFrameLoad() {
      frameLoaded = true;
      panel.classList.add("xhs-loaded");
    }

    dot.addEventListener("click", togglePanel);
    closeBtn.addEventListener("click", closePanel);
    backBtn.addEventListener("click", function () {
      frameLoaded = false;
      panel.classList.remove("xhs-loaded");
      frame.src = CHAT_URL;
    });
    openBtn.addEventListener("click", openInTab);
    header.addEventListener("pointerdown", onHeaderDown);
    header.addEventListener("pointermove", onHeaderMove);
    header.addEventListener("pointerup", onHeaderUp);
    header.addEventListener("pointercancel", onHeaderUp);
    frame.addEventListener("load", onFrameLoad);
    document.addEventListener("keydown", onKeyDown, true);

    mount();

    function dispose() {
      if (disposed) return;
      disposed = true;
      dragging = null;
      document.removeEventListener("keydown", onKeyDown, true);
      [dot, panel].forEach(function (node) {
        if (node && node.parentNode) node.parentNode.removeChild(node);
      });
      if (style && style.parentNode) style.parentNode.removeChild(style);
    }

    return dispose;
  }

  window.__ModuleLoader__.load({
    id: CLIENT_NAME,
    factory: function () {
      var exports = {};

      exports.name = CLIENT_NAME;
      exports.inject = [];
      exports.version = VERSION;
      exports.apply = function apply(ctx) {
        // HMR / 重复 apply：先清理旧实例
        if (typeof window.__xhsChatDispose === "function") {
          try {
            window.__xhsChatDispose();
          } catch (e) { /* ignore */ }
        }
        var dispose = createInstance();
        window.__xhsChatDispose = dispose;
        if (ctx && typeof ctx.effect === "function") {
          ctx.effect(function () {
            return function () {
              try {
                dispose();
              } catch (e) { /* ignore */ }
            };
          });
        } else if (typeof window !== "undefined") {
          var onUnload = function () {
            window.removeEventListener("beforeunload", onUnload);
            try {
              dispose();
            } catch (e) { /* ignore */ }
          };
          window.addEventListener("beforeunload", onUnload);
        }
      };

      return exports;
    }
  });
}();

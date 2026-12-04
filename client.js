/**
 * dsh-xhs-chat-widget —— DSH 客户端 bundle
 *
 * 格式：window.__ModuleLoader__.load({ id, factory })（与 dsh-weread-moyu 相同契约）
 *   - factory 内不 require 任何包（纯 DOM 实现，不依赖 React/slots）
 *   - exports.apply(ctx) 挂载；清理走 ctx.effect 返回清理器语义
 *
 * 功能：
 *   - 右下角不显眼小红书红圆点（悬停放大变亮）
 *   - 点击圆点弹出**独立小窗口**（微信式位置：屏幕右下角，420x640）
 *     —— 独立顶层窗口共享浏览器正常登录态，不存在 iframe 跨站登录异常问题
 *   - 重复点击聚焦已打开的窗口（不重复弹出）
 *   - Esc 无需处理（窗口自带关闭按钮）
 *
 * 已知限制：无法跨源读取小红书页面未读数，因此没有未读徽标/弹提醒。
 */
!function () {
  "use strict";

  if (!window.__ModuleLoader__ || typeof window.__ModuleLoader__.load !== "function") {
    console.warn("[xhs-chat] window.__ModuleLoader__.load 不存在，跳过注册");
    return;
  }

  var VERSION = "0.1.1";
  var CLIENT_NAME = "dsh-xhs-chat-widget";
  var CHAT_URL = "https://www.xiaohongshu.com/chat";
  var WIN_NAME = "xhs-chat-window";

  var IDS = {
    style: "xhs-chat-style",
    dot: "xhs-chat-dot"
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
    "#" + IDS.dot + ":hover { opacity: 1; transform: scale(1.3); }"
  ].join("\n");

  function removeLeftovers() {
    // HMR / 重复 apply：先清掉同 id 残留 DOM
    [IDS.style, IDS.dot].forEach(function (id) {
      var old = document.getElementById(id);
      if (old && old.parentNode) old.parentNode.removeChild(old);
    });
  }

  function el(tag, id, text) {
    var node = document.createElement(tag);
    if (id) node.id = id;
    if (text != null) node.textContent = text;
    return node;
  }

  function createInstance() {
    removeLeftovers();

    var disposed = false;

    var style = el("style", IDS.style);
    style.textContent = STYLE_TEXT;

    var dot = el("div", IDS.dot);
    dot.title = "小红书聊天";

    /* ---------- 弹出独立聊天小窗口（右下角，微信式） ---------- */

    function openChatWindow() {
      var w = 420;
      var h = 640;
      var left = Math.max(0, (window.screen.availWidth || window.screen.width) - w - 24);
      var top = Math.max(0, (window.screen.availHeight || window.screen.height) - h - 40);
      var features =
        "width=" + w + ",height=" + h +
        ",left=" + left + ",top=" + top +
        ",resizable=yes,scrollbars=yes,status=no,menubar=no,toolbar=no,location=no";
      var win = null;
      try {
        // 不带noopener：保留引用以便重复点击时聚焦已有窗口
        win = window.open(CHAT_URL, WIN_NAME, features);
      } catch (e) { /* ignore */ }
      if (win) {
        try { win.focus(); } catch (e) { /* ignore */ }
      }
    }

    function onDotClick(ev) {
      ev.preventDefault();
      openChatWindow();
    }

    dot.addEventListener("click", onDotClick);

    function mount() {
      document.head.appendChild(style);
      document.body.appendChild(dot);
    }

    mount();

    function dispose() {
      if (disposed) return;
      disposed = true;
      dot.removeEventListener("click", onDotClick);
      if (dot && dot.parentNode) dot.parentNode.removeChild(dot);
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

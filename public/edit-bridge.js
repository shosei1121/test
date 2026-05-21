// 管理画面 (親ウィンドウ) からの postMessage を受けて、
// サイト内の data-editable 要素 / CSS 変数を一時的に書き換える。
// 保存は管理画面側から別途 API で行う — このスクリプトはプレビューのみ。
//
// 起動条件: URL クエリに ?edit=1 が付いているときだけ有効。通常訪問者には影響しない。
// 設定: Layout.astro が <script> で window.SITEMEISTER_CONFIG を事前注入する。
//   { themeJsonUrl, contentJsonUrl, allowedOrigins }
(function () {
  const params = new URLSearchParams(location.search);
  if (params.get('edit') !== '1') return;

  const CONFIG = window.SITEMEISTER_CONFIG || {};
  const DEFAULT_ALLOWED_ORIGINS = [
    'http://localhost:5173',
    'http://localhost:3000',
  ];
  const ALLOWED_ORIGINS = Array.isArray(CONFIG.allowedOrigins) && CONFIG.allowedOrigins.length
    ? CONFIG.allowedOrigins
    : DEFAULT_ALLOWED_ORIGINS;

  const BRIDGE_VERSION = 1;

  function send(type, payload, targetOrigin) {
    window.parent.postMessage(
      { source: 'sitemeister-preview', type, payload },
      targetOrigin || '*'
    );
  }

  function collectEditables() {
    return Array.from(document.querySelectorAll('[data-editable]')).map((el) => ({
      key: el.dataset.editable,
      type: el.dataset.editableType,
      label: el.dataset.editableLabel || null,
      value: el.dataset.editableType === 'url'
        ? el.getAttribute('href')
        : el.dataset.editableType === 'image'
          ? el.getAttribute('src')
          : el.textContent,
    }));
  }

  function applyText(key, value) {
    document.querySelectorAll(`[data-editable="${CSS.escape(key)}"]`).forEach((el) => {
      const t = el.dataset.editableType;
      if (t === 'url') el.setAttribute('href', value);
      else if (t === 'image') el.setAttribute('src', value);
      else el.textContent = value; // text / multiline は textContent で安全に差替 (XSS 対策)
    });
  }

  function applyTheme(tokens) {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(tokens || {})) {
      if (typeof k === 'string' && k.startsWith('--')) {
        root.style.setProperty(k, v);
      }
    }
  }

  function onEditableClick(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    const el = ev.currentTarget;
    const rect = el.getBoundingClientRect();
    const type = el.dataset.editableType;
    send('editable-clicked', {
      key: el.dataset.editable,
      type,
      label: el.dataset.editableLabel || null,
      currentValue: type === 'url'
        ? el.getAttribute('href')
        : type === 'image'
          ? el.getAttribute('src')
          : el.textContent,
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    });
  }

  let editMode = false;
  function enterEditMode() {
    if (editMode) return;
    editMode = true;
    document.body.classList.add('sm-edit-mode');
    document.querySelectorAll('[data-editable]').forEach((el) => {
      el.addEventListener('click', onEditableClick, true);
      el.dataset.__smPrevOutline = el.style.outline;
      el.dataset.__smPrevOutlineOffset = el.style.outlineOffset;
      el.dataset.__smPrevCursor = el.style.cursor;
      el.style.outline = '2px dashed #1E5BFF';
      el.style.outlineOffset = '2px';
      el.style.cursor = 'pointer';
    });
  }
  function exitEditMode() {
    if (!editMode) return;
    editMode = false;
    document.body.classList.remove('sm-edit-mode');
    document.querySelectorAll('[data-editable]').forEach((el) => {
      el.removeEventListener('click', onEditableClick, true);
      el.style.outline = el.dataset.__smPrevOutline || '';
      el.style.outlineOffset = el.dataset.__smPrevOutlineOffset || '';
      el.style.cursor = el.dataset.__smPrevCursor || '';
      delete el.dataset.__smPrevOutline;
      delete el.dataset.__smPrevOutlineOffset;
      delete el.dataset.__smPrevCursor;
    });
  }

  function onMessage(ev) {
    if (!ALLOWED_ORIGINS.includes(ev.origin)) return;
    const msg = ev.data;
    if (!msg || msg.source !== 'sitemeister-admin') return;
    try {
      switch (msg.type) {
        case 'handshake':
          send('ready', { version: BRIDGE_VERSION, url: location.href }, ev.origin);
          break;
        case 'enter-edit-mode':
          enterEditMode();
          break;
        case 'exit-edit-mode':
          exitEditMode();
          break;
        case 'apply-text':
          applyText(msg.payload?.key, msg.payload?.value);
          break;
        case 'apply-theme':
          applyTheme(msg.payload?.tokens);
          break;
        case 'list-editables':
          send('editables', { items: collectEditables() }, ev.origin);
          break;
        default:
          break;
      }
    } catch (err) {
      send('error', { code: 'bridge_exception', message: String(err && err.message || err) }, ev.origin);
    }
  }

  window.addEventListener('message', onMessage);
  // 初回 ready 通知 (親がまだリスンしていないケース用)
  send('ready', { version: BRIDGE_VERSION, url: location.href });
})();

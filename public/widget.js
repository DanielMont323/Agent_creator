/*
 * Widget de chat embebible.
 * Uso: <script src="https://TU-APP/widget.js" data-agent="slug-del-agente" data-color="#0f766e" async></script>
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var slug = script.getAttribute('data-agent');
  if (!slug) return console.warn('[widget] falta data-agent');
  var color = script.getAttribute('data-color') || '#0f766e';
  var base = new URL(script.src).origin;

  var css =
    '.aia-btn{position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:50%;border:none;cursor:pointer;' +
    'box-shadow:0 6px 20px rgba(0,0,0,.25);z-index:2147483646;display:flex;align-items:center;justify-content:center}' +
    '.aia-btn svg{width:28px;height:28px;fill:#fff}' +
    '.aia-frame{position:fixed;right:20px;bottom:92px;width:380px;height:600px;max-height:calc(100vh - 110px);border:none;' +
    'border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);z-index:2147483647;display:none;background:#fff}' +
    '.aia-frame.open{display:block}' +
    '@media(max-width:480px){.aia-frame{right:0;bottom:0;width:100vw;height:100vh;max-height:100vh;border-radius:0}}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var frame = document.createElement('iframe');
  frame.className = 'aia-frame';
  frame.title = 'Chat';
  frame.setAttribute('loading', 'lazy');

  var btn = document.createElement('button');
  btn.className = 'aia-btn';
  btn.style.background = color;
  btn.setAttribute('aria-label', 'Abrir chat');
  var chatIcon = '<svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2z"/></svg>';
  var closeIcon = '<svg viewBox="0 0 24 24"><path d="M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3z"/></svg>';
  btn.innerHTML = chatIcon;

  btn.addEventListener('click', function () {
    if (!frame.src) frame.src = base + '/embed/' + encodeURIComponent(slug);
    var open = frame.classList.toggle('open');
    btn.innerHTML = open ? closeIcon : chatIcon;
    btn.setAttribute('aria-label', open ? 'Cerrar chat' : 'Abrir chat');
  });

  function mount() {
    document.body.appendChild(frame);
    document.body.appendChild(btn);
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();

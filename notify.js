'use strict';
/* Уведомления: лайки, комментарии, подписки, подарки */
(function () {
  const TEXT = { like: '❤️ нравится ваша публикация', comment: '💬 новый комментарий', follow: '👤 подписка на вас', gift: '🎁 подарок для вас' };
  let list = [], last = null, owner = null;
  const b = document.createElement('button');
  b.id = 'bell'; b.dataset.act = 'ntf'; b.setAttribute('aria-label', 'Уведомления');
  b.style.cssText = 'position:fixed;right:16px;bottom:90px;z-index:50;width:52px;height:52px;border-radius:50%;border:0;background:#7b5cff;color:#fff;font-size:22px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer';
  b.hidden = true; document.body.appendChild(b);
  const unseen = () => list.filter(n => !n.seen).length;
  const paint = () => { b.hidden = !S.me; b.textContent = '🔔' + (unseen() || ''); };

  async function load() {
    if (!S.me) { list = []; last = null; return paint(); }
    if (owner !== S.me) { owner = S.me; last = null; }
    const r = await sb.from('notifications').select('*').eq('user_id', S.me).order('id', { ascending: false }).limit(50);
    if (r.error) return;
    list = r.data || [];
    const top = list[0]?.id || 0;
    if (last !== null && top > last) toast((U(list[0].actor_id)?.name || '') + ': ' + TEXT[list[0].kind]);
    last = top; paint();
  }

  function open() {
    const d = document.createElement('div'); d.className = 'modal'; d.id = 'ntfM';
    d.innerHTML = `<div class="sheet card" style="padding:18px;max-height:80vh;overflow:auto"><button class="x" data-act="ntfclose" aria-label="Закрыть">×</button><h2>Уведомления</h2>${list.map(n => `<p data-act="ntfgo" data-id="${n.actor_id}" style="cursor:pointer;padding:8px 0;${n.seen ? 'opacity:.6' : 'font-weight:600'}">${esc(U(n.actor_id)?.name || '')}: ${TEXT[n.kind] || ''}<br><small class="mu">${new Date(n.created_at).toLocaleString('ru-RU')}</small></p>`).join('') || '<p class="mu">Пока пусто</p>'}</div>`;
    document.body.appendChild(d);
  }

  document.addEventListener('click', async e => {
    if (e.target.id === 'ntfM') return e.target.remove();
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'ntf') {
      await load(); open();
      if (unseen()) { await sb.from('notifications').update({ seen: true }).eq('user_id', S.me).eq('seen', false); list.forEach(n => n.seen = true); paint(); }
    } else if (a === 'ntfclose' || a === 'ntfgo') {
      document.getElementById('ntfM')?.remove();
      if (a === 'ntfgo') go('profile', t.dataset.id);
    }
  });
  const _r = render;
  render = function () { _r.apply(this, arguments); paint(); if (S.me && owner !== S.me) load(); };
  load(); setInterval(load, 20000);
})();

'use strict';
/* Настройки как в Telegram: разделы + папки чатов */
(function () {
  let sec = '', ar = {}, gifts = [], cur = 'all';
  const box = document.getElementById('main');
  const css = document.createElement('style');
  css.textContent = '.st{padding:16px;margin-bottom:14px}.st .row1{display:block;width:100%;text-align:left;padding:14px 4px;background:none;border:0;border-bottom:1px solid rgba(128,128,128,.2);color:inherit;font:inherit;cursor:pointer}.st .g{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.st input,.st textarea{max-width:100%;padding:8px}.st label{display:block;padding:6px 0}';
  document.head.appendChild(css);
  const btn = (act, text, extra = '') => `<button class="mini" data-act="${act}" ${extra}>${text}</button>`;
  const key = () => 'connect_folders_' + S.me;
  const folders = () => { try { return JSON.parse(localStorage.getItem(key())) || []; } catch (e) { return []; } };
  const save = f => { try { localStorage.setItem(key(), JSON.stringify(f)); } catch (e) { toast('Не удалось сохранить'); } };
  const plusOn = u => u.plus && (!u.plus_until || new Date(u.plus_until) > new Date());
  const SECS = { acc: '👤 Аккаунт', fold: '📁 Папки для чатов', theme: '🎨 Оформление', lang: '🌐 Язык', dev: '📱 Устройства', auto: '🤖 Автоответчик', plus: '⭐ Connect+ и койны', gifts: '🎁 Мои подарки' };

  function body() {
    const u = me();
    if (sec === 'acc') return `<p><b>${esc(u.name)}</b>${bdg(u)}<br>@${esc(u.handle)}<br>${esc(u.bio || '')}</p><div class="g">${btn('edit', 'Редактировать')}${btn('pwd', 'Сменить пароль')}${btn('au-profile', 'Моя страница', `data-id="${S.me}"`)}${btn('logout', 'Выйти')}</div>`;
    if (sec === 'fold') return folders().map((f, i) => `<h4>${esc(f.name)}</h4>${S.users.filter(x => x.id !== S.me).map(x => `<label><input type="checkbox" data-f="${i}" value="${x.id}" ${f.ids.includes(x.id) ? 'checked' : ''}> ${esc(x.name)}</label>`).join('')}${btn('fdel', 'Удалить папку', `data-i="${i}"`)}`).join('') + `<div class="g"><input id="fN" maxlength="20" placeholder="Название папки">${btn('fadd', 'Создать')}</div><p class="mu">Папки хранятся на этом устройстве.</p>`;
    if (sec === 'theme') return `<div class="g">${btn('shth', 'Светлая', 'data-t="light"')}${btn('shth', 'Тёмная', 'data-t="dark"')}</div>`;
    if (sec === 'lang') return `<div class="g">${[['ru', 'Русский'], ['en', 'English'], ['de', 'Deutsch'], ['uk', 'Українська']].map(([l, n]) => btn('shlang', n, `data-l="${l}"`)).join('')}</div>`;
    if (sec === 'dev') return `<p>${esc(navigator.userAgent.match(/Android|iPhone|iPad|Windows|Mac|Linux/)?.[0] || 'Это устройство')} (сейчас)</p><div class="g">${btn('shdev', 'Выйти на других устройствах')}</div>`;
    if (sec === 'auto') return plusOn(u) ? `<textarea id="shAr" maxlength="500" rows="3">${esc(ar.text || '')}</textarea><label><input type="checkbox" id="shArOn" ${ar.enabled ? 'checked' : ''}> Включён</label>${btn('shar', 'Сохранить')}` : '<p class="mu">Только с Connect+</p>';
    if (sec === 'plus') return `<p>Connect+: ${plusOn(u) ? 'есть' : 'нет'}<br>Баланс: ${u.coins || 0} 🪙</p><div class="g">${btn('shopen', 'Купить койны · 333')}</div>`;
    const icon = { heart: '💖', star: '🌟', cake: '🎂', rocket: '🚀', diamond: '💎' };
    return gifts.map(g => `<p>${icon[g.gift] || '⭐'} от ${esc(U(g.from_id)?.name || '')}</p>`).join('') || '<p class="mu">Пока нет</p>';
  }
  const page = () => sec ? `<div class="card st">${btn('sback', '‹ Назад')}<h2 class="t">${SECS[sec]}</h2>${body()}</div>`
    : `<h2 class="t">Настройки</h2><div class="card st">${Object.entries(SECS).map(([k, n]) => `<button class="row1" data-act="sopen" data-k="${k}">${n} ›</button>`).join('')}</div>`;

  const _main = main;
  main = function () { return view.name === 'settings' && S.me ? page() : _main.apply(this, arguments); };

  function chats() {
    if (!S.me || view.name !== 'dm') return;
    const f = folders(); let bar = document.getElementById('fbar');
    if (!bar && f.length) {
      bar = document.createElement('div'); bar.id = 'fbar'; bar.className = 'st';
      bar.innerHTML = `<div class="g">${btn('fpick', 'Все', 'data-i="all"')}${f.map((x, i) => btn('fpick', esc(x.name), `data-i="${i}"`)).join('')}</div>`;
      box.prepend(bar);
    }
    const ids = cur === 'all' ? null : f[cur]?.ids;
    box.querySelectorAll('.ci[data-act="opench"]').forEach(c => { const d = ids && !ids.includes(c.dataset.id) ? 'none' : ''; if (c.style.display !== d) c.style.display = d; });
  }
  new MutationObserver(chats).observe(box, { childList: true, subtree: true });

  document.addEventListener('change', e => {
    const i = e.target.dataset.f; if (i === undefined) return;
    const f = folders(), x = f[i]; x.ids = x.ids.filter(id => id !== e.target.value);
    if (e.target.checked) x.ids.push(e.target.value);
    save(f);
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'sopen') {
      sec = t.dataset.k;
      if (sec === 'auto') ar = (await sb.from('autoreplies').select('*').eq('user_id', S.me).maybeSingle()).data || {};
      if (sec === 'gifts') gifts = (await sb.from('gifts').select('*').eq('to_id', S.me).order('id', { ascending: false }).limit(50)).data || [];
      render();
    } else if (a === 'sback') { sec = ''; render(); }
    else if (a === 'shset') { sec = ''; go('settings'); }
    else if (a === 'au-profile' && view.name === 'settings') go('profile', S.me);
    else if (a === 'fadd') { const n = document.getElementById('fN').value.trim(); if (!n) return toast('Введите название'); save([...folders(), { name: n, ids: [] }]); render(); }
    else if (a === 'fdel') { const f = folders(); f.splice(Number(t.dataset.i), 1); save(f); cur = 'all'; render(); }
    else if (a === 'fpick') { cur = t.dataset.i; chats(); }
  });
  render();
})();

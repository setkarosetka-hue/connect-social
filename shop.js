'use strict';
/* Настройки, Connect Coins (чат 333), подарки, автоответчик */
(function () {
  const G = { heart: ['💖', 15], star: ['🌟', 25], cake: ['🎂', 50], rocket: ['🚀', 100], diamond: ['💎', 250], plus1: ['⭐ Connect+ 1 мес', 34], plus12: ['⭐ Connect+ 1 год', 334] };
  const RATE = { '€': 1, '$': 1.07, '₽': 88.5, '₴': 48.4 };
  const money = n => Object.entries(RATE).map(([c, r]) => (n * 0.03 * r).toFixed(2) + ' ' + c).join(' · ');
  const st = document.createElement('style');
  st.textContent = '.shop{padding:18px;margin-bottom:16px}.shop .g{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}.shop input,.shop select,.shop textarea{max-width:100%;padding:8px}.gf{display:inline-block;animation:gf 1.4s ease-in-out infinite}@keyframes gf{50%{transform:translateY(-4px) scale(1.15)}}';
  document.head.appendChild(st);
  const btn = (act, text, extra = '') => `<button class="mini" data-act="${act}" ${extra}>${text}</button>`;
  const close = () => { const e = document.getElementById('shopM'); if (e) e.remove(); };
  function sheet(title, body) {
    close();
    const d = document.createElement('div'); d.className = 'modal'; d.id = 'shopM';
    d.innerHTML = `<div class="sheet card shop" style="max-height:85vh;overflow:auto"><button class="x" data-act="shclose" aria-label="Закрыть">×</button><h2>${title}</h2>${body}</div>`;
    document.body.appendChild(d);
  }

  function shop() {
    sheet('Койны Connect · 333', `<p>Баланс: <b>${me().coins || 0}</b> 🪙<br><small class="mu">1 койн = 3 цента. Connect+: 1 € в месяц, 10 € в год.</small></p>
      <div class="g">${[100, 150, 200, 250, 300, 350, 400, 450, 500].map(n => btn('shbuy', `${n} 🪙 · ${(n * 0.03).toFixed(2)} €`, `data-n="${n}"`)).join('')}</div>
      <input id="shN" type="number" min="1" max="10000" placeholder="Своё количество"> ${btn('shown', 'Заказать')}
      <p class="mu" id="shSum"></p><p><small class="mu">Это заявка: койны выдаст админ после оплаты. Цены в других валютах примерные.</small></p>`);
  }
  async function order(n) {
    if (!Number.isInteger(n) || n < 1 || n > 10000) return toast('Введите число от 1 до 10000');
    if (!confirm(`Заявка на ${n} койнов: ${money(n)}. Отправить?`)) return;
    if (ok(await sb.from('coin_orders').insert({ user_id: S.me, coins: n }))) toast('Заявка отправлена');
  }

  async function settings() {
    const [a, g] = await Promise.all([sb.from('autoreplies').select('*').eq('user_id', S.me).maybeSingle(), sb.from('gifts').select('*').eq('to_id', S.me).order('id', { ascending: false }).limit(50)]);
    const ar = a.data || {}, u = me(), plus = u.plus && (!u.plus_until || new Date(u.plus_until) > new Date());
    sheet('Настройки', `<h4>Аккаунт</h4><p><b>${esc(u.name)}</b> @${esc(u.handle)}<br>Баланс: ${u.coins || 0} 🪙 · Connect+: ${plus ? 'есть' : 'нет'}</p><div class="g">${btn('edit', 'Редактировать', 'data-sh="1"')}${btn('pwd', 'Сменить пароль', 'data-sh="1"')}${btn('logout', 'Выйти')}</div>
      <h4>Устройства</h4><p class="mu">${esc(navigator.userAgent.match(/Android|iPhone|iPad|Windows|Mac|Linux/)?.[0] || 'Это устройство')} (сейчас)</p><div class="g">${btn('shdev', 'Выйти на других устройствах')}</div>
      <h4>Язык</h4><div class="g">${['ru', 'en', 'de', 'uk'].map(l => btn('shlang', l.toUpperCase(), `data-l="${l}"`)).join('')}</div>
      <h4>Тема</h4><div class="g">${btn('shth', 'Светлая', 'data-t="light"')}${btn('shth', 'Тёмная', 'data-t="dark"')}</div>
      <h4>Автоответчик ⭐</h4>${plus ? `<textarea id="shAr" maxlength="500" rows="2">${esc(ar.text || '')}</textarea><label><input type="checkbox" id="shArOn" ${ar.enabled ? 'checked' : ''}> Включён</label> ${btn('shar', 'Сохранить')}` : '<p class="mu">Только с Connect+</p>'}
      <h4>Мои подарки</h4><div class="g">${(g.data || []).map(x => `<span><span class="gf">${G[x.gift]?.[0] || '🎁'}</span> <small>${esc(U(x.from_id)?.name || '')}</small></span>`).join('') || '<span class="mu">Пока нет</span>'}</div>`);
  }

  async function admin(box) {
    const d = document.createElement('div'); d.className = 'card shop'; d.id = 'coinCard'; box.prepend(d);
    const r = await sb.from('coin_orders').select('*').eq('done', false).order('id');
    d.innerHTML = `<h4>Выдача койнов</h4><select id="shU">${S.users.map(u => `<option value="${u.id}">${esc(u.name)} @${esc(u.handle)}</option>`).join('')}</select> <input id="shA" type="number" min="1" placeholder="Койны"> ${btn('shgive', 'Выдать')}
      <h4>Заявки</h4>${(r.data || []).map(o => `<p>${esc(U(o.user_id)?.name || '')}: ${o.coins} 🪙 (${(o.coins * 0.03).toFixed(2)} €) ${btn('shok', 'Оплачено, выдать', `data-o="${o.id}"`)}</p>`).join('') || '<p class="mu">Нет заявок</p>'}`;
  }

  function decorate() {
    const box = document.getElementById('main'), has = id => document.getElementById(id);
    if (!S.me || !box || me().banned) return;
    if (view.name === 'profile' && !has('shBar')) box.insertAdjacentHTML('afterbegin', `<div class="card shop" id="shBar">${view.uid === S.me ? btn('shset', '⚙ Настройки') + ' ' + btn('shopen', '🪙 Койны') : btn('shgift', '🎁 Подарить', `data-id="${view.uid}"`)}</div>`);
    if (view.name === 'dm' && !has('sh333')) box.insertAdjacentHTML('afterbegin', `<div class="card shop" id="sh333">${btn('shopen', '🪙 Койны Connect · 333')}</div>`);
    if (view.name === 'admin' && isAdmin() && !has('coinCard')) admin(box);
  }
  const _r = render;
  render = function () { _r.apply(this, arguments); decorate(); };

  document.addEventListener('input', e => { if (e.target.id === 'shN') document.getElementById('shSum').textContent = money(Number(e.target.value) || 0); });
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act, val = id => document.getElementById(id).value;
    if (a === 'shclose' || t.dataset.sh || a === 'logout') close();
    else if (a === 'shopen') shop();
    else if (a === 'shset') settings();
    else if (a === 'shbuy') order(Number(t.dataset.n));
    else if (a === 'shown') order(Number(val('shN')));
    else if (a === 'shdev') { const r = await sb.auth.signOut({ scope: 'others' }); if (ok(r)) toast('Готово'); }
    else if (a === 'shlang') { localStorage.setItem('connect_lang', t.dataset.l); location.reload(); }
    else if (a === 'shth') { document.documentElement.dataset.theme = t.dataset.t; localStorage.setItem('connect_theme', t.dataset.t); }
    else if (a === 'shar') { if (ok(await sb.from('autoreplies').upsert({ user_id: S.me, text: val('shAr').trim(), enabled: document.getElementById('shArOn').checked }))) toast('Сохранено'); }
    else if (a === 'shgift') sheet('Подарить', `<p>Баланс: ${me().coins || 0} 🪙</p><div class="g">${Object.entries(G).map(([k, [n, c]]) => btn('shsend', `<span class="gf">${n}</span> · ${c} 🪙`, `data-g="${k}" data-id="${t.dataset.id}"`)).join('')}</div>`);
    else if (a === 'shsend') {
      if (!confirm(`Подарить за ${G[t.dataset.g][1]} койнов?`)) return;
      if (!ok(await sb.rpc('send_gift', { target: t.dataset.id, item: t.dataset.g }))) return;
      close(); await loadAll(); render(); toast('Подарок отправлен 🎁');
    } else if (a === 'shgive' || a === 'shok') {
      const p = a === 'shok' ? { target: null, n: 0, order_id: Number(t.dataset.o) } : { target: val('shU'), n: Number(val('shA')) };
      if (a === 'shgive' && !(p.n > 0)) return toast('Введите количество');
      if (!ok(await sb.rpc('admin_give_coins', p))) return;
      await loadAll(); document.getElementById('coinCard')?.remove(); render(); toast('Койны выданы');
    }
  });
  decorate();
})();

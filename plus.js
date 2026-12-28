'use strict';
/* Техработы и Connect+ */
(function () {
  let mt = null, left = null, bypass = false;
  const draft = { why: '', until: '' };
  const active = () => !!mt && mt.maintenance && (!mt.until_at || new Date(mt.until_at) > new Date());

  const plusOn = u => u.plus && (!u.plus_until || new Date(u.plus_until) > new Date());
  const addMonths = n => { const d = new Date(); d.setMonth(d.getMonth() + n); return d.toISOString(); };

  async function load() {
    const [s, l] = await Promise.all([sb.from('app_settings').select('*').eq('id', 1).maybeSingle(), sb.rpc('plus_left')]);
    if (!s.error) mt = s.data;
    if (!l.error) left = l.data;
    overlay();
  }

  function overlay() {
    let o = document.getElementById('mtn');
    if (!active() || (bypass && !S.me) || isAdmin()) { if (o) o.remove(); return; }
    if (!o) {
      o = document.createElement('div'); o.id = 'mtn';
      o.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:24px;background:#111;color:#fff;text-align:center';
      document.body.appendChild(o);
    }
    const until = mt.until_at ? 'Окончание: ' + new Date(mt.until_at).toLocaleString('ru-RU') : '';
    const h = `<div><h2>Технические работы</h2><p>${esc(mt.reason || '')}</p><p>${esc(until)}</p>${S.me ? '<p>Этот аккаунт не админский. Зайдите после окончания работ.</p><button class="mini" data-act="mtout">Выйти</button>' : '<button class="mini" data-act="mtskip">Вход и регистрация</button>'}</div>`;
    if (o._h !== h) { o._h = h; o.innerHTML = h; }
  }

  function decorate() {
    const box = document.getElementById('main');
    if (!S.me || !box || me().banned) return;
    if (view.name === 'home' && !document.getElementById('plusCard')) {
      const state = plusOn(me()) ? 'У вас есть Connect+ ⭐' + (me().plus_until ? ' до ' + new Date(me().plus_until).toLocaleDateString('ru-RU') : '')
        : me().plus_free ? 'Бесплатное место уже использовано'
        : left > 0 ? `Осталось бесплатных мест: ${left} из 100 <button class="btn" data-act="plusget">Получить</button>`
        : left === 0 ? 'Раскуплено' : 'Загрузка…';
      box.insertAdjacentHTML('afterbegin', `<div class="card" id="plusCard" style="padding:18px;margin-bottom:16px"><h4>Connect+</h4><p style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:10px">${state}</p></div>`);
    }
    if (view.name === 'admin' && isAdmin() && !document.getElementById('mtCard')) {
      const now = active() ? 'Сейчас включены' : 'Сейчас выключены';
      box.insertAdjacentHTML('afterbegin', `<div class="card" id="mtCard" style="padding:18px;margin-bottom:16px"><h4>Техработы</h4><p style="margin:8px 0 12px">${now}</p>
        <div class="ef"><input id="mtWhy" maxlength="300" placeholder="Причина" value="${esc(draft.why)}">
        <label>Время окончания <input id="mtUntil" type="datetime-local" value="${esc(draft.until)}"></label></div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px"><button class="mini danger" data-act="mton">Включить</button><button class="mini" data-act="mtoff">Выключить</button></div></div>`);
    }
  }

  const refresh = () => { ['plusCard', 'mtCard'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); decorate(); overlay(); };
  const _render = render;
  render = function () { _render.apply(this, arguments); decorate(); overlay(); };

  document.addEventListener('input', e => {
    if (e.target.id === 'mtWhy') draft.why = e.target.value;
    if (e.target.id === 'mtUntil') draft.until = e.target.value;
  });

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'mtskip') { bypass = true; overlay(); }
    else if (a === 'mtout') { await sb.auth.signOut(); location.reload(); }
    else if (a === 'mton' || a === 'mtoff') {
      const on = a === 'mton';
      const until = on && draft.until ? new Date(draft.until) : null;
      if (on && !draft.why.trim()) return toast('Укажите причину');
      if (on && (!until || until <= new Date())) return toast('Укажите время окончания в будущем');
      if (!ok(await sb.rpc('admin_set_maintenance', { flag: on, why: on ? draft.why.trim() : null, until: until && until.toISOString() }))) return;
      await load(); refresh(); toast(on ? 'Техработы включены' : 'Техработы выключены');
    }
    else if (a === 'plusget') {
      const r = await sb.rpc('claim_plus');
      if (!ok(r)) return;
      if (r.data) { me().plus = true; me().plus_free = true; me().plus_until = addMonths(1); }
      await load(); refresh(); toast(r.data ? 'Connect+ активирован' : 'Раскуплено');
    }
    else if (a === 'aplus') {
      const flag = t.dataset.flag === 'true';
      const months = Number(t.dataset.months || 1);
      if (!ok(await sb.rpc('admin_set_plus', { target: t.dataset.id, flag, months }))) return;
      Object.assign(U(t.dataset.id), { plus: flag, plus_until: flag ? addMonths(months) : null }); render(); refresh(); toast(flag ? 'Connect+ выдан' : 'Connect+ снят');
    }
  });

  load().then(refresh);
  setInterval(() => load().then(decorate), 30000);
})();

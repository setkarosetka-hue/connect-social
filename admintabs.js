'use strict';
/* Разделы админ-панели и теги */
(function () {
  const TABS = { mt: 'Техработы', pun: 'Наказания', goods: 'Выдача товара', tags: 'Теги' };
  let tab = 'mt';
  const box = document.getElementById('main');
  const css = document.createElement('style');
  css.textContent = '.atab-off{display:none!important}.atabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.atabs .on{font-weight:700;border-color:currentColor}.acard{padding:18px;margin-bottom:16px}.acard div{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.acard select,.acard input{max-width:100%;padding:8px}';
  document.head.appendChild(css);
  const btn = (act, text, extra = '') => `<button class="mini" data-act="${act}" ${extra}>${text}</button>`;
  const opts = () => S.users.map(u => `<option value="${u.id}">${esc(u.name)} @${esc(u.handle)}</option>`).join('');
  const card = (id, html) => { const d = document.createElement('div'); d.className = 'card acard'; d.id = id; d.innerHTML = html; return d; };
  const kind = el => el.id === 'mtCard' ? 'mt' : ['coinCard', 'plusGive'].includes(el.id) ? 'goods' : ['tagCard', 'myTags'].includes(el.id) ? 'tags' : el.matches('.ulist, h2.sub, article') ? 'pun' : null;

  const obs = new MutationObserver(arrange);
  const watch = () => obs.observe(box, { childList: true });
  function arrange() {
    if (!S.me || view.name !== 'admin' || !isAdmin()) return;
    const stat = box.querySelector('.stat'); if (!stat) return;
    obs.disconnect();
    let bar = document.getElementById('atabs');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'atabs'; bar.className = 'atabs'; stat.after(bar);
      const u = me();
      bar.after(
        card('plusGive', `<h4>Выдача Connect+</h4><div><select id="pgU">${opts()}</select>${btn('pgive', 'На 1 месяц', 'data-m="1"')}${btn('pgive', 'На 1 год', 'data-m="12"')}</div>`),
        card('tagCard', `<h4>Выдача тегов</h4><div><select id="tgU">${opts()}</select><input id="tgT" maxlength="20" placeholder="Свой тег">${btn('tgset', 'Выдать тег')}${btn('tgclear', 'Убрать тег')}${btn('tgver', 'Дать галочку', 'data-f="1"')}${btn('tgver', 'Снять галочку', 'data-f=""')}</div>`),
        card('myTags', `<h4>Мои теги</h4><div>${btn('myt', u.hide_role ? 'Вернуть значок роли' : 'Убрать значок роли', 'data-k="hide_role"')}${btn('myt', u.hide_plus ? 'Вернуть ⭐' : 'Убрать ⭐', 'data-k="hide_plus"')}${btn('myt', u.verified ? 'Снять мою галочку' : 'Вернуть мою галочку', 'data-k="verified"')}${u.tag ? btn('myt', 'Убрать мой тег', 'data-k="tag"') : ''}</div>`)
      );
    }
    bar.innerHTML = Object.entries(TABS).map(([k, n]) => btn('atab', n, `data-k="${k}" ${k === tab ? 'data-on="1"' : ''}`)).join('');
    bar.querySelector('[data-on]').classList.add('on');
    ['mtCard', 'coinCard'].forEach(id => { const el = document.getElementById(id); if (el && el.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING) bar.after(el); });
    [...box.children].forEach(el => { const k = kind(el); if (k) el.classList.toggle('atab-off', k !== tab); });
    watch();
  }
  watch();

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act, val = id => document.getElementById(id).value;
    let r;
    if (a === 'atab') { tab = t.dataset.k; return arrange(); }
    if (a === 'pgive') r = await sb.rpc('admin_set_plus', { target: val('pgU'), flag: true, months: Number(t.dataset.m) });
    else if (a === 'tgset' || a === 'tgclear') r = await sb.rpc('admin_set_tag', { target: val('tgU'), label: a === 'tgset' ? val('tgT') : '' });
    else if (a === 'tgver') r = await sb.rpc('admin_set_verified', { target: val('tgU'), flag: !!t.dataset.f });
    else if (a === 'myt') {
      const k = t.dataset.k;
      r = k === 'verified' ? await sb.rpc('admin_set_verified', { target: S.me, flag: !me().verified })
        : k === 'tag' ? await sb.rpc('admin_set_tag', { target: S.me, label: '' })
        : await sb.from('profiles').update({ [k]: !me()[k] }).eq('id', S.me);
    } else return;
    if (!ok(r)) return;
    await loadAll(); render(); toast('Готово');
  });
  arrange();
})();

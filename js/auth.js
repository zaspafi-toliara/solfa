/* auth.js — login with ID + PIN, checked by the Apps Script (see apps-script/Code.gs)
 * First login needs internet; afterwards the phone stays logged in and works offline.
 * The PIN is never stored on the phone: only a signed token from the script. */
window.SF = window.SF || {};
(function (SF) {
  'use strict';
  const KEY = 'sf.session';
  const DAY = 86400000;
  const MSG = {
    empty: 'Ampidiro ny ID sy ny PIN.',
    wrong: 'Diso ny ID na ny PIN.',
    locked: 'Diso imbetsaka loatra: andraso 15 minitra vao manandrana indray.',
    inactive: 'Voasakana ity fidirana ity. Mifandraisa amin\'ny birao.',
    expired: 'Lany daty ity fidirana ity. Mifandraisa amin\'ny birao.',
    token: 'Midira indray azafady.',
    net: 'Tsy tafiditra: tsy misy internet. Ny fidirana voalohany dia mila internet.',
    server: 'Misy olana amin\'ny mpizara. Andramo indray afaka kelikely.'
  };

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const write = s => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) { } };

  async function call(body) {
    const r = await fetch(SF.config.loginUrl, { method: 'POST', body: JSON.stringify(body) }); // text/plain: no CORS preflight
    if (!r.ok) throw new Error('server');
    return r.json();
  }

  function enabled() { return !!(SF.config && SF.config.loginUrl); }
  function user() { return enabled() ? read() : null; }

  function save(res) {
    write({ id: res.id, name: res.name, role: res.role, token: res.token, exp: res.exp, checked: Date.now() });
  }

  /** start the app: show login if needed, otherwise run onReady */
  function start(onReady) {
    if (!enabled()) return onReady();
    const s = read();
    if (!s || !s.token) return showLogin(onReady);
    if (s.exp && Date.now() > s.exp) {
      // token too old: must check online
      if (!navigator.onLine) return showLogin(onReady, MSG.token);
      return recheck(s).then(ok => (ok ? onReady() : showLogin(onReady, MSG.token)));
    }
    onReady();
    if (navigator.onLine && Date.now() - (s.checked || 0) > (SF.config.recheckDays || 30) * DAY) {
      recheck(s).then(ok => { if (!ok) { logout(); location.reload(); } });
    }
  }

  /** returns true if still allowed (or if the check could not be done because of the network) */
  async function recheck(s) {
    try {
      const res = await call({ action: 'check', id: s.id, token: s.token });
      if (res.ok) { save(res); return true; }
      write(null);
      return false;
    } catch (e) {
      return !(s.exp && Date.now() > s.exp);
    }
  }

  function logout() { write(null); }

  function showLogin(onReady, notice) {
    const box = document.getElementById('login');
    box.innerHTML = `<div class="login-card">
      <img src="icons/icon-192.png" alt="" width="72" height="72">
      <h2>Fianarana Solfa</h2>
      <p class="muted">ZA SPaFi Toliara — midira amin'ny ID sy PIN-nao.</p>
      <form id="lg-form" autocomplete="on">
        <label class="f">ID<input type="text" id="lg-id" autocomplete="username" autocapitalize="characters" required></label>
        <label class="f">PIN<input type="password" id="lg-pin" inputmode="numeric" autocomplete="current-password" required></label>
        <div class="feedback bad" id="lg-err" style="font-size:15px">${notice || '&nbsp;'}</div>
        <button class="pri" id="lg-go" type="submit" style="width:100%">Hiditra</button>
      </form>
      <p class="muted" style="font-size:13px">Tsy manana ID? Mangataha amin'ny birao.</p></div>`;
    box.classList.add('on');
    document.body.classList.add('locked');
    const err = box.querySelector('#lg-err'), btn = box.querySelector('#lg-go');
    box.querySelector('#lg-form').onsubmit = async ev => {
      ev.preventDefault();
      const id = box.querySelector('#lg-id').value.trim(), pin = box.querySelector('#lg-pin').value.trim();
      if (!id || !pin) { err.textContent = MSG.empty; return; }
      btn.disabled = true; btn.textContent = '…'; err.innerHTML = '&nbsp;';
      try {
        const res = await call({ action: 'login', id, pin });
        if (res.ok) {
          save(res);
          box.classList.remove('on'); box.innerHTML = '';
          document.body.classList.remove('locked');
          SF.ui && SF.ui.toast('Tongasoa, ' + res.name + '!');
          onReady();
          return;
        }
        let m = MSG[res.err] || MSG.wrong;
        if (res.err === 'wrong' && res.left != null) m += ` (mbola ${res.left} azo andramana)`;
        err.textContent = m;
      } catch (e) {
        err.textContent = navigator.onLine ? MSG.server : MSG.net;
      }
      btn.disabled = false; btn.textContent = 'Hiditra';
    };
  }

  SF.auth = { start, user, logout, enabled };
})(window.SF);

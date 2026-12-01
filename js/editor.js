/* editor.js — build a song on an empty sol-fa sheet, play it, practise one part */
window.SF = window.SF || {};
(function (SF) {
  'use strict';
  const M = SF.music, A = SF.audio, U = SF.ui;
  let el, song = null, sel = { r: 0, i: 0 }, fresh = true, st = null, ctrl = null, mute = [], stopL = null;

  const songs = () => SF.store.get('songs', {});
  function save() {
    if (!song) return;
    song.updated = Date.now();
    const all = songs(); all[song.id] = song; SF.store.set('songs', all);
  }
  SF.editor = {
    /** used by the sing-to-sol-fa page */
    addVoiceCells(target, voiceIndex, cells, meta) {
      let s;
      if (target === 'new') {
        s = M.newSong({ title: meta.title || 'Hira nohiraina', key: meta.key, beats: meta.beats, measures: Math.ceil(cells.length / meta.beats), nVoices: 4 });
        s.tempo = meta.tempo || 80;
      } else s = songs()[target];
      if (!s) return;
      const v = s.voices[voiceIndex] || s.voices[0];
      const need = cells.length;
      if (need > s.measures * s.beats) {
        const add = Math.ceil(need / s.beats) - s.measures;
        resize(s, s.measures + add);
      }
      cells.forEach((c, i) => { v.cells[i] = c; });
      const all = songs(); all[s.id] = s; SF.store.set('songs', all);
      U.go('hira', s.id);
    }
  };

  function resize(s, nMeas) {
    const n = nMeas * s.beats;
    s.voices.forEach(v => { v.cells.length = n; for (let i = 0; i < n; i++) if (v.cells[i] == null) v.cells[i] = ''; });
    s.lyrics.length = n; for (let i = 0; i < n; i++) if (s.lyrics[i] == null) s.lyrics[i] = '';
    s.measures = nMeas;
  }
  function changeBeats(s, nb) {
    const ob = s.beats;
    const conv = cells => {
      const out = [];
      for (let m = 0; m < s.measures; m++) for (let b = 0; b < nb; b++) out.push(b < ob ? (cells[m * ob + b] || '') : '');
      return out;
    };
    s.voices.forEach(v => { v.cells = conv(v.cells); });
    s.lyrics = conv(s.lyrics);
    s.beats = nb;
  }

  U.register('hira', {
    init(e) { el = e; },
    show(id) { id && songs()[id] ? openSong(id) : showList(); },
    hide() { stopPlay(); stopPractice(); el.classList.remove('printme'); }
  });

  // ---------- list ----------
  function showList() {
    song = null;
    const all = Object.values(songs()).sort((a, b) => b.updated - a.updated);
    el.innerHTML = `
      <div class="card"><h2>➕ Hira vaovao</h2>
        <div class="row">
          <label class="f grow">Lohateny<input type="text" id="n-title" placeholder="Anaran'ny hira"></label>
          <label class="f">Dô dia<select id="n-key">${U.keyOptions('F')}</select></label>
          <label class="f">Mesure<select id="n-beats"><option value="2">2/4</option><option value="3">3/4</option><option value="4" selected>4/4</option><option value="6">6/8</option></select></label>
          <label class="f">Isan'ny mesure<input type="number" id="n-meas" value="8" min="1" max="200" style="width:80px"></label>
          <label class="f">Feo<select id="n-v"><option value="1">1 (S)</option><option value="2">2 (S A)</option><option value="4" selected>4 (S A T B)</option></select></label>
        </div>
        <div class="row" style="margin-top:8px"><button class="pri" id="n-go">Mamorona</button>
          <button id="n-ffpm">🎵 Ohatra: FFPM 1 (feo 4 + tononkira)</button>
          <button id="n-demo">🎵 Ohatra: Frère Jacques (canon)</button>
          <label class="btn">📂 Hamoaka rakitra (.json)<input type="file" id="n-imp" accept=".json,application/json" style="display:none"></label></div>
      </div>
      <div class="card"><h2>🎼 Ireo hiranao</h2>
        ${all.length ? all.map(s => `<div class="songitem"><div class="grow"><b>${U.esc(s.title)}</b>
          <div class="muted">Dô dia ${M.keyLabel(s.key)} · ${s.beats}/${s.beats === 6 ? 8 : 4} · mesure ${s.measures} · ${new Date(s.updated).toLocaleDateString()}</div></div>
          <button class="small" data-o="${s.id}">Sokafy</button><button class="small" data-d="${s.id}">🗑</button></div>`).join('')
        : '<p class="muted">Mbola tsy misy hira voatahiry.</p>'}
      </div>`;
    U.$('#n-go', el).onclick = () => {
      const s = M.newSong({
        title: U.$('#n-title', el).value.trim() || 'Hira vaovao', key: U.$('#n-key', el).value,
        beats: +U.$('#n-beats', el).value, measures: Math.max(1, +U.$('#n-meas', el).value || 8), nVoices: +U.$('#n-v', el).value
      });
      s.unit = s.beats === 6 ? 8 : 4; if (s.beats === 6) s.tempo = 150;
      const all = songs(); all[s.id] = s; SF.store.set('songs', all);
      U.go('hira', s.id);
    };
    U.$('#n-demo', el).onclick = () => {
      const mel = M.parseLine('d : r : m : d | d : r : m : d | m : f : s : - | m : f : s : - | s.l : s.f : m : d | s.l : s.f : m : d | d : s, : d : - | d : s, : d : -', 4).cells;
      const s = M.newSong({ title: 'Frère Jacques (canon)', key: 'F', beats: 4, measures: 14, nVoices: 4 });
      s.tempo = 96;
      s.voices.forEach((v, vi) => mel.forEach((c, i) => { v.cells[vi * 8 + i] = c; }));
      const all = songs(); all[s.id] = s; SF.store.set('songs', all);
      U.go('hira', s.id);
    };
    U.$('#n-ffpm', el).onclick = () => {
      const F = SF.lessons.FFPM1;
      const s = M.newSong({ title: F.title, key: F.key, beats: F.beats, measures: 19, nVoices: 4 });
      s.tempo = F.tempo;
      ['S', 'A', 'T', 'B'].forEach((v, vi) => { s.voices[vi].cells = M.parseLine(F[v], 2).cells; });
      s.lyrics = F.lyrics.slice();
      const all = songs(); all[s.id] = s; SF.store.set('songs', all);
      U.go('hira', s.id);
    };
    U.$('#n-imp', el).onchange = ev => {
      const f = ev.target.files[0]; if (!f) return;
      f.text().then(t => {
        try {
          const s = JSON.parse(t);
          if (!s.voices || !s.beats) throw new Error();
          s.id = 'h' + Date.now().toString(36);
          const all = songs(); all[s.id] = s; SF.store.set('songs', all);
          U.go('hira', s.id);
        } catch (e) { U.toast('Tsy rakitra hira mety io'); }
      });
    };
    U.$$('[data-o]', el).forEach(b => b.onclick = () => U.go('hira', b.dataset.o));
    U.$$('[data-d]', el).forEach(b => b.onclick = () => {
      if (!confirm('Hofafana ve ity hira ity?')) return;
      const all = songs(); delete all[b.dataset.d]; SF.store.set('songs', all); showList();
    });
  }

  // ---------- editor ----------
  function openSong(id) {
    song = JSON.parse(JSON.stringify(songs()[id]));
    if (!song.lyrics) song.lyrics = new Array(song.measures * song.beats).fill('');
    sel = { r: 0, i: 0 }; fresh = true; mute = song.voices.map(() => false);
    el.innerHTML = `
      <div class="card noprint">
        <div class="row"><button class="small" id="e-back">← Hira</button><div class="grow"></div>
          <button class="small" id="e-more">⋯ Hafa</button></div>
        <div class="row" style="margin-top:8px">
          <label class="f grow">Lohateny<input type="text" id="e-title"></label>
          <label class="f">Dô dia<select id="e-key">${U.keyOptions(song.key)}</select></label>
          <label class="f">Mesure<select id="e-beats">${[2, 3, 4, 6].map(b => `<option value="${b}"${b === song.beats ? ' selected' : ''}>${b}/${b === 6 ? 8 : 4}</option>`).join('')}</select></label>
          <label class="f">Tempo<input type="number" id="e-tempo" min="30" max="220" style="width:76px"></label>
        </div>
        <div class="row" style="margin-top:8px">
          <button class="pri" id="e-play">▶ Alefa</button>
          <button id="e-from">▶ Avy eto</button>
          <span class="vtoggle row">${song.voices.map((v, i) => `<button class="small" data-m="${i}" title="Tsindrio raha tsy hamoaka feo">${v.name}</button>`).join('')}</span>
          <label class="row"><input type="checkbox" id="e-metro"> Métronome</label>
        </div>
      </div>
      <div class="card"><h2 class="printonly" id="e-ptitle" style="display:none"></h2>
        <div class="muted noprint" style="margin-bottom:6px">Tsindrio ny toerana iray dia ampidiro amin'ny bokotra eo ambany ny feo.</div>
        <div class="staff" id="e-staff"></div>
        <div class="row noprint" style="margin-top:6px"><button class="small" id="e-addm">+ Mesure</button><button class="small" id="e-delm">− Mesure (farany)</button>
          <span class="muted" id="e-info"></span></div>
      </div>
      <div class="card noprint" id="e-practice"><h3>🎤 Hirao ny anjarako</h3>
        <p class="muted">Alefan'ny app ny feo hafa, ianao mihira ny anjaranao; avy eo asehony izay marina (maitso) sy diso (mena).</p>
        <div class="row"><select id="p-voice">${song.voices.map((v, i) => `<option value="${i}">${v.label}</option>`).join('')}</select>
          <label class="row"><input type="checkbox" id="p-guide"> Ampio ny feoko (malefaka)</label>
          <button class="pri" id="p-go">🎤 Atombohy</button></div>
        <div class="feedback" id="p-fb">&nbsp;</div></div>
      <div class="keypad noprint" id="e-kp"></div>`;
    U.$('#e-title', el).value = song.title;
    U.$('#e-tempo', el).value = song.tempo;
    U.$('#e-back', el).onclick = () => { stopPlay(); U.back(() => U.go('hira')); };
    U.$('#e-title', el).oninput = e => { song.title = e.target.value; save(); };
    U.$('#e-key', el).onchange = e => { song.key = e.target.value; save(); };
    U.$('#e-tempo', el).onchange = e => { song.tempo = Math.max(30, Math.min(220, +e.target.value || 80)); save(); };
    U.$('#e-beats', el).onchange = e => { changeBeats(song, +e.target.value); song.unit = song.beats === 6 ? 8 : 4; save(); draw(); };
    U.$('#e-addm', el).onclick = () => { resize(song, song.measures + 1); save(); draw(); };
    U.$('#e-delm', el).onclick = () => {
      if (song.measures <= 1) return;
      const a = (song.measures - 1) * song.beats;
      const hasNotes = song.voices.some(v => v.cells.slice(a).some(c => c)) || song.lyrics.slice(a).some(c => c);
      if (hasNotes && !confirm('Misy soratra ao amin\'ny mesure farany. Hofafana ihany?')) return;
      resize(song, song.measures - 1); if (sel.i >= song.measures * song.beats) sel.i = song.measures * song.beats - 1;
      save(); draw();
    };
    U.$$('[data-m]', el).forEach(b => b.onclick = () => { const i = +b.dataset.m; mute[i] = !mute[i]; b.classList.toggle('off', mute[i]); });
    U.$('#e-play', el).onclick = () => (ctrl ? stopPlay() : startPlay(0));
    U.$('#e-from', el).onclick = () => startPlay(Math.floor(sel.i / song.beats) * song.beats);
    U.$('#e-more', el).onclick = moreMenu;
    U.$('#p-go', el).onclick = practice;
    window.onresize = () => { if (song && U.$('#e-staff', el)) draw(); };
    draw();
  }

  function rows() {
    const r = song.voices.map(v => ({ label: v.name, cells: v.cells }));
    r.push({ label: '✎', cells: song.lyrics, lyr: true });
    return r;
  }
  let marks = null;
  function draw() {
    const box = U.$('#e-staff', el);
    st = SF.staff.render(box, { beats: song.beats, rows: rows(), mark: marks, follow: true, onCell: (r, i) => { sel = { r, i }; fresh = true; draw(); } });
    const c = st.cellEl(sel.r, sel.i); if (c) c.classList.add('sel');
    U.$('#e-info', el).textContent = `Mesure ${Math.floor(sel.i / song.beats) + 1}/${song.measures}, temps ${sel.i % song.beats + 1}`;
    drawKeypad();
  }

  // ---------- keypad ----------
  const isLyr = () => sel.r === song.voices.length;
  const cellsOf = r => (r === song.voices.length ? song.lyrics : song.voices[r].cells);
  function getC() { return cellsOf(sel.r)[sel.i] || ''; }
  function setC(v) { cellsOf(sel.r)[sel.i] = v; marks = null; save(); }
  function move(d) {
    let i = sel.i + d;
    const n = song.measures * song.beats;
    if (i >= n) { resize(song, song.measures + 1); }
    sel.i = Math.max(0, i); fresh = true;
  }
  const endsOpen = c => /\.,?$/.test(c);
  function putNote(tok) {
    let c = getC();
    if (fresh || c === '') { setC(tok); fresh = false; }
    else if (endsOpen(c)) { setC(c + tok); }
    else { move(1); setC(tok); fresh = false; }
    if (!isLyr()) previewCell();
    draw();
  }
  function previewCell() {
    const c = getC();
    const parts = M.parseBeat(c).filter(p => p.kind === 'note');
    if (!parts.length) return;
    const v = song.voices[sel.r];
    const p = parts[parts.length - 1];
    A.note(M.doMidi(song.key) + M.noteRel(p.note) + (v.shift || 0), A.now() + 0.01, 0.35);
  }
  function key(k) {
    let c = getC();
    switch (k) {
      case "'": case ',':
        if (/[a-z',]$/.test(c) && !fresh) { setC(c + k); previewCell(); } break;
      case '.': if (!fresh || c === '') { setC((fresh ? '' : c) + '.'); fresh = false; } else { setC(c + '.'); fresh = false; } break;
      case '.,': setC((fresh ? '' : c) + '.,'); fresh = false; break;
      case '-': putNote('-'); return;
      case 'rest': setC(''); move(1); break;
      case 'bk':
        if (!fresh && c) {
          const m = c.match(/^(.*?)(\.,|[a-z]{1,2}[',]*|.)$/);
          setC(m ? m[1] : '');
        } else if (sel.i > 0) { move(-1); fresh = false; }
        break;
      case 'L': move(-1); break;
      case 'R': move(1); break;
      case 'U': sel.r = Math.max(0, sel.r - 1); fresh = true; break;
      case 'D': sel.r = Math.min(song.voices.length, sel.r + 1); fresh = true; break;
    }
    draw();
  }
  function drawKeypad() {
    const kp = U.$('#e-kp', el);
    if (isLyr()) {
      kp.innerHTML = `<div class="row"><input type="text" id="kp-ly" class="grow" placeholder="Teny (sombin-teny) ho an'ity temps ity">
        <button class="small" data-k="L">◀</button><button class="small pri" data-k="R">▶</button><button class="small" data-k="U">▲</button></div>`;
      const inp = U.$('#kp-ly', kp);
      inp.value = getC();
      inp.oninput = () => { song.lyrics[sel.i] = inp.value; save(); const c = st.cellEl(sel.r, sel.i); if (c) c.textContent = inp.value || ' '; };
      inp.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); move(1); draw(); U.$('#kp-ly', el).focus(); } };
      U.$$('[data-k]', kp).forEach(b => b.onclick = () => { key(b.dataset.k); if (isLyr()) U.$('#kp-ly', el).focus(); });
      return;
    }
    const v = song.voices[sel.r];
    kp.innerHTML = `<div class="row" style="margin-bottom:6px"><span class="pill"><b>${v.label}</b></span>
        <span class="mono cur pill">${U.esc(getC()) || '&nbsp;'}</span><div class="grow"></div>
        <button class="small" data-k="U">▲</button><button class="small" data-k="D">▼</button>
        <button class="small" data-k="L">◀</button><button class="small" data-k="R">▶</button></div>
      <div class="kp">
        ${['d', 'r', 'm', 'f', 's', 'l', 't'].map(n => `<button class="n" data-n="${n}">${n}</button>`).join('')}
        <button data-k="bk">⌫</button>
        <button data-k="'">'</button><button data-k=",">,</button><button data-k=".">.</button><button data-k=".,">.,</button>
        <button data-k="-">–</button><button data-k="rest" title="Fiatoana">∅</button>
        <button data-n="fi">fi</button><button data-n="ta">ta</button>
      </div>
      <div class="row" style="margin-top:5px;font-size:12px" >
        ${['di', 'ri', 'si', 'te'].map(n => `<button class="small" data-n="${n}">${n}</button>`).join('')}</div>`;
    U.$$('[data-n]', kp).forEach(b => b.onclick = () => putNote(b.dataset.n));
    U.$$('[data-k]', kp).forEach(b => b.onclick = () => key(b.dataset.k));
  }
  document.addEventListener('keydown', e => {
    if (!song || !el.classList.contains('on') || isLyr()) return;
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const k = e.key;
    const map = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D', Backspace: 'bk', ' ': 'rest', "'": "'", ',': ',', '.': '.', '-': '-' };
    if (/^[drmfslt]$/.test(k)) { putNote(k); e.preventDefault(); }
    else if (k === 'i' || k === 'a' || k === 'o') {
      const c = getC();
      if (/[a-z]$/.test(c) && M.parseNote(c.match(/[a-z]+$/)[0] + k)) { setC(c + k); draw(); }
      e.preventDefault();
    } else if (map[k]) { key(map[k]); e.preventDefault(); }
    else if (k === 'Enter') { key('R'); e.preventDefault(); }
  });

  // ---------- playback ----------
  function stopPlay() {
    if (ctrl) ctrl.stop(); ctrl = null;
    const b = U.$('#e-play', el); if (b) { b.textContent = '▶ Alefa'; b.className = 'pri'; }
  }
  function startPlay(from) {
    stopPlay();
    const evs = M.songEvents(song);
    U.$('#e-play', el).textContent = '⏹ Ajanony'; U.$('#e-play', el).className = 'bad';
    ctrl = A.play({
      events: evs, tempo: song.tempo, beatsPerMeasure: song.beats, from, countIn: U.$('#e-metro', el).checked ? song.beats : 0,
      metronome: U.$('#e-metro', el).checked, voiceVol: mute.map(m => (m ? 0 : 1)), minLength: song.measures * song.beats,
      onTick: b => st && st.highlight(b >= 0 ? Math.floor(b) : null),
      onEnd: () => { if (st) st.highlight(null); ctrl = null; const b = U.$('#e-play', el); if (b) { b.textContent = '▶ Alefa'; b.className = 'pri'; } }
    });
  }

  // ---------- practise my part ----------
  function stopPractice() { if (stopL) stopL(); stopL = null; }
  async function practice() {
    const btn = U.$('#p-go', el), fb = U.$('#p-fb', el);
    if (stopL || ctrl) { stopPlay(); stopPractice(); btn.textContent = '🎤 Atombohy'; btn.className = 'pri'; return; }
    if (!(await U.needMic())) return;
    const vi = +U.$('#p-voice', el).value;
    const guide = U.$('#p-guide', el).checked;
    const evs = M.songEvents(song);
    const mine = evs.filter(e => e.voice === vi);
    if (!mine.length) { U.toast('Tsy misy feo ao amin\'io anjara io'); return; }
    const vol = song.voices.map((v, i) => (i === vi ? (guide ? 0.35 : 0) : (mute[i] ? 0 : 0.9)));
    const readings = [];
    marks = null; draw();
    btn.textContent = '⏹ Ajanony'; btn.className = 'bad';
    const singerBase = M.doMidi(song.key) + SF.settings.voiceShift();
    const w = A.playKey(singerBase);
    fb.textContent = 'Henoy ny clef…';
    setTimeout(() => {
      if (btn.textContent.indexOf('Ajanony') < 0) return;
      ctrl = A.play({
        events: evs, tempo: song.tempo, beatsPerMeasure: song.beats, countIn: song.beats, metronome: true, voiceVol: vol,
        minLength: song.measures * song.beats,
        onTick: b => { st && st.highlight(b >= 0 ? Math.floor(b) : null); fb.textContent = b < 0 ? 'Isao: ' + (Math.floor(b) + song.beats + 1) : '🎤'; },
        onEnd: () => {
          stopPractice(); ctrl = null; st && st.highlight(null);
          btn.textContent = '🎤 Atombohy'; btn.className = 'pri';
          // evaluate
          const tol = SF.settings.get('tol'), octFree = SF.settings.get('octFree');
          let good = 0; marks = {};
          mine.forEach(ev => {
            const a = ev.start + Math.min(0.25, ev.dur * 0.25), z = ev.start + ev.dur - Math.min(0.15, ev.dur * 0.15);
            const w = readings.filter(r => r.b >= a && r.b <= z);
            const v = w.filter(r => r.rel != null).map(r => r.rel).sort((x, y) => x - y);
            let ok = false;
            if (w.length && v.length / w.length >= 0.35) {
              let d = v[Math.floor(v.length / 2)] - ev.rel;
              if (octFree) d = (((d + 6) % 12) + 12) % 12 - 6;
              ok = Math.abs(d * 100) <= tol;
            }
            if (ok) good++;
            marks[vi + '-' + ev.cell] = ok ? 'ok' : 'no';
          });
          draw();
          const pct = Math.round(100 * good / mine.length);
          fb.textContent = `${pct}% marina (${good}/${mine.length})`;
          fb.className = 'feedback ' + (pct >= 70 ? 'ok' : 'bad');
        }
      });
      const c0 = ctrl;
      stopL = SF.pitch.listen(r => {
        readings.push({ b: c0.beatAt(r.time - SF.settings.get('latency')), rel: r.freq ? M.freqToMidi(r.freq) - singerBase : null });
      });
    }, (w + 0.2) * 1000);
  }

  // ---------- more menu: export / import text / print ----------
  function moreMenu() {
    U.modal(`<h3>⋯ Hafa</h3>
      <div class="row" style="flex-direction:column;align-items:stretch">
        <button id="m-txt">📋 Apetaho andalana solfa (texte)</button>
        <button id="m-copy">📄 Adikao ho texte</button>
        <button id="m-exp">💾 Ampidino ho rakitra (.json)</button>
        ${navigator.share ? '<button id="m-share">📤 Zarao (WhatsApp, sns.)</button>' : ''}
        <button id="m-print">🖨 Atontay / PDF</button>
        <button id="m-dup">⧉ Adikao ho hira vaovao</button>
        <button id="m-tak">🎹 Alefaso any amin'ny Takelaka</button>
        <button id="m-clear">🧹 Fafao ny feo voafidy (${song.voices[sel.r] ? song.voices[sel.r].label : 'Tononkira'})</button>
        <button onclick="SF.ui.closeModal()">Hidio</button>
      </div>`, sh => {
      U.$('#m-txt', sh).onclick = importText;
      U.$('#m-copy', sh).onclick = () => {
        const txt = `${song.title}\nDô dia ${song.key}  ${song.beats}/${song.beats === 6 ? 8 : 4}\n\n` +
          song.voices.map(v => v.name + ': ' + M.cellsToLine(v.cells, song.beats)).join('\n') +
          '\n✎: ' + M.cellsToLine(song.lyrics, song.beats);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => U.toast('Voadika'), () => {
          U.modal(`<textarea style="height:240px">${U.esc(txt)}</textarea><button onclick="SF.ui.closeModal()">Hidio</button>`);
        });
      };
      const file = () => new File([JSON.stringify(song, null, 1)], (song.title || 'hira').replace(/[^\w\-]+/g, '_') + '.solfa.json', { type: 'application/json' });
      U.$('#m-exp', sh).onclick = () => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(file()); a.download = file().name; a.click();
      };
      if (U.$('#m-share', sh)) U.$('#m-share', sh).onclick = () => {
        const f = file();
        const d = navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f], title: song.title } : { title: song.title, text: JSON.stringify(song) };
        navigator.share(d).catch(() => { });
      };
      U.$('#m-print', sh).onclick = () => {
        U.closeModal();
        el.classList.add('printme');
        const t = U.$('#e-ptitle', el); t.style.display = ''; t.textContent = `${song.title} — Dô dia ${M.keyLabel(song.key)}, ${song.beats}/${song.beats === 6 ? 8 : 4}`;
        const prev = sel; sel = { r: -1, i: -1 };
        st = SF.staff.render(U.$('#e-staff', el), { beats: song.beats, rows: rows(), measuresPerLine: song.beats <= 3 ? 6 : 4 });
        setTimeout(() => { window.print(); el.classList.remove('printme'); t.style.display = 'none'; sel = prev; draw(); }, 200);
      };
      U.$('#m-tak', sh).onclick = () => { stopPlay(); save(); U.closeModal(); if (SF.takelaka) SF.takelaka.fromSong(JSON.parse(JSON.stringify(song))); };
      U.$('#m-dup', sh).onclick = () => {
        const s = JSON.parse(JSON.stringify(song)); s.id = 'h' + Date.now().toString(36); s.title += ' (kopia)';
        const all = songs(); all[s.id] = s; SF.store.set('songs', all); U.closeModal(); setTimeout(() => U.go('hira', s.id), 80);
      };
      U.$('#m-clear', sh).onclick = () => {
        if (!confirm('Hofafana avokoa ny soratra ao amin\'io andalana io?')) return;
        cellsOf(Math.max(0, sel.r)).fill(''); save(); U.closeModal(); draw();
      };
    });
  }

  function importText() {
    U.modal(`<h3>📋 Apetaho andalana solfa</h3>
      <p class="muted">Ohatra: <code>| d . d : m . m | r : d | d' . d : s . m |</code><br>
      Ny <b>|</b> = mesure, ny <b>:</b> = temps. Soraty eto ny feo iray manontolo.</p>
      <label class="f">Feo<select id="t-v">${song.voices.map((v, i) => `<option value="${i}">${v.label}</option>`).join('')}<option value="ly">Tononkira (sombin-teny misaraka amin'ny elanelana)</option></select></label>
      <textarea id="t-txt" style="height:150px;margin-top:8px"></textarea>
      <label class="row"><input type="checkbox" id="t-from"> Manomboka eo amin'ny mesure voafidy (raha tsy izany: manomboka eo am-piandohana)</label>
      <div class="row"><button class="pri" id="t-ok">Ampidiro</button><button onclick="SF.ui.closeModal()">Aoka ihany</button></div>`, sh => {
      U.$('#t-v', sh).value = isLyr() ? 'ly' : String(Math.max(0, sel.r));
      U.$('#t-ok', sh).onclick = () => {
        const vv = U.$('#t-v', sh).value, txt = U.$('#t-txt', sh).value;
        const start = U.$('#t-from', sh).checked ? Math.floor(sel.i / song.beats) * song.beats : 0;
        let cells;
        if (vv === 'ly') cells = txt.trim().split(/\s+/);
        else {
          const p = M.parseLine(txt, song.beats);
          cells = p.cells;
          const bad = cells.filter(c => !M.cellIsValid(c));
          if (bad.length) U.toast('Misy soratra tsy fantatra: ' + bad.slice(0, 3).join(', '), 4000);
        }
        const need = start + cells.length;
        if (need > song.measures * song.beats) resize(song, Math.ceil(need / song.beats));
        const target = vv === 'ly' ? song.lyrics : song.voices[+vv].cells;
        cells.forEach((c, i) => { target[start + i] = c; });
        save(); U.closeModal(); draw();
      };
    });
  }
})(window.SF);

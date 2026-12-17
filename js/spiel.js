/* Pausenspiel: Blöcke stapeln (nur nach Abgabe des Tests sichtbar).
 * SPIEL.element() liefert einen fertigen Spielbereich. Er stoppt sich selbst, sobald er nicht mehr im Dokument ist. */
(function () {
  const SP = 10, ZE = 20, Z = 24;
  const FORMEN = [
    { f: '#1e5a6e', z: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]] },
    { f: '#b88300', z: [[1, 1], [1, 1]] },
    { f: '#7a4fa0', z: [[0, 1, 0], [1, 1, 1], [0, 0, 0]] },
    { f: '#2e7d4f', z: [[0, 1, 1], [1, 1, 0], [0, 0, 0]] },
    { f: '#b3261e', z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]] },
    { f: '#2f6fb3', z: [[1, 0, 0], [1, 1, 1], [0, 0, 0]] },
    { f: '#9a5410', z: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] },
  ];
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  function stil() {
    if (document.getElementById('spiel-stil')) return;
    const s = document.createElement('style'); s.id = 'spiel-stil';
    s.textContent = `.spiel { display: flex; gap: 1.2rem; justify-content: center; align-items: flex-start; flex-wrap: wrap; margin: 1rem 0; }
.spiel canvas { background: #f3f4f6; border: 2px solid var(--accent, #1e5a6e); border-radius: 4px; touch-action: none; max-width: 100%; }
.spiel-seite { min-width: 150px; text-align: left; }
.spiel-seite .zahl { font-size: 1.6rem; font-weight: 700; color: var(--accent, #1e5a6e); line-height: 1.1; }
.spiel-seite .lab { font-size: .8rem; color: var(--ink-muted, #545c66); text-transform: uppercase; letter-spacing: .04em; margin-top: .6rem; }
.spiel-tasten { display: grid; grid-template-columns: repeat(3, 56px); gap: .4rem; margin-top: 1rem; }
.spiel-tasten button { height: 52px; font-size: 1.3rem; border: 2px solid var(--accent, #1e5a6e); background: #fff; color: var(--accent, #1e5a6e); border-radius: 4px; font-weight: 700; cursor: pointer; touch-action: manipulation; }
.spiel-tasten button:active { background: var(--accent-soft, #e4eef1); }
.spiel-hilfe { font-size: .82rem; color: var(--ink-muted, #545c66); margin-top: .8rem; }`;
    document.head.appendChild(s);
  }

  function el(tag, attrs, ...kids) { const e = document.createElement(tag); Object.assign(e, attrs || {}); kids.forEach((k) => e.append(k)); return e; }

  function element() {
    stil();
    const cv = el('canvas', { width: SP * Z, height: ZE * Z });
    const ctx = cv.getContext('2d');
    const punkteEl = el('div', { className: 'zahl', textContent: '0' });
    const reihenEl = el('div', { className: 'zahl', textContent: '0' });
    const rekordEl = el('div', { className: 'zahl', textContent: String(LS.get('detektei-spiel-rekord', 0)) });
    const startBtn = el('button', { className: 'btn primaer', textContent: 'Start' });
    const knopf = (t, fn, titel) => { const b = el('button', { type: 'button', textContent: t, title: titel }); b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); return b; };

    let feld, teil, x, y, punkte, reihen, tempo, letzt, acc, laeuft = false, vorbei = false, raf = null;

    const neuesFeld = () => Array.from({ length: ZE }, () => Array(SP).fill(null));
    const neuesTeil = () => { const f = FORMEN[Math.floor(Math.random() * FORMEN.length)]; teil = { f: f.f, z: f.z.map((r) => r.slice()) }; x = Math.floor((SP - teil.z[0].length) / 2); y = teil.z[0].every((v) => !v) ? -1 : 0; if (kollidiert(teil.z, x, y)) ende(); };
    const kollidiert = (z, nx, ny) => z.some((r, i) => r.some((v, j) => v && (nx + j < 0 || nx + j >= SP || ny + i >= ZE || (ny + i >= 0 && feld[ny + i][nx + j]))));
    const drehe = (z) => z[0].map((_, j) => z.map((r) => r[j]).reverse());

    function festsetzen() {
      teil.z.forEach((r, i) => r.forEach((v, j) => { if (v && y + i >= 0) feld[y + i][x + j] = teil.f; }));
      let weg = 0;
      for (let i = ZE - 1; i >= 0; i--) if (feld[i].every(Boolean)) { feld.splice(i, 1); feld.unshift(Array(SP).fill(null)); weg++; i++; }
      if (weg) { reihen += weg; punkte += [0, 100, 300, 500, 800][weg]; tempo = Math.max(120, 700 - Math.floor(reihen / 5) * 60); anzeigen(); }
      neuesTeil();
    }
    const runter = () => { if (!laeuft) return; if (!kollidiert(teil.z, x, y + 1)) y++; else festsetzen(); zeichne(); };
    const seit = (d) => { if (laeuft && !kollidiert(teil.z, x + d, y)) { x += d; zeichne(); } };
    const dreh = () => { if (!laeuft) return; const n = drehe(teil.z); for (const d of [0, -1, 1, -2, 2]) if (!kollidiert(n, x + d, y)) { teil.z = n; x += d; break; } zeichne(); };
    const fallen = () => { if (!laeuft) return; while (!kollidiert(teil.z, x, y + 1)) { y++; punkte += 2; } festsetzen(); anzeigen(); zeichne(); };

    function anzeigen() {
      punkteEl.textContent = punkte; reihenEl.textContent = reihen;
      if (punkte > LS.get('detektei-spiel-rekord', 0)) { LS.set('detektei-spiel-rekord', punkte); rekordEl.textContent = punkte; }
    }
    function kaestchen(cx, cy, f) { ctx.fillStyle = f; ctx.fillRect(cx * Z + 1, cy * Z + 1, Z - 2, Z - 2); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(cx * Z + 1, cy * Z + 1, Z - 2, 4); }
    function zeichne() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = '#e1e4e8'; ctx.lineWidth = 1;
      for (let i = 1; i < SP; i++) { ctx.beginPath(); ctx.moveTo(i * Z + .5, 0); ctx.lineTo(i * Z + .5, cv.height); ctx.stroke(); }
      if (feld) feld.forEach((r, i) => r.forEach((f, j) => { if (f) kaestchen(j, i, f); }));
      if (teil && !vorbei) teil.z.forEach((r, i) => r.forEach((v, j) => { if (v && y + i >= 0) kaestchen(x + j, y + i, teil.f); }));
      if (!laeuft) {
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(0, cv.height / 2 - 40, cv.width, 80);
        ctx.fillStyle = '#1e5a6e'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
        ctx.fillText(vorbei ? 'Spiel vorbei' : (feld ? 'Pause' : 'Bereit?'), cv.width / 2, cv.height / 2 - 4);
        ctx.font = '14px Arial'; ctx.fillText(vorbei ? punkte + ' Punkte' : 'Drücke auf Start', cv.width / 2, cv.height / 2 + 20);
      }
    }
    function schleife(t) {
      if (!cv.isConnected) return aufraeumen();
      if (laeuft) { acc += t - letzt; if (acc >= tempo) { acc = 0; runter(); } }
      letzt = t; raf = requestAnimationFrame(schleife);
    }
    function ende() { laeuft = false; vorbei = true; startBtn.textContent = 'Neues Spiel'; anzeigen(); }
    function start() {
      if (laeuft) { laeuft = false; startBtn.textContent = 'Weiter'; zeichne(); return; }
      if (!feld || vorbei) { feld = neuesFeld(); punkte = 0; reihen = 0; tempo = 700; vorbei = false; neuesTeil(); anzeigen(); }
      laeuft = true; acc = 0; startBtn.textContent = 'Pause'; startBtn.blur(); zeichne();
    }
    function taste(e) {
      if (!cv.isConnected) return aufraeumen();
      const k = { ArrowLeft: () => seit(-1), ArrowRight: () => seit(1), ArrowDown: runter, ArrowUp: dreh, ' ': fallen }[e.key];
      if (k && laeuft) { e.preventDefault(); k(); }
    }
    const sichtbar = () => { if (document.hidden && laeuft) start(); };
    function aufraeumen() { cancelAnimationFrame(raf); document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', sichtbar); }

    startBtn.addEventListener('click', start);
    document.addEventListener('keydown', taste);
    document.addEventListener('visibilitychange', sichtbar);
    zeichne(); letzt = performance.now(); raf = requestAnimationFrame(schleife);

    const tasten = el('div', { className: 'spiel-tasten' },
      el('span'), knopf('⟳', dreh, 'Drehen'), el('span'),
      knopf('◀', () => seit(-1), 'Links'), knopf('▼', runter, 'Runter'), knopf('▶', () => seit(1), 'Rechts'));
    const fall = knopf('⤓ Fallen lassen', fallen, 'Ganz nach unten'); fall.style.gridColumn = '1 / 4'; fall.style.fontSize = '.95rem'; tasten.append(fall);

    return el('div', { className: 'spiel' }, cv,
      el('div', { className: 'spiel-seite' }, startBtn,
        el('div', { className: 'lab', textContent: 'Punkte' }), punkteEl,
        el('div', { className: 'lab', textContent: 'Reihen' }), reihenEl,
        el('div', { className: 'lab', textContent: 'Dein Rekord' }), rekordEl,
        tasten,
        el('p', { className: 'spiel-hilfe', textContent: 'Tastatur: ← → bewegen · ↑ drehen · ↓ schneller · Leertaste fallen lassen' })));
  }

  window.SPIEL = { element };
})();

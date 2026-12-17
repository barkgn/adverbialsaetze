/* Schüleransicht: Ermittlungsakte, Akten, Checks, Wege, Probetest, Test */
(function () {
  const C = window.CORE; const { h } = C;
  const S = (window.STUDENT = {});

  /* ── Index aller Aufgaben ── */
  const INDEX = {}; const POOL = []; const AUFTRAG = {}; // POOL: {id, lz, mi}
  function indexSteps(steps, mi, lzDef) {
    steps.forEach((st) => {
      const lz = st.lz || lzDef;
      if (st.items) st.items.forEach((it) => { INDEX[it.id] = it; AUFTRAG[it.id] = st.text; if (mi != null && it.type !== 'open') POOL.push({ id: it.id, lz: it.lz || lz, mi }); });
      if (st.t === 'check') {
        [...(st.A || []), ...(st.B || [])].forEach((it) => { INDEX[it.id] = it; AUFTRAG[it.id] = autoAuftrag(it); if (mi != null) POOL.push({ id: it.id, lz: it.lz || st.lz || lz, mi }); });
        if (st.ueStep) indexSteps([st.ueStep], mi, st.lz);
        if (st.zw) indexSteps(st.zw.steps, mi, st.lz);
      }
    });
  }
  function autoAuftrag(it) {
    const o = (it.options || []).join('|');
    if (/^\*\*/.test(it.prompt || '')) return '';
    if (it.type === 'comma') return '**Setze** die fehlenden Kommas.';
    if (o === LJ.FUNKTIONEN.join('|')) return '**Bestimme** die Funktion des markierten Satzteils.';
    if (o === LJ.FORMEN.join('|')) return '**Bestimme** die Form des markierten Adverbials.';
    if (o === LJ.GLIED.join('|')) return '**Bestimme**: Adverbialsatz, Subjektsatz oder Objektsatz?';
    if (o === 'Konjunktion|Subjunktion') return '**Entscheide**: Ist das markierte Wort eine Konjunktion oder eine Subjunktion?';
    if (o === 'Präposition|Subjunktion') return '**Entscheide**: Ist das markierte Wort eine Präposition oder eine Subjunktion?';
    if (o === 'Objekt|Adverbial') return '**Entscheide**: Objekt oder Adverbial?';
    if (it.type === 'selects' && it.rows.some((r) => r.label === 'Form')) return '**Bestimme** Funktion und Form des markierten Adverbials.';
    return '';
  }
  S.init = function () {
    LJ.modules.forEach((m, mi) => indexSteps(m.steps, m.id === 'm7' || m.id === 'm1' ? null : mi, null));
    LJ.PROBETEST.tasks.forEach((t) => t.items.forEach((it) => (INDEX[it.id] = it)));
    LJ.profi.forEach((p) => p.items.forEach((it) => (INDEX[it.id] = it)));
    if (LJ.uebung) LJ.uebung.themen.forEach((t) => [...t.ue, ...t.ck].forEach((it) => { INDEX[it.id] = it; AUFTRAG[it.id] = t.auftrag; }));
    if (LJ.schreib) LJ.schreib.items.forEach((it) => { INDEX[it.id] = it; AUFTRAG[it.id] = LJ.schreib.auftrag[it.id.split('.').slice(0, 2).join('.')]; });
  };
  S.INDEX = INDEX;

  /* ── Zustand ── */
  let store, code, info, state, root, saveTimer, queue = [];
  const RANG = [[0, 'Anwärterin / Anwärter'], [400, 'Ermittlerin / Ermittler'], [1000, 'Kommissarin / Kommissar'], [1600, 'Meisterdetektivin / Meisterdetektiv']];
  S.rang = (p, fertig) => (fertig ? RANG[3][1] : RANG.filter(([g]) => p >= g).pop()[1]);

  function leer() {
    const mod = {}; LJ.modules.forEach((m, i) => (mod[m.id] = { st: i === 0 ? 'active' : 'locked', step: 0, item: 0, sub: null, checks: {}, rep: {} }));
    return { v: 1, ts: Date.now(), mod, ans: {}, pts: 0, lupe: {}, self: {}, clues: [], badges: [], pt: null, profil: {}, profi: {}, fertig: false, streak: 0 };
  }
  const cacheKey = () => 'detektei-state-v2-' + code;
  const queueKey = () => 'detektei-queue-v2-' + code;

  S.start = async function (st, rt, c, inf) {
    store = st; root = rt; code = c; info = inf;
    const server = inf.state && inf.state.v ? inf.state : null;
    const lokal = LS.get(cacheKey(), null);
    state = server && (!lokal || (server.ts || 0) >= (lokal.ts || 0)) ? server : lokal || leer();
    // neue Module (falls Inhalt erweitert wurde)
    LJ.modules.forEach((m) => { if (!state.mod[m.id]) state.mod[m.id] = { st: 'locked', step: 0, item: 0, sub: null, checks: {}, rep: {} }; });
    queue = LS.get(queueKey(), []);
    speichern(true);
    S.zeigeAkte();
  };

  function speichern(sofort) {
    state.ts = Date.now();
    LS.set(cacheKey(), state); LS.set(queueKey(), queue);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, sofort ? 10 : 700);
  }
  async function flush() {
    const ind = document.getElementById('speicher');
    try {
      if (queue.length) { const q = queue.slice(); await store.studentLog(code, q); queue = queue.slice(q.length); LS.set(queueKey(), queue); }
      await store.studentSave(code, state);
      if (ind) { ind.textContent = '✓ gespeichert'; ind.className = 'speicher ok'; }
    } catch (e) {
      if (ind) { ind.textContent = 'offline – wird nachgeholt'; ind.className = 'speicher off'; }
      clearTimeout(saveTimer); saveTimer = setTimeout(flush, 5000);
    }
  }
  function log(key, item, v, g, attempt, punkte, ctx) {
    queue.push({ item_id: key, value: v, correct: !!g.ok, attempt, points: punkte, err: g.err || null, review: !!g.review, ctx: ctx || null, ts: new Date().toISOString() });
  }

  /* ── Rahmen ── */
  function kopf() {
    return h('header', { class: 'app-kopf' },
      h('div', { class: 'kopf-l' }, h('button', { class: 'logo-btn', onclick: () => S.zeigeAkte(), title: 'Zur Übersicht', 'aria-label': 'Zur Übersicht' }, h('span', { class: 'logo-q' }), h('span', { class: 'logo-txt' }, 'Übersicht'))),
      h('div', { class: 'kopf-r' },
        h('span', { class: 'pill' }, `${state.pts} Punkte`),
        h('span', { class: 'pill dezent' }, S.rang(state.pts, state.fertig)),
        h('span', { id: 'speicher', class: 'speicher' }, ''),
        h('button', { class: 'btn text', onclick: async () => { if (await C.frage('Abmelden? Dein Fortschritt ist gespeichert.')) { LS.del('detektei-code'); location.reload(); } } }, 'Abmelden')));
  }
  function seite(...kids) { root.innerHTML = ''; root.append(kopf(), h('main', { class: 'inhalt' }, ...kids)); window.scrollTo(0, 0); }
  function toast(t) { const e = h('div', { class: 'toast' }, t); document.body.appendChild(e); setTimeout(() => e.remove(), 2600); }

  /* ── Ermittlungsakte (Übersicht) ── */
  S.zeigeAkte = function () {
    const mods = LJ.modules.map((m) => {
      const ms = state.mod[m.id];
      const lab = ms.st === 'done' ? 'ansehen' : ms.st === 'active' ? (ms.step || ms.item ? 'weitermachen' : 'beginnen') : 'gesperrt';
      return h('li', { class: 'akte-k ' + ms.st },
        h('div', { class: 'akte-nr' }, akteZeichen(m)),
        h('div', { class: 'akte-txt' }, h('span', { class: 'akte-label' }, m.kurz), h('b', { html: C.inl(m.titel) }), h('span', null, m.leitfrage)),
        h('div', { class: 'akte-st' }, ms.st === 'done' && m.akte ? h('span', { class: 'abzeichen', title: 'Abzeichen' }, '★') : null,
          h('button', { class: 'btn ' + (ms.st === 'active' ? 'primaer' : ''), disabled: ms.st === 'locked', onclick: () => S.zeigeModul(m.id) }, lab)));
    });
    const testBtn = (info.test_open || (info.test && info.test.started_at)) ? h('div', { class: 'kasten test-hinweis' },
      info.test && info.test.submitted_at ? [h('p', null, h('b', null, 'Test abgegeben. '), 'Deine Lehrkraft sieht jetzt dein Ergebnis.'), window.SPIEL ? h('button', { class: 'btn', onclick: () => S.zeigeSpiel() }, 'Pausenspiel: Blöcke stapeln') : null]
        : [h('p', null, h('b', null, 'Der Test ist freigeschaltet. '), 'Du hast 20 Minuten Zeit. Starte erst, wenn deine Lehrkraft es sagt.'), h('button', { class: 'btn primaer', onclick: () => S.zeigeTest() }, info.test && info.test.started_at ? 'Test fortsetzen' : 'Test starten')]) : null;
    const hinweise = h('section', { class: 'karte' }, h('h3', null, 'Hinweise zum Fall'),
      state.clues.length ? h('ol', { class: 'hinweise' }, state.clues.slice().sort().map((n) => h('li', { html: C.inl(clueText(n)) }))) : h('p', { class: 'dezent' }, 'Noch keine Hinweise. Schließe Akte 1 ab.'));
    const profi = h('section', { class: 'karte' }, h('h3', null, '★ Profi-Akten'),
      h('p', { class: 'dezent' }, 'Freiwillige Vertiefung. Eine Profi-Akte wird frei, wenn du die passende Akte im Expressweg geschafft hast. Nach dem Abschlussfall sind alle frei.'),
      h('ul', { class: 'profi-liste' }, LJ.profi.map((p) => { const frei = profiFrei(p); const fertig = state.profi[p.nr]; return h('li', null, h('button', { class: 'btn ' + (fertig ? '' : 'klein'), disabled: !frei, onclick: () => S.zeigeProfi(p) }, `${p.nr}${fertig ? ' ✓' : frei ? '' : ' 🔒'}`)); })));
    const naechster = RANG.find(([g]) => g > state.pts && g < 1600);
    const vorher = RANG.filter(([g]) => g <= state.pts).pop();
    const pct = naechster ? Math.round(((state.pts - vorher[0]) / (naechster[0] - vorher[0])) * 100) : 100;
    const akten = LJ.modules.filter((m) => m.akte);
    const stand = h('section', { class: 'karte stand' },
      h('div', { class: 'stand-rang' }, h('p', { class: 'reihe' }, 'Dein Dienstgrad'), h('p', { class: 'rang-name' }, S.rang(state.pts, state.fertig)),
        h('div', { class: 'rang-balken', title: `${pct} %` }, h('div', { style: `width:${state.fertig ? 100 : pct}%` })),
        h('p', { class: 'dezent' }, state.fertig ? 'Du hast den Fall gelöst – höchster Dienstgrad!' : naechster ? `${state.pts} Punkte · noch ${naechster[0] - state.pts} bis „${naechster[1]}“` : `${state.pts} Punkte · Löse den Fall, um Meisterdetektivin / Meisterdetektiv zu werden.`)),
      h('div', { class: 'stand-abz' }, h('p', { class: 'reihe' }, 'Abzeichen'), h('p', { class: 'sterne' }, akten.map((m) => h('span', { class: 'stern' + (state.badges.includes(m.id) ? ' an' : ''), title: m.kurz }, '★'))), h('p', { class: 'dezent' }, `${akten.filter((m) => state.badges.includes(m.id)).length} von ${akten.length} Akten`)),
      h('div', { class: 'stand-hinw' }, h('p', { class: 'reihe' }, 'Hinweise zum Fall'), h('p', { class: 'gross-zahl' }, `${state.clues.length} / 5`), h('p', { class: 'dezent' }, 'Mit allen fünf löst du den Fall.')),
      h('details', { class: 'punkte-info' }, h('summary', null, 'Wofür gibt es Punkte?'), renderBlocks(LJ.modules[0].steps[0].blocks.filter((b) => b.box === 'punkte' || b.box === 'raenge'))));
    seite(
      h('section', { class: 'titel' }, VIS.titelbild(), h('div', null, h('p', { class: 'reihe' }, 'Lernjob · Einheit Grammatik'), h('h1', null, LJ.meta.titel), h('p', { class: 'unter' }, LJ.meta.untertitel), h('p', { class: 'leitfrage' }, 'Leitfrage: ' + LJ.meta.leitfrage), h('p', { class: 'dezent' }, `Code ${code}${info.class_name ? ' · ' + info.class_name : ''}`))),
      testBtn,
      stand,
      h('section', { class: 'karte' }, h('h3', null, 'Deine Ermittlungsakte'), h('ol', { class: 'akten' }, mods)),
      uebungsKarte(),
      schreibKarte(),
      h('div', { class: 'zwei' }, hinweise, profi),
      h('section', { class: 'karte' }, h('h3', null, 'Merkblatt'), h('p', null, 'Alle Merken-Kästen auf einen Blick – zum Wiederholen und Ausdrucken.'), h('button', { class: 'btn', onclick: () => S.zeigeMerkblatt() }, 'Merkblatt öffnen')));
    flush();
  };
  const clueText = (n) => { for (const m of LJ.modules) for (const s of m.steps) if (s.t === 'clue' && s.nr === n) return `**Hinweis ${n}:** ${s.md}`; return ''; };
  function profiFrei(p) {
    if (state.fertig) return true;
    const m = LJ.modules.find((x) => x.id === p.nach); const ms = state.mod[p.nach];
    if (ms.st !== 'done') return false;
    const checks = m.steps.filter((s) => s.t === 'check');
    return checks.every((c) => ms.checks[c.id] && ms.checks[c.id].path === 'express');
  }

  /* ── Modul ── */
  function band(m, ms) {
    const total = m.steps.length; const pct = Math.round((ms.step / total) * 100);
    return h('section', { class: 'band' }, h('div', { class: 'band-nr' }, akteZeichen(m)),
      h('div', { class: 'band-txt' }, h('p', { class: 'band-label' }, m.kurz), h('h2', { html: C.inl(m.titel) }), h('p', { class: 'band-frage' }, m.leitfrage)),
      h('div', { class: 'band-fort', title: `${pct} %` }, h('div', { style: `width:${pct}%` })));
  }
  function infoLeiste(m) {
    const det = [];
    if (m.ziele) det.push(h('details', { class: 'ziele' }, h('summary', null, 'Lernziele'), h('p', null, 'Am Ende dieser Akte kannst du …'), h('ul', null, m.ziele.map((z) => h('li', { html: C.inl(z) })))));
    if (m.wortspeicher) det.push(h('details', { class: 'ziele' }, h('summary', null, 'Wortspeicher'), C.mdEl(m.wortspeicher.md)));
    return det.length ? h('div', { class: 'info-leiste' }, det) : null;
  }

  S.zeigeModul = function (mid) {
    const m = LJ.modules.find((x) => x.id === mid); const ms = state.mod[mid];
    state.akt = mid;
    if (ms.st === 'done') return zeigeRueckblick(m);
    if (ms.step >= m.steps.length) return modulFertig(m);
    const st = ms.sub ? subStep(m, ms) : m.steps[ms.step];
    const inhalt = h('div', { class: 'schritt' });
    seite(band(m, ms), infoLeiste(m), inhalt);
    renderStep(m, ms, st, inhalt);
  };
  function subStep(m, ms) {
    const ck = m.steps[ms.step];
    const steps = ms.sub.kind === 'ue' ? [ck.ueStep] : ck.zw.steps;
    return steps[ms.sub.step];
  }
  function weiterStep(m, ms) {
    ms.item = 0;
    if (ms.sub) {
      const ck = m.steps[ms.step];
      const steps = ms.sub.kind === 'ue' ? [ck.ueStep] : ck.zw.steps;
      ms.sub.step++;
      if (ms.sub.step >= steps.length) { ms.sub = null; const c = ms.checks[ck.id]; c.phase = ck.B ? 'B' : 'done'; if (!ck.B) ms.step++; }
    } else ms.step++;
    speichern();
    S.zeigeModul(m.id);
  }

  function aufgabeKopf(nr, text, titel) {
    return h('div', { class: 'auftrag ohne-nr' }, h('div', { class: 'auftrag-txt' }, titel ? h('p', { class: 'auftrag-titel' }, titel) : null, C.mdEl(text || '')));
  }
  function akteZeichen(m) { return m.akte ? String(m.akte) : m.id === 'm1' ? '▶' : '★'; }

  function renderBlocks(blocks) {
    return blocks.map((b) => {
      if (typeof b === 'string') return C.mdEl(b);
      if (b.box) return h('div', { class: 'box box-' + b.box }, b.title ? h('span', { class: 'box-label', html: C.esc(b.box === 'merken' ? 'Merken' : b.box === 'achtung' ? 'Achtung' : b.box === 'tipp' ? 'Tipp' : b.box === 'methode' ? 'Methode' : b.box === 'wortspeicher' ? 'Wortspeicher' : b.box === 'punkte' ? 'Punkte' : b.box === 'raenge' ? '' : '') + (b.title ? (b.box === 'raenge' ? '' : ' · ') + C.inl(b.title) : '') }) : null, C.mdEl(b.md));
      if (b.anim) return VIS.anim(b);
      if (b.vis) return VIS[b.vis] ? VIS[b.vis](b) : null;
      if (b.sprech) return VIS.sprech({ md: b.sprech, wer: b.wer });
      if (b.img === 'fotos') return VIS.fotos(b);
      if (b.img === 'wegweiser') return VIS.wegweiser();
      return null;
    });
  }

  /* Erklärung auf mehreren Seiten zum Durchklicken */
  function pager(seiten, o) {
    let i = Math.max(0, Math.min(o.start || 0, seiten.length - 1));
    const wrap = h('div', { class: 'pager' });
    const tabs = h('ol', { class: 'pager-tabs' }); const body = h('div', { class: 'pager-body' }); const fuss = h('div', { class: 'pager-fuss' });
    const geh = (k) => { i = k; zeige(true); };
    const zeige = (scroll) => {
      tabs.innerHTML = '';
      seiten.forEach((s, k) => tabs.appendChild(h('li', { class: k === i ? 'aktiv' : k < i ? 'gesehen' : '' }, h('button', { type: 'button', 'aria-current': k === i ? 'step' : null, onclick: () => geh(k) }, h('span', { class: 'pt-nr' }, String(k + 1)), h('span', { class: 'pt-txt', html: C.inl(s.titel) })))));
      body.innerHTML = '';
      body.append(h('h4', { class: 'seiten-titel', html: C.inl(seiten[i].titel) }), ...renderBlocks(seiten[i].blocks).filter(Boolean));
      fuss.innerHTML = '';
      fuss.append(h('button', { type: 'button', class: 'btn', disabled: i === 0, onclick: () => geh(i - 1) }, '← Zurück'), h('span', { class: 'pager-zahl' }, `Seite ${i + 1} von ${seiten.length}`),
        i < seiten.length - 1 ? h('button', { type: 'button', class: 'btn primaer', onclick: () => geh(i + 1) }, 'Weiter →') : (o.fertig ? o.fertig() : h('span')));
      if (o.onSeite) o.onSeite(i);
      if (scroll) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    wrap.append(tabs, body, fuss); zeige(false);
    return wrap;
  }
  S.pager = pager;
  function erklaerInhalt(p, o) {
    return p.seiten ? pager(p.seiten, o || {}) : renderBlocks(p.blocks);
  }

  function renderStep(m, ms, st, ziel) {
    const weiterBtn = (txt) => h('button', { class: 'btn primaer', onclick: () => weiterStep(m, ms) }, txt || 'Weiter');
    if (st.teil) ziel.appendChild(h('h3', { class: 'teil' }, st.teil));
    switch (st.t) {
      case 'page':
        if (st.text) ziel.appendChild(aufgabeKopf(st.nr, st.text));
        if (st.seiten) {
          ziel.append(h('article', { class: 'material' }, st.title && /^M\d/.test(st.title) ? h('h3', { class: 'mat-titel', html: matTitel(st.title) }) : null,
            pager(st.seiten, { start: ms.item || 0, onSeite: (k) => { if (ms.item !== k) { ms.item = k; speichern(); } }, fertig: () => weiterBtn('Gelesen – weiter') })));
          return;
        }
        ziel.append(h('article', { class: 'material' }, st.title && /^M\d/.test(st.title) ? h('h3', { class: 'mat-titel', html: matTitel(st.title) }) : null, renderBlocks(st.blocks)), h('div', { class: 'aktionen' }, weiterBtn('Gelesen – weiter')));
        return;
      case 'task': case 'repeat': return renderTask(m, ms, st, ziel);
      case 'self': return renderSelf(m, ms, st, ziel, weiterBtn);
      case 'check': return renderCheck(m, ms, st, ziel);
      case 'clue':
        if (!state.clues.includes(st.nr)) { state.clues.push(st.nr); speichern(); }
        ziel.append(h('div', { class: 'hinweis-karte' }, h('p', { class: 'box-label' }, `Hinweis ${st.nr} für den Fall`), C.mdEl(st.md)), h('div', { class: 'aktionen' }, weiterBtn('Akte abschließen')));
        return;
      case 'probetest': return renderProbetest(m, ms, st, ziel);
      case 'profil': return renderProfil(m, ms, st, ziel);
      case 'merkblatt':
        ziel.append(aufgabeKopf(st.nr, st.text), h('div', { class: 'aktionen' }, h('button', { class: 'btn', onclick: () => S.zeigeMerkblatt(m.id) }, 'Merkblatt öffnen'), weiterBtn()));
        return;
      case 'finish':
        if (!state.fertig) { state.fertig = true; speichern(); }
        ziel.append(h('div', { class: 'hinweis-karte fertig' }, h('p', { class: 'box-label' }, 'Fall gelöst!'), C.mdEl(st.md), h('p', { class: 'abzeichen gross' }, '★')), h('div', { class: 'aktionen' }, weiterBtn('Zur Ermittlungsakte')));
        return;
      default: ziel.append(h('p', null, 'Unbekannter Schritt'), weiterBtn());
    }
  }
  const matTitel = (t) => C.inl(String(t).replace(/^M\d+\s+/, '').replace(/^Akte \d+:\s*/, ''));

  /* ── Aufgaben (Übungsmodus) ── */
  function itemsFuer(m, ms, st) {
    if (st.t !== 'repeat') return st.items.map((it) => ({ it, key: it.id }));
    const k = String(ms.step);
    if (!ms.rep[k]) {
      const mi = LJ.modules.indexOf(m);
      const kand = POOL.filter((p) => p.mi < mi);
      const falsch = kand.filter((p) => { const a = state.ans[p.id]; return a && (!a.ok || a.n > 1); });
      const rest = C.shuffle(kand.filter((p) => !falsch.includes(p)), code + m.id);
      const wahl = [...C.shuffle(falsch, code), ...rest].slice(0, st.n).map((p) => p.id);
      ms.rep[k] = wahl; speichern();
    }
    return ms.rep[k].map((id) => ({ it: INDEX[id], key: `w:${m.id}:${id}` })).filter((x) => x.it);
  }

  function renderTask(m, ms, st, ziel) {
    const liste = itemsFuer(m, ms, st);
    if (ms.item >= liste.length) { ms.item = 0; return weiterStep(m, ms); }
    const { it, key } = liste[ms.item];
    ziel.appendChild(aufgabeKopf(st.nr, st.text, st.titel));
    if (st.wegweiser) ziel.appendChild(h('details', { class: 'ziele' }, h('summary', null, 'Wegweiser aufklappen'), VIS.wegweiser()));
    if (st.fall) ziel.appendChild(h('details', { class: 'ziele', open: true }, h('summary', null, 'Alle Hinweise'), h('ol', { class: 'hinweise' }, [1, 2, 3, 4, 5].map((n) => h('li', { html: C.inl(clueText(n)) })))));
    ziel.appendChild(h('p', { class: 'zaehler' }, liste.length > 1 ? `Übung ${ms.item + 1} von ${liste.length}` : ''));
    ziel.appendChild(itemRunner(it, key, { modus: 'lernen', auftrag: st.t === 'repeat', lz: it.lz || st.lz, ctx: m.id, weiter: () => { ms.item++; speichern(); S.zeigeModul(m.id); } }));
  }

  function fehlerText(g, it) {
    if (g.msg) return g.msg;
    if (g.err && LJ.fehler[g.err]) return LJ.fehler[g.err];
    return null;
  }

  /* Ein Item mit Prüfen-Knopf. modus: lernen (2 Versuche, Lupe) · check (1 Versuch, keine Lupe) */
  function itemRunner(it, key, o) {
    const box = h('div', { class: 'item', 'data-id': it.id });
    const alt = state.ans[key];
    let versuche = 0;
    if ((o.auftrag || o.modus === 'check') && AUFTRAG[it.id]) box.appendChild(C.mdEl(AUFTRAG[it.id].replace(/^\*\*Stopp!\*\*[^.]*\.\s*/, ''), 'auftrag-klein'));
    if (it.prompt) box.appendChild(C.mdEl(it.prompt, it.type === 'tap' ? 'prompt' : 'prompt satzzeile'));
    if (it.type === 'open' && it.checkliste) box.appendChild(h('div', { class: 'box box-tipp' }, h('span', { class: 'box-label' }, 'Checkliste – prüfe vor dem Abschicken'), h('ul', null, it.checkliste.map((c) => h('li', null, c)))));
    const w = C.widget(it, { onChange: () => { fb.innerHTML = ''; }, onEnter: () => { if (!pruefen.hidden) pruef(); } });
    box.appendChild(w.el);
    const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const aktionen = h('div', { class: 'aktionen' });
    const pruefen = h('button', { class: 'btn primaer', onclick: () => pruef() }, it.type === 'open' ? 'Abschicken' : 'Prüfen');
    const weiter = h('button', { class: 'btn primaer', hidden: true, onclick: () => o.weiter() }, 'Weiter');
    let lupeBtn = null;
    if (o.modus === 'lernen' && it.hint) {
      lupeBtn = h('button', { class: 'btn lupe', title: it.lupeGratis ? 'Tipp anzeigen' : 'Tipp anzeigen (kostet 2 Punkte)', onclick: () => {
        if (!state.lupe[key] && !it.lupeGratis) { state.pts = Math.max(0, state.pts - 2); state.lupe[key] = true; speichern(); }
        lupeBtn.replaceWith(h('div', { class: 'box box-tipp lupe-tipp' }, h('span', { class: 'box-label' }, 'Lupe'), C.mdEl(it.hint)));
      } }, h('span', { class: 'lupe-ico' }), it.lupeGratis ? 'Lupe' : 'Lupe (−2 Punkte)');
    }
    aktionen.append(lupeBtn || '', pruefen, weiter);
    box.append(fb, aktionen);

    if (alt && alt.fertig) { // schon erledigt (z. B. nach Neuladen)
      w.lock(); if (!alt.ok) w.showSolution(); fb.innerHTML = alt.ok ? '<p class="gut">Schon erledigt.</p>' : '<p>Schon bearbeitet.</p>'; pruefen.hidden = true; weiter.hidden = false; if (lupeBtn) lupeBtn.hidden = true;
    }

    function pruef() {
      const v = w.get();
      const leer = v == null || v === '' || (Array.isArray(v) && (v.length === 0 || v.every((x) => x == null))) || (it.type === 'selects' && v.some((x) => x == null)) || (it.type === 'text' && !String(v).trim()) || (it.type === 'open' && !String(v).trim());
      if (leer && it.type !== 'comma') { fb.innerHTML = '<p class="hinweis">Wähle oder schreibe zuerst eine Antwort.</p>'; return; }
      if (it.type === 'comma' && it.extra && !v.extra) { fb.innerHTML = '<p class="hinweis">Wähle auch die Regel aus.</p>'; return; }
      versuche++;
      const g = C.grade(it, v);
      const maxV = o.modus === 'check' ? 1 : 2;
      let punkte = 0;
      if (g.ok) punkte = versuche === 1 ? 10 : 5;
      const fertig = g.ok || versuche >= maxV;
      if (fertig) {
        const rangVorher = S.rang(state.pts, state.fertig);
        state.pts += punkte;
        if (S.rang(state.pts, state.fertig) !== rangVorher) setTimeout(() => toast('Neuer Dienstgrad: ' + S.rang(state.pts, state.fertig) + ' ★'), 300);
        state.ans[key] = { n: versuche, ok: !!g.ok, p: punkte, e: g.err || null, ts: Date.now(), fertig: true, r: !!g.review };
        state.streak = g.ok ? 0 : (state.streak || 0) + 1;
      }
      log(key, it, v, g, versuche, punkte, o.ctx);
      if (o.onResult && fertig) o.onResult(g.ok);
      fb.innerHTML = '';
      const ft = fehlerText(g, it);
      if (g.ok) {
        w.lock();
        let txt = it.type === 'open' ? '<p class="gut"><b>Abgeschickt.</b> Deine Lehrkraft kann deinen Text lesen.</p>' : `<p class="gut"><b>${versuche === 1 ? 'Richtig!' : 'Jetzt stimmt es!'}</b> +${punkte} Punkte</p>`;
        if (g.review && it.type === 'text') txt += '<p class="dezent">Dein Satz ist nicht genau wie die Musterlösung, aber richtig gebaut. Deine Lehrkraft schaut ihn sich noch an.</p>';
        fb.innerHTML = txt;
        if (it.build) fb.appendChild(C.mdEl('Dein Satz: *' + it.build.replace(/\{(\d)\}/g, (_, i) => v[+i]) + '*'));
        if (it.fb && it.type !== 'open') fb.appendChild(C.mdEl(it.fb, 'dezent'));
        if (it.type === 'open') w.showSolution();
        if (it.type === 'open' && it.zaehlen) { const n = (String(v).match(/\b(weil|da|als|nachdem|bevor|während|damit|indem|seit|bis|sobald|obwohl)\b/gi) || []).length; fb.appendChild(h('p', { class: 'dezent' }, `Die App zählt ${n} Subjunktion(en) und ${(String(v).match(/,/g) || []).length} Komma(s) in deinem Text.`)); }
        pruefen.hidden = true; weiter.hidden = false; if (lupeBtn) lupeBtn.hidden = true;
        celebrate(box);
      } else if (!fertig) {
        const tipp = C.ERKL.hinweis(it, v, AUFTRAG[it.id], g) || ft;
        fb.append(h('p', { class: 'schlecht' }, h('b', null, 'Noch nicht richtig. '), 'Versuch es noch einmal.'), tipp ? h('div', { class: 'tipptext' }, h('span', { class: 'tipp-label' }, 'Tipp'), C.mdEl(tipp)) : '');
      } else {
        w.lock(); if (it.type !== 'text') w.showSolution();
        const erkl = C.ERKL.erklaerung(it, v, AUFTRAG[it.id]);
        fb.append(h('p', { class: 'schlecht' }, h('b', null, o.modus === 'check' ? 'Leider falsch. ' : 'Das war leider nicht richtig. '), it.type === 'text' ? '' : 'Die richtige Lösung ist grün markiert.'), erkl ? h('div', { class: 'erklaerung' }, h('span', { class: 'tipp-label' }, 'So ist es richtig'), typeof erkl === 'string' ? C.mdEl(erkl) : [erkl.vis ? VIS[erkl.vis.vis](erkl.vis) : null, C.mdEl(erkl.md)]) : '');
        pruefen.hidden = true; weiter.hidden = false; if (lupeBtn) lupeBtn.hidden = true;
      }
      speichern();
    }
    return box;
  }
  function celebrate(el) { el.classList.remove('jubel'); void el.offsetWidth; el.classList.add('jubel'); }

  /* ── Selbsteinschätzung ── */
  function renderSelf(m, ms, st, ziel, weiterBtn) {
    const key = m.id + ':' + ms.step; const werte = state.self[key] || [];
    const stufen = ['noch nicht', 'teilweise', 'sicher'];
    ziel.appendChild(aufgabeKopf(null, st.text || '**Schätze** dich selbst ein: Wie sicher bist du?', 'Selbsteinschätzung'));
    const tab = h('table', { class: 'kt-tab selbst' }, h('thead', null, h('tr', null, h('th', null, 'Ich kann …'), stufen.map((s) => h('th', { class: 'mitte' }, s)))),
      h('tbody', null, st.ziele.map((z, i) => h('tr', null, h('td', { html: C.inl(z) }), stufen.map((s, j) => h('td', { class: 'mitte' }, h('input', { type: 'radio', name: 'se' + i, 'aria-label': s, checked: werte[i] === j, onchange: () => { werte[i] = j; state.self[key] = werte; speichern(); } })))))));
    ziel.append(h('div', { class: 'tab-wrap' }, tab), h('p', { class: 'dezent' }, 'Bei „noch nicht“: Sieh dir die Erklärungen noch einmal an oder frag nach.'), h('div', { class: 'aktionen' }, weiterBtn()));
  }

  /* ── Check mit Wegen ── */
  function renderCheck(m, ms, st, ziel) {
    let c = ms.checks[st.id];
    if (!c) { c = ms.checks[st.id] = { phase: 'A', A: null, B: null, path: null }; speichern(); }
    if (c.phase === 'entscheid') return checkEntscheid(m, ms, st, c, ziel);
    if (c.phase === 'done') { ms.step++; speichern(); return S.zeigeModul(m.id); }
    const fass = c.phase === 'B' ? st.B : st.A;
    if (ms.item >= fass.length) {
      const score = fass.filter((it) => state.ans[it.id] && state.ans[it.id].ok).length;
      if (c.phase === 'A') {
        c.A = score;
        c.path = score >= st.express ? 'express' : st.ue != null && score >= st.ue ? 'ue' : 'zw';
        if (st.id === 'start' && c.path !== 'express') c.path = 'zw';
      } else { c.B = score; c.help = score < (st.ue || st.express); }
      c.phase = 'entscheid'; ms.item = 0; speichern();
      return checkEntscheid(m, ms, st, c, ziel);
    }
    ziel.appendChild(aufgabeKopf(null, st.text, (st.titel || st.nr) + (c.phase === 'B' ? ' – zweiter Versuch' : '')));
    ziel.appendChild(h('p', { class: 'zaehler' }, `Aufgabe ${ms.item + 1} von ${fass.length}`));
    const it = fass[ms.item];
    ziel.appendChild(itemRunner(it, it.id, { modus: 'check', ctx: m.id + ':' + st.id + c.phase, weiter: () => { ms.item++; speichern(); S.zeigeModul(m.id); } }));
  }
  function checkEntscheid(m, ms, st, c, ziel) {
    const zweiter = c.B != null;
    const score = zweiter ? c.B : c.A; const n = (zweiter ? st.B : st.A).length;
    let text, knopf;
    if (!zweiter && c.path === 'express') { text = `**Stark! ${score} von ${n} richtig.** Du nimmst den Expressweg.`; knopf = 'Weiter'; }
    else if (!zweiter && c.path === 'ue') { text = `**${score} von ${n} richtig.** Fast geschafft! In einer kurzen Übungsrunde festigst du das Thema. Danach kommt der Check noch einmal mit neuen Sätzen.`; knopf = 'Zur Übungsrunde'; }
    else if (!zweiter && c.path === 'zw') { text = st.id === 'start' ? `**${score} von ${n} richtig.** Wir frischen zuerst kurz die Satzglieder auf. Dann geht es los.` : `**${score} von ${n} richtig.** Kein Problem: Du bekommst das Thema noch einmal anders erklärt und übst mit leichteren Aufgaben. Danach kommt der Check noch einmal mit neuen Sätzen.`; knopf = st.id === 'start' ? 'Zur Auffrischung' : 'Zum zweiten Weg'; }
    else { text = score >= st.express ? `**Super! ${score} von ${n} richtig.** Das sitzt jetzt.` : `**${score} von ${n} richtig.** Es geht trotzdem weiter. Die Aufgaben zu diesem Thema kommen später als Wiederholungskarten noch einmal.`; knopf = 'Weiter'; }
    ziel.append(h('div', { class: 'hinweis-karte check-erg' }, h('p', { class: 'box-label' }, st.nr + ' – Ergebnis'), C.mdEl(text)), h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => {
      if (!zweiter && (c.path === 'ue' || c.path === 'zw') && (st.ueStep || st.zw)) {
        const kind = c.path === 'ue' && st.ueStep ? 'ue' : 'zw'; c.phase = 'sub'; ms.sub = { kind, step: 0 }; ms.item = 0;
      } else { c.phase = 'done'; ms.step++; ms.item = 0; }
      speichern(); S.zeigeModul(m.id);
    } }, knopf)));
  }

  /* ── Modulende ── */
  function modulFertig(m) {
    const ms = state.mod[m.id]; ms.st = 'done';
    if (m.akte && !state.badges.includes(m.id)) { state.badges.push(m.id); state.pts += 50; }
    const i = LJ.modules.indexOf(m); const next = LJ.modules[i + 1];
    if (next && state.mod[next.id].st === 'locked') state.mod[next.id].st = 'active';
    speichern();
    seite(h('section', { class: 'karte mitte' }, h('p', { class: 'abzeichen gross' }, '★'), h('h2', null, m.akte ? `Akte ${m.akte} abgeschlossen!` : `${m.kurz} abgeschlossen!`), m.akte ? h('p', null, 'Du bekommst ein Abzeichen und 50 Bonuspunkte.') : null,
      h('div', { class: 'aktionen mitte' }, next ? h('button', { class: 'btn primaer', onclick: () => S.zeigeModul(next.id) }, `Weiter mit ${next.kurz}`) : null, h('button', { class: 'btn', onclick: () => S.zeigeAkte() }, 'Zur Ermittlungsakte'))));
  }
  function zeigeRueckblick(m) {
    const seiten = [];
    const sammle = (steps) => steps.forEach((s) => { if (s.t === 'page') seiten.push(s); if (s.t === 'check' && s.zw) sammle(s.zw.steps); });
    sammle(m.steps);
    seite(band(m, { step: m.steps.length }), infoLeiste(m), h('p', { class: 'dezent' }, 'Diese Akte hast du abgeschlossen. Hier kannst du alle Erklärungen noch einmal lesen.'),
      seiten.map((s) => h('article', { class: 'material' }, s.title ? h('h3', { class: 'mat-titel', html: matTitel(s.title) }) : null, erklaerInhalt(s))),
      h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => S.zeigeAkte() }, 'Zur Ermittlungsakte')));
  }

  /* ── Formular-Modus (Probetest und Test): alle Aufgaben auf einer Seite, keine Rückmeldung ── */
  function formular(tasks, antworten, onChange) {
    return tasks.map((t) => h('section', { class: 'test-aufgabe' },
      h('div', { class: 'auftrag' }, h('div', { class: 'auftrag-nr' }, t.nr), h('div', { class: 'auftrag-txt' }, C.mdEl(t.text)), h('div', { class: 'punkte' }, `${t.punkte} P.`)),
      t.items.map((it) => {
        const w = C.widget(it, { value: antworten[it.id], onChange: () => { antworten[it.id] = w.get(); onChange(); } });
        return h('div', { class: 'item test', 'data-id': it.id }, it.prompt ? C.mdEl(it.prompt, 'prompt') : null, w.el);
      })));
  }
  function timer(startIso, minuten, onAblauf) {
    const el = h('div', { class: 'timer', role: 'timer' });
    const tick = () => {
      const rest = Math.max(0, minuten * 60 - (Date.now() - new Date(startIso).getTime()) / 1000);
      el.textContent = `⏱ ${Math.floor(rest / 60)}:${String(Math.floor(rest % 60)).padStart(2, '0')}`;
      el.classList.toggle('knapp', rest < 180);
      if (rest <= 0) { clearInterval(iv); onAblauf(); }
    };
    const iv = setInterval(() => { if (!document.body.contains(el)) return clearInterval(iv); tick(); }, 1000);
    tick(); return el;
  }

  function renderProbetest(m, ms, st, ziel) {
    const P = LJ.PROBETEST;
    if (!state.pt) state.pt = { start: null, a: {}, fertig: false };
    const pt = state.pt;
    ziel.appendChild(aufgabeKopf(st.nr, st.text));
    if (!pt.start) {
      ziel.append(h('p', null, 'Der Probetest zählt nicht für die Note. Er sieht aber aus wie der echte Test: 20 Minuten, keine Lupe, keine Rückmeldung bis zum Abgeben.'), h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => { pt.start = new Date().toISOString(); speichern(); S.zeigeModul(m.id); } }, 'Probetest starten')));
      return;
    }
    if (!pt.fertig) {
      const abgeben = () => {
        const erg = P.tasks.map((t) => C.scoreTask(t, pt.a));
        pt.fertig = true; pt.erg = erg.map((e) => e.p); pt.sum = erg.reduce((s, e) => s + e.p, 0);
        const lz = {};
        P.tasks.forEach((t, i) => {
          erg[i].detail.forEach((d) => { const it = INDEX[d.id]; const z = (it && it.lz) || t.lz; lz[z] = lz[z] || [0, 0]; lz[z][0] += d.p; lz[z][1] += d.max; });
        });
        pt.lz = lz; state.pts += pt.sum * 5;
        log('m7.probetest', null, pt.a, { ok: true }, 1, pt.sum, 'm7');
        speichern(); S.zeigeModul(m.id);
      };
      ziel.append(timer(pt.start, P.minuten, abgeben), ...formular(P.tasks, pt.a, () => speichern()), h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: async () => { if (await C.frage('Probetest jetzt abgeben?')) abgeben(); } }, 'Abgeben')));
      return;
    }
    // Ergebnis
    ziel.append(h('div', { class: 'hinweis-karte' }, h('p', { class: 'box-label' }, 'Dein Ergebnis'), h('p', { class: 'gross' }, `${pt.sum} von 20 Punkten`), h('p', { class: 'dezent' }, 'Unten siehst du jede Aufgabe mit der richtigen Lösung.')));
    P.tasks.forEach((t, i) => {
      ziel.appendChild(h('section', { class: 'test-aufgabe erg' }, h('div', { class: 'auftrag' }, h('div', { class: 'auftrag-nr' }, t.nr), h('div', { class: 'auftrag-txt' }, C.mdEl(t.text)), h('div', { class: 'punkte' }, `${pt.erg[i]} / ${t.punkte}`)),
        t.items.map((it) => { const ok = C.grade(it, pt.a[it.id]).ok; return h('div', { class: 'erg-zeile ' + (ok ? 'gut' : 'schlecht') }, h('span', { class: 'erg-ico' }, ok ? '✔' : '✘'), h('div', null, it.prompt ? C.mdEl(it.prompt) : null, h('p', { class: 'dezent', html: 'Deine Antwort: ' + C.inl(C.antwortText(it, pt.a[it.id])) }), ok ? null : h('p', { html: '<b>Lösung:</b> ' + C.inl(C.loesungText(it)) }))); })));
    });
    ziel.appendChild(h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => weiterStep(m, ms) }, 'Zum Fehlerprofil')));
  }

  function renderProfil(m, ms, st, ziel) {
    ziel.appendChild(aufgabeKopf(st.nr, st.text));
    const lz = (state.pt && state.pt.lz) || {};
    const zeilen = Object.keys(LJ.lernziele).map((k) => {
      const [p, mx] = lz[k] || [0, 0];
      const q = mx ? p / mx : null;
      const farbe = q == null ? 'grau' : q >= 0.8 ? 'gruen' : q >= 0.5 ? 'gelb' : 'rot';
      const runde = state.profil[k];
      return h('tr', null, h('td', null, LJ.lernzielKurz[k]), h('td', { class: 'mitte' }, h('span', { class: 'ampel ' + farbe, title: farbe })), h('td', { class: 'mitte' }, mx ? `${p}/${mx}` : '–'),
        h('td', null, farbe === 'gelb' || farbe === 'rot' || farbe === 'grau' ? h('button', { class: 'btn klein' + (runde && runde.fertig ? '' : ' primaer'), onclick: () => wiederholung(m, k, farbe) }, runde && runde.fertig ? 'Noch eine Runde' : 'Wiederholungsrunde') : h('span', { class: 'gut' }, 'sicher ✔')));
    });
    ziel.append(h('div', { class: 'tab-wrap' }, h('table', { class: 'kt-tab' }, h('thead', null, h('tr', null, h('th', null, 'Lernziel'), h('th', null, 'Ampel'), h('th', null, 'Punkte'), h('th', null, ''))), h('tbody', null, zeilen))),
      h('p', { class: 'dezent' }, 'Grün ab 80 %, gelb ab 50 %, sonst rot. Eine Wiederholungsrunde hat 6 Aufgaben zu diesem Lernziel.'),
      LJ.uebung ? h('div', { class: 'hinweis-karte' }, h('p', { class: 'box-label' }, 'Neu: Übungsakte'), C.mdEl('Auf deiner Übersicht ist jetzt die **Übungsakte** frei. Dort übst du gezielt die Aufgaben aus dem Probetest, die noch nicht geklappt haben – mit Erklärung, Übungen und Abschluss-Check.'), h('button', { class: 'btn', onclick: () => S.zeigeUebungsakte() }, 'Zur Übungsakte')) : null,
      h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => weiterStep(m, ms) }, 'Weiter')));
  }
  function wiederholung(m, lz, farbe) {
    const nr = ((state.profil[lz] && state.profil[lz].n) || 0) + 1;
    const kand = POOL.filter((p) => p.lz === lz);
    const offen = kand.filter((p) => !(state.ans[p.id] && state.ans[p.id].ok && state.ans[p.id].n === 1));
    const ids = C.shuffle(offen.length >= 6 ? offen : kand, code + lz + nr).slice(0, 6).map((p) => p.id);
    state.profil[lz] = { n: nr, ids, item: 0, fertig: false, rot: farbe === 'rot' };
    speichern(); zeigeWiederholung(m, lz);
  }
  const ERKL = { LZ1: 'M5', LZ2: 'M8', LZ3: 'M14', LZ4: 'M17', LZ5: 'M11', LZ6: 'M20', LZ7: 'M20' };
  function findePage(mnr) { for (const m of LJ.modules) { const such = (steps) => { for (const s of steps) { if (s.t === 'page' && s.title && s.title.startsWith(mnr + ' ')) return s; if (s.t === 'check' && s.zw) { const r = such(s.zw.steps); if (r) return r; } } return null; }; const r = such(m.steps); if (r) return r; } return null; }
  function zeigeWiederholung(m, lz) {
    const r = state.profil[lz];
    if (r.item >= r.ids.length) { r.fertig = true; speichern(); return S.zeigeModul(m.id); }
    const inhalt = h('div', { class: 'schritt' });
    seite(band(m, state.mod[m.id]), inhalt);
    inhalt.appendChild(aufgabeKopf(null, `**Wiederholungsrunde:** ${LJ.lernzielKurz[lz]}`, null));
    if (r.rot && r.item === 0) { const p = findePage(ERKL[lz]); if (p) inhalt.appendChild(h('details', { class: 'ziele', open: true }, h('summary', null, 'Noch einmal erklärt: ' + matTitel(p.title).replace(/<[^>]+>/g, '')), erklaerInhalt(p))); }
    inhalt.appendChild(h('p', { class: 'zaehler' }, `Übung ${r.item + 1} von ${r.ids.length}`));
    const id = r.ids[r.item];
    inhalt.appendChild(itemRunner(INDEX[id], `r${r.n}:${lz}:${id}`, { modus: 'lernen', auftrag: true, ctx: 'profil', weiter: () => { r.item++; speichern(); zeigeWiederholung(m, lz); } }));
  }

  /* ── Übungsakte nach dem Probetest ── */
  const ueFrei = () => !!(state.pt && state.pt.fertig);
  function ueStand() { if (!state.ue) state.ue = {}; return state.ue; }
  function ueMuss(i) { const t = LJ.PROBETEST.tasks[i]; return !!(state.pt && state.pt.erg && t && state.pt.erg[i] < t.punkte); }
  S.ueZusammenfassung = function (st) { // auch für die Lehrkraft
    const pt = st && st.pt; if (!pt || !pt.fertig || !LJ.uebung) return null;
    const muss = LJ.uebung.themen.filter((t, i) => pt.erg && pt.erg[i] < LJ.PROBETEST.tasks[i].punkte);
    const ue = st.ue || {};
    return { muss: muss.length, geschafft: muss.filter((t) => ue[t.nr] && ue[t.nr].geschafft).length, freiwillig: LJ.uebung.themen.filter((t) => !muss.includes(t) && ue[t.nr] && ue[t.nr].geschafft).length };
  };
  function uebungsKarte() {
    if (!LJ.uebung) return null;
    if (!ueFrei()) return h('section', { class: 'karte ue-karte gesperrt' }, h('h3', null, '🔒 Übungsakte'), h('p', { class: 'dezent' }, 'Wird frei, sobald du den Probetest im Abschlussfall abgegeben hast. Dann übst du hier gezielt die Themen, die im Probetest noch nicht geklappt haben.'));
    const z = S.ueZusammenfassung(state);
    return h('section', { class: 'karte ue-karte' }, h('h3', null, 'Übungsakte'),
      h('p', null, z.muss ? `Im Probetest hat bei ${z.muss} ${z.muss === 1 ? 'Thema' : 'Themen'} noch nicht alles geklappt. Davon hast du ${z.geschafft} geschafft.` : 'Im Probetest hattest du überall die volle Punktzahl. Du kannst trotzdem jedes Thema freiwillig üben.'),
      h('button', { class: 'btn ' + (z.muss > z.geschafft ? 'primaer' : ''), onclick: () => S.zeigeUebungsakte() }, z.muss > z.geschafft ? (Object.keys(state.ue || {}).length ? 'Weiter üben' : 'Jetzt üben') : 'Übungsakte öffnen'));
  }
  S.zeigeUebungsakte = function () {
    if (!ueFrei()) return S.zeigeAkte();
    const ue = ueStand();
    const zeilen = LJ.uebung.themen.map((t, i) => {
      const r = ue[t.nr]; const muss = ueMuss(i); const P = LJ.PROBETEST.tasks[i];
      const status = r && r.geschafft ? h('span', { class: 'pill gut' }, 'geschafft ✓') : muss ? h('span', { class: 'pill warn' }, 'Das solltest du üben') : h('span', { class: 'pill dezent' }, 'freiwillig');
      const lab = r && r.geschafft && r.phase === 'fertig' ? 'Noch einmal üben' : r && r.phase === 'fertig' ? 'Noch eine Runde' : r && r.phase ? 'weitermachen' : 'beginnen';
      return h('li', { class: 'akte-k ' + (r && r.geschafft ? 'done' : muss ? 'active' : '') },
        h('div', { class: 'akte-nr' }, t.nr),
        h('div', { class: 'akte-txt' }, h('span', { class: 'akte-label' }, `Probetest Aufgabe ${t.nr} · ${state.pt.erg[i]} von ${P.punkte} Punkten`), h('b', null, t.titel), status),
        h('div', { class: 'akte-st' }, h('button', { class: 'btn ' + (muss && !(r && r.geschafft) ? 'primaer' : ''), onclick: () => ueThemaStart(t) }, lab)));
    });
    seite(h('section', { class: 'band' }, h('div', { class: 'band-nr' }, 'Ü'), h('div', { class: 'band-txt' }, h('p', { class: 'band-label' }, 'Übungsakte'), h('h2', null, 'Gezielt üben nach dem Probetest'), h('p', { class: 'band-frage' }, 'Was hat im Probetest noch nicht geklappt – und wie bekommst du es sicher hin?'))),
      h('section', { class: 'karte' }, C.mdEl('Jedes Thema gehört zu einer Aufgabe aus dem Probetest. So gehst du vor:\n1. **Lies** die Erklärung noch einmal.\n2. **Übe** mit den Aufgaben. Du hast wie immer zwei Versuche.\n3. **Zeig** im Abschluss-Check, dass du es kannst. Hier gibt es nur einen Versuch.\n\nFang mit den Themen an, die mit „Das solltest du üben“ markiert sind.'),
        h('ol', { class: 'akten' }, zeilen)),
      h('div', { class: 'aktionen' }, h('button', { class: 'btn', onclick: () => S.zeigeAkte() }, '← Zur Ermittlungsakte')));
  };
  function uePool(t) {
    const F = LJ.FUNKTIONEN.join('|'), FO = LJ.FORMEN.join('|'), G = LJ.GLIED.join('|');
    const passt = (it, lz) => {
      const o = (it.options || []).join('|');
      switch (t.typ) {
        case 'tap': return it.type === 'tap' && lz === 'LZ1';
        case 'fn': return it.type === 'choice' && o === F && lz !== 'LZ3';
        case 'form': return it.type === 'choice' && o === FO;
        case 'advsatz': return lz === 'LZ3' && (it.type === 'tap' || (it.type === 'choice' && o === F));
        case 'comma': return it.type === 'comma';
        case 'glied': return it.type === 'choice' && o === G;
        case 'text': return (lz === 'LZ6' || lz === 'LZ7') && (it.type === 'text' || it.type === 'order');
        default: return false;
      }
    };
    return POOL.filter((p) => INDEX[p.id] && passt(INDEX[p.id], p.lz)).map((p) => p.id);
  }
  function ueThemaStart(t) {
    const ue = ueStand(); const alt = ue[t.nr];
    if (alt && alt.phase && alt.phase !== 'fertig') return zeigeThema(t);
    const runde = alt ? (alt.runde || 1) + 1 : 1;
    const benutzt = alt ? alt.benutzt || [] : [];
    const pool = uePool(t).filter((id) => !benutzt.includes(id));
    let ids, ck;
    if (runde === 1) {
      const falsch = C.shuffle(pool.filter((id) => { const a = state.ans[id]; return a && (!a.ok || a.n > 1); }), code + t.nr).slice(0, 2);
      ids = [...falsch, ...t.ue.map((it) => it.id)];
      ck = t.ck.map((it) => it.id);
    } else {
      const mix = C.shuffle(pool, code + t.nr + runde);
      ids = mix.slice(0, 5); ck = mix.slice(5, 8);
      if (ids.length < 5) ids = ids.concat(C.shuffle(t.ue.map((it) => it.id), code + runde).slice(0, 5 - ids.length));
      if (ck.length < 3) ck = ck.concat(C.shuffle(t.ck.map((it) => it.id), code + runde + 'c').slice(0, 3 - ck.length));
    }
    ue[t.nr] = { runde, phase: 'merken', seite: 0, ids, item: 0, ck, citem: 0, cok: 0, geschafft: !!(alt && alt.geschafft), benutzt: benutzt.concat(ids, ck) };
    speichern(); zeigeThema(t);
  }
  function zeigeThema(t) {
    const r = ueStand()[t.nr];
    const inhalt = h('div', { class: 'schritt' });
    const kopfT = h('section', { class: 'band' }, h('div', { class: 'band-nr' }, 'Ü' + t.nr), h('div', { class: 'band-txt' }, h('p', { class: 'band-label' }, `Übungsakte · Runde ${r.runde}`), h('h2', null, t.titel), h('p', { class: 'band-frage' }, r.phase === 'merken' ? '1. Noch einmal erklärt' : r.phase === 'ueben' ? '2. Üben' : r.phase === 'check' ? '3. Abschluss-Check' : 'Ergebnis')));
    seite(kopfT, inhalt, h('div', { class: 'aktionen' }, h('button', { class: 'btn text', onclick: () => S.zeigeUebungsakte() }, '← Zur Übungsakte')));
    if (r.phase === 'merken') {
      const seiten = (LJ.merkblatt || []).filter((m) => t.merken.includes(m.titel));
      inhalt.appendChild(aufgabeKopf(null, '**Lies** dir die Erklärung noch einmal genau durch. **Klicke** dich mit „Weiter“ durch die Seiten.'));
      const los = () => h('button', { type: 'button', class: 'btn primaer', onclick: () => { r.phase = 'ueben'; speichern(); zeigeThema(t); } }, 'Gelesen – zu den Übungen');
      if (!seiten.length) { r.phase = 'ueben'; speichern(); return zeigeThema(t); }
      const flach = [];
      seiten.forEach((m) => (m.seiten || [{ titel: m.titel, blocks: m.blocks }]).forEach((x) => flach.push(x)));
      inhalt.appendChild(pager(flach, { start: r.seite, onSeite: (i) => { if (r.seite !== i) { r.seite = i; speichern(); } }, fertig: los }));
      return;
    }
    if (r.phase === 'ueben') {
      if (r.item >= r.ids.length) { r.phase = 'check'; speichern(); return zeigeThema(t); }
      inhalt.appendChild(h('p', { class: 'zaehler' }, `Übung ${r.item + 1} von ${r.ids.length}`));
      const id = r.ids[r.item];
      inhalt.appendChild(itemRunner(INDEX[id], `u${r.runde}:${t.nr}:${id}`, { modus: 'lernen', auftrag: true, ctx: 'uebung', weiter: () => { r.item++; speichern(); zeigeThema(t); } }));
      return;
    }
    if (r.phase === 'check') {
      if (r.citem >= r.ck.length) {
        const n = r.ck.length; const noetig = Math.ceil((2 * n) / 3);
        r.phase = 'fertig'; r.ergebnis = r.cok; if (r.cok >= noetig) r.geschafft = true;
        speichern(); return zeigeThema(t);
      }
      if (r.citem === 0) inhalt.appendChild(h('div', { class: 'hinweis-karte' }, h('p', { class: 'box-label' }, 'Abschluss-Check'), C.mdEl(`Jetzt zeigst du, dass du es kannst: ${r.ck.length} Aufgaben, **je ein Versuch**, keine Lupe. Wenn du mindestens ${Math.ceil((2 * r.ck.length) / 3)} richtig hast, ist das Thema geschafft.`)));
      inhalt.appendChild(h('p', { class: 'zaehler' }, `Check ${r.citem + 1} von ${r.ck.length}`));
      const id = r.ck[r.citem];
      inhalt.appendChild(itemRunner(INDEX[id], `uc${r.runde}:${t.nr}:${id}`, { modus: 'check', auftrag: true, ctx: 'uebung', onResult: (ok) => { if (ok) r.cok++; }, weiter: () => { r.citem++; speichern(); zeigeThema(t); } }));
      return;
    }
    // Ergebnis
    const n = r.ck.length; const ok = r.ergebnis >= Math.ceil((2 * n) / 3);
    inhalt.append(h('div', { class: 'hinweis-karte' + (ok ? ' fertig' : '') }, h('p', { class: 'box-label' }, ok ? 'Thema geschafft!' : 'Noch nicht ganz'),
      h('p', { class: 'gross' }, `${r.ergebnis} von ${n} richtig`),
      C.mdEl(ok ? 'Stark! Dieses Thema sitzt jetzt. Nimm dir das nächste Thema in der Übungsakte vor.' : 'Das klappt noch nicht sicher. Mach noch eine Runde: Du liest die Erklärung noch einmal und bekommst neue Übungen.')),
      h('div', { class: 'aktionen' }, ok ? null : h('button', { class: 'btn primaer', onclick: () => ueThemaStart(t) }, 'Noch eine Runde'), h('button', { class: 'btn' + (ok ? ' primaer' : ''), onclick: () => S.zeigeUebungsakte() }, 'Zur Übungsakte')));
    if (ok) celebrate(inhalt.firstChild);
  }

  /* ── Schreibwerkstatt „Der Fall geht weiter“ (nach Abschlussfall + Übungsakte) ── */
  function swFehlt() {
    const f = [];
    if (!state.fertig) f.push('den Abschlussfall lösen');
    if (LJ.uebung) {
      if (!ueFrei()) f.push('den Probetest abgeben');
      else { const z = S.ueZusammenfassung(state); if (z && z.muss > z.geschafft) f.push(`in der Übungsakte ${z.muss - z.geschafft === 1 ? 'ein Thema' : (z.muss - z.geschafft) + ' Themen'} schaffen`); }
    }
    return f;
  }
  function swStand() { if (!state.sw) state.sw = { schritt: 1, max: 1, seite: 0, item: 0, plan: {}, werkzeuge: [], text: '', analyse: {}, feedback: '', profi: '', fertig: false }; return state.sw; }
  function schreibKarte() {
    if (!LJ.schreib) return null;
    const fehlt = swFehlt();
    if (fehlt.length) return h('section', { class: 'karte ue-karte gesperrt' }, h('h3', null, '🔒 Sonderermittlung: Der Fall geht weiter'), h('p', { class: 'dezent' }, `Eine Schreibwerkstatt für alle, die mit allem fertig sind. Dafür musst du noch ${fehlt.join(' und ')}.`));
    const sw = state.sw;
    return h('section', { class: 'karte ue-karte sw-karte' }, h('h3', null, '✎ Sonderermittlung: Der Fall geht weiter'),
      h('p', null, sw && sw.fertig ? 'Deine Krimiszene ist fertig – Abzeichen „Krimiautorin / Krimiautor“ erhalten! Du kannst sie jederzeit ansehen oder einen Profi-Zusatz schreiben.' : 'Du hast alles geschafft. Jetzt wechselst du die Seite: Du wirst Krimiautorin oder Krimiautor und schreibst eine eigene spannende Szene.'),
      h('button', { class: 'btn ' + (sw && sw.fertig ? '' : 'primaer'), onclick: () => S.zeigeSchreib() }, sw && sw.fertig ? 'Szene ansehen' : sw ? 'weiterschreiben' : 'Schreibwerkstatt öffnen'));
  }
  const SCHRITTE = ['Werkzeuge', 'Planen', 'Schreiben', 'Überarbeiten', 'Vorlesen'];
  const SUBJ_ADV = ['als', 'während', 'bevor', 'nachdem', 'weil', 'da', 'damit', 'indem', 'obwohl', 'sodass', 'bis', 'seit', 'seitdem', 'wenn', 'wo', 'sobald', 'solange', 'ehe', 'falls'];
  const SUBJ_KOMMA = ['weil', 'damit', 'nachdem', 'bevor', 'während', 'obwohl', 'indem', 'dass', 'ob', 'sodass', 'sobald', 'seitdem', 'als'];
  const ARTIKEL = ['der', 'die', 'das', 'dem', 'den', 'des', 'ein', 'eine', 'einem', 'einen', 'einer', 'eines', 'zum', 'zur', 'meinem', 'meiner', 'seinem', 'seiner', 'ihrem', 'ihrer', 'unserer', 'unserem', 'diesem', 'dieser', 'jenem', 'morgen', 'heute', 'gestern', 'dahin', 'hierher', 'jetzt', 'zu', 'nach', 'in', 'an', 'auf'];
  S.swAnalyse = function (text) {
    const saetze = String(text || '').replace(/\s+/g, ' ').trim().replace(/([.!?…])\s+(?=[„"A-ZÄÖÜ])/g, '$1\u0001').split('\u0001').filter((x) => x.trim());
    let woerter = 0; const funde = []; const hinweise = []; let anfang = 0; const verschieden = new Set();
    saetze.forEach((satz, si) => {
      const tok = satz.replace(/[„“"»«]/g, ' ').replace(/([,;:.!?…–])/g, ' $1 ').split(/\s+/).filter(Boolean);
      const w = tok.filter((t) => /[A-Za-zÄÖÜäöüß]/.test(t)); woerter += w.length;
      const frage = /\?\s*$/.test(satz);
      let hatKomma = tok.includes(',');
      tok.forEach((t, i) => {
        const lw = t.toLowerCase(); const vor = i > 0 ? tok[i - 1].toLowerCase() : null; const nach = (tok[i + 1] || '').toLowerCase();
        const praep = ['während', 'bis', 'seit'].includes(lw) && ARTIKEL.includes(nach);
        const amAnfang = i === 0 || (i === 1 && /^[–-]$/.test(tok[0]));
        if (SUBJ_ADV.includes(lw) && !praep && !(lw === 'wo' && frage) && (amAnfang || vor === ',' || vor === 'und' || vor === 'oder')) {
          funde.push({ si, satz, wort: t, key: si + ':' + i + ':' + lw }); verschieden.add(lw); if (amAnfang) anfang++;
          if (amAnfang && !hatKomma) hinweise.push(`Nach dem Nebensatz am Satzanfang fehlt vielleicht ein Komma: „${satz.slice(0, 60)}${satz.length > 60 ? ' …' : ''}“`);
        }
        if (!amAnfang && SUBJ_KOMMA.includes(lw) && !praep && vor && ![',', 'und', 'oder', 'sondern', 'aber', 'so', 'als', 'auch', 'nur', 'gerade', 'genau', 'kurz', 'lange', 'schon', 'noch', 'erst'].includes(vor) && !(lw === 'als' && (/er$/.test(vor) || ['anders', 'mehr', 'nichts', 'niemand', 'eher', 'lieber', 'sowohl'].includes(vor)))) {
          const k = Math.max(0, i - 3); hinweise.push(`Vor „${t}“ fehlt vielleicht ein Komma: „… ${tok.slice(k, i + 3).join(' ').replace(/ ([,.!?])/g, '$1')} …“`);
        }
      });
    });
    return { woerter, saetze, funde, hinweise, anfang, verschieden: verschieden.size, anzahl: funde.length };
  };
  function ermittlerliste(text) {
    const a = S.swAnalyse(text); const Z = LJ.schreib.ziele;
    const zeile = (ok, txt) => h('li', { class: ok ? 'ok' : '' }, h('span', { class: 'haken' }, ok ? '✓' : '○'), txt);
    return h('div', { class: 'sw-liste' }, h('p', { class: 'box-label' }, 'Deine Ermittlerliste'),
      h('ul', null,
        zeile(a.woerter >= Z.woerter, `${a.woerter} von mindestens ${Z.woerter} Wörtern`),
        zeile(a.anzahl >= Z.saetze, `${a.anzahl} von mindestens ${Z.saetze} Adverbialsätzen`),
        zeile(a.verschieden >= Z.verschieden, `${a.verschieden} von mindestens ${Z.verschieden} verschiedenen Subjunktionen`),
        zeile(a.anfang >= Z.anfang, `${a.anfang} von mindestens ${Z.anfang} Adverbialsätzen am Satzanfang`),
        zeile(!a.hinweise.length, a.hinweise.length ? `${a.hinweise.length} ${a.hinweise.length === 1 ? 'Stelle' : 'Stellen'} beim Komma prüfen` : 'Kommas: keine verdächtigen Stellen')),
      a.hinweise.length ? h('details', { class: 'sw-hinw' }, h('summary', null, 'Komma-Stellen anzeigen'), h('ul', null, a.hinweise.map((x) => h('li', null, x)))) : null,
      h('p', { class: 'dezent klein' }, 'Die Liste zählt Subjunktionen. Ob es wirklich Adverbialsätze sind, prüfst du in Schritt 4 selbst.'));
  }
  function swListeOk(text) { const a = S.swAnalyse(text); const Z = LJ.schreib.ziele; return a.woerter >= Z.woerter && a.anzahl >= Z.saetze && a.verschieden >= Z.verschieden && a.anfang >= Z.anfang; }
  function swTextfeld(sw, feld, rows, liste) {
    const box = h('div', null);
    const ta = h('textarea', { class: 'eingabe gross sw-text', rows, spellcheck: 'true', placeholder: 'Schreibe hier …' });
    ta.value = sw[feld] || '';
    const listeEl = h('div', null, liste ? ermittlerliste(ta.value) : null);
    let tm;
    ta.addEventListener('input', () => { sw[feld] = ta.value; clearTimeout(tm); tm = setTimeout(() => { speichern(); if (liste) { listeEl.innerHTML = ''; listeEl.appendChild(ermittlerliste(ta.value)); } }, 600); });
    box.append(h('div', { class: liste ? 'sw-schreib' : '' }, ta, liste ? listeEl : null));
    return box;
  }
  S.zeigeSchreib = function (zu) {
    if (swFehlt().length) return S.zeigeAkte();
    const sw = swStand(); const L = LJ.schreib;
    if (zu) { sw.schritt = zu; speichern(); }
    const stepper = h('ol', { class: 'sw-stepper' }, SCHRITTE.map((t, i) => h('li', { class: (i + 1 === sw.schritt ? 'aktiv ' : '') + (i + 1 <= sw.max ? 'erreicht' : '') },
      h('button', { type: 'button', disabled: i + 1 > sw.max, onclick: () => S.zeigeSchreib(i + 1) }, h('span', { class: 'sw-nr' }, String(i + 1)), t))));
    const inhalt = h('div', { class: 'schritt' });
    const weiter = (n) => { sw.schritt = n; sw.max = Math.max(sw.max, n); speichern(); S.zeigeSchreib(); };
    seite(h('section', { class: 'band' }, h('div', { class: 'band-nr' }, '✎'), h('div', { class: 'band-txt' }, h('p', { class: 'band-label' }, 'Sonderermittlung · Schreibwerkstatt'), h('h2', null, L.titel), h('p', { class: 'band-frage' }, L.leitfrage))),
      stepper, inhalt, h('div', { class: 'aktionen' }, h('button', { class: 'btn text', onclick: () => S.zeigeAkte() }, '← Zur Übersicht')));
    if (sw.schritt === 1) {
      if (!sw.p1lesen) {
        inhalt.appendChild(pager(L.seiten, { start: sw.seite || 0, onSeite: (i) => { if (sw.seite !== i) { sw.seite = i; speichern(); } }, fertig: () => h('button', { type: 'button', class: 'btn primaer', onclick: () => { sw.p1lesen = true; speichern(); S.zeigeSchreib(); } }, 'Werkzeuge ausprobieren') }));
        return;
      }
      if (sw.item < L.items.length) {
        inhalt.appendChild(h('p', { class: 'zaehler' }, `Werkzeug-Training: Aufgabe ${sw.item + 1} von ${L.items.length}`));
        const it = L.items[sw.item];
        inhalt.appendChild(itemRunner(it, 'sw:' + it.id, { modus: 'lernen', auftrag: true, ctx: 'schreib', weiter: () => { sw.item++; speichern(); S.zeigeSchreib(); } }));
        if (sw.item > 0) inhalt.appendChild(h('details', { class: 'sw-merk' }, h('summary', null, 'Die vier Werkzeuge noch einmal ansehen'), ...renderBlocks(L.seiten[1].blocks)));
        return;
      }
      inhalt.append(h('div', { class: 'hinweis-karte fertig' }, h('p', { class: 'box-label' }, 'Werkzeug-Training geschafft'), C.mdEl('Du kennst jetzt die vier Werkzeuge. Als Nächstes **planst** du deine eigene Krimiszene.')),
        h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => weiter(2) }, 'Weiter zu Schritt 2: Planen')));
      return;
    }
    if (sw.schritt === 2) {
      inhalt.appendChild(aufgabeKopf(null, '**Wähle** eine Ausgangslage für deine Krimiszene.'));
      const szen = h('div', { class: 'sw-szenarien' }, L.szenarien.map((x) => h('button', { type: 'button', class: 'sw-szen' + (sw.szenario === x.id ? ' gewaehlt' : ''), onclick: () => { sw.szenario = x.id; speichern(); S.zeigeSchreib(); } }, h('b', null, `${x.id} · ${x.titel}`), h('span', null, x.text))));
      inhalt.appendChild(szen);
      inhalt.appendChild(aufgabeKopf(null, '**Plane** deine Szene. **Notiere** in Stichworten:'));
      const felder = L.plan.map((f) => { const ta = h('textarea', { class: 'eingabe', rows: 2, placeholder: 'Stichworte …' }); ta.value = sw.plan[f.id] || ''; let tm; ta.addEventListener('input', () => { sw.plan[f.id] = ta.value; clearTimeout(tm); tm = setTimeout(speichern, 600); }); return h('label', { class: 'sw-feld' }, h('span', null, f.label), ta); });
      inhalt.append(...felder);
      inhalt.appendChild(h('div', { class: 'sw-feld' }, h('span', null, 'Welche Werkzeuge setzt du ein? (Den spannendsten Moment machst du mit der Zeitlupe.)'),
        h('div', { class: 'sw-chips' }, L.werkzeuge.map((w) => { const an = sw.werkzeuge.includes(w); return h('button', { type: 'button', class: 'chip' + (an ? ' an' : ''), onclick: () => { sw.werkzeuge = an ? sw.werkzeuge.filter((x) => x !== w) : sw.werkzeuge.concat(w); speichern(); S.zeigeSchreib(); } }, (an ? '✓ ' : '') + w); }))));
      inhalt.appendChild(h('div', { class: 'box box-tipp' }, h('span', { class: 'box-label' }, 'Tipp · So planst du gut'), C.mdEl('- Plane nur **eine** Szene, nicht den ganzen Fall.\n- Der spannendste Moment ist das Herz deiner Szene – dort setzt du die Zeitlupe ein.\n- Ein Cliffhanger am Ende ist erlaubt (und spannend).')));
      inhalt.appendChild(h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => { if (!sw.szenario) return toast('Wähle zuerst eine Ausgangslage.'); if (!(sw.plan.hoehe || '').trim()) return toast('Notiere zuerst deinen spannendsten Moment.'); weiter(3); } }, 'Plan fertig – weiter zu Schritt 3: Schreiben')));
      return;
    }
    const planInfo = () => { const s0 = L.szenarien.find((x) => x.id === sw.szenario); return h('details', { class: 'sw-merk' }, h('summary', null, 'Dein Plan'), s0 ? C.mdEl(`**${s0.titel}:** ${s0.text}`) : null, h('ul', null, L.plan.map((f) => h('li', null, h('b', null, f.label + ' '), sw.plan[f.id] || '–'))), sw.werkzeuge.length ? h('p', null, h('b', null, 'Werkzeuge: '), sw.werkzeuge.join(', ')) : null); };
    if (sw.schritt === 3) {
      inhalt.append(aufgabeKopf(null, '**Schreibe** deine Krimiszene (ca. 250 bis 350 Wörter). **Erzähle** im Präteritum. **Setze** die Werkzeuge gezielt ein – vor allem im spannendsten Moment.'), planInfo(),
        h('details', { class: 'sw-merk' }, h('summary', null, 'Die vier Werkzeuge'), ...renderBlocks(L.seiten[1].blocks)),
        swTextfeld(sw, 'text', 16, true),
        h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: async () => { if (!swListeOk(sw.text) && !await C.frage('Deine Ermittlerliste ist noch nicht vollständig. Trotzdem weiter zum Überarbeiten?')) return; weiter(4); } }, 'Weiter zu Schritt 4: Überarbeiten')));
      return;
    }
    if (sw.schritt === 4) {
      const a = S.swAnalyse(sw.text);
      const OPT = [...LJ.FUNKTIONEN, 'andere Funktion (z. B. obwohl)', 'kein Adverbialsatz'];
      inhalt.appendChild(aufgabeKopf(null, '**Prüfe** deine Adverbialsätze. Hier steht jeder Satz, in dem die App eine Subjunktion gefunden hat. **Bestimme** jeweils die Funktion des Adverbialsatzes – oder wähle „kein Adverbialsatz“ (z. B. bei einem *dass*-Satz).'));
      const zaehl = () => { const c = {}; a.funde.forEach((f) => { const v = sw.analyse[f.satz + '|' + f.wort.toLowerCase()]; if (v && v !== 'kein Adverbialsatz') c[v] = (c[v] || 0) + 1; }); return c; };
      const ueberblick = h('p', { class: 'sw-ueberblick' });
      const malen = () => { const c = zaehl(); ueberblick.innerHTML = ''; ueberblick.append(h('b', null, 'Deine Funktionen: '), ...LJ.FUNKTIONEN.map((f) => h('span', { class: 'chip' + (c[f] ? ' an' : '') }, `${f} ${c[f] || 0}`))); };
      if (!a.funde.length) inhalt.appendChild(h('p', { class: 'dezent' }, 'Die App hat in deinem Text noch keine Adverbialsätze gefunden. Geh zurück zu Schritt 3 und baue welche ein.'));
      inhalt.appendChild(h('ol', { class: 'sw-analyse' }, a.funde.map((f) => {
        const key = f.satz + '|' + f.wort.toLowerCase();
        const markiert = C.esc(f.satz).replace(new RegExp('(^|[^A-Za-zÄÖÜäöüß])(' + f.wort + ')(?=[^A-Za-zÄÖÜäöüß]|$)'), '$1<mark>$2</mark>');
        const sel = h('select', { onchange: (e) => { sw.analyse[key] = e.target.value; speichern(); malen(); } }, h('option', { value: '' }, '– Funktion wählen –'), OPT.map((o) => h('option', { value: o, selected: sw.analyse[key] === o }, o)));
        return h('li', null, h('p', { html: markiert }), sel);
      })));
      malen(); inhalt.appendChild(ueberblick);
      inhalt.appendChild(aufgabeKopf(null, 'Überarbeite jetzt deine Szene:\n1. Fehlt eine Funktion ganz? **Baue** mindestens einen Adverbialsatz mit einer neuen Funktion ein.\n2. **Suche** den spannendsten Moment deiner Szene. **Dehne** ihn: **Ergänze** dort mindestens zwei weitere Adverbiale oder Adverbialsätze (Zeitlupe).\n3. **Geh** die Komma-Stellen der Ermittlerliste durch und **verbessere**, wo nötig.'));
      inhalt.append(swTextfeld(sw, 'text', 16, true),
        h('p', { class: 'dezent' }, 'Wenn du neue Adverbialsätze eingebaut hast, lade diese Seite über „Neu prüfen“ neu – dann erscheinen sie oben in der Liste.'),
        h('div', { class: 'aktionen' }, h('button', { class: 'btn', onclick: () => S.zeigeSchreib() }, 'Neu prüfen'), h('button', { class: 'btn primaer', onclick: () => weiter(5) }, 'Weiter zu Schritt 5: Vorlesen')));
      return;
    }
    // Schritt 5
    inhalt.append(aufgabeKopf(null, '**Lies** deine Szene einer anderen Krimiautorin, einem anderen Krimiautor oder deiner Lehrkraft vor. **Lass** dir Rückmeldung geben:'),
      h('ul', { class: 'sw-fragen' }, L.rueckfragen.map((q) => h('li', null, q))),
      h('details', { class: 'sw-merk', open: true }, h('summary', null, 'Deine Szene'), h('div', { class: 'sw-lesen' }, ...String(sw.text || '').split(/\n+/).filter(Boolean).map((p) => h('p', null, p)))),
      aufgabeKopf(null, '**Notiere** die wichtigste Rückmeldung und **schließe** deine Szene ab.'), swTextfeld(sw, 'feedback', 3, false));
    if (!sw.fertig) {
      inhalt.appendChild(h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => { if (!(sw.feedback || '').trim()) return toast('Notiere zuerst die wichtigste Rückmeldung.'); sw.fertig = true; sw.fertigAm = new Date().toISOString(); if (!state.badges.includes('krimi')) { state.badges.push('krimi'); state.pts += 50; } speichern(true); S.zeigeSchreib(); } }, 'Szene abschließen')));
      return;
    }
    const k = h('div', { class: 'hinweis-karte fertig' }, h('p', { class: 'box-label' }, 'Abzeichen erhalten'), h('p', { class: 'gross' }, '✎ Krimiautorin / Krimiautor'), C.mdEl('Deine Szene ist abgeschlossen. Deine Lehrkraft kann sie jetzt lesen.'));
    inhalt.append(k, h('h3', null, 'Profi-Zusatz (wenn noch Zeit ist)'), C.mdEl('- **Schreibe** dieselbe Szene noch einmal aus der Sicht des Täters oder der Täterin. Was verrät dieser Blick – und was nicht?\n- Oder: **Schreibe** eine zweite, kürzere Szene, die direkt an deinen Cliffhanger anschließt.'), swTextfeld(sw, 'profi', 10, true));
    celebrate(k);
  };

  /* ── Profi-Akten ── */
  S.zeigeProfi = function (p) {
    const fertigIds = p.items.filter((it) => state.ans[it.id] && state.ans[it.id].fertig).length;
    if (fertigIds >= p.items.length) { state.profi[p.nr] = true; speichern(); }
    const idx = Math.min(fertigIds, p.items.length - 1);
    const it = p.items[idx];
    const inhalt = h('div', { class: 'schritt' });
    seite(h('section', { class: 'band hell' }, h('div', { class: 'band-nr' }, '★'), h('div', { class: 'band-txt' }, h('p', { class: 'band-label' }, 'Profi-Akte'), h('h2', null, 'Für Profis'))), inhalt);
    inhalt.appendChild(aufgabeKopf(null, p.text));
    if (fertigIds >= p.items.length) { inhalt.append(h('p', { class: 'gut' }, 'Profi-Akte erledigt!'), h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => S.zeigeAkte() }, 'Zur Ermittlungsakte'))); return; }
    inhalt.appendChild(itemRunner(it, it.id, { modus: 'lernen', ctx: 'profi', weiter: () => S.zeigeProfi(p) }));
  };

  /* ── Merkblatt ── */
  S.zeigeMerkblatt = function (zurueck) {
    const themen = LJ.merkblatt || [];
    const zurueckBtn = () => h('button', { class: 'btn', onclick: () => (zurueck ? S.zeigeModul(zurueck) : S.zeigeAkte()) }, '← Zurück');
    seite(h('div', { class: 'merkblatt' },
      h('div', { class: 'aktionen nodruck' }, zurueckBtn(), h('button', { class: 'btn primaer', onclick: () => C.drucken() }, 'Alle Themen drucken / als PDF speichern')),
      h('h1', null, 'Merkblatt: Adverbiale und Adverbialsätze'),
      h('p', { class: 'dezent nodruck' }, 'Wähle oben ein Thema oder blättere mit „Weiter“. Beim Drucken kommen alle Themen untereinander aufs Papier.'),
      h('div', { class: 'nur-bildschirm' }, pager(themen, { fertig: zurueckBtn })),
      h('div', { class: 'nur-druck' }, themen.map((t) => h('section', { class: 'mb-thema' }, h('h2', { html: C.inl(t.titel) }), renderBlocks(t.blocks))))));
  };

  /* ── Pausenspiel (nur nach Abgabe des Tests) ── */
  S.zeigeSpiel = function () {
    if (!(info.test && info.test.submitted_at) || !window.SPIEL) return S.zeigeAkte();
    seite(h('section', { class: 'karte mitte' }, h('h2', null, 'Pausenspiel: Blöcke stapeln'),
      h('p', { class: 'dezent' }, 'Für alle, die den Test schon abgegeben haben. Leise spielen – die anderen schreiben noch!'),
      window.SPIEL.element(),
      h('button', { class: 'btn', onclick: () => S.zeigeAkte() }, 'Zurück zur Ermittlungsakte')));
  };

  /* ── Test ── */
  S.zeigeTest = async function () {
    const v = info.test_variant || 'A';
    const T = window.TEST_FRAGEN && window.TEST_FRAGEN[v];
    if (!T) { toast('Der Test konnte nicht geladen werden.'); return; }
    let t = info.test;
    if (!t || !t.started_at) {
      if (!await C.frage('Test jetzt starten? Ab jetzt laufen 20 Minuten.')) return;
      try { t = info.test = await store.studentTest(code, 'start'); } catch (e) { toast(e.message); return; }
    }
    /* Sicherung: frischen Stand vom Server holen, damit ein veralteter Tab oder ein zweites Gerät
       nichts überschreibt. Lokal Gespeichertes geht vor (ist neuer), fehlende Antworten kommen vom Server. */
    const serverStand = async () => { try { const d = await store.studentLogin(code); return (d && d.test) || null; } catch (e) { return null; } };
    const frisch = await serverStand();
    if (frisch) t = info.test = Object.assign({}, t, frisch);
    if (t.submitted_at) return S.zeigeAkte();
    const antworten = Object.assign({}, t.answers || {}, LS.get('detektei-test-' + code, {}));
    const ergaenzen = (st) => { const sa = (st && st.answers) || {}; Object.keys(sa).forEach((k) => { if (!(k in antworten)) antworten[k] = sa[k]; }); };
    let st;
    const sichern = () => { LS.set('detektei-test-' + code, antworten); clearTimeout(st); st = setTimeout(async () => {
      const s2 = await serverStand(); if (s2 && s2.submitted_at) return; ergaenzen(s2);
      store.studentTest(code, 'save', antworten).catch(() => {});
    }, 1500); };
    let abgegeben = false;
    const abgeben = async (auto) => {
      if (abgegeben) return;
      if (!auto && !await C.frage('Test jetzt abgeben? Danach kannst du nichts mehr ändern.')) return;
      abgegeben = true; clearTimeout(st);
      const s2 = await serverStand();
      if (s2 && s2.submitted_at) { info.test = s2; LS.del('detektei-test-' + code); return seite(h('section', { class: 'karte mitte' }, h('h2', null, 'Test schon abgegeben'), h('p', null, 'Dein Test wurde bereits abgegeben. Deine Lehrkraft sieht dein Ergebnis.'), h('button', { class: 'btn primaer', onclick: () => S.zeigeAkte() }, 'Zur Ermittlungsakte'))); }
      ergaenzen(s2);
      try { info.test = await store.studentTest(code, 'submit', antworten); LS.del('detektei-test-' + code); }
      catch (e) { abgegeben = false; toast('Abgeben hat nicht geklappt – bitte noch einmal versuchen. (' + e.message + ')'); return; }
      seite(h('section', { class: 'karte mitte' }, h('h2', null, 'Test abgegeben'), h('p', null, 'Danke! Deine Lehrkraft sieht jetzt dein Ergebnis.'), h('div', { class: 'aktionen mitte' }, h('button', { class: 'btn primaer', onclick: () => S.zeigeAkte() }, 'Zur Ermittlungsakte'), window.SPIEL ? h('button', { class: 'btn', onclick: () => S.zeigeSpiel() }, 'Pausenspiel: Blöcke stapeln') : null)));
    };
    seite(h('section', { class: 'pruefkopf' }, h('h1', null, 'Test'), h('p', { class: 'unter' }, T.titel.replace(/^Test: /, '')), h('p', { class: 'dezent' }, `Bearbeitungszeit: ${T.minuten} Min. · Hilfsmittel: keine · Gesamt: 20 VP`)),
      h('div', { class: 'box box-info' }, h('span', { class: 'box-label' }, 'Hinweise'), h('ul', null, h('li', null, 'Lies alle Aufgaben zuerst einmal durch.'), h('li', null, 'Es gibt keine Lupe und keine Rückmeldung. Deine Antworten werden laufend gespeichert.'))),
      timer(t.started_at, T.minuten, () => abgeben(true)), ...formular(T.tasks, antworten, sichern),
      h('div', { class: 'aktionen' }, h('button', { class: 'btn primaer', onclick: () => abgeben(false) }, 'Test abgeben')),
      h('div', { class: 'erfolg' }, h('span', null, '☘ Viel Erfolg!')));
  };
})();

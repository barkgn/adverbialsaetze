/* Rückmeldebögen zum Test als Word-Datei (Lehrkraft-Bereich). Braucht CORE und WORD. */
(function () {
  const C = window.CORE; const W = window.WORD;
  const BREITE = 9638;
  const GRUEN = '1E5A6E', ROT = 'B3261E', ORANGE = '9A5410', GRAU = '545C66';
  const k = (x) => String(x).replace('.', ',');
  const ok = (b) => W.r(b ? '✔ ' : '✘ ', { b: true, c: b ? GRUEN : ROT });
  const vpRun = (p, m) => W.r(`${k(p)}/${m}`, { b: true, c: p >= m ? GRUEN : p > 0 ? ORANGE : ROT });
  const zelle = (runs) => [W.p(runs, { after: 0 })];
  const zelleMehr = (...absaetze) => absaetze.filter(Boolean).map((r) => W.p(r, { after: 0 }));
  const notiz = (m, id) => (((m || {})._notes || {})[id] || '').trim();

  function aufgabe(task, e) {
    const A = e.answers || {}; const M = e.manual || {};
    const sc = C.scoreTask(task, A, M._items);
    const handA = M[task.nr] != null && M[task.nr] !== '';
    const p = handA ? +M[task.nr] : sc.p;
    const x = [W.p([W.r(`Aufgabe ${task.nr}`), W.r(`     ${k(p)} / ${task.punkte} VP`, { c: p >= task.punkte ? GRUEN : p > 0 ? ORANGE : ROT })], { style: 'berschrift2', keep: true }), W.p(task.text, { keep: true })];
    const kommentare = [];
    const merkeKommentar = (id, label) => { const n = notiz(M, id); if (n) kommentare.push([label, n]); };

    if (task.score === 'tapCount') {
      const it = task.items[0]; const u = C.parseTap(it.s); const sel = new Set(A[it.id] || []);
      const r = [], f = [], fehlt = [];
      u.forEach((t, i) => { if (sel.has(i) && t.ok) r.push(t.t); else if (sel.has(i)) f.push(t.t); else if (t.ok) fehlt.push(t.t); });
      x.push(W.p([W.r('Satz: ', { b: true }), W.r(u.map((t) => t.t).join(' '), { i: true })]));
      x.push(W.tab([
        ['Richtig markiert', 'Falsch markiert (kein Adverbial)', 'Nicht markiert (Adverbial)'],
        [r.join(' · ') || '–', f.join(' · ') || '–', fehlt.join(' · ') || '–'],
      ], [3212, 3213, 3213], { kopf: true }));
      x.push(W.p([W.r('Je richtig markiertes Adverbial 1 VP, je falsch markiertes Satzglied 1 VP Abzug.', { sz: 16, c: GRAU })], { before: 40 }));
      merkeKommentar(it.id, '');
    } else if (task.score === 'pairs') {
      const rows = [['Satz', 'Deine Markierung', 'Deine Funktion', 'VP']];
      for (let i = 0; i < task.items.length; i += 2) {
        const tap = task.items[i], fn = task.items[i + 1]; const d = sc.detail[i / 2];
        const u = C.parseTap(tap.s); const sel = A[tap.id] || [];
        const mOk = C.grade(tap, A[tap.id]).ok; const fOk = C.grade(fn, A[fn.id]).ok;
        const mark = sel.length ? sel.map((j) => (u[j] ? u[j].t : '')).join(' … ') : '–';
        rows.push([
          zelle([W.r(u.map((t) => t.t).join(' '), { i: true })]),
          zelleMehr([ok(mOk), W.r(mark)], mOk ? null : [W.r('richtig: ' + u.filter((t) => t.ok).map((t) => t.t).join(' '), { c: GRUEN, sz: 17 })]),
          zelleMehr([ok(fOk), W.r(A[fn.id] || '–')], fOk ? null : [W.r('richtig: ' + fn.answer, { c: GRUEN, sz: 17 })]),
          zelle([vpRun(d.p, 1)]),
        ]);
        merkeKommentar(tap.id, `Satz ${String.fromCharCode(97 + i / 2)}`);
      }
      x.push(W.tab(rows, [3300, 2800, 2738, 800], { kopf: true }));
      x.push(W.p([W.r('1 VP je Satz, wenn Markierung und Funktion stimmen.', { sz: 16, c: GRAU })], { before: 40 }));
    } else if (task.score === 'text2') {
      task.items.forEach((it, i) => {
        const d = sc.detail[i]; const v = String(A[it.id] || '').trim();
        const g = notiz(M, it.id) || C.begruendung(it, v, d);
        x.push(W.p([W.r(`${String.fromCharCode(97 + i)}) `, { b: true }), ...W.md(it.prompt), W.r('   '), vpRun(d.p, 2), W.r(' VP', { b: true })], { before: 80, keep: true }));
        x.push(W.p([W.r('Deine Antwort: ', { b: true }), W.r(v || '–', { i: true })], { keep: !!g }));
        if (g) x.push(W.p([W.r(d.p ? `Warum nur ${k(d.p)} VP? ` : 'Warum keine Punkte? ', { b: true, c: GRUEN }), ...W.md(g)]));
        else if (notiz(M, it.id)) x.push(W.p([W.r('Kommentar: ', { b: true, c: GRUEN }), ...W.md(notiz(M, it.id))]));
        if (d.p < d.max && it.accepted && it.accepted.length) x.push(W.p([W.r('So geht es zum Beispiel: ', { b: true, c: GRUEN }), W.r(it.accepted.slice(0, 2).join('  oder  '), { i: true, c: GRUEN })]));
      });
      x.push(W.p([W.r('Je Satz: 1 VP für die passende Subjunktion mit sinnvollem Nebensatz, 1 VP für den richtigen Satzbau (finites Verb am Ende des Nebensatzes, Komma).', { sz: 16, c: GRAU })], { before: 40 }));
    } else if (task.items[0].type === 'comma') {
      const rows = [['Deine Kommasetzung', 'VP']];
      task.items.forEach((it, i) => {
        const d = sc.detail[i]; const { words, gaps } = C.commaParse(it.target); const g = new Set(((A[it.id] || {}).gaps) || []);
        const runs = [ok(d.p >= 1)];
        words.forEach((w, j) => {
          runs.push(W.r((j ? ' ' : '') + w));
          if (g.has(j) && gaps.includes(j)) runs.push(W.r(',', { b: true, c: GRUEN }));
          else if (g.has(j)) runs.push(W.r(' [, überflüssig]', { b: true, c: ROT, sz: 16 }));
          else if (gaps.includes(j)) runs.push(W.r(' [, fehlt]', { b: true, c: ORANGE, sz: 16 }));
        });
        rows.push([zelleMehr(runs, d.p >= 1 ? null : [W.r('richtig: ' + it.target, { c: GRUEN, sz: 17, i: true })]), zelle([vpRun(d.p, 1)])]);
        merkeKommentar(it.id, `Satz ${String.fromCharCode(97 + i)}`);
      });
      x.push(W.tab(rows, [8838, 800], { kopf: true }));
    } else {
      const rows = [['Satz', 'Deine Antwort', 'VP']];
      task.items.forEach((it, i) => {
        const d = sc.detail[i];
        rows.push([zelle(W.md(it.prompt)), zelleMehr([ok(d.p >= 1), W.r(A[it.id] || '–')], d.p >= 1 ? null : [W.r('richtig: ' + (it.answer || C.loesungText(it)), { c: GRUEN, sz: 17 })]), zelle([vpRun(d.p, 1)])]);
        merkeKommentar(it.id, `Satz ${String.fromCharCode(97 + i)}`);
      });
      x.push(W.tab(rows, [5600, 3238, 800], { kopf: true }));
    }
    kommentare.forEach(([label, n]) => x.push(W.p([W.r(`Kommentar${label ? ' zu ' + label : ''}: `, { b: true, c: GRUEN }), ...W.md(n)], { before: 60 })));
    if (handA) x.push(W.p([W.r(`Die Punkte dieser Aufgabe wurden von der Lehrkraft festgelegt.`, { sz: 16, c: GRAU })]));
    return { p, xml: x.join('') };
  }

  function bogen(e, erste) {
    const tasks = e.key.tasks; const teile = tasks.map((t) => aufgabe(t, e));
    const summe = teile.reduce((s, x) => s + x.p, 0); const max = tasks.reduce((s, t) => s + t.punkte, 0); const note = C.note(summe);
    const titel = String(e.key.titel || 'Test').replace(/^Test:\s*/, '');
    const x = [];
    x.push(W.tab([
      ['Name', 'Datum', 'Klasse', 'Fach'],
      [{ inhalt: e.name || e.code, bold: true }, { inhalt: e.datum || '', bold: true }, { inhalt: e.klasse || '', bold: true }, { inhalt: e.fach || 'Deutsch', bold: true }],
    ], [4038, 2000, 1600, 2000], { kopf: true }).replace('<w:tblPr>', '<w:tblPr>'));
    x.push(W.p([W.r('Rückmeldung zum Test', {})], { style: 'berschrift1', before: 200, umbruchVor: false }));
    x.push(W.p([W.r(titel, { c: GRAU, sz: 26 })], { after: 160 }));
    x.push(W.tab([
      ['Aufgabe', ...tasks.map((t) => t.nr), 'Gesamt', 'Note'],
      ['VP', ...tasks.map((t, i) => zelle([vpRun(teile[i].p, t.punkte)])), { inhalt: `${k(summe)} / ${max}`, bold: true }, { inhalt: [W.p([W.r(note, { b: true, sz: 28, c: 'FFFFFF' })], { after: 0, align: 'center' })], fill: GRUEN }],
    ], [1100, ...tasks.map(() => Math.floor((BREITE - 1100 - 1500 - 1000) / tasks.length)), 1500, 1000], { kopf: true }));
    teile.forEach((t) => x.push(t.xml));
    if (max === 20) x.push(W.p([W.r('Notenschlüssel (VP): ', { b: true, sz: 15, c: GRAU }), W.r(C.NOTENSCHLUESSEL.map(([ab, n], i, a) => `${n} ${i ? (a[i - 1][0] - 0.5 === ab ? k(ab) : k(a[i - 1][0] - 0.5) + '–' + k(ab)) : '20–' + k(ab)}`).join(' · '), { sz: 15, c: GRAU })], { before: 240 }));
    const xml = x.join('');
    return erste ? xml : W.p([], { umbruchVor: true, after: 0 }) + xml;
  }

  /* eintraege: [{ name, code, klasse, datum, fach, key, answers, manual }] → Uint8Array (.docx) */
  window.RUECKMELDUNG = {
    docx(eintraege, o = {}) {
      const body = eintraege.map((e, i) => bogen(e, i === 0)).join('');
      return W.docx(body, { fuss: o.fuss || 'Rückmeldung zum Test' });
    },
  };
})();

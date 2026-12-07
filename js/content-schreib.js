/* Schreibwerkstatt „Der Fall geht weiter“ – Sonderermittlung nach Abschlussfall und Übungsakte (ca. 90 Min.) */
(function () {
  const { I } = LJ;
  const merken = (title, md) => ({ box: 'merken', title, md });
  const tipp = (title, md) => ({ box: 'tipp', title, md });
  const WERKZEUGE = ['Zeitlupe', 'Ort genau zeigen', 'Gründe und Absichten', 'Wie genau?'];
  const FASSUNG_A = 'Tom ging in die Turnhalle. Er sah einen Schatten. Er rannte weg.';
  const FASSUNG_B = 'Als Tom am Abend die Turnhalle betrat, war es schon dunkel. Während er nach dem Lichtschalter tastete, bewegte sich hinter den Matten ein Schatten. Lautlos schob sich die Gestalt zur Tür, damit niemand sie erkannte. Tom rannte los, bevor er überhaupt nachdachte.';
  const FN = 'Welche **Funktion** hat der markierte Adverbialsatz?';
  const TEMP = ['als', 'während', 'bevor', 'nachdem'];

  LJ.schreib = {
    titel: 'Der Fall geht weiter',
    leitfrage: 'Wie erzeugst du mit Adverbialen und Adverbialsätzen Spannung?',
    werkzeuge: WERKZEUGE,
    seiten: [
      { titel: 'So entsteht Spannung', blocks: [
        'Glückwunsch, du hast den Fall gelöst und alles geübt! Ab jetzt wechselst du die Seite: Du wirst **Krimiautorin** oder **Krimiautor** und schreibst eine eigene spannende Szene.',
        'Gute Krimiautorinnen und -autoren verraten nicht alles auf einmal. Sie dehnen spannende Momente, zeigen genau, wo etwas passiert, und lassen Gründe im Dunkeln – oder verraten sie im richtigen Augenblick. Ihre wichtigsten Werkzeuge kennst du schon: **Adverbiale und Adverbialsätze**.',
        tipp('So gehst du vor', '1. Werkzeuge kennenlernen und ausprobieren\n2. Deinen Fall planen\n3. Deine Krimiszene schreiben\n4. Überarbeiten wie ein Profi\n5. Vorlesen und Rückmeldung'),
      ] },
      { titel: 'Vier Werkzeuge', blocks: [
        merken('Vier Werkzeuge für spannende Szenen', '1. **Zeitlupe (temporal):** Mit *als, während, bevor, nachdem* dehnst du den spannenden Moment. Statt *Er öffnete die Tür.* → *Während er langsam die Klinke herunterdrückte, hörte er hinter sich Schritte.*\n2. **Ort genau zeigen (lokal):** Wo genau passiert es? *Hinter den Matten, unter der Bühne, im dunklen Flur* – so sieht der Leser die Szene vor sich.\n3. **Gründe und Absichten (kausal / final):** Mit *weil* und *damit* verrätst du Motive – oder du lässt sie bewusst offen. *Die Gestalt zog die Kapuze tief ins Gesicht, damit niemand sie erkannte.*\n4. **Wie genau? (modal / instrumental):** *Lautlos, mit zitternden Händen, indem sie die Luft anhielt* – so wird eine Handlung lebendig.'),
      ] },
      { titel: 'Zwei Fassungen im Vergleich', blocks: [
        '**Fassung A:** ' + FASSUNG_A,
        '**Fassung B:** ' + FASSUNG_B,
        'Lies beide Fassungen langsam. Achte darauf, was in Fassung B dazugekommen ist.',
      ] },
    ],
    items: [
      I.ch('sw.a1', `**Fassung A:** ${FASSUNG_A}\n\n**Fassung B:** ${FASSUNG_B}\n\nWelche Fassung ist spannender – und warum?`, [
        'Fassung B, weil sie den spannenden Moment mit Adverbialen und Adverbialsätzen dehnt und genau zeigt, wo, wann und wie etwas passiert.',
        'Fassung A, weil kurze Sätze immer spannender sind.',
        'Fassung B, weil sie mehr Wörter hat.',
      ], 'Fassung B, weil sie den spannenden Moment mit Adverbialen und Adverbialsätzen dehnt und genau zeigt, wo, wann und wie etwas passiert.', { lz: 'LZ3', hint: 'Achte darauf, *was* in Fassung B dazugekommen ist – nicht nur, wie lang sie ist.' }),
      I.tap('sw.a2', '', '[Als Tom am Abend die Turnhalle betrat,] {war es schon dunkel.} [Während er nach dem Lichtschalter tastete,] {bewegte sich hinter den Matten ein Schatten.} {Lautlos schob sich die Gestalt zur Tür,} [damit niemand sie erkannte.] {Tom rannte los,} [bevor er überhaupt nachdachte.]', { lz: 'LZ3' }),
      I.fn('sw.a3.1', `**Als Tom am Abend die Turnhalle betrat**, war es schon dunkel. – ${FN}`, 'temporal', { lz: 'LZ3' }),
      I.fn('sw.a3.2', `**Während er nach dem Lichtschalter tastete**, bewegte sich hinter den Matten ein Schatten. – ${FN}`, 'temporal', { lz: 'LZ3' }),
      I.fn('sw.a3.3', `Lautlos schob sich die Gestalt zur Tür, **damit niemand sie erkannte**. – ${FN}`, 'final', { lz: 'LZ3' }),
      I.fn('sw.a3.4', `Tom rannte los, **bevor er überhaupt nachdachte**. – ${FN}`, 'temporal', { lz: 'LZ3' }),
      I.ch('sw.a4.1', '*Unter der Bühne, zwischen alten Kulissen, glänzte etwas Goldenes.*', WERKZEUGE, 'Ort genau zeigen', { lz: 'LZ2' }),
      I.ch('sw.a4.2', '*Mia hielt den Atem an, damit der Mann sie nicht hörte.*', WERKZEUGE, 'Gründe und Absichten', { lz: 'LZ2' }),
      I.ch('sw.a4.3', '*Während Herr Brandt das Licht ausschaltete, klingelte irgendwo ein Handy.*', WERKZEUGE, 'Zeitlupe', { lz: 'LZ2' }),
      I.ch('sw.a4.4', '*Vorsichtig, mit einer Taschenlampe in der Hand, stieg Lina die Treppe hinunter.*', WERKZEUGE, 'Wie genau?', { lz: 'LZ2' }),
      I.text('sw.a5.1', '*Lina öffnete die Tür. Das Licht ging aus.*', ['Als Lina die Tür öffnete, ging das Licht aus.', 'Lina öffnete die Tür, als das Licht ausging.'], { subs: TEMP, lz: 'LZ7' }),
      I.text('sw.a5.2', '*Tom griff nach dem Pokal. Jemand packte ihn an der Schulter.*', ['Als Tom nach dem Pokal griff, packte ihn jemand an der Schulter.', 'Während Tom nach dem Pokal griff, packte ihn jemand an der Schulter.'], { subs: TEMP, lz: 'LZ7' }),
      I.text('sw.a5.3', '*Mia versteckte sich hinter dem Vorhang. Die Schritte kamen näher.*', ['Während Mia sich hinter dem Vorhang versteckte, kamen die Schritte näher.', 'Nachdem Mia sich hinter dem Vorhang versteckt hatte, kamen die Schritte näher.'], { subs: TEMP, lz: 'LZ7' }),
      I.text('sw.a6', '*Die Gestalt schloss die Tür ab.*', ['Die Gestalt schloss die Tür ab, damit niemand ihr folgen konnte.'], { subs: ['damit'], lz: 'LZ7' }),
    ],
    auftrag: {
      'sw.a1': '**Vergleiche** die beiden Fassungen.',
      'sw.a2': '**Markiere** in Fassung B alle Adverbialsätze.',
      'sw.a3': '**Bestimme** die Funktion des Adverbialsatzes.',
      'sw.a4': '**Bestimme**: Welches Werkzeug wurde hier eingesetzt?',
      'sw.a5': '**Mach** aus den kurzen Sätzen eine Zeitlupe. **Verbinde** sie mit einem temporalen Adverbialsatz (*als, während, bevor, nachdem*). **Schreibe** den ganzen Satz.',
      'sw.a6': '**Mach** den Satz spannender. **Ergänze** einen finalen Adverbialsatz (*damit …*), der eine Absicht verrät – oder eine neue Frage aufwirft. **Schreibe** den ganzen Satz.',
    },
    szenarien: [
      { id: 'A', titel: 'Der zweite Einbruch', text: 'Eine Woche nach der Siegerehrung ist der Schlüssel zur Pokalvitrine verschwunden. Wieder führt eine Spur in die Turnhalle.' },
      { id: 'B', titel: 'Die Nachricht im Spind', text: 'Mia findet in ihrem Spind einen Zettel: „Heute, 17 Uhr, Musikraum. Komm allein.“' },
      { id: 'C', titel: 'Eigene Idee', text: 'Du erfindest einen neuen Fall an der Schule – mit Lina, Tom, Mia, Herrn Brandt oder eigenen Figuren.' },
    ],
    plan: [
      { id: 'wer', label: 'Wer ermittelt? Aus wessen Sicht erzählst du?' },
      { id: 'wo', label: 'Wo und wann spielt die Szene?' },
      { id: 'anfang', label: 'Anfang: Wie beginnt es?' },
      { id: 'hoehe', label: 'Spannendster Moment: Was passiert genau?' },
      { id: 'ende', label: 'Ende: Löst sich etwas auf – oder endet die Szene mit einem Cliffhanger?' },
    ],
    ziele: { woerter: 250, saetze: 6, verschieden: 4, anfang: 2 },
    rueckfragen: ['An welcher Stelle wurde es am spannendsten?', 'Welcher Adverbialsatz gefällt dir am besten – und warum?', 'Ein Tipp: Was könnte die Szene noch spannender machen?'],
  };
})();

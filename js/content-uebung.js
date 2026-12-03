/* Übungsakte nach dem Probetest: sieben Themen = sieben Probetest-Aufgaben. Neue Aufgaben je Thema (Üben + Abschluss-Check). */
(function () {
  const { I } = LJ;
  LJ.uebung = { themen: [
    { nr: "1", titel: "Adverbiale finden und markieren", merken: ["Die Satzglieder", "Adverbiale: die sechs Funktionen"], auftrag: "**Markiere** alle Adverbiale im Satz.", typ: "tap",
      ue: [
        I.tap("ue.1.u1", '', "[Morgen] {fährt} {die Klasse} [nach Freiburg.]", { lz: 'LZ1' }),
        I.tap("ue.1.u2", '', "{Lina} {wartete} [ungeduldig] [vor der Turnhalle.]", { lz: 'LZ1' }),
        I.tap("ue.1.u3", '', "[Wegen der Hitze] {trank} {Tom} {viel Wasser.}", { lz: 'LZ1' }),
        I.tap("ue.1.u4", '', "{Herr Brandt} {öffnete} [am Abend] {die Tür} [mit dem großen Schlüssel.]", { lz: 'LZ1' }),
        I.tap("ue.1.u5", '', "[Zur Belohnung] {bekam} {die Mannschaft} [nach dem Spiel] {ein Eis.}", { lz: 'LZ1' }),
      ],
      ck: [
        I.tap("ue.1.c1", '', "[Im Sommer] {schwimmen} {viele Kinder} [im See.]", { lz: 'LZ1' }),
        I.tap("ue.1.c2", '', "{Mia} {zeigte} {der Kommissarin} [heimlich] {den Brief.}", { lz: 'LZ1' }),
        I.tap("ue.1.c3", '', "[Aus Neugier] {öffnete} {Tom} [gestern] {das Paket} [mit einer Schere.]", { lz: 'LZ1' }),
      ] },
    { nr: "2", titel: "Die Funktion eines Adverbials bestimmen", merken: ["Adverbiale: die sechs Funktionen"], auftrag: "**Bestimme** die Funktion des markierten Adverbials.", typ: "fn",
      ue: [
        I.fn("ue.2.u1", "Die Klasse fährt **morgen** ins Museum.", "temporal", { lz: 'LZ2' }),
        I.fn("ue.2.u2", "Lina hängt das Bild **an die Wand**.", "lokal", { lz: 'LZ2' }),
        I.fn("ue.2.u3", "**Aus Angst** blieb Tom zu Hause.", "kausal", { lz: 'LZ2' }),
        I.fn("ue.2.u4", "Mia löste das Rätsel **mit einer Lupe**.", "instrumental", { lz: 'LZ2' }),
        I.fn("ue.2.u5", "Herr Brandt sprach **sehr leise**.", "modal", { lz: 'LZ2' }),
        I.fn("ue.2.u6", "**Zum Schutz** trug Lina einen Helm.", "final", { lz: 'LZ2' }),
      ],
      ck: [
        I.fn("ue.2.c1", "Die Katze schlief **unter dem Tisch**.", "lokal", { lz: 'LZ2' }),
        I.fn("ue.2.c2", "**Für die Prüfung** lernte Ben jeden Tag.", "final", { lz: 'LZ2' }),
        I.fn("ue.2.c3", "**Durch einen Trick** öffnete Tom das Schloss.", "instrumental", { lz: 'LZ2' }),
      ] },
    { nr: "3", titel: "Die Form eines Adverbials bestimmen", merken: ["Formen des Adverbials"], auftrag: "**Bestimme** die Form des markierten Adverbials.", typ: "form",
      ue: [
        I.form("ue.3.u1", "Wir treffen uns **dort**.", "Adverb", { lz: 'LZ2' }),
        I.form("ue.3.u2", "Tom rannte **schnell** nach Hause.", "Adjektiv", { lz: 'LZ2' }),
        I.form("ue.3.u3", "Lina wartete **vor dem Kino**.", "Präpositionalgruppe", { lz: 'LZ2' }),
        I.form("ue.3.u4", "Mia übte **jeden Tag**.", "Nominalgruppe", { lz: 'LZ2' }),
        I.form("ue.3.u5", "**Als es dunkel wurde**, gingen alle heim.", "Nebensatz", { lz: 'LZ2' }),
      ],
      ck: [
        I.form("ue.3.c1", "Die Kommissarin kam **sofort**.", "Adverb", { lz: 'LZ2' }),
        I.form("ue.3.c2", "Ben schlief **die ganze Nacht**.", "Nominalgruppe", { lz: 'LZ2' }),
        I.form("ue.3.c3", "Lina sprach **freundlich** mit dem Hausmeister.", "Adjektiv", { lz: 'LZ2' }),
      ] },
    { nr: "4", titel: "Einen Adverbialsatz erkennen und bestimmen", merken: ["Hauptsatz, Nebensatz, Komma", "Adverbialsätze"], auftrag: "**Markiere** den Adverbialsatz. **Bestimme** dann seine Funktion.", typ: "advsatz",
      ue: [
        I.tap("ue.4.u1a", '', "{Mia ging früh ins Bett,} [weil sie müde war.]", { lz: 'LZ3' }),
        I.fn("ue.4.u1b", "Mia ging früh ins Bett, **weil sie müde war**. – Welche Funktion hat der markierte Adverbialsatz?", "kausal", { lz: 'LZ3' }),
        I.tap("ue.4.u2a", '', "[Bevor das Spiel begann,] {wärmten sich alle auf.}", { lz: 'LZ3' }),
        I.fn("ue.4.u2b", "**Bevor das Spiel begann**, wärmten sich alle auf. – Welche Funktion hat der markierte Adverbialsatz?", "temporal", { lz: 'LZ3' }),
        I.tap("ue.4.u3a", '', "{Tom lernte jeden Abend,} [damit er die Prüfung schafft.]", { lz: 'LZ3' }),
        I.fn("ue.4.u3b", "Tom lernte jeden Abend, **damit er die Prüfung schafft**. – Welche Funktion hat der markierte Adverbialsatz?", "final", { lz: 'LZ3' }),
        I.tap("ue.4.u4a", '', "{Lina öffnete die Dose,} [indem sie den Deckel drehte.]", { lz: 'LZ3' }),
        I.fn("ue.4.u4b", "Lina öffnete die Dose, **indem sie den Deckel drehte**. – Welche Funktion hat der markierte Adverbialsatz?", "modal", { lz: 'LZ3' }),
      ],
      ck: [
        I.tap("ue.4.c1a", '', "[Während die anderen feierten,] {räumte Lina auf.}", { lz: 'LZ3' }),
        I.fn("ue.4.c1b", "**Während die anderen feierten**, räumte Lina auf. – Welche Funktion hat der markierte Adverbialsatz?", "temporal", { lz: 'LZ3' }),
        I.tap("ue.4.c2a", '', "{Herr Brandt schloss das Fenster,} [da es stark regnete.]", { lz: 'LZ3' }),
        I.fn("ue.4.c2b", "Herr Brandt schloss das Fenster, **da es stark regnete**. – Welche Funktion hat der markierte Adverbialsatz?", "kausal", { lz: 'LZ3' }),
      ] },
    { nr: "5", titel: "Kommas setzen", merken: ["Hauptsatz, Nebensatz, Komma"], auftrag: "**Setze** die fehlenden Kommas.", typ: "comma",
      ue: [
        I.comma("ue.5.u1", "Lina lachte, weil Tom stolperte.", { lz: 'LZ5' }),
        I.comma("ue.5.u2", "Als die Glocke läutete, rannten alle hinaus.", { lz: 'LZ5' }),
        I.comma("ue.5.u3", "Die Kommissarin wartete, bis alle da waren.", { lz: 'LZ5' }),
        I.comma("ue.5.u4", "Tom hat, nachdem er gegessen hatte, die Küche aufgeräumt.", { lz: 'LZ5' }),
        I.comma("ue.5.u5", "Mia lief schnell nach Hause, damit sie den Anfang des Films nicht verpasste.", { lz: 'LZ5' }),
      ],
      ck: [
        I.comma("ue.5.c1", "Bevor wir losfuhren, packten wir die Koffer.", { lz: 'LZ5' }),
        I.comma("ue.5.c2", "Der Hund bellte, als der Postbote kam.", { lz: 'LZ5' }),
        I.comma("ue.5.c3", "Ben hat, weil er krank war, das Spiel verpasst.", { lz: 'LZ5' }),
      ] },
    { nr: "6", titel: "Adverbial-, Subjekt- und Objektsätze unterscheiden", merken: ["Gliedsätze"], auftrag: "**Bestimme**: Adverbialsatz, Subjektsatz oder Objektsatz?", typ: "glied",
      ue: [
        I.glied("ue.6.u1", "Ich weiß, **dass du recht hast**.", "Objektsatz", { lz: 'LZ4' }),
        I.glied("ue.6.u2", "**Dass Tom gewonnen hat**, überrascht alle.", "Subjektsatz", { lz: 'LZ4' }),
        I.glied("ue.6.u3", "Lina blieb drinnen, **weil es regnete**.", "Adverbialsatz", { lz: 'LZ4' }),
        I.glied("ue.6.u4", "Mia fragt, **ob der Bus noch kommt**.", "Objektsatz", { lz: 'LZ4' }),
        I.glied("ue.6.u5", "**Wer zu spät kommt**, muss draußen warten.", "Subjektsatz", { lz: 'LZ4' }),
      ],
      ck: [
        I.glied("ue.6.c1", "**Als der Film begann**, wurde es still.", "Adverbialsatz", { lz: 'LZ4' }),
        I.glied("ue.6.c2", "Die Kommissarin vermutet, **dass Tom den Pokal hat**.", "Objektsatz", { lz: 'LZ4' }),
        I.glied("ue.6.c3", "**Dass der Pokal fehlte**, fiel dem Hausmeister auf.", "Subjektsatz", { lz: 'LZ4' }),
      ] },
    { nr: "7", titel: "Umformen und Sätze verbinden", merken: ["Umformen", "Adverbialsätze"], auftrag: "**Schreibe** jeweils den ganzen Satz.", typ: "text",
      ue: [
        I.text("ue.7.u1", "**Forme** die Präpositionalgruppe in einen Adverbialsatz um: *Wegen der Kälte blieb Lina drinnen.* → *Weil …*", ["Weil es kalt war, blieb Lina drinnen.", "Da es kalt war, blieb Lina drinnen."], { subs: ["weil", "da"], verbs: ["war"], lz: 'LZ6' }),
        I.text("ue.7.u2", "**Forme** die Präpositionalgruppe in einen Adverbialsatz um: *Nach dem Training duschte Ben.* → *Nachdem …*", ["Nachdem Ben trainiert hatte, duschte er.", "Nachdem er trainiert hatte, duschte Ben.", "Nachdem das Training vorbei war, duschte Ben.", "Nachdem das Training zu Ende war, duschte Ben."], { subs: ["nachdem"], verbs: ["hatte", "war"], lz: 'LZ6' }),
        I.text("ue.7.u3", "**Forme** die Präpositionalgruppe in einen Adverbialsatz um: *Zum Lernen ging Mia in die Bibliothek.* → *Damit …*", ["Damit sie lernen konnte, ging Mia in die Bibliothek.", "Damit Mia lernen konnte, ging sie in die Bibliothek."], { subs: ["damit"], verbs: ["konnte", "kann"], lz: 'LZ6' }),
        I.text("ue.7.u4", "**Verbinde** die beiden Sätze mit einem **kausalen** Adverbialsatz: *Tom war müde. Er ging früh ins Bett.*", ["Weil Tom müde war, ging er früh ins Bett.", "Tom ging früh ins Bett, weil er müde war.", "Da Tom müde war, ging er früh ins Bett.", "Tom ging früh ins Bett, da er müde war."], { subs: ["weil", "da"], verbs: ["war"], lz: 'LZ6' }),
        I.text("ue.7.u5", "**Verbinde** die beiden Sätze mit einem **temporalen** Adverbialsatz: *Die Sonne ging unter. Wir gingen nach Hause.*", ["Als die Sonne unterging, gingen wir nach Hause.", "Wir gingen nach Hause, als die Sonne unterging.", "Nachdem die Sonne untergegangen war, gingen wir nach Hause.", "Wir gingen nach Hause, nachdem die Sonne untergegangen war."], { subs: ["als", "nachdem"], verbs: ["unterging", "war"], lz: 'LZ6' }),
      ],
      ck: [
        I.text("ue.7.c1", "**Forme** die Präpositionalgruppe in einen Adverbialsatz um: *Vor dem Essen wusch sich Lina die Hände.* → *Bevor …*", ["Bevor Lina aß, wusch sie sich die Hände.", "Bevor sie aß, wusch sich Lina die Hände.", "Bevor Lina gegessen hat, wusch sie sich die Hände."], { subs: ["bevor"], verbs: ["aß", "hat", "hatte"], lz: 'LZ6' }),
        I.text("ue.7.c2", "**Verbinde** die beiden Sätze mit einem **finalen** Adverbialsatz: *Ben stellte sich auf einen Stuhl. Er wollte das Regal erreichen.*", ["Ben stellte sich auf einen Stuhl, damit er das Regal erreichen konnte.", "Ben stellte sich auf einen Stuhl, um das Regal zu erreichen.", "Ben stellte sich auf einen Stuhl, damit er das Regal erreicht."], { subs: ["damit", "um"], verbs: ["konnte", "erreichen", "erreicht"], lz: 'LZ6' }),
        I.text("ue.7.c3", "**Verbinde** die beiden Sätze mit einem **kausalen** Adverbialsatz: *Es regnete stark. Das Spiel wurde abgesagt.*", ["Weil es stark regnete, wurde das Spiel abgesagt.", "Das Spiel wurde abgesagt, weil es stark regnete.", "Da es stark regnete, wurde das Spiel abgesagt.", "Das Spiel wurde abgesagt, da es stark regnete."], { subs: ["weil", "da"], verbs: ["regnete"], lz: 'LZ6' }),
      ] },
  ] };
})();

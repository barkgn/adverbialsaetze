/* Kleiner Word-Baustein (.docx) ohne externe Bibliothek: Absätze, Läufe (fett/kursiv/Farbe), Tabellen, Seitenumbrüche. */
(function () {
  const W = {};
  const xe = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* Lauf: { t, b, i, c (Farbe hex), sz (Halbpunkte) } */
  W.r = (t, o = {}) => Object.assign({ t: String(t ?? '') }, o);
  const runXml = (r) => {
    const pr = (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.c ? `<w:color w:val="${r.c}"/>` : '') + (r.sz ? `<w:sz w:val="${r.sz}"/><w:szCs w:val="${r.sz}"/>` : '');
    return String(r.t).split('\n').map((teil, i) => (i ? '<w:r><w:br/></w:r>' : '') + `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${xe(teil)}</w:t></w:r>`).join('');
  };
  /* einfache Auszeichnung: **fett**, *kursiv* */
  W.md = (s, o = {}) => {
    const out = []; const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g; let last = 0; let m; const str = String(s ?? '');
    while ((m = re.exec(str))) {
      if (m.index > last) out.push(W.r(str.slice(last, m.index), o));
      out.push(m[1] != null ? W.r(m[1], Object.assign({}, o, { b: true })) : W.r(m[2], Object.assign({}, o, { i: true })));
      last = re.lastIndex;
    }
    if (last < str.length) out.push(W.r(str.slice(last), o));
    return out;
  };
  /* Absatz: runs (Array oder Text), o: { style, align, after, before, keep, umbruchVor } */
  W.p = (runs, o = {}) => {
    const rs = (Array.isArray(runs) ? runs : W.md(runs)).map(runXml).join('');
    const pr = (o.style ? `<w:pStyle w:val="${o.style}"/>` : '') + (o.keep ? '<w:keepNext/>' : '') + (o.umbruchVor ? '<w:pageBreakBefore/>' : '')
      + `<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 80}"/>` + (o.align ? `<w:jc w:val="${o.align}"/>` : '');
    return `<w:p><w:pPr>${pr}</w:pPr>${rs}</w:p>`;
  };
  /* Tabelle: zeilen = [[zelle, …], …]; zelle = Text | Absatz-XML-Array | { inhalt, fill, bold } ; breiten in Twips */
  W.tab = (zeilen, breiten, o = {}) => {
    const gesamt = breiten.reduce((a, b) => a + b, 0);
    const rand = '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="8E959E"/><w:left w:val="nil"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="8E959E"/><w:right w:val="nil"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="C4C9CF"/><w:insideV w:val="nil"/></w:tblBorders>';
    const rows = zeilen.map((z, ri) => {
      const kopf = o.kopf && ri === 0;
      return `<w:tr>${kopf ? '<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>'}${z.map((c, ci) => {
        const obj = c && typeof c === 'object' && !Array.isArray(c) ? c : { inhalt: c };
        const fill = obj.fill || (kopf ? 'E4EEF1' : null);
        let inhalt = obj.inhalt;
        if (!Array.isArray(inhalt)) inhalt = [W.p(kopf ? [W.r(inhalt, { b: true, c: '1E5A6E', sz: 17 })] : W.md(inhalt, obj.bold ? { b: true } : {}), { after: 0 })];
        return `<w:tc><w:tcPr><w:tcW w:w="${breiten[ci]}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}</w:tcPr>${inhalt.join('')}</w:tc>`;
      }).join('')}</w:tr>`;
    }).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${gesamt}" w:type="dxa"/>${rand}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${breiten.map((b) => `<w:gridCol w:w="${b}"/>`).join('')}</w:tblGrid>${rows}</w:tbl>`;
  };
  W.leer = (after = 0) => `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}"/></w:pPr></w:p>`;

  /* ── ZIP (ohne Kompression) ── */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (d) => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  W.zip = (files) => {
    const enc = new TextEncoder(); const teile = []; const zentral = []; let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255]; const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach((f) => {
      const name = enc.encode(f.name); const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data; const crc = crc32(data);
      const kopf = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
      teile.push(new Uint8Array(kopf), name, data);
      zentral.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += kopf.length + name.length + data.length;
    });
    const zLen = zentral.reduce((a, b) => a + b.length, 0);
    const ende = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(zLen), ...u32(off), ...u16(0)]);
    const alle = [...teile, ...zentral, ende]; const out = new Uint8Array(alle.reduce((a, b) => a + b.length, 0)); let p = 0;
    alle.forEach((b) => { out.set(b, p); p += b.length; });
    return out;
  };

  /* Dokument zusammensetzen; fuss = Text der Fußzeile */
  W.docx = (bodyXml, o = {}) => {
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const fuss = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="C4C9CF"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:t xml:space="preserve">${xe(o.fuss || '')}</w:t></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:tab/><w:t xml:space="preserve">Seite </w:t></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="16"/><w:color w:val="545C66"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${bodyXml}<w:sectPr><w:footerReference w:type="default" r:id="rIdFuss"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:color w:val="1D232B"/><w:lang w:val="de-DE"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Standard"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="berschrift1"><w:name w:val="heading 1"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="40"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="berschrift2"><w:name w:val="heading 2"/><w:basedOn w:val="Standard"/><w:next w:val="Standard"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="C4C9CF"/></w:pBdr><w:spacing w:before="240" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="1E5A6E"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style></w:styles>`;
    return W.zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStile" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdFuss" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>' },
      { name: 'word/document.xml', data: doc },
      { name: 'word/styles.xml', data: styles },
      { name: 'word/footer1.xml', data: fuss },
    ]);
  };

  window.WORD = W;
})();

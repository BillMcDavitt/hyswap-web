// Minimal OOXML workbook with numeric flows, typed dates and literal text fields.
function dailyWorkbook(rows) {
  const { zipSync, strToU8 } = fflate;
  const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const types = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const relationships = (links) =>
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    links
      .map(
        ([type, target], i) =>
          '<Relationship Id="rId' +
          (i + 1) +
          '" Type="' +
          rel +
          "/" +
          type +
          '" Target="' +
          target +
          '"/>',
      )
      .join("") +
    "</Relationships>";
  const escape = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const sheet = rows
    .map((cells, i) => {
      const n = i + 1;
      return (
        '<row r="' +
        n +
        '">' +
        cells
          .map((value, j) => {
            const addr = ' r="' + "ABCDE"[j] + n + '"';
            if (i && j === 2)
              return value == null
                ? ""
                : "<c" + addr + "><v>" + Number(value) + "</v></c>";
            if (i && j === 1 && value >= "1900-03-01")
              return (
                "<c" +
                addr +
                ' s="1"><v>' +
                (Date.parse(value) / 86400000 + 25569) +
                "</v></c>"
              );
            return (
              "<c" +
              addr +
              ' t="inlineStr" s="' +
              (i ? 0 : 2) +
              '"><is><t>' +
              escape(value) +
              "</t></is></c>"
            );
          })
          .join("") +
        "</row>"
      );
    })
    .join("");
  return new Blob(
    [
      zipSync(
        {
          "[Content_Types].xml": strToU8(
            `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${types}styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${types}worksheet+xml"/></Types>`,
          ),
          "_rels/.rels": strToU8(
            relationships([["officeDocument", "xl/workbook.xml"]]),
          ),
          "xl/workbook.xml": strToU8(
            `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Daily discharge" sheetId="1" r:id="rId1"/></sheets></workbook>`,
          ),
          "xl/_rels/workbook.xml.rels": strToU8(
            relationships([
              ["worksheet", "worksheets/sheet1.xml"],
              ["styles", "styles.xml"],
            ]),
          ),
          "xl/styles.xml": strToU8(
            `<styleSheet xmlns="${ns}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF102F42"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
          ),
          "xl/worksheets/sheet1.xml": strToU8(
            `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="29" customWidth="1"/><col min="2" max="2" width="16" customWidth="1"/><col min="3" max="5" width="22" customWidth="1"/></cols><sheetData>${sheet}</sheetData><autoFilter ref="A1:E${rows.length}"/></worksheet>`,
          ),
        },
        { level: 3 },
      ),
    ],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
}

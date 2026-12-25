
/* =====================================================================
       WHATSAPP, PNG SNAPSHOT (UNCLIPPED 1020PX), AND EXCEL (.XLSX) EXPORTS
       Styled Monthly/Daily Excel via ExcelJS (auto-loaded with SheetJS fallback)
    ===================================================================== */

function buildWhatsAppWastageText(isoStr) {
      const rep = buildDayReportData(isoStr);
      let lines = [
        `*ALVA'S CIS — CHEF'S TOUCH*`,
        `*Wastage Report — ${rep.displayDate} (${rep.dayName})*`,
        `Supervisor: ${rep.supervisor} | In-Charge: ${rep.incharge}`,
        ``
      ];

      rep.sessionsData.forEach(sec => {
        lines.push(`*${sec.sessionName}* (Expected Plates: ${sec.expPlates} | Actual Plates: ${sec.actPlates} | Plate Wastage: ${sec.plateWastage.toFixed(2)} Kg)`);
        sec.rows.forEach(r => {
          if (r.planned > 0 || r.totalRecv > 0 || r.cookedWastage > 0) {
            lines.push(
              `• ${r.name}: Recv ${r.totalRecv.toFixed(2)} ${r.uom} | Used ${r.totalUsed.toFixed(2)} ${r.uom} | Wastage ${r.cookedWastage.toFixed(2)} ${r.uom} (${r.wastagePct.toFixed(1)}%)`
            );
          }
        });
        lines.push(``);
      });

      const t = rep.totals;
      lines.push(`*DAILY SUMMARY*`);
      lines.push(`Total Expected Plates: ${t.grandExpectedPlates}`);
      lines.push(`Total Actual Plates: ${t.grandActualPlates}`);
      lines.push(`Total Plate Wastage: ${t.grandPlateWastage.toFixed(2)} Kg`);
      lines.push(`Total Food Received: ${t.grandTotalRecv.toFixed(2)} | Total Used: ${t.grandTotalUsed.toFixed(2)} (${t.grandUsedPct.toFixed(1)}%) | Cooked Wastage: ${t.grandCookedWastage.toFixed(2)} (${t.grandWastagePct.toFixed(1)}%)`);
      return lines.join("\n");
    }

    function shareWastageWhatsApp() {
      const msg = buildWhatsAppWastageText(state.selectedDate);
      toggleReportSharedStatus(true);
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
    }

    function copySummaryText() {
      const msg = buildWhatsAppWastageText(state.selectedDate);
      navigator.clipboard.writeText(msg).then(() => showToast("Summary copied to clipboard!"));
    }

    function shareProductionPlanWhatsApp() {
      const isoStr = state.selectedDate;
      const dayRec = ensureDayRecord(isoStr);
      let lines = [
        `*ALVA'S CIS — PRODUCTION INDENT PLAN*`,
        `*Date: ${formatDisplayDate(isoStr)} (${DAYS_OF_WEEK[getDayIndex(isoStr)]})*`,
        `Supervisor: ${dayRec.supervisor || "NATESH"} | In-Charge: ${dayRec.incharge || "RAJENDRA YADAV"}`,
        ``
      ];

      SESSIONS.forEach(s => {
        const sessRec = getSessionRecord(isoStr, s);
        const items = getUnifiedSessionItems(isoStr, s);
        lines.push(`*${s}* — Expected Plates: ${getSessionExpectedPlates(sessRec)}`);
        items.forEach((it, idx) => {
          const rec = (sessRec.items && sessRec.items[it.name]) || {};
          const qty = parseFloat(rec.planned) || 0;
          lines.push(`${idx + 1}. ${it.name}: ${qty > 0 ? qty + " " + (rec.uom || it.uom) : "-"}`);
        });
        lines.push(``);
      });

      window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
    }

    async function downloadReportPNG() {
      renderReportsTab();
      const sourceCard = document.getElementById("printable-report-card");
      if (!sourceCard) return;

      showToast("Generating full-width PNG report...");

      // Clone off-screen at 1040px width so all 11 columns capture cleanly with zero horizontal clipping
      const cloneWrapper = document.createElement("div");
      cloneWrapper.style.position = "fixed";
      cloneWrapper.style.left = "-9999px";
      cloneWrapper.style.top = "0";
      cloneWrapper.style.width = "1040px";
      cloneWrapper.style.background = "#ffffff";
      cloneWrapper.style.zIndex = "-1";

      const clonedCard = sourceCard.cloneNode(true);
      clonedCard.style.width = "1040px";
      clonedCard.style.minWidth = "1040px";

      // Convert any inline <input> boxes inside the clone into clean static text values
      const origInputs = sourceCard.querySelectorAll("input");
      const cloneInputs = clonedCard.querySelectorAll("input");
      cloneInputs.forEach((cInp, i) => {
        const val = origInputs[i] ? origInputs[i].value : cInp.value;
        const span = document.createElement("span");
        span.textContent = val !== "" ? val : "-";
        span.style.fontWeight = "800";
        cInp.parentNode.replaceChild(span, cInp);
      });

      cloneWrapper.appendChild(clonedCard);
      document.body.appendChild(cloneWrapper);

      try {
        const canvas = await html2canvas(clonedCard, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          width: 1040,
          windowWidth: 1080
        });
        document.body.removeChild(cloneWrapper);

        const link = document.createElement("a");
        link.download = `ALVAS_CIS_Wastage_Report_${state.selectedDate}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();

        toggleReportSharedStatus(true);
        showToast("PNG downloaded & date locked!");
      } catch (err) {
        if (cloneWrapper.parentNode) document.body.removeChild(cloneWrapper);
        showToast("Failed to generate PNG: " + err.message);
      }
    }

    /* ---------------------------------------------------------------------
       EXCELJS LOADER & STYLED WORKSHEET BUILDER (MATCHES DAILY PNG LAYOUT)
    --------------------------------------------------------------------- */
    function loadExcelJS() {
      return new Promise((resolve, reject) => {
        if (window.ExcelJS) return resolve(window.ExcelJS);
        const existing = document.querySelector('script[data-exceljs="true"]');
        if (existing) {
          existing.addEventListener("load", () => resolve(window.ExcelJS));
          existing.addEventListener("error", () => reject(new Error("Failed to load ExcelJS")));
          return;
        }
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
        script.setAttribute("data-exceljs", "true");
        script.onload = () => resolve(window.ExcelJS);
        script.onerror = () => reject(new Error("Failed to load ExcelJS"));
        document.head.appendChild(script);
      });
    }

    function excelFmtNum(val, showDashForZero) {
      const num = Number(val) || 0;
      if (showDashForZero && num === 0) return "-";
      return Number(num.toFixed(2));
    }

    function buildStyledExcelWorksheet(workbook, isoStr) {
      const rep = buildDayReportData(isoStr);
      const sheetName = formatSheetDate(isoStr);
      const ws = workbook.addWorksheet(sheetName, {
        views: [{ showGridLines: true }]
      });

      // Column widths matching all 11 columns cleanly with zero clipping
      ws.columns = [
        { width: 28 }, // A: Item Name
        { width: 9 },  // B: UOM
        { width: 12 }, // C: Planned
        { width: 12 }, // D: Received
        { width: 10 }, // E: Extra
        { width: 12 }, // F: Total Recv
        { width: 12 }, // G: Returned
        { width: 16 }, // H: Cooked Wastage
        { width: 12 }, // I: Total Used
        { width: 11 }, // J: Used %
        { width: 12 }  // K: Wastage %
      ];

      // Page setup for clean A4 landscape printing
      ws.pageSetup = {
        paperSize: 9,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
      };

      const borderThin = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } }
      };
      const borderHeaderBottom = {
        top: { style: "thin", color: { argb: "FFCBD5E1" } },
        bottom: { style: "medium", color: { argb: "FFCBD5E1" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } }
      };
      const borderSession = {
        top: { style: "medium", color: { argb: "FFF5D061" } },
        bottom: { style: "thin", color: { argb: "FFE2C050" } }
      };

      // ---- TOP NAVY BANNER (ROWS 1 & 2) ----
      ws.mergeCells("A1:I1");
      ws.mergeCells("A2:I2");
      ws.mergeCells("J1:K1");
      ws.mergeCells("J2:K2");

      const r1 = ws.getRow(1);
      const r2 = ws.getRow(2);
      r1.height = 28;
      r2.height = 20;

      for (let c = 1; c <= 11; c++) {
        r1.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        r2.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
      }

      const titleCell = ws.getCell("A1");
      titleCell.value = `Wastage Report of (Date: ${rep.displayDate})`;
      titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
      titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

      const subTitleCell = ws.getCell("A2");
      subTitleCell.value = `UNIT: ALVA'S CIS — Production Indent & Wastages`;
      subTitleCell.font = { name: "Calibri", size: 10, color: { argb: "FFCBD5E1" } };
      subTitleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

      const dateCell = ws.getCell("J1");
      dateCell.value = `DATE:  ${rep.displayDate}`;
      dateCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      dateCell.alignment = { vertical: "middle", horizontal: "right" };

      const dayCell = ws.getCell("J2");
      dayCell.value = `DAY:  ${rep.dayName}`;
      dayCell.font = { name: "Calibri", size: 10, color: { argb: "FFCBD5E1" } };
      dayCell.alignment = { vertical: "middle", horizontal: "right" };

      // Spacer row
      let curRow = 3;
      ws.getRow(curRow).height = 8;
      curRow++;

      // ---- MEAL SESSIONS ----
      rep.sessionsData.forEach(sec => {
        // Yellow Session Bar
        ws.mergeCells(`A${curRow}:E${curRow}`);
        ws.mergeCells(`F${curRow}:K${curRow}`);
        const sRow = ws.getRow(curRow);
        sRow.height = 24;

        for (let c = 1; c <= 11; c++) {
          const cell = sRow.getCell(c);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF3B0" } };
          cell.border = borderSession;
        }

        const sName = sRow.getCell(1);
        sName.value = sec.sessionName;
        sName.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF0F172A" } };
        sName.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

        const plateKg = Number(sec.plateWastage || 0);
        const plateText = Number.isInteger(plateKg) ? plateKg : plateKg.toFixed(2);
        const sMeta = sRow.getCell(6);
        sMeta.value = `Expected Plates: ${sec.expPlates}   |   Actual Plates: ${sec.actPlates}   |   Plate Wastage: ${plateText} Kg`;
        sMeta.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
        sMeta.alignment = { vertical: "middle", horizontal: "right" };

        curRow++;

        // Table Header Row
        const headers = [
          "Item Name",
          "UOM",
          "Planned",
          "Received",
          "Extra",
          "Total Recv",
          "Returned",
          "Cooked Wastage",
          "Total Used",
          "Used %",
          "Wastage %"
        ];
        const hRow = ws.getRow(curRow);
        hRow.height = 22;
        headers.forEach((h, idx) => {
          const cell = hRow.getCell(idx + 1);
          cell.value = h;
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
          cell.border = borderHeaderBottom;
          const isWastageCol = idx === 7;
          cell.font = {
            name: "Calibri",
            size: 10,
            bold: true,
            color: { argb: isWastageCol ? "FFDC2626" : "FF334155" }
          };
          cell.alignment = {
            vertical: "middle",
            horizontal: idx === 0 ? "left" : idx === 1 ? "center" : "right",
            indent: idx === 0 ? 1 : 0
          };
        });
        curRow++;

        // Item Rows
        sec.rows.forEach((r, rIdx) => {
          const dRow = ws.getRow(curRow);
          dRow.height = 20;
          const zebra = rIdx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

          const vals = [
            r.name,
            r.uom,
            excelFmtNum(r.planned, false),
            excelFmtNum(r.received, false),
            excelFmtNum(r.extra, true),
            excelFmtNum(r.totalRecv, false),
            excelFmtNum(r.returned, true),
            excelFmtNum(r.cookedWastage, true),
            excelFmtNum(r.totalUsed, false),
            Number((r.usedPct || 0).toFixed(1)) / 100,
            Number((r.wastagePct || 0).toFixed(1)) / 100
          ];

          vals.forEach((v, idx) => {
            const cell = dRow.getCell(idx + 1);
            cell.value = v;
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: zebra } };
            cell.border = borderThin;

            let fontColor = "FF0F172A";
            let isBold = true;

            if (idx === 0) {
              cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
              fontColor = "FF0F172A";
            } else if (idx === 1) {
              cell.alignment = { vertical: "middle", horizontal: "center" };
              fontColor = "FF2563EB"; // Blue UOM
            } else {
              cell.alignment = { vertical: "middle", horizontal: "right" };
              if (idx === 2) fontColor = "FF64748B"; // Muted Planned
              if ((idx === 4 || idx === 6 || idx === 7) && v === "-") {
                fontColor = "FF94A3B8";
                isBold = false;
              }
              if (idx === 7 && v !== "-") fontColor = "FFDC2626"; // Red Cooked Wastage
              if (idx === 9) {
                cell.numFmt = "0.0%";
                fontColor = "FF0D9488"; // Teal Used %
              } else if (idx === 10) {
                cell.numFmt = "0.0%";
                fontColor = r.wastagePct > 0 ? "FFDC2626" : "FF64748B"; // Red Wastage % when > 0
              } else if (typeof v === "number") {
                cell.numFmt = "0.00";
              }
            }

            cell.font = { name: "Calibri", size: 10, bold: isBold, color: { argb: fontColor } };
          });
          curRow++;
        });

        // Space after each session
        ws.getRow(curRow).height = 10;
        curRow++;
      });

      // ---- GRAND TOTAL ROW ----
      const t = rep.totals;
      const totRow = ws.getRow(curRow);
      totRow.height = 24;
      const totVals = [
        "GRAND TOTAL (ALL UNITS)",
        "",
        Number(t.grandPlanned.toFixed(2)),
        Number(t.grandRecv.toFixed(2)),
        Number(t.grandExtra.toFixed(2)),
        Number(t.grandTotalRecv.toFixed(2)),
        Number(t.grandReturned.toFixed(2)),
        Number(t.grandCookedWastage.toFixed(2)),
        Number(t.grandTotalUsed.toFixed(2)),
        Number(t.grandUsedPct.toFixed(1)) / 100,
        Number(t.grandWastagePct.toFixed(1)) / 100
      ];

      totVals.forEach((v, idx) => {
        const cell = totRow.getCell(idx + 1);
        cell.value = v;
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: true,
          color: { argb: idx === 7 || (idx === 10 && t.grandWastagePct > 0) ? "FFFCA5A5" : "FFFFFFFF" }
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: idx === 0 ? "left" : idx === 1 ? "center" : "right",
          indent: idx === 0 ? 1 : 0
        };
        if (idx === 9 || idx === 10) cell.numFmt = "0.0%";
        else if (typeof v === "number") cell.numFmt = "0.00";
      });
      curRow++;

      // ---- FOOTER METADATA BAR ----
      ws.mergeCells(`A${curRow}:B${curRow}`);
      ws.mergeCells(`C${curRow}:D${curRow}`);
      ws.mergeCells(`E${curRow}:F${curRow}`);
      ws.mergeCells(`G${curRow}:H${curRow}`);
      ws.mergeCells(`I${curRow}:K${curRow}`);

      const fRow = ws.getRow(curRow);
      fRow.height = 22;
      for (let c = 1; c <= 11; c++) {
        fRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        fRow.getCell(c).border = borderHeaderBottom;
      }

      const fCells = [
        { col: 1, text: `SUPERVISOR: ${rep.supervisor}`, align: "left" },
        { col: 3, text: `EXPECTED PLATES: ${t.grandExpectedPlates}`, align: "center" },
        { col: 5, text: `ACTUAL PLATES: ${t.grandActualPlates}`, align: "center" },
        { col: 7, text: `PLATE WASTAGE: ${t.grandPlateWastage.toFixed(2)} Kg`, align: "center" },
        { col: 9, text: `IN-CHARGE: ${rep.incharge}`, align: "right" }
      ];
      fCells.forEach(fc => {
        const cell = fRow.getCell(fc.col);
        cell.value = fc.text;
        cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF334155" } };
        cell.alignment = { vertical: "middle", horizontal: fc.align, indent: fc.align === "left" ? 1 : 0 };
      });
    }

    /* ---------------------------------------------------------------------
       SHEETJS FALLBACK (USED ONLY IF OFFLINE / CDN BLOCKED)
    --------------------------------------------------------------------- */
    function buildWorksheetForDate(isoStr) {
      const rep = buildDayReportData(isoStr);
      const aoa = [
        [`ALVA'S CIS — CHEF'S TOUCH WASTAGE REPORT`, "", "", "", "", "", "", "", "", "DATE:", rep.displayDate],
        [`UNIT: ALVA'S CIS — Production Indent & Wastages`, "", "", "", "", "", "", "", "", "DAY:", rep.dayName],
        []
      ];

      rep.sessionsData.forEach(sec => {
        aoa.push([
          sec.sessionName,
          "",
          "Expected Plates:",
          sec.expPlates,
          "Actual Plates:",
          sec.actPlates,
          "Plate Wastage (Kg):",
          sec.plateWastage,
          "",
          "",
          ""
        ]);
        aoa.push([
          "Item Name",
          "UOM",
          "Planned",
          "Received",
          "Extra",
          "Total Recv",
          "Returned",
          "Cooked Wastage",
          "Total Used",
          "Used %",
          "Wastage %"
        ]);
        sec.rows.forEach(r => {
          aoa.push([
            r.name,
            r.uom,
            Number(r.planned.toFixed(2)),
            Number(r.received.toFixed(2)),
            r.extra > 0 ? Number(r.extra.toFixed(2)) : "-",
            Number(r.totalRecv.toFixed(2)),
            r.returned > 0 ? Number(r.returned.toFixed(2)) : "-",
            r.cookedWastage > 0 ? Number(r.cookedWastage.toFixed(2)) : "-",
            Number(r.totalUsed.toFixed(2)),
            `${r.usedPct.toFixed(1)}%`,
            `${r.wastagePct.toFixed(1)}%`
          ]);
        });
        aoa.push([]);
      });

      const t = rep.totals;
      aoa.push([
        "GRAND TOTAL (ALL UNITS)",
        "",
        Number(t.grandPlanned.toFixed(2)),
        Number(t.grandRecv.toFixed(2)),
        Number(t.grandExtra.toFixed(2)),
        Number(t.grandTotalRecv.toFixed(2)),
        Number(t.grandReturned.toFixed(2)),
        Number(t.grandCookedWastage.toFixed(2)),
        Number(t.grandTotalUsed.toFixed(2)),
        `${t.grandUsedPct.toFixed(1)}%`,
        `${t.grandWastagePct.toFixed(1)}%`
      ]);
      aoa.push([
        `SUPERVISOR: ${rep.supervisor}`,
        "",
        `EXPECTED PLATES: ${t.grandExpectedPlates}`,
        "",
        `ACTUAL PLATES: ${t.grandActualPlates}`,
        "",
        `PLATE WASTAGE: ${t.grandPlateWastage.toFixed(2)} Kg`,
        "",
        `IN-CHARGE: ${rep.incharge}`,
        "",
        ""
      ]);

      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = [
        { wch: 28 },
        { wch: 9 },
        { wch: 12 },
        { wch: 12 },
        { wch: 10 },
        { wch: 12 },
        { wch: 12 },
        { wch: 16 },
        { wch: 12 },
        { wch: 11 },
        { wch: 12 }
      ];
      return ws;
    }

    async function exportExcelWorkbook(mode) {
      const monthPrefix = state.selectedDate.slice(0, 7); // YYYY-MM
      const dates = mode === "daily"
        ? [state.selectedDate]
        : Object.keys(state.db.dayData || {})
            .filter(d => d.startsWith(monthPrefix))
            .sort();

      if (mode !== "daily") {
        if (!dates.includes(state.selectedDate)) dates.push(state.selectedDate);
        dates.sort();
      }

      const fileName = mode === "daily"
        ? `ALVAS_CIS_Wastage_${formatSheetDate(state.selectedDate)}.xlsx`
        : `ALVAS_CIS_Monthly_Wastage_${monthPrefix}.xlsx`;

      showToast("Generating formatted Excel...");

      try {
        const ExcelJS = await loadExcelJS();
        const workbook = new ExcelJS.Workbook();
        workbook.creator = "ALVA'S CIS — Chef's Touch";
        workbook.created = new Date();

        dates.forEach(d => buildStyledExcelWorksheet(workbook, d));

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast(mode === "daily"
          ? "Downloaded Styled Today's Excel (.xlsx)"
          : `Downloaded Styled Monthly Excel (${dates.length} sheets)`
        );
      } catch (err) {
        console.warn("ExcelJS unavailable, falling back to SheetJS:", err);
        const wb = XLSX.utils.book_new();
        dates.forEach(d => {
          const ws = buildWorksheetForDate(d);
          XLSX.utils.book_append_sheet(wb, ws, formatSheetDate(d));
        });
        XLSX.writeFile(wb, fileName);
        showToast(mode === "daily"
          ? "Downloaded Today's Excel (.xlsx)"
          : `Downloaded Monthly Excel (${dates.length} sheets)`
        );
      }
    }


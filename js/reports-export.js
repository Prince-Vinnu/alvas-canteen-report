/* =====================================================================
       WHATSAPP, PNG SNAPSHOT (UNCLIPPED 1020PX), AND EXCEL (.XLSX) EXPORTS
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
            Number(r.extra.toFixed(2)),
            Number(r.totalRecv.toFixed(2)),
            Number(r.returned.toFixed(2)),
            Number(r.cookedWastage.toFixed(2)),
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
        { wch: 26 },
        { wch: 8 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 16 },
        { wch: 12 },
        { wch: 10 },
        { wch: 11 }
      ];
      return ws;
    }

    function exportExcelWorkbook(mode) {
      const wb = XLSX.utils.book_new();
      if (mode === "daily") {
        const ws = buildWorksheetForDate(state.selectedDate);
        XLSX.utils.book_append_sheet(wb, ws, formatSheetDate(state.selectedDate));
        XLSX.writeFile(wb, `ALVAS_CIS_Wastage_${formatSheetDate(state.selectedDate)}.xlsx`);
        showToast("Downloaded Today's Excel (.xlsx)");
      } else {
        const monthPrefix = state.selectedDate.slice(0, 7); // YYYY-MM
        const dates = Object.keys(state.db.dayData || {})
          .filter(d => d.startsWith(monthPrefix))
          .sort();
        if (!dates.includes(state.selectedDate)) dates.push(state.selectedDate);
        dates.sort();

        dates.forEach(d => {
          const ws = buildWorksheetForDate(d);
          XLSX.utils.book_append_sheet(wb, ws, formatSheetDate(d));
        });
        XLSX.writeFile(wb, `ALVAS_CIS_Monthly_Wastage_${monthPrefix}.xlsx`);
        showToast(`Downloaded Monthly Excel (${dates.length} sheets)`);
      }
    }

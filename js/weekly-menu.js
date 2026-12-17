/* =====================================================================
       RENDER TAB 3: WEEKLY MENU UPLOAD & MANAGEMENT
    ===================================================================== */
    function renderMenuTab() {
      const isoStr = state.selectedDate;
      const dayName = DAYS_OF_WEEK[getDayIndex(isoStr)];
      document.getElementById("menu-editor-date-title").textContent = `Menu for ${formatDisplayDate(isoStr)} (${dayName})`;

      const grid = document.getElementById("menu-sessions-grid");
      grid.innerHTML = SESSIONS.map(sessionName => {
        const items = getUnifiedSessionItems(isoStr, sessionName);
        const rowsHtml = items.length
          ? items
              .map(
                (it, idx) => `
              <div class="flex items-center justify-between gap-2 py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-xs font-extrabold text-slate-400 font-mono">${idx + 1}.</span>
                  <span class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(it.name)}</span>
                  <button onclick="openEditItemNameModal('${isoStr}','${sessionName}','${escapeJs(it.name)}')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 text-[10px] font-bold shrink-0" title="Edit Item Name">✏️</button>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${buildUomSelectHTML(it.uom || "Kg", `onItemUomChange('${isoStr}','${sessionName}','${escapeJs(it.name)}', this)`)}
                  <button onclick="removeMenuItem('${isoStr}','${sessionName}','${escapeJs(it.name)}')" class="w-6 h-6 rounded text-slate-400 hover:text-rose-600 font-bold">&times;</button>
                </div>
              </div>`
              )
              .join("")
          : `<div class="text-xs text-slate-400 py-4 text-center">No dishes set for ${sessionName}.</div>`;

        return `
          <div class="border border-slate-200 rounded-2xl p-3.5 bg-white">
            <div class="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
              <span class="text-xs font-extrabold uppercase tracking-wider text-slate-800">${sessionName}</span>
              <button onclick="openAddDishForMenuSession('${sessionName}')" class="text-xs font-bold text-blue-600 hover:text-blue-800">
                + Add Dish
              </button>
            </div>
            <div class="space-y-2">${rowsHtml}</div>
          </div>
        `;
      }).join("");
    }

    function openAddDishForMenuSession(sessionName) {
      state.activeSession = sessionName;
      updateSessionPillsUI();
      openAddItemModal("menu");
    }

    function clearCurrentDayMenu() {
      const isoStr = state.selectedDate;
      if (!confirm(`Clear all dishes for ${formatDisplayDate(isoStr)}?`)) return;
      if (!state.db.customMenusByDate) state.db.customMenusByDate = {};
      state.db.customMenusByDate[isoStr] = {
        BREAKFAST: [],
        LUNCH: [],
        "HI-TEA": [],
        DINNER: []
      };
      const dayRec = ensureDayRecord(isoStr);
      SESSIONS.forEach(s => {
        dayRec.sessions[s].items = {};
      });
      saveAllData();
      renderAll();
      showToast(`Cleared menu for ${formatDisplayDate(isoStr)}`);
    }

    function resetToDefaultWeeklyMenu() {
      const isoStr = state.selectedDate;
      if (!confirm(`Restore default sample menu for ${formatDisplayDate(isoStr)}? (Entered weights will be preserved)`)) return;
      if (state.db.customMenusByDate && state.db.customMenusByDate[isoStr]) {
        delete state.db.customMenusByDate[isoStr];
      }
      state.db.weeklyTemplate = JSON.parse(JSON.stringify(DEFAULT_WEEKLY_TEMPLATE));

      // Remove stale ad-hoc items that have zero weight/planned values
      const dayIdx = getDayIndex(isoStr);
      const defaultDay = DEFAULT_WEEKLY_TEMPLATE[dayIdx];
      const dayRec = ensureDayRecord(isoStr);
      SESSIONS.forEach(s => {
        const defaultNames = new Set((defaultDay[s] || []).map(x => x.name));
        const itemsMap = dayRec.sessions[s].items || {};
        Object.keys(itemsMap).forEach(k => {
          const r = itemsMap[k];
          const hasData = (parseFloat(r.planned) || 0) > 0 || evalWeightExpr(r.recvExpr) > 0 || (parseFloat(r.wastage) || 0) > 0;
          if (!defaultNames.has(k) && !hasData) {
            delete itemsMap[k];
          }
        });
      });

      saveAllData();
      renderAll();
      showToast("Restored sample weekly menu.");
    }

    function saveWeeklyMenuExplicit() {
      const isoStr = state.selectedDate;
      const dayIdx = getDayIndex(isoStr);
      if (!state.db.weeklyTemplate) state.db.weeklyTemplate = JSON.parse(JSON.stringify(DEFAULT_WEEKLY_TEMPLATE));

      const daySnapshot = {};
      SESSIONS.forEach(s => {
        daySnapshot[s] = getUnifiedSessionItems(isoStr, s).map((it, idx) => ({
          name: it.name,
          uom: it.uom || "Kg",
          order: idx
        }));
      });
      state.db.weeklyTemplate[dayIdx] = daySnapshot;
      saveAllData();
      showToast(`Saved ${DAYS_OF_WEEK[dayIdx]} menu & synced to cloud!`);
    }

    function openBulkMenuPasteModal() {
      document.getElementById("modal-bulk-menu").classList.remove("hidden");
    }

    function closeBulkMenuPasteModal() {
      document.getElementById("modal-bulk-menu").classList.add("hidden");
    }

    function applyBulkPastedMenu() {
      const text = document.getElementById("bulk-menu-textarea").value.trim();
      if (!text) {
        showToast("Please paste menu lines first.");
        return;
      }
      const isoStr = state.selectedDate;
      const customMenu = ensureCustomDateMenuClone(isoStr);
      const lines = text.split(/\r?\n/);

      lines.forEach(line => {
        const match = line.match(/^(BREAKFAST|LUNCH|HI-TEA|HITEX|DINNER)\s*[:\-]\s*(.+)$/i);
        if (!match) return;
        let sess = match[1].toUpperCase();
        if (sess === "HITEX") sess = "HI-TEA";
        const parts = match[2].split(",").map(p => p.trim()).filter(Boolean);
        customMenu[sess] = parts.map((raw, idx) => {
          const uomMatch = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
          const name = (uomMatch ? uomMatch[1] : raw).trim().toUpperCase();
          const uom = (uomMatch ? uomMatch[2] : "Kg").trim();
          return { name, uom, order: idx };
        });
      });

      saveAllData();
      closeBulkMenuPasteModal();
      renderAll();
      showToast(`Applied pasted menu to ${formatDisplayDate(isoStr)}`);
    }

    async function handleMenuImageUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const statusEl = document.getElementById("menu-upload-status");
      const apiKey = (localStorage.getItem(STORAGE_KEY_GEMINI_KEY) || "").trim();

      if (!apiKey) {
        statusEl.innerHTML = `Loaded <strong>"${escapeHtml(file.name)}"</strong>. To auto-extract dishes from photos, add your Gemini API Key in <strong>⚙️ Settings</strong>, or use <strong>📋 Paste / Import Menu</strong> / edit dishes below.`;
        showToast("Image selected. Add Gemini API Key in ⚙️ for auto-OCR or edit below.");
        return;
      }

      statusEl.textContent = `Scanning "${file.name}" with Gemini Vision AI...`;
      try {
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const promptText = `Extract the canteen menu from this image into strict JSON.
If the image shows a 7-day weekly menu chart (Monday to Sunday, or specific dates like 14-12-2026 to 20-12-2026), return:
{
  "isWeekly": true,
  "days": {
    "Monday": {"date": "YYYY-MM-DD or empty if not shown", "BREAKFAST":[{"name":"DISH","uom":"Kg"}],"LUNCH":[...],"HI-TEA":[...],"DINNER":[...]},
    "Tuesday": {...},
    "Wednesday": {...},
    "Thursday": {...},
    "Friday": {...},
    "Saturday": {...},
    "Sunday": {...}
  }
}
If the image shows only a single day menu, return:
{
  "isWeekly": false,
  "BREAKFAST":[{"name":"DISH","uom":"Kg"}],"LUNCH":[...],"HI-TEA":[...],"DINNER":[...]
}
Rules:
- Use UOM "Pcs" for countable items (Idli, Vada, Dosa, Chapathi, Poori, Papad, Fryums, Samosa, Puff, Buns, Bonda, Bajji).
- Use UOM "Ltr" for liquids (Tea, Coffee, Milk, Juice, Buttermilk).
- Use UOM "Kg" for curries, rice, bath, pulav, sambar, rasam, chutney, curd, pickle, payasa, sheera.
- Keep dish names uppercase. Return ONLY valid JSON.`;

        const modelsToTry = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite"];
        let data = null;
        let lastErrMsg = "";

        for (const modelName of modelsToTry) {
          for (let attempt = 1; attempt <= 2; attempt++) {
            statusEl.textContent = `Scanning "${file.name}" (${modelName}, attempt ${attempt})...`;
            const resp = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        { text: promptText },
                        { inlineData: { mimeType: file.type || "image/jpeg", data: base64 } }
                      ]
                    }
                  ],
                  generationConfig: {
                    responseMimeType: "application/json"
                  }
                })
              }
            );

            const jsonResp = await resp.json();
            if (resp.ok && !jsonResp.error) {
              data = jsonResp;
              break;
            }

            lastErrMsg = jsonResp?.error?.message || `HTTP ${resp.status}`;
            const isTemporaryLoad = resp.status === 429 || resp.status === 503 || /high demand|overloaded|unavailable|quota/i.test(lastErrMsg);
            if (!isTemporaryLoad) {
              throw new Error(lastErrMsg);
            }
            if (attempt < 2) {
              await new Promise(r => setTimeout(r, 1500));
            }
          }
          if (data) break;
        }

        if (!data) {
          throw new Error(lastErrMsg || "Model is temporarily busy. Please try again.");
        }
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Could not parse JSON from image.");

        const parsed = JSON.parse(jsonMatch[0]);
        const dayNameToIdx = {
          sunday: 0, sun: 0,
          monday: 1, mon: 1,
          tuesday: 2, tue: 2, tues: 2,
          wednesday: 3, wed: 3,
          thursday: 4, thu: 4, thur: 4, thurs: 4,
          friday: 5, fri: 5,
          saturday: 6, sat: 6
        };

        const normalizeSessionItems = (arr) =>
          (Array.isArray(arr) ? arr : [])
            .filter(item => item && String(item.name || "").trim())
            .map((item, idx) => ({
              name: String(item.name || "").toUpperCase().trim(),
              uom: item.uom || "Kg",
              order: idx
            }));

        if (parsed.days && typeof parsed.days === "object") {
          if (!state.db.weeklyTemplate) {
            state.db.weeklyTemplate = JSON.parse(JSON.stringify(DEFAULT_WEEKLY_TEMPLATE));
          }
          if (!state.db.customMenusByDate) {
            state.db.customMenusByDate = {};
          }

          // Compute Monday..Sunday dates of the week containing state.selectedDate as fallback
          const [sy, sm, sd] = state.selectedDate.split("-").map(Number);
          const selDateObj = new Date(sy, sm - 1, sd);
          const selDow = selDateObj.getDay(); // 0=Sun..6=Sat
          const diffToMon = selDow === 0 ? -6 : 1 - selDow;
          const weekMonObj = new Date(sy, sm - 1, sd + diffToMon);

          let populatedDaysCount = 0;

          Object.entries(parsed.days).forEach(([dayKey, dayObj]) => {
            if (!dayObj || typeof dayObj !== "object") return;
            const normKey = dayKey.toLowerCase().trim();
            const dayIdx = dayNameToIdx[normKey];
            if (dayIdx === undefined) return;

            const daySessions = {};
            let hasAnyItem = false;
            SESSIONS.forEach(s => {
              const items = normalizeSessionItems(dayObj[s]);
              daySessions[s] = items;
              if (items.length) hasAnyItem = true;
            });
            if (!hasAnyItem) return;

            // Update weekly template for that weekday
            state.db.weeklyTemplate[dayIdx] = JSON.parse(JSON.stringify(daySessions));

            // Determine exact ISO date (from OCR date if valid YYYY-MM-DD, else matching weekday of selected week)
            let targetIso = "";
            if (typeof dayObj.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dayObj.date.trim())) {
              targetIso = dayObj.date.trim();
            } else {
              const offsetFromMon = dayIdx === 0 ? 6 : dayIdx - 1;
              const dt = new Date(weekMonObj.getFullYear(), weekMonObj.getMonth(), weekMonObj.getDate() + offsetFromMon);
              targetIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
            }

            state.db.customMenusByDate[targetIso] = JSON.parse(JSON.stringify(daySessions));
            populatedDaysCount++;
          });

          saveAllData();
          renderAll();
          statusEl.textContent = `Extracted & populated all ${populatedDaysCount} days from "${file.name}" into Weekly Menu & synced to cloud!`;
          showToast(`All ${populatedDaysCount} days populated from chart!`);
        } else {
          const isoStr = state.selectedDate;
          const customMenu = ensureCustomDateMenuClone(isoStr);

          SESSIONS.forEach(s => {
            if (Array.isArray(parsed[s]) && parsed[s].length) {
              customMenu[s] = normalizeSessionItems(parsed[s]);
            }
          });

          saveAllData();
          renderAll();
          statusEl.textContent = `Extracted & loaded menu from "${file.name}" for ${formatDisplayDate(isoStr)}!`;
          showToast("Menu extracted from image!");
        }
      } catch (err) {
        statusEl.textContent = `Could not auto-extract "${file.name}": ${err.message}. You can use Paste / Import Menu or edit dishes below.`;
      }
    }

    /* =====================================================================
       RENDER TAB 4: REPORTS, INLINE EDITING, WHATSAPP, PNG & EXCEL
       (STRICTLY EXCLUDES "ADDED BY" METADATA FROM ALL SHARED OUTPUTS)
    ===================================================================== */
    function toggleReportFilterMode() {
      state.reportShowAllItems = !state.reportShowAllItems;
      const btn = document.getElementById("btn-report-filter-mode");
      if (btn) {
        btn.textContent = state.reportShowAllItems ? "Showing: All Day Items" : "Showing: Active Rows Only";
      }
      renderReportsTab();
    }

    function buildDayReportData(isoStr) {
      const dayRec = ensureDayRecord(isoStr);
      const sessionsData = [];

      let grandPlanned = 0;
      let grandRecv = 0;
      let grandExtra = 0;
      let grandTotalRecv = 0;
      let grandReturned = 0;
      let grandCookedWastage = 0;
      let grandTotalUsed = 0;
      let grandExpectedPlates = 0;
      let grandActualPlates = 0;
      let grandPlateWastage = 0;

      SESSIONS.forEach(sessionName => {
        const sessRec = getSessionRecord(isoStr, sessionName);
        const items = getUnifiedSessionItems(isoStr, sessionName);

        const expPlates = getSessionExpectedPlates(sessRec);
        const actPlates = sessRec.actualPlates !== undefined && sessRec.actualPlates !== "" ? Number(sessRec.actualPlates) || 0 : 0;
        const plateWastage = sessRec.plateWastage !== undefined && sessRec.plateWastage !== "" ? parseFloat(sessRec.plateWastage) || 0 : 0;

        grandExpectedPlates += expPlates;
        grandActualPlates += actPlates;
        grandPlateWastage += plateWastage;

        const rows = [];
        items.forEach(item => {
          const rec = (sessRec.items && sessRec.items[item.name]) || {};
          const uom = rec.uom || item.uom || "Kg";
          const planned = parseFloat(rec.planned) || 0;
          const received = evalWeightExpr(rec.recvExpr);
          const extra = parseFloat(rec.extra) || 0;
          const totalRecv = received + extra;
          const returned = parseFloat(rec.returned) || 0;
          const cookedWastage = parseFloat(rec.wastage) || 0;
          const totalUsed = Math.max(0, totalRecv - returned - cookedWastage);
          const usedPct = totalRecv > 0 ? (totalUsed / totalRecv) * 100 : 0;
          const wastagePct = totalRecv > 0 ? (cookedWastage / totalRecv) * 100 : 0;

          const isActive = planned > 0 || totalRecv > 0 || returned > 0 || cookedWastage > 0;
          if (!state.reportShowAllItems && !isActive) return;

          grandPlanned += planned;
          grandRecv += received;
          grandExtra += extra;
          grandTotalRecv += totalRecv;
          grandReturned += returned;
          grandCookedWastage += cookedWastage;
          grandTotalUsed += totalUsed;

          rows.push({
            name: item.name,
            uom,
            planned,
            received,
            extra,
            totalRecv,
            returned,
            cookedWastage,
            totalUsed,
            usedPct,
            wastagePct
          });
        });

        sessionsData.push({
          sessionName,
          expPlates,
          actPlates,
          plateWastage,
          rows
        });
      });

      const grandUsedPct = grandTotalRecv > 0 ? (grandTotalUsed / grandTotalRecv) * 100 : 0;
      const grandWastagePct = grandTotalRecv > 0 ? (grandCookedWastage / grandTotalRecv) * 100 : 0;

      return {
        isoStr,
        displayDate: formatDisplayDate(isoStr),
        dayName: DAYS_OF_WEEK[getDayIndex(isoStr)],
        supervisor: dayRec.supervisor || "NATESH",
        incharge: dayRec.incharge || "RAJENDRA YADAV",
        sessionsData,
        totals: {
          grandPlanned,
          grandRecv,
          grandExtra,
          grandTotalRecv,
          grandReturned,
          grandCookedWastage,
          grandTotalUsed,
          grandUsedPct,
          grandWastagePct,
          grandExpectedPlates,
          grandActualPlates,
          grandPlateWastage
        }
      };
    }

    function handleReportInlineEdit(sessionName, itemName, field, val) {
      const lockInfo = getDateLockState(state.selectedDate);
      if (lockInfo.locked) return;
      const sessRec = getSessionRecord(state.selectedDate, sessionName);

      if (field === "expectedPlates") {
        sessRec.expectedPlates = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
      } else if (field === "actualPlates") {
        sessRec.actualPlates = val === "" ? "" : Math.max(0, parseInt(val, 10) || 0);
      } else if (field === "plateWastage") {
        sessRec.plateWastage = val === "" ? "" : Math.max(0, parseFloat(val) || 0);
      } else if (itemName) {
        if (!sessRec.items[itemName]) sessRec.items[itemName] = {};
        sessRec.items[itemName][field] = val === "" ? "" : Math.max(0, parseFloat(val) || 0);
      }

      saveAllData();
      renderReportsTab();
    }

    function renderReportsTab() {
      const isoStr = state.selectedDate;
      const rep = buildDayReportData(isoStr);
      const lockInfo = getDateLockState(isoStr);
      const canInlineEdit = state.isAdmin && !lockInfo.locked;

      document.getElementById("rep-title-date").textContent = `Wastage Report of (Date: ${rep.displayDate})`;
      document.getElementById("rep-right-date").textContent = `DATE: ${rep.displayDate}`;
      document.getElementById("rep-right-day").textContent = `DAY: ${rep.dayName}`;
      document.getElementById("rep-foot-supervisor").textContent = rep.supervisor;
      document.getElementById("rep-foot-incharge").textContent = rep.incharge;
      document.getElementById("rep-foot-plates").textContent =
        `EXPECTED PLATES: ${rep.totals.grandExpectedPlates} | ACTUAL PLATES: ${rep.totals.grandActualPlates} | PLATE WASTAGE: ${rep.totals.grandPlateWastage.toFixed(2)} Kg`;

      const tbody = document.getElementById("report-table-body");
      let html = "";

      rep.sessionsData.forEach(sec => {
        const expHtml = canInlineEdit
          ? `<input type="number" min="0" value="${sec.expPlates}" onchange="handleReportInlineEdit('${sec.sessionName}', null, 'expectedPlates', this.value)" class="w-16 px-1.5 py-0.5 text-center font-extrabold text-slate-900 bg-white border border-amber-400 rounded" />`
          : `<span>${sec.expPlates}</span>`;

        const actHtml = canInlineEdit
          ? `<input type="number" min="0" value="${sec.actPlates || ""}" placeholder="0" onchange="handleReportInlineEdit('${sec.sessionName}', null, 'actualPlates', this.value)" class="w-16 px-1.5 py-0.5 text-center font-extrabold text-blue-900 bg-white border border-blue-400 rounded" />`
          : `<span>${sec.actPlates}</span>`;

        const pwHtml = canInlineEdit
          ? `<input type="number" step="0.01" min="0" value="${sec.plateWastage || ""}" placeholder="0.00" onchange="handleReportInlineEdit('${sec.sessionName}', null, 'plateWastage', this.value)" class="w-16 px-1.5 py-0.5 text-center font-extrabold text-rose-700 bg-white border border-rose-300 rounded" />`
          : `<span class="text-rose-700">${sec.plateWastage.toFixed(2)}</span>`;

        // Session Banner Row
        html += `
          <tr id="rep-sess-${sec.sessionName}" class="bg-amber-100/90 border-t-2 border-b border-amber-300">
            <td colspan="4" class="px-4 py-2 font-extrabold text-xs tracking-wider text-slate-900 uppercase">
              ${sec.sessionName}
            </td>
            <td colspan="7" class="px-4 py-2 text-right font-extrabold text-xs text-slate-800">
              Expected Plates: ${expHtml} &nbsp;|&nbsp; Actual Plates: ${actHtml} &nbsp;|&nbsp; Plate Wastage: ${pwHtml} Kg
            </td>
          </tr>
          <tr class="bg-slate-100 border-b border-slate-300 text-[11px] font-extrabold text-slate-600">
            <th class="px-4 py-2 text-left">Item Name</th>
            <th class="px-2 py-2 text-center">UOM</th>
            <th class="px-2 py-2 text-right">Planned</th>
            <th class="px-2 py-2 text-right">Received</th>
            <th class="px-2 py-2 text-right">Extra</th>
            <th class="px-2 py-2 text-right">Total Recv</th>
            <th class="px-2 py-2 text-right">Returned</th>
            <th class="px-2 py-2 text-right text-rose-700">Cooked Wastage</th>
            <th class="px-2 py-2 text-right">Total Used</th>
            <th class="px-2 py-2 text-right">Used %</th>
            <th class="px-4 py-2 text-right">Wastage %</th>
          </tr>
        `;

        if (!sec.rows.length) {
          html += `
            <tr class="border-b border-slate-200">
              <td colspan="11" class="px-4 py-3 text-center text-xs text-slate-400 italic">No active items in ${sec.sessionName}.</td>
            </tr>
          `;
        } else {
          sec.rows.forEach(r => {
            const extraCell = canInlineEdit
              ? `<input type="number" step="0.01" min="0" value="${r.extra > 0 ? r.extra : ""}" placeholder="-" onchange="handleReportInlineEdit('${sec.sessionName}','${escapeJs(r.name)}','extra',this.value)" class="w-16 text-right px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50 font-mono text-xs" />`
              : (r.extra > 0 ? r.extra.toFixed(2) : "-");

            const retCell = canInlineEdit
              ? `<input type="number" step="0.01" min="0" value="${r.returned > 0 ? r.returned : ""}" placeholder="-" onchange="handleReportInlineEdit('${sec.sessionName}','${escapeJs(r.name)}','returned',this.value)" class="w-16 text-right px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50 font-mono text-xs" />`
              : (r.returned > 0 ? r.returned.toFixed(2) : "-");

            const wastCell = canInlineEdit
              ? `<input type="number" step="0.01" min="0" value="${r.cookedWastage > 0 ? r.cookedWastage : ""}" placeholder="-" onchange="handleReportInlineEdit('${sec.sessionName}','${escapeJs(r.name)}','wastage',this.value)" class="w-16 text-right px-1.5 py-0.5 rounded border border-rose-300 bg-rose-50/60 text-rose-700 font-bold font-mono text-xs" />`
              : (r.cookedWastage > 0 ? `<span class="text-rose-700 font-bold">${r.cookedWastage.toFixed(2)}</span>` : "-");

            html += `
              <tr class="border-b border-slate-200 hover:bg-slate-50/80">
                <td class="px-4 py-2 font-extrabold text-slate-900">${escapeHtml(r.name)}</td>
                <td class="px-2 py-2 text-center font-bold text-blue-700">${escapeHtml(r.uom)}</td>
                <td class="px-2 py-2 text-right font-mono text-slate-600">${r.planned > 0 ? r.planned.toFixed(2) : "-"}</td>
                <td class="px-2 py-2 text-right font-mono font-bold text-slate-900">${r.received > 0 ? r.received.toFixed(2) : "0.00"}</td>
                <td class="px-2 py-2 text-right font-mono text-slate-700">${extraCell}</td>
                <td class="px-2 py-2 text-right font-mono font-bold text-slate-900">${r.totalRecv.toFixed(2)}</td>
                <td class="px-2 py-2 text-right font-mono text-slate-700">${retCell}</td>
                <td class="px-2 py-2 text-right font-mono">${wastCell}</td>
                <td class="px-2 py-2 text-right font-mono font-extrabold text-slate-900">${r.totalUsed.toFixed(2)}</td>
                <td class="px-2 py-2 text-right font-mono font-bold text-emerald-700">${r.usedPct.toFixed(1)}%</td>
                <td class="px-4 py-2 text-right font-mono font-bold ${r.wastagePct > 5 ? "text-rose-600" : "text-slate-600"}">${r.wastagePct.toFixed(1)}%</td>
              </tr>
            `;
          });
        }
      });

      tbody.innerHTML = html;

      // Grand Total Footer Row
      const t = rep.totals;
      document.getElementById("report-table-foot").innerHTML = `
        <tr class="bg-slate-900 text-white font-extrabold text-xs">
          <td colspan="2" class="px-4 py-2.5 uppercase tracking-wider">GRAND TOTAL (ALL UNITS)</td>
          <td class="px-2 py-2.5 text-right font-mono">${t.grandPlanned.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono">${t.grandRecv.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono">${t.grandExtra.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono text-blue-300">${t.grandTotalRecv.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono">${t.grandReturned.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono text-rose-400">${t.grandCookedWastage.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono text-emerald-300">${t.grandTotalUsed.toFixed(2)}</td>
          <td class="px-2 py-2.5 text-right font-mono text-emerald-300">${t.grandUsedPct.toFixed(1)}%</td>
          <td class="px-4 py-2.5 text-right font-mono text-rose-300">${t.grandWastagePct.toFixed(1)}%</td>
        </tr>
      `;

      renderAuditLog();
    }

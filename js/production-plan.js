/* =====================================================================
       RENDER TAB 2: PRODUCTION PLAN
    ===================================================================== */
    function updateDayMeta(field, value) {
      const dayRec = ensureDayRecord(state.selectedDate);
      dayRec[field] = value;
      saveAllData();
    }

    function onHeadcountBreakdownChange(key, val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      if (!sessRec.headcount) sessRec.headcount = { boys: 46, girls: 75, wardens: 3, mship: 8 };
      sessRec.headcount[key] = Math.max(0, parseInt(val, 10) || 0);
      const sum =
        (Number(sessRec.headcount.boys) || 0) +
        (Number(sessRec.headcount.girls) || 0) +
        (Number(sessRec.headcount.wardens) || 0) +
        (Number(sessRec.headcount.mship) || 0);
      sessRec.expectedPlates = sum;
      document.getElementById("plan-expected-plates").value = sum;
      document.getElementById("plan-headcount-badge").textContent = `Expected: ${sum}`;
      saveAllData();
    }

    function onPlanExpectedPlatesDirectChange(val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      const num = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
      sessRec.expectedPlates = num;
      document.getElementById("plan-headcount-badge").textContent = `Expected: ${num}`;
      saveAllData();
    }

    function onPlanPlannedQtyChange(itemName, val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      if (!sessRec.items[itemName]) sessRec.items[itemName] = {};
      sessRec.items[itemName].planned = val === "" ? "" : Math.max(0, parseFloat(val) || 0);
      saveAllData();
    }

    function renderPlanTab() {
      const isoStr = state.selectedDate;
      const sessionName = state.activeSession;
      const dayRec = ensureDayRecord(isoStr);
      const sessRec = getSessionRecord(isoStr, sessionName);
      const lockInfo = getDateLockState(isoStr);
      const disAttr = lockInfo.locked ? "disabled" : "";

      document.getElementById("plan-supervisor-input").value = dayRec.supervisor || "NATESH";
      document.getElementById("plan-incharge-input").value = dayRec.incharge || "RAJENDRA YADAV";

      const hc = sessRec.headcount || { boys: 46, girls: 75, wardens: 3, mship: 8 };
      const expPlates = getSessionExpectedPlates(sessRec);

      document.getElementById("plan-headcount-title").textContent = `Expected Headcount / Plates (${sessionName})`;
      document.getElementById("plan-headcount-badge").textContent = `Expected: ${expPlates}`;

      document.getElementById("hc-boys").value = hc.boys ?? 46;
      document.getElementById("hc-girls").value = hc.girls ?? 75;
      document.getElementById("hc-wardens").value = hc.wardens ?? 3;
      document.getElementById("hc-mship").value = hc.mship ?? 8;
      document.getElementById("plan-expected-plates").value = expPlates;

      ["hc-boys", "hc-girls", "hc-wardens", "hc-mship", "plan-expected-plates"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = lockInfo.locked;
      });

      const items = getUnifiedSessionItems(isoStr, sessionName);
      const listEl = document.getElementById("plan-items-list");

      if (!items.length) {
        listEl.innerHTML = `<div class="py-8 text-center text-xs text-slate-500">No items planned for ${sessionName}. Click <strong>+ Add Item</strong> above.</div>`;
        return;
      }

      listEl.innerHTML = items
        .map((item, idx) => {
          const rec = (sessRec.items && sessRec.items[item.name]) || {};
          const uom = rec.uom || item.uom || "Kg";
          const plannedVal = rec.planned !== undefined && rec.planned !== "" && Number(rec.planned) > 0 ? rec.planned : "";

          const addedBadge = item.addedBy
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-bold">+ Added by ${escapeHtml(item.addedBy)}</span>`
            : "";

          return `
            <div class="py-3 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-extrabold text-slate-400 font-mono w-6">${idx + 1}.</span>
                <span class="text-xs sm:text-sm font-extrabold text-slate-900">${escapeHtml(item.name)}</span>
                ${buildUomSelectHTML(uom, `onItemUomChange('${isoStr}','${sessionName}','${escapeJs(item.name)}', this)`, disAttr)}
                ${addedBadge}
              </div>

              <div class="flex items-center gap-1.5 ml-auto">
                <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','TOP')" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">Top</button>
                <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','UP')" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">&uarr;</button>
                <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','DOWN')" class="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">&darr;</button>
                <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(plannedVal)}" oninput="onPlanPlannedQtyChange('${escapeJs(item.name)}', this.value)" placeholder="${escapeHtml(uom)}" class="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-right text-sm font-extrabold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                <button ${disAttr} onclick="removeMenuItem('${isoStr}','${sessionName}','${escapeJs(item.name)}')" class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 font-bold disabled:opacity-30" title="Remove Item">&times;</button>
              </div>
            </div>
          `;
        })
        .join("");
    }

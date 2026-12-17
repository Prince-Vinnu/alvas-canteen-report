/* =====================================================================
       UNIFIED MENU & ITEM LIST RESOLUTION ACROSS ALL TABS
    ===================================================================== */
    function getBaseMenuForDate(isoStr) {
      if (state.db.customMenusByDate && state.db.customMenusByDate[isoStr]) {
        return state.db.customMenusByDate[isoStr];
      }
      const dayIdx = getDayIndex(isoStr);
      const tpl = (state.db.weeklyTemplate && state.db.weeklyTemplate[dayIdx]) || DEFAULT_WEEKLY_TEMPLATE[dayIdx];
      return tpl || { BREAKFAST: [], LUNCH: [], "HI-TEA": [], DINNER: [] };
    }

    function ensureCustomDateMenuClone(isoStr) {
      if (!state.db.customMenusByDate) state.db.customMenusByDate = {};
      if (!state.db.customMenusByDate[isoStr]) {
        const base = getBaseMenuForDate(isoStr);
        const clone = {};
        SESSIONS.forEach(s => {
          clone[s] = (base[s] || []).map(it => ({
            name: String(it.name || "").toUpperCase().trim(),
            uom: it.uom || "Kg",
            addedBy: it.addedBy || "",
            addedAt: it.addedAt || "",
            order: typeof it.order === "number" ? it.order : undefined
          }));
        });
        state.db.customMenusByDate[isoStr] = clone;
      }
      return state.db.customMenusByDate[isoStr];
    }

    function getUnifiedSessionItems(isoStr, sessionName) {
      const baseMenu = getBaseMenuForDate(isoStr);
      const baseList = Array.isArray(baseMenu[sessionName]) ? baseMenu[sessionName] : [];
      const sessRec = getSessionRecord(isoStr, sessionName);
      const itemsMap = sessRec.items || {};

      const mergedMap = new Map();

      baseList.forEach((entry, idx) => {
        const cleanName = String(entry.name || "").toUpperCase().trim();
        if (!cleanName) return;
        const rec = itemsMap[cleanName] || {};
        mergedMap.set(cleanName, {
          name: cleanName,
          uom: rec.uom || entry.uom || "Kg",
          addedBy: rec.addedBy || entry.addedBy || "",
          addedAt: rec.addedAt || entry.addedAt || "",
          order: typeof rec.order === "number" ? rec.order : (typeof entry.order === "number" ? entry.order : idx)
        });
      });

      // Also include any ad-hoc items saved inside sessRec.items that aren't in baseList yet
      Object.keys(itemsMap).forEach((rawKey, extraIdx) => {
        const cleanName = String(rawKey || "").toUpperCase().trim();
        if (!cleanName) return;
        const rec = itemsMap[rawKey] || {};
        if (!mergedMap.has(cleanName)) {
          mergedMap.set(cleanName, {
            name: cleanName,
            uom: rec.uom || "Kg",
            addedBy: rec.addedBy || "",
            addedAt: rec.addedAt || "",
            order: typeof rec.order === "number" ? rec.order : (baseList.length + extraIdx)
          });
        }
      });

      const list = Array.from(mergedMap.values());
      list.sort((a, b) => a.order - b.order);
      return list;
    }

    function persistUnifiedOrder(isoStr, sessionName, orderedList) {
      const customMenu = ensureCustomDateMenuClone(isoStr);
      const sessRec = getSessionRecord(isoStr, sessionName);
      customMenu[sessionName] = orderedList.map((it, idx) => {
        if (!sessRec.items[it.name]) sessRec.items[it.name] = {};
        sessRec.items[it.name].uom = it.uom || "Kg";
        sessRec.items[it.name].order = idx;
        if (it.addedBy) sessRec.items[it.name].addedBy = it.addedBy;
        if (it.addedAt) sessRec.items[it.name].addedAt = it.addedAt;
        return {
          name: it.name,
          uom: it.uom || "Kg",
          addedBy: it.addedBy || "",
          addedAt: it.addedAt || "",
          order: idx
        };
      });
    }

/* =====================================================================
       ADD / REORDER / REMOVE ITEMS (#1 TO #10 + BOTTOM)
    ===================================================================== */
    function openAddItemModal(sourceTab) {
      const lockInfo = getDateLockState(state.selectedDate);
      if (lockInfo.locked) {
        showToast("This date is locked. Unlock it first to add items.");
        return;
      }
      state.addModalSourceTab = sourceTab;
      document.getElementById("add-item-session").value = state.activeSession;
      document.getElementById("add-item-name").value = "";
      document.getElementById("add-item-uom").value = "Kg";
      document.getElementById("add-item-position").value = "BOTTOM";
      document.getElementById("modal-add-item").classList.remove("hidden");
      setTimeout(() => document.getElementById("add-item-name").focus(), 60);
    }

    function closeAddItemModal() {
      document.getElementById("modal-add-item").classList.add("hidden");
    }

    function confirmAddMenuItem(presetSession = null) {
      const lockInfo = getDateLockState(state.selectedDate);
      if (lockInfo.locked) {
        showToast("Date is locked.");
        return;
      }
      const sessionName = presetSession || document.getElementById("add-item-session").value;
      const rawName = document.getElementById("add-item-name").value.trim().toUpperCase();
      const uom = document.getElementById("add-item-uom").value || "Kg";
      const posVal = document.getElementById("add-item-position").value;

      if (!rawName) {
        showToast("Please enter an item name.");
        return;
      }

      const actor = getActiveActorName();
      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      const currentList = getUnifiedSessionItems(state.selectedDate, sessionName).filter(
        it => it.name !== rawName
      );

      const newItemObj = {
        name: rawName,
        uom,
        addedBy: actor,
        addedAt: nowTime
      };

      if (posVal === "BOTTOM") {
        currentList.push(newItemObj);
      } else {
        const idx = Math.max(0, Math.min(currentList.length, parseInt(posVal, 10) || 0));
        currentList.splice(idx, 0, newItemObj);
      }

      persistUnifiedOrder(state.selectedDate, sessionName, currentList);
      recordAuditEvent(`Added "${rawName}" (${uom}) at #${posVal === "BOTTOM" ? currentList.length : Number(posVal) + 1}`, sessionName, rawName);

      closeAddItemModal();
      state.activeSession = sessionName;
      updateSessionPillsUI();
      saveAllData();
      renderAll();
      showToast(`Added ${rawName} (${uom})`);
    }

    function moveItemPosition(isoStr, sessionName, itemName, direction) {
      const lockInfo = getDateLockState(isoStr);
      if (lockInfo.locked) return;

      const list = getUnifiedSessionItems(isoStr, sessionName);
      const idx = list.findIndex(it => it.name === itemName);
      if (idx === -1) return;

      const [item] = list.splice(idx, 1);
      if (direction === "TOP") {
        list.unshift(item);
      } else if (direction === "UP") {
        list.splice(Math.max(0, idx - 1), 0, item);
      } else if (direction === "DOWN") {
        list.splice(Math.min(list.length, idx + 1), 0, item);
      }

      persistUnifiedOrder(isoStr, sessionName, list);
      saveAllData();
      renderAll();
    }

    function openEditItemNameModal(isoStr, sessionName, itemName) {
      const lockInfo = getDateLockState(isoStr);
      if (lockInfo.locked) {
        showToast("This date is locked. Unlock it first to edit item names.");
        return;
      }
      const sessRec = getSessionRecord(isoStr, sessionName);
      const rec = (sessRec.items && sessRec.items[itemName]) || {};
      const list = getUnifiedSessionItems(isoStr, sessionName);
      const found = list.find(it => it.name === itemName);
      const currentUom = rec.uom || (found && found.uom) || "Kg";

      state.editingItemTarget = { isoStr, sessionName, oldName: itemName };
      document.getElementById("edit-item-context").textContent = `${sessionName} • ${formatDisplayDate(isoStr)}`;
      const nameInp = document.getElementById("input-edit-item-name");
      nameInp.value = itemName;

      const uomSel = document.getElementById("select-edit-item-uom");
      const stdUoms = Array.from(uomSel.options).map(o => o.value);
      if (!stdUoms.includes(currentUom)) {
        const opt = document.createElement("option");
        opt.value = currentUom;
        opt.textContent = currentUom;
        uomSel.appendChild(opt);
      }
      uomSel.value = currentUom;

      document.getElementById("modal-edit-item-name").classList.remove("hidden");
      setTimeout(() => {
        nameInp.focus();
        nameInp.select();
      }, 60);
    }

    function closeEditItemNameModal() {
      state.editingItemTarget = null;
      document.getElementById("modal-edit-item-name").classList.add("hidden");
    }

    function confirmEditItemName() {
      const target = state.editingItemTarget;
      if (!target) return;
      const { isoStr, sessionName, oldName } = target;
      const nameInp = document.getElementById("input-edit-item-name");
      const uomSel = document.getElementById("select-edit-item-uom");
      const nextName = (nameInp ? nameInp.value : "").trim().toUpperCase();
      const nextUom = (uomSel ? uomSel.value : "Kg") || "Kg";

      if (!nextName) {
        showToast("Item name cannot be empty.");
        return;
      }

      const sessRec = getSessionRecord(isoStr, sessionName);
      const oldRec = (sessRec.items && sessRec.items[oldName]) ? { ...sessRec.items[oldName] } : {};
      oldRec.uom = nextUom;

      const currentList = getUnifiedSessionItems(isoStr, sessionName);
      const updatedList = [];

      currentList.forEach(it => {
        if (it.name === oldName) {
          updatedList.push({
            ...it,
            name: nextName,
            uom: nextUom
          });
        } else if (it.name === nextName && oldName !== nextName) {
          // Avoid duplicate entry if renamed to an existing dish name
        } else {
          updatedList.push(it);
        }
      });

      if (oldName !== nextName) {
        if (sessRec.items && sessRec.items[oldName]) {
          delete sessRec.items[oldName];
        }
      }
      sessRec.items[nextName] = oldRec;

      persistUnifiedOrder(isoStr, sessionName, updatedList);
      if (oldName !== nextName) {
        recordAuditEvent(`Renamed "${oldName}" to "${nextName}" (${nextUom})`, sessionName, nextName);
      } else {
        recordAuditEvent(`Updated UOM for "${nextName}" to ${nextUom}`, sessionName, nextName);
      }

      closeEditItemNameModal();
      saveAllData();
      renderAll();
      showToast(`Updated "${nextName}"`);
    }

    function toggleStaffLayoutMode() {
      state.staffLayoutMode = state.staffLayoutMode === "table" ? "cards" : "table";
      localStorage.setItem("alvas_cis_staff_layout", state.staffLayoutMode);
      renderStaffTab();
      showToast(state.staffLayoutMode === "table" ? "Switched to side-by-side column view" : "Switched to stacked card view");
    }

    function openExcelPreviewModal() {
      const rep = buildDayReportData(state.selectedDate);
      const ws = buildWorksheetForDate(state.selectedDate);
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });

      document.getElementById("preview-modal-title").textContent =
        `Report & Excel Preview — ${rep.displayDate} (${rep.dayName})`;

      const rowsHtml = aoa
        .map(row => {
          const nonEmpty = row.some(c => String(c ?? "").trim() !== "");
          if (!nonEmpty) {
            return `<tr><td colspan="11" class="h-2 bg-slate-100"></td></tr>`;
          }
          const firstCell = String(row[0] ?? "");
          const isBanner = SESSIONS.includes(firstCell.trim().toUpperCase());
          const isGrandTotal = firstCell.startsWith("GRAND TOTAL");
          const isHeaderRow = firstCell === "Item Name";

          let trClass = "bg-white border-b border-slate-200";
          if (isBanner) trClass = "bg-amber-100 font-extrabold text-slate-900 border-t border-b border-amber-300";
          else if (isGrandTotal) trClass = "bg-slate-900 text-white font-extrabold";
          else if (isHeaderRow) trClass = "bg-slate-200/80 font-extrabold text-slate-700 border-b border-slate-300";

          const cellsHtml = Array.from({ length: 11 }, (_, idx) => {
            const val = row[idx] !== undefined ? String(row[idx]) : "";
            const alignClass = idx === 0 ? "text-left font-bold" : idx === 1 ? "text-center" : "text-right font-mono";
            return `<td class="px-2.5 py-1.5 whitespace-nowrap ${alignClass}">${escapeHtml(val)}</td>`;
          }).join("");

          return `<tr class="${trClass}">${cellsHtml}</tr>`;
        })
        .join("");

      document.getElementById("excel-preview-body").innerHTML = `
        <div class="bg-white rounded-xl border border-slate-300 overflow-x-auto shadow-sm">
          <table class="w-full border-collapse text-xs">
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;

      document.getElementById("modal-report-preview").classList.remove("hidden");
    }

    function closeExcelPreviewModal() {
      document.getElementById("modal-report-preview").classList.add("hidden");
    }

    function removeMenuItem(isoStr, sessionName, itemName) {
      const lockInfo = getDateLockState(isoStr);
      if (lockInfo.locked) return;
      if (!confirm(`Remove "${itemName}" from ${sessionName}?`)) return;

      const list = getUnifiedSessionItems(isoStr, sessionName).filter(it => it.name !== itemName);
      persistUnifiedOrder(isoStr, sessionName, list);

      const sessRec = getSessionRecord(isoStr, sessionName);
      if (sessRec.items && sessRec.items[itemName]) {
        delete sessRec.items[itemName];
      }

      recordAuditEvent(`Removed "${itemName}"`, sessionName, itemName);
      saveAllData();
      renderAll();
      showToast(`Removed ${itemName}`);
    }

/* =====================================================================
       RENDER TAB 1: STAFF WEIGHT ENTRY
    ===================================================================== */
    function getSessionExpectedPlates(sessRec) {
      if (sessRec.expectedPlates !== undefined && sessRec.expectedPlates !== null && sessRec.expectedPlates !== "") {
        return Number(sessRec.expectedPlates) || 0;
      }
      const hc = sessRec.headcount || { boys: 46, girls: 75, wardens: 3, mship: 8 };
      return (Number(hc.boys) || 0) + (Number(hc.girls) || 0) + (Number(hc.wardens) || 0) + (Number(hc.mship) || 0);
    }

    function onStaffExpectedPlatesChange(val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      sessRec.expectedPlates = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
      saveAllData();
    }

    function onStaffActualPlatesChange(val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      sessRec.actualPlates = val === "" ? "" : Math.max(0, parseInt(val, 10) || 0);
      saveAllData();
    }

    function onStaffPlateWastageChange(val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      sessRec.plateWastage = val === "" ? "" : Math.max(0, parseFloat(val) || 0);
      saveAllData();
    }

    function onStaffItemFieldChange(itemName, field, val) {
      const sessRec = getSessionRecord(state.selectedDate, state.activeSession);
      if (!sessRec.items[itemName]) sessRec.items[itemName] = {};
      sessRec.items[itemName][field] = val;

      // Live update this card's TOTAL USED display without re-rendering input focus
      const totalUsedEl = document.getElementById(`staff-used-${CSS.escape(itemName)}`);
      if (totalUsedEl) {
        const rec = sessRec.items[itemName];
        const recv = evalWeightExpr(rec.recvExpr);
        const extra = parseFloat(rec.extra) || 0;
        const ret = parseFloat(rec.returned) || 0;
        const wast = parseFloat(rec.wastage) || 0;
        const used = Math.max(0, recv + extra - ret - wast);
        totalUsedEl.textContent = used.toFixed(2);
      }

      saveAllData();
    }

    function appendBatchPlus(itemName) {
      const inp = document.getElementById(`staff-recv-input-${CSS.escape(itemName)}`);
      if (!inp || inp.disabled) return;
      const cur = inp.value.trim();
      if (!cur) {
        inp.focus();
        return;
      }
      if (!cur.endsWith("+") && !cur.endsWith("+ ")) {
        inp.value = `${cur} + `;
        onStaffItemFieldChange(itemName, "recvExpr", inp.value);
      }
      inp.focus();
    }

    function renderStaffTab() {
      const isoStr = state.selectedDate;
      const sessionName = state.activeSession;
      const sessRec = getSessionRecord(isoStr, sessionName);
      const lockInfo = getDateLockState(isoStr);
      const disAttr = lockInfo.locked ? "disabled" : "";

      const items = getUnifiedSessionItems(isoStr, sessionName);

      document.getElementById("staff-session-title").textContent = sessionName;
      document.getElementById("staff-item-count-badge").textContent = `${items.length} items`;

      const layoutLabel = document.getElementById("staff-layout-label");
      if (layoutLabel) {
        layoutLabel.textContent = state.staffLayoutMode === "table" ? "Card View" : "Side-by-Side Table";
      }

      const addBtn = document.getElementById("btn-staff-add-item");
      if (addBtn) addBtn.disabled = lockInfo.locked;

      const expInp = document.getElementById("staff-expected-plates");
      const actInp = document.getElementById("staff-actual-plates");
      const wastInp = document.getElementById("staff-plate-wastage");

      expInp.value = getSessionExpectedPlates(sessRec);
      expInp.disabled = lockInfo.locked;

      actInp.value = sessRec.actualPlates !== undefined && sessRec.actualPlates !== "" ? sessRec.actualPlates : "";
      actInp.disabled = lockInfo.locked;

      wastInp.value = sessRec.plateWastage !== undefined && sessRec.plateWastage !== "" ? sessRec.plateWastage : "";
      wastInp.disabled = lockInfo.locked;

      const container = document.getElementById("staff-items-container");
      if (!items.length) {
        container.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No items listed for ${sessionName}. Click <strong>+ Add / Veg Change</strong> to add dishes.</div>`;
        return;
      }

      if (state.staffLayoutMode === "table") {
        const tableRows = items
          .map((item, idx) => {
            const rec = (sessRec.items && sessRec.items[item.name]) || {};
            const uom = rec.uom || item.uom || "Kg";
            const planned = parseFloat(rec.planned) || 0;
            const recvExpr = rec.recvExpr || "";
            const extra = rec.extra !== undefined && rec.extra !== "" ? rec.extra : "";
            const returned = rec.returned !== undefined && rec.returned !== "" ? rec.returned : "";
            const wastage = rec.wastage !== undefined && rec.wastage !== "" ? rec.wastage : "";
            const recvTotal = evalWeightExpr(recvExpr);
            const totalUsed = Math.max(0, recvTotal + (parseFloat(extra) || 0) - (parseFloat(returned) || 0) - (parseFloat(wastage) || 0));

            const addedBadge = item.addedBy
              ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">+ ${escapeHtml(item.addedBy)}</span>`
              : "";

            return `
              <tr class="border-b border-slate-200 hover:bg-slate-50/80">
                <td class="px-3 py-2.5 font-mono text-xs font-extrabold text-slate-400">#${idx + 1}</td>
                <td class="px-3 py-2.5">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs sm:text-sm font-extrabold text-slate-900">${escapeHtml(item.name)}</span>
                    <button ${disAttr} onclick="openEditItemNameModal('${isoStr}','${sessionName}','${escapeJs(item.name)}')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 text-[10px] font-bold transition disabled:opacity-40" title="Edit Item Name">✏️ Edit</button>
                    ${addedBadge}
                  </div>
                  <div class="flex items-center gap-1 mt-1">
                    <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','TOP')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">Top</button>
                    <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','UP')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">&uarr;</button>
                    <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','DOWN')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40">&darr;</button>
                  </div>
                </td>
                <td class="px-2 py-2.5 text-center">${buildUomSelectHTML(uom, `onItemUomChange('${isoStr}','${sessionName}','${escapeJs(item.name)}', this)`, disAttr)}</td>
                <td class="px-2 py-2.5 text-right font-mono text-xs font-bold text-slate-600">${planned > 0 ? planned.toFixed(2) : "-"}</td>
                <td class="px-2 py-2.5">
                  <div class="flex items-center gap-1">
                    <input id="staff-recv-input-${escapeHtml(item.name)}" ${disAttr} type="text" inputmode="decimal" value="${escapeHtml(recvExpr)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'recvExpr', this.value)" placeholder="20.5 + 5.0" class="w-32 sm:w-36 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-extrabold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                    <button ${disAttr} onclick="appendBatchPlus('${escapeJs(item.name)}')" class="w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-extrabold transition disabled:opacity-40" title="Add vessel (+)">+</button>
                  </div>
                </td>
                <td class="px-2 py-2.5">
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(extra)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'extra', this.value)" placeholder="0.00" class="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-right text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                </td>
                <td class="px-2 py-2.5">
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(returned)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'returned', this.value)" placeholder="0.00" class="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-right text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                </td>
                <td class="px-2 py-2.5">
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(wastage)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'wastage', this.value)" placeholder="0.00" class="w-20 bg-rose-50/70 border border-rose-200 rounded-lg px-2 py-1.5 text-right text-xs font-bold text-rose-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60" />
                </td>
                <td class="px-3 py-2.5 text-right font-mono text-xs sm:text-sm font-extrabold text-emerald-600 whitespace-nowrap">
                  <span id="staff-used-${escapeHtml(item.name)}">${totalUsed.toFixed(2)}</span> <span class="text-[11px]">${escapeHtml(uom)}</span>
                </td>
              </tr>
            `;
          })
          .join("");

        container.innerHTML = `
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-x-auto">
            <table class="w-full border-collapse text-xs min-w-[820px]">
              <thead>
                <tr class="bg-slate-900 text-white text-[11px] font-extrabold uppercase tracking-wider">
                  <th class="px-3 py-2.5 text-left">#</th>
                  <th class="px-3 py-2.5 text-left">Item Name</th>
                  <th class="px-2 py-2.5 text-center">UOM</th>
                  <th class="px-2 py-2.5 text-right">Planned</th>
                  <th class="px-2 py-2.5 text-left">Received (Batch +)</th>
                  <th class="px-2 py-2.5 text-right">Extra</th>
                  <th class="px-2 py-2.5 text-right">Returned</th>
                  <th class="px-2 py-2.5 text-right text-rose-300">Wastage</th>
                  <th class="px-3 py-2.5 text-right text-emerald-300">Total Used</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        `;
        return;
      }

      container.innerHTML = items
        .map((item, idx) => {
          const rec = (sessRec.items && sessRec.items[item.name]) || {};
          const uom = rec.uom || item.uom || "Kg";
          const planned = parseFloat(rec.planned) || 0;
          const recvExpr = rec.recvExpr || "";
          const extra = rec.extra !== undefined && rec.extra !== "" ? rec.extra : "";
          const returned = rec.returned !== undefined && rec.returned !== "" ? rec.returned : "";
          const wastage = rec.wastage !== undefined && rec.wastage !== "" ? rec.wastage : "";

          const recvTotal = evalWeightExpr(recvExpr);
          const totalUsed = Math.max(0, recvTotal + (parseFloat(extra) || 0) - (parseFloat(returned) || 0) - (parseFloat(wastage) || 0));

          const addedBadge = item.addedBy
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-bold">+ Added by ${escapeHtml(item.addedBy)}</span>`
            : "";

          return `
            <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
              <div class="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-extrabold text-slate-400 font-mono">#${idx + 1}</span>
                    <span class="text-base font-extrabold text-slate-900">${escapeHtml(item.name)}</span>
                    <button ${disAttr} onclick="openEditItemNameModal('${isoStr}','${sessionName}','${escapeJs(item.name)}')" class="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 text-[11px] font-bold transition disabled:opacity-40">✏️ Edit Name</button>
                    ${buildUomSelectHTML(uom, `onItemUomChange('${isoStr}','${sessionName}','${escapeJs(item.name)}', this)`, disAttr)}
                    ${addedBadge}
                  </div>
                  <div class="flex items-center gap-2 mt-1 text-xs text-slate-500">
                    <span>Planned Indent: <strong class="text-slate-800">${planned > 0 ? planned.toFixed(2) + " " + uom : "-"}</strong></span>
                    <div class="inline-flex items-center gap-1 ml-1">
                      <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','TOP')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40" title="Move to Top">Top</button>
                      <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','UP')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40" title="Move Up">&uarr;</button>
                      <button ${disAttr} onclick="moveItemPosition('${isoStr}','${sessionName}','${escapeJs(item.name)}','DOWN')" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 disabled:opacity-40" title="Move Down">&darr;</button>
                    </div>
                  </div>
                </div>

                <div class="text-right">
                  <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">TOTAL USED</div>
                  <div class="text-base font-extrabold text-emerald-600 font-mono">
                    <span id="staff-used-${escapeHtml(item.name)}">${totalUsed.toFixed(2)}</span> <span class="text-xs font-bold">${escapeHtml(uom)}</span>
                  </div>
                </div>
              </div>

              <!-- Food Received Batch Expression -->
              <div class="mt-3">
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Food Received (${escapeHtml(uom)})</label>
                <div class="flex items-center gap-2">
                  <input id="staff-recv-input-${escapeHtml(item.name)}" ${disAttr} type="text" inputmode="decimal" value="${escapeHtml(recvExpr)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'recvExpr', this.value)" placeholder="e.g. 20.5 + 5.0" class="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-base font-extrabold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                  <button ${disAttr} onclick="appendBatchPlus('${escapeJs(item.name)}')" class="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-lg font-extrabold shadow-sm transition disabled:opacity-40" title="Add another vessel weight (+)">
                    +
                  </button>
                </div>
              </div>

              <!-- Extra | Returned | Wastage -->
              <div class="grid grid-cols-3 gap-2.5 mt-3">
                <div>
                  <label class="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">EXTRA (${escapeHtml(uom)})</label>
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(extra)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'extra', this.value)" placeholder="0.00" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                </div>
                <div>
                  <label class="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">RETURNED (${escapeHtml(uom)})</label>
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(returned)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'returned', this.value)" placeholder="0.00" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60" />
                </div>
                <div>
                  <label class="block text-[10px] font-extrabold uppercase text-rose-600 mb-1">WASTAGE (${escapeHtml(uom)})</label>
                  <input ${disAttr} type="number" step="0.01" min="0" value="${escapeHtml(wastage)}" oninput="onStaffItemFieldChange('${escapeJs(item.name)}', 'wastage', this.value)" placeholder="0.00" class="w-full bg-rose-50/70 border border-rose-200 rounded-xl px-3 py-2 text-sm font-bold text-rose-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-60" />
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    }

/* =====================================================================
       LOCALSTORAGE & LIVE FIREBASE REALTIME DATABASE AUTO-SYNC
    ===================================================================== */
    function loadFromLocalStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_DATA);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            state.db.dayData = parsed.dayData || {};
            state.db.customMenusByDate = parsed.customMenusByDate || {};
            state.db.weeklyTemplate = parsed.weeklyTemplate || JSON.parse(JSON.stringify(DEFAULT_WEEKLY_TEMPLATE));
            state.db.auditLogs = Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [];
            if (parsed.adminPassword) {
              state.db.adminPassword = parsed.adminPassword;
              localStorage.setItem(STORAGE_KEY_ADMIN_PWD, parsed.adminPassword);
            }
          }
        }
      } catch (e) {
        console.warn("Local storage load warning:", e);
      }
    }

    function saveAllData() {
      try {
        localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(state.db));
      } catch (e) {
        console.warn("Local storage save warning:", e);
      }
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => pushToFirebase(true), 600);
    }

    function getFirebaseBaseUrl() {
      return (localStorage.getItem(STORAGE_KEY_FIREBASE_URL) || DEFAULT_FIREBASE_URL).replace(/\/+$/, "");
    }

    function setSyncBadge(statusText, isOk = true) {
      const txt = document.getElementById("sync-status-text");
      const dot = document.getElementById("sync-dot");
      if (txt) txt.textContent = statusText;
      if (dot) {
        dot.className = isOk
          ? "w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
          : "w-2 h-2 rounded-full bg-amber-400";
      }
    }

    
    function sanitizeForFirebase(val) {
      if (Array.isArray(val)) {
        return val.map(item => sanitizeForFirebase(item));
      }
      if (val && typeof val === "object") {
        const cleanObj = {};
        Object.entries(val).forEach(([k, v]) => {
          if (v === undefined) return;
          const safeKey = String(k).replace(/[.$#\[\]/]/g, "_").trim();
          if (!safeKey) return;
          cleanObj[safeKey] = sanitizeForFirebase(v);
        });
        return cleanObj;
      }
      return val;
    }

    async function pushToFirebase(silent = false) {
      const url = `${getFirebaseBaseUrl()}/alvas_canteen.json`;
      try {
        setSyncBadge("Syncing...", true);
        const payload = sanitizeForFirebase({
          updatedAt: Date.now(),
          updatedBy: getActiveActorName(),
          dayData: state.db.dayData || {},
          customMenusByDate: state.db.customMenusByDate || {},
          weeklyTemplate: state.db.weeklyTemplate || DEFAULT_WEEKLY_TEMPLATE,
          auditLogs: state.db.auditLogs || [],
          adminPassword: getAdminPassword()
        });
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        lastCloudTimestamp = payload.updatedAt;
        setSyncBadge("Live Auto-Sync", true);
        if (!silent) showToast("Pushed local data to Firebase!");
      } catch (err) {
        setSyncBadge("Offline / Local", false);
        if (!silent) showToast("Sync failed: " + err.message);
      }
    }

    async function pullFromFirebase(silent = false) {
      const url = `${getFirebaseBaseUrl()}/alvas_canteen.json`;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const cloud = await res.json();
        if (!cloud || typeof cloud !== "object") {
          setSyncBadge("Live Auto-Sync", true);
          return;
        }
        if (cloud.updatedAt && cloud.updatedAt <= lastCloudTimestamp && silent) {
          setSyncBadge("Live Auto-Sync", true);
          return;
        }

        // Do not interrupt active typing inside an input
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        if (silent && (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT")) {
          return;
        }

        if (cloud.dayData && typeof cloud.dayData === "object") {
          const mergedDays = { ...(state.db.dayData || {}) };
          Object.entries(cloud.dayData).forEach(([dKey, cDay]) => {
            if (!cDay || typeof cDay !== "object") return;
            const lDay = mergedDays[dKey];
            if (!lDay) {
              mergedDays[dKey] = cDay;
            } else {
              const mergedSessions = { ...(lDay.sessions || {}) };
              Object.entries(cDay.sessions || {}).forEach(([sKey, cSess]) => {
                const lSess = mergedSessions[sKey];
                if (!lSess) {
                  mergedSessions[sKey] = cSess;
                } else {
                  const mergedItems = { ...(lSess.items || {}), ...(cSess.items || {}) };
                  Object.keys(lSess.items || {}).forEach(iKey => {
                    const li = lSess.items[iKey] || {};
                    const ci = cSess.items?.[iKey] || {};
                    const hasLocalWeights =
                      (li.recvExpr && String(li.recvExpr).trim() !== "") ||
                      (parseFloat(li.extra) || 0) > 0 ||
                      (parseFloat(li.returned) || 0) > 0 ||
                      (parseFloat(li.wastage) || 0) > 0;
                    const hasCloudWeights =
                      (ci.recvExpr && String(ci.recvExpr).trim() !== "") ||
                      (parseFloat(ci.extra) || 0) > 0 ||
                      (parseFloat(ci.returned) || 0) > 0 ||
                      (parseFloat(ci.wastage) || 0) > 0;
                    mergedItems[iKey] = {
                      ...li,
                      ...ci,
                      recvExpr: hasCloudWeights ? ci.recvExpr : (hasLocalWeights ? li.recvExpr : (ci.recvExpr || li.recvExpr || "")),
                      extra: (ci.extra !== undefined && ci.extra !== "") ? ci.extra : (li.extra ?? ""),
                      returned: (ci.returned !== undefined && ci.returned !== "") ? ci.returned : (li.returned ?? ""),
                      wastage: (ci.wastage !== undefined && ci.wastage !== "") ? ci.wastage : (li.wastage ?? ""),
                      planned: (ci.planned !== undefined && ci.planned !== "") ? ci.planned : (li.planned ?? "")
                    };
                  });
                  mergedSessions[sKey] = {
                    ...lSess,
                    ...cSess,
                    actualPlates: (cSess.actualPlates !== undefined && cSess.actualPlates !== "") ? cSess.actualPlates : (lSess.actualPlates ?? ""),
                    plateWastage: (cSess.plateWastage !== undefined && cSess.plateWastage !== "") ? cSess.plateWastage : (lSess.plateWastage ?? ""),
                    expectedPlates: (cSess.expectedPlates !== undefined && cSess.expectedPlates !== "") ? cSess.expectedPlates : (lSess.expectedPlates ?? 132),
                    items: mergedItems
                  };
                }
              });
              mergedDays[dKey] = {
                ...lDay,
                ...cDay,
                sessions: mergedSessions
              };
            }
          });
          state.db.dayData = mergedDays;
        }
        if (cloud.customMenusByDate) {
          state.db.customMenusByDate = { ...(state.db.customMenusByDate || {}), ...cloud.customMenusByDate };
        }
        if (cloud.weeklyTemplate) state.db.weeklyTemplate = cloud.weeklyTemplate;
        if (Array.isArray(cloud.auditLogs)) state.db.auditLogs = cloud.auditLogs;
        if (typeof cloud.adminPassword === "string" && cloud.adminPassword.trim() !== "") {
          const cleanPwd = cloud.adminPassword.trim();
          state.db.adminPassword = cleanPwd;
          localStorage.setItem(STORAGE_KEY_ADMIN_PWD, cleanPwd);
        }

        lastCloudTimestamp = cloud.updatedAt || Date.now();
        localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(state.db));
        setSyncBadge("Live Auto-Sync", true);
        renderAll();
        if (!silent) showToast("Pulled latest data from Firebase!");
      } catch (err) {
        setSyncBadge("Offline / Local", false);
        if (!silent) showToast("Cloud pull error: " + err.message);
      }
    }

    function forcePushToFirebase() {
      pushToFirebase(false);
    }

    function openSettingsModal() {
      document.getElementById("input-firebase-url").value = getFirebaseBaseUrl();
      document.getElementById("input-gemini-key").value = localStorage.getItem(STORAGE_KEY_GEMINI_KEY) || "";
      document.getElementById("modal-settings").classList.remove("hidden");
    }

    function closeSettingsModal() {
      document.getElementById("modal-settings").classList.add("hidden");
    }

    function saveSettingsModal() {
      const fb = document.getElementById("input-firebase-url").value.trim();
      const gk = document.getElementById("input-gemini-key").value.trim();
      if (fb) localStorage.setItem(STORAGE_KEY_FIREBASE_URL, fb);
      localStorage.setItem(STORAGE_KEY_GEMINI_KEY, gk);
      closeSettingsModal();
      showToast("Settings saved!");
      pullFromFirebase(false);
    }

    function exportBackupJSON() {
      const blob = new Blob([JSON.stringify(state.db, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ALVAS_CIS_Backup_${state.selectedDate}.json`;
      a.click();
    }

    function importBackupJSON(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.dayData) {
            state.db = parsed;
            saveAllData();
            renderAll();
            showToast("Backup restored & synced!");
          }
        } catch (e) {
          showToast("Invalid JSON backup file.");
        }
      };
      reader.readAsText(file);
    }

    async function saveCurrentSessionAndSync() {
      saveAllData();
      await pushToFirebase(false);
      showToast(`Saved ${state.selectedDate} (${state.activeSession}) & synced!`);
    }


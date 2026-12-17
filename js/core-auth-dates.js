/* =====================================================================
       INITIALIZATION & STICKY OFFSET SYNC
    ===================================================================== */
    window.addEventListener("DOMContentLoaded", () => {
      syncStickyBarOffsets();
      window.addEventListener("resize", syncStickyBarOffsets);

      loadFromLocalStorage();
      initDeviceStaffIdentity();
      updateAdminUI();
      setDateUI(state.selectedDate);
      renderAll();

      pullFromFirebase(true);
      pollInterval = setInterval(() => pullFromFirebase(true), 8000);
    });

    function syncStickyBarOffsets() {
      const hdr = document.getElementById("app-top-header");
      if (hdr) {
        document.documentElement.style.setProperty("--header-offset", hdr.offsetHeight + "px");
      }
    }

    function showToast(msg) {
      const box = document.getElementById("toast-box");
      const label = document.getElementById("toast-msg");
      if (!box || !label) return;
      label.textContent = msg;
      box.classList.remove("opacity-0");
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => box.classList.add("opacity-0"), 2400);
    }

/* =====================================================================
       DEVICE STAFF IDENTITY (FIRST-OPEN PROMPT, LOCKED ONCE SET)
    ===================================================================== */
    function getDeviceStaffName() {
      return (localStorage.getItem(STORAGE_KEY_DEVICE_STAFF) || "").trim();
    }

    function initDeviceStaffIdentity() {
      const saved = getDeviceStaffName();
      const badge = document.getElementById("device-staff-badge");
      const label = document.getElementById("device-staff-name-label");
      const modal = document.getElementById("modal-device-name");

      if (saved) {
        if (label) label.textContent = saved;
        if (badge) {
          badge.classList.remove("hidden");
          badge.classList.add("inline-flex");
        }
        if (modal) modal.classList.add("hidden");
      } else {
        if (modal) modal.classList.remove("hidden");
        setTimeout(() => {
          const inp = document.getElementById("input-device-staff-name");
          if (inp) inp.focus();
        }, 80);
      }
      syncStickyBarOffsets();
    }

    function saveInitialDeviceStaffName() {
      const inp = document.getElementById("input-device-staff-name");
      const val = (inp ? inp.value : "").trim();
      if (!val) {
        showToast("Please enter your full name to continue.");
        if (inp) inp.focus();
        return;
      }
      localStorage.setItem(STORAGE_KEY_DEVICE_STAFF, val);
      initDeviceStaffIdentity();
      showToast(`Registered device as ${val}`);
    }

    function getActiveActorName() {
      const devName = getDeviceStaffName();
      if (devName) return devName;
      return state.isAdmin ? "Admin" : "Staff";
    }

/* =====================================================================
       ADMIN AUTHENTICATION & ACCESS CONTROL
    ===================================================================== */
    function getAdminPassword() {
      return (state.db && state.db.adminPassword) || localStorage.getItem(STORAGE_KEY_ADMIN_PWD) || "1234";
    }

    function handleAdminButtonClick() {
      if (state.isAdmin) {
        state.isAdmin = false;
        if (state.activeTab !== "staff") {
          state.activeTab = "staff";
        }
        updateAdminUI();
        renderAll();
        showToast("Admin locked. Staff mode active.");
      } else {
        state.pendingTabAfterLogin = null;
        openAdminLoginModal("Enter password to unlock Admin controls");
      }
    }

    function openAdminLoginModal(subtitle) {
      const modal = document.getElementById("modal-admin-login");
      const sub = document.getElementById("admin-login-subtitle");
      const inp = document.getElementById("input-admin-password");
      const err = document.getElementById("admin-login-error");
      if (sub) sub.textContent = subtitle || "Enter password to unlock Admin controls";
      if (inp) inp.value = "";
      if (err) err.classList.add("hidden");
      if (modal) modal.classList.remove("hidden");
      setTimeout(() => inp && inp.focus(), 60);
    }

    function closeAdminLoginModal() {
      const modal = document.getElementById("modal-admin-login");
      if (modal) modal.classList.add("hidden");
      state.pendingTabAfterLogin = null;
    }

    function submitAdminLogin() {
      const inp = document.getElementById("input-admin-password");
      const err = document.getElementById("admin-login-error");
      const entered = inp ? inp.value : "";
      if (entered === getAdminPassword()) {
        state.isAdmin = true;
        const targetTab = state.pendingTabAfterLogin;
        closeAdminLoginModal();
        updateAdminUI();
        if (targetTab) {
          switchTab(targetTab);
        } else {
          renderAll();
        }
        showToast("Admin mode unlocked");
      } else {
        if (err) err.classList.remove("hidden");
        if (inp) inp.select();
      }
    }

    function openChangePasswordModal() {
      if (!state.isAdmin) return;
      document.getElementById("input-new-admin-pwd").value = "";
      document.getElementById("input-confirm-admin-pwd").value = "";
      document.getElementById("modal-change-password").classList.remove("hidden");
    }

    function closeChangePasswordModal() {
      document.getElementById("modal-change-password").classList.add("hidden");
    }

    function saveNewAdminPassword() {
      const p1 = document.getElementById("input-new-admin-pwd").value.trim();
      const p2 = document.getElementById("input-confirm-admin-pwd").value.trim();
      if (!p1) {
        showToast("Password cannot be empty.");
        return;
      }
      if (p1 !== p2) {
        showToast("Passwords do not match.");
        return;
      }
      localStorage.setItem(STORAGE_KEY_ADMIN_PWD, p1);
      state.db.adminPassword = p1;
      saveAllData();
      closeChangePasswordModal();
      showToast("Admin password updated & synced to cloud!");
    }

    function updateAdminUI() {
      const lockIcon = document.getElementById("admin-lock-icon");
      const btnText = document.getElementById("admin-btn-text");
      const btnToggle = document.getElementById("btn-admin-toggle");
      const btnPwd = document.getElementById("btn-change-pwd");
      const badges = document.querySelectorAll(".tab-lock-badge");
      const prevBtn = document.getElementById("btn-prev-date");
      const nextBtn = document.getElementById("btn-next-date");
      const dateInp = document.getElementById("date-picker-input");
      const todayBadge = document.getElementById("staff-today-badge");
      const planTmrwBtn = document.getElementById("btn-plan-tomorrow");

      if (state.isAdmin) {
        if (lockIcon) lockIcon.textContent = "🔓";
        if (btnText) btnText.textContent = "Lock";
        if (btnToggle) {
          btnToggle.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-300 text-xs font-bold transition";
        }
        if (btnPwd) {
          btnPwd.classList.remove("hidden");
          btnPwd.classList.add("inline-flex");
        }
        badges.forEach(b => (b.textContent = "🔓"));
        if (prevBtn) prevBtn.disabled = false;
        if (nextBtn) nextBtn.disabled = false;
        if (dateInp) dateInp.disabled = false;
        if (todayBadge) todayBadge.classList.add("hidden");
        if (planTmrwBtn) planTmrwBtn.classList.remove("hidden");
      } else {
        if (lockIcon) lockIcon.textContent = "🔒";
        if (btnText) btnText.textContent = "Admin";
        if (btnToggle) {
          btnToggle.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-semibold transition";
        }
        if (btnPwd) {
          btnPwd.classList.add("hidden");
          btnPwd.classList.remove("inline-flex");
        }
        badges.forEach(b => (b.textContent = "🔒"));
        // Restrict non-admin staff to Today Only
        const today = getTodayStr();
        if (state.selectedDate !== today) {
          state.selectedDate = today;
          setDateUI(today);
        }
        if (prevBtn) prevBtn.disabled = true;
        if (nextBtn) nextBtn.disabled = true;
        if (dateInp) dateInp.disabled = true;
        if (todayBadge) todayBadge.classList.remove("hidden");
        if (planTmrwBtn) planTmrwBtn.classList.add("hidden");
      }
      syncStickyBarOffsets();
    }

/* =====================================================================
       TAB & SESSION NAVIGATION
    ===================================================================== */
    function switchTab(tabName) {
      if (tabName !== "staff" && !state.isAdmin) {
        const labelMap = {
          plan: "Production Plan",
          menu: "Weekly Menu Upload",
          reports: "Reports & Excel"
        };
        state.pendingTabAfterLogin = tabName;
        openAdminLoginModal(`Enter password to open ${labelMap[tabName] || "Admin"}`);
        return;
      }

      state.activeTab = tabName;
      ["staff", "plan", "menu", "reports"].forEach(t => {
        const sec = document.getElementById(`view-${t}`);
        const btn = document.getElementById(`tab-btn-${t}`);
        if (sec) sec.classList.toggle("hidden", t !== tabName);
        if (btn) {
          if (t === tabName) {
            btn.className = "tab-nav-btn flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs sm:text-sm font-bold transition bg-blue-600 text-white shadow";
          } else {
            btn.className = "tab-nav-btn flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs sm:text-sm font-bold transition bg-slate-800 text-slate-300 hover:bg-slate-700";
          }
        }
      });

      renderAll();
      syncStickyBarOffsets();
    }

    function handleSessionBarClick(sessionName) {
      state.activeSession = sessionName;
      updateSessionPillsUI();

      if (state.activeTab === "reports") {
        const anchor = document.getElementById(`rep-sess-${sessionName}`);
        if (anchor) {
          const hdrOffset = (document.getElementById("app-top-header")?.offsetHeight || 118) + (document.getElementById("sticky-session-bar")?.offsetHeight || 50) + 8;
          const y = anchor.getBoundingClientRect().top + window.scrollY - hdrOffset;
          window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        }
      } else {
        renderAll();
      }
    }

    function updateSessionPillsUI() {
      document.querySelectorAll(".sess-pill").forEach(btn => {
        const s = btn.getAttribute("data-sess");
        if (s === state.activeSession) {
          btn.className = "sess-pill flex-1 min-w-[86px] py-2 px-3 rounded-lg text-xs sm:text-sm font-extrabold tracking-wide uppercase transition bg-blue-600 text-white shadow-sm";
        } else {
          btn.className = "sess-pill flex-1 min-w-[86px] py-2 px-3 rounded-lg text-xs sm:text-sm font-extrabold tracking-wide uppercase transition bg-slate-100 text-slate-700 hover:bg-slate-200";
        }
      });
    }

/* =====================================================================
       DATE HELPERS & LOCKING (EDITABLE UNTIL SHARED)
    ===================================================================== */
    function getTodayStr() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

    function formatDisplayDate(isoStr) {
      if (!isoStr || !isoStr.includes("-")) return isoStr || "";
      const [y, m, d] = isoStr.split("-");
      return `${d}/${m}/${y}`;
    }

    function formatSheetDate(isoStr) {
      if (!isoStr || !isoStr.includes("-")) return isoStr || "";
      const [y, m, d] = isoStr.split("-");
      return `${d}-${m}-${y}`;
    }

    function getDayIndex(isoStr) {
      const [y, m, d] = isoStr.split("-").map(Number);
      return new Date(y, m - 1, d).getDay();
    }

    function setDateUI(isoStr) {
      const inp = document.getElementById("date-picker-input");
      const pill = document.getElementById("day-name-pill");
      if (inp) inp.value = isoStr;
      if (pill) pill.textContent = SHORT_DAYS[getDayIndex(isoStr)];
    }

    function changeDateBy(delta) {
      if (!state.isAdmin) return;
      const [y, m, d] = state.selectedDate.split("-").map(Number);
      const dt = new Date(y, m - 1, d + delta);
      const nextIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      state.selectedDate = nextIso;
      setDateUI(nextIso);
      renderAll();
    }

    function onDatePickerChange(val) {
      if (!val) return;
      if (!state.isAdmin) {
        setDateUI(getTodayStr());
        return;
      }
      state.selectedDate = val;
      setDateUI(val);
      renderAll();
    }

    function jumpToTomorrowPlan() {
      if (!state.isAdmin) {
        state.pendingTabAfterLogin = "plan";
        openAdminLoginModal("Enter password to open Production Plan");
        return;
      }
      const [y, m, d] = getTodayStr().split("-").map(Number);
      const dt = new Date(y, m - 1, d + 1);
      const tmrw = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      state.selectedDate = tmrw;
      setDateUI(tmrw);
      switchTab("plan");
      showToast(`Loaded tomorrow (${formatDisplayDate(tmrw)})`);
    }

    function ensureDayRecord(isoStr) {
      if (!state.db.dayData) state.db.dayData = {};
      if (!state.db.dayData[isoStr]) {
        state.db.dayData[isoStr] = {
          supervisor: "NATESH",
          incharge: "RAJENDRA YADAV",
          reportShared: false,
          overrideUnlocked: false,
          sessions: {}
        };
      }
      const dayRec = state.db.dayData[isoStr];
      if (!dayRec.sessions) dayRec.sessions = {};
      SESSIONS.forEach(s => {
        if (!dayRec.sessions[s]) {
          dayRec.sessions[s] = {
            headcount: { boys: 46, girls: 75, wardens: 3, mship: 8 },
            expectedPlates: 132,
            actualPlates: "",
            plateWastage: "",
            items: {}
          };
        }
        if (!dayRec.sessions[s].items) dayRec.sessions[s].items = {};
        if (!dayRec.sessions[s].headcount) {
          dayRec.sessions[s].headcount = { boys: 46, girls: 75, wardens: 3, mship: 8 };
        }
      });
      return dayRec;
    }

    function getSessionRecord(isoStr, sessionName) {
      const dayRec = ensureDayRecord(isoStr);
      return dayRec.sessions[sessionName];
    }

    function getDateLockState(isoStr) {
      const dayRec = ensureDayRecord(isoStr);
      if (dayRec.reportShared && !dayRec.overrideUnlocked) {
        return { locked: true, reason: "Report has been shared and locked." };
      }
      return { locked: false, reason: "" };
    }

    function toggleDateOverrideLock() {
      if (!state.isAdmin) return;
      const dayRec = ensureDayRecord(state.selectedDate);
      dayRec.overrideUnlocked = !dayRec.overrideUnlocked;
      recordAuditEvent(
        dayRec.overrideUnlocked ? "Unlocked shared date for editing" : "Re-locked shared date",
        "ALL",
        ""
      );
      saveAllData();
      renderAll();
      showToast(dayRec.overrideUnlocked ? "Date unlocked for Admin editing" : "Date re-locked");
    }

    function toggleReportSharedStatus(forceLock = null) {
      const dayRec = ensureDayRecord(state.selectedDate);
      const nextVal = forceLock !== null ? forceLock : !dayRec.reportShared;
      dayRec.reportShared = nextVal;
      if (nextVal) {
        dayRec.overrideUnlocked = false;
      }
      recordAuditEvent(
        nextVal ? "Shared report & locked date" : "Marked report unshared (unlocked)",
        "ALL",
        ""
      );
      saveAllData();
      renderAll();
      showToast(nextVal ? "Report marked shared & date locked!" : "Report unlocked for editing");
    }

    function updateLockBannerUI() {
      const dayRec = ensureDayRecord(state.selectedDate);
      const lockInfo = getDateLockState(state.selectedDate);
      const banner = document.getElementById("date-lock-banner");
      const textEl = document.getElementById("date-lock-banner-text");
      const overrideBtn = document.getElementById("btn-override-lock");
      const shareToggleBtn = document.getElementById("btn-toggle-share-lock");

      if (dayRec.reportShared) {
        banner.classList.remove("hidden");
        if (lockInfo.locked) {
          textEl.textContent = `Report for ${formatDisplayDate(state.selectedDate)} was shared and is locked.`;
          if (state.isAdmin) {
            overrideBtn.classList.remove("hidden");
            overrideBtn.textContent = "Unlock Date for Editing";
          } else {
            overrideBtn.classList.add("hidden");
          }
        } else {
          textEl.textContent = `Admin Override Active: Editing unlocked for ${formatDisplayDate(state.selectedDate)}.`;
          if (state.isAdmin) {
            overrideBtn.classList.remove("hidden");
            overrideBtn.textContent = "Re-Lock Date";
          } else {
            overrideBtn.classList.add("hidden");
          }
        }
      } else {
        banner.classList.add("hidden");
      }

      if (shareToggleBtn) {
        shareToggleBtn.textContent = dayRec.reportShared
          ? "🔓 Unshare / Unlock Day"
          : "🔒 Mark Report Shared / Lock Day";
      }
    }

/* =====================================================================
       INTERNAL ADMIN AUDIT LOG (OUTSIDE REPORT)
    ===================================================================== */
    function recordAuditEvent(actionText, sessionName, itemName) {
      if (!state.db.auditLogs) state.db.auditLogs = [];
      state.db.auditLogs.unshift({
        date: state.selectedDate,
        actor: getActiveActorName(),
        action: actionText,
        session: sessionName || "",
        item: itemName || "",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      });
      if (state.db.auditLogs.length > 250) {
        state.db.auditLogs = state.db.auditLogs.slice(0, 250);
      }
    }

    function renderAuditLog() {
      const listEl = document.getElementById("audit-log-list");
      const subEl = document.getElementById("audit-log-subtitle");
      if (!listEl) return;

      const isoStr = state.selectedDate;
      if (subEl) subEl.textContent = `Tracks which device/staff member added or modified items on ${formatDisplayDate(isoStr)}`;

      const logs = (state.db.auditLogs || []).filter(l => l.date === isoStr);
      if (!logs.length) {
        listEl.innerHTML = `<div class="py-3 text-slate-400 italic">No item additions or lock events logged on ${formatDisplayDate(isoStr)}.</div>`;
        return;
      }

      listEl.innerHTML = logs
        .map(
          l => `
        <div class="py-2 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-extrabold text-indigo-700">👤 ${escapeHtml(l.actor)}</span>
            <span class="text-slate-700">— ${escapeHtml(l.action)}</span>
            ${l.session ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">${escapeHtml(l.session)}</span>` : ""}
          </div>
          <span class="text-[11px] font-mono text-slate-400 shrink-0">${escapeHtml(l.time)}</span>
        </div>`
        )
        .join("");
    }

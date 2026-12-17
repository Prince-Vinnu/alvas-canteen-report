/* =====================================================================
       CONSTANTS & DEFAULT WEEKLY MENU
    ===================================================================== */
    const DEFAULT_FIREBASE_URL = "https://aimsarc-cis-canteen-cms-default-rtdb.asia-southeast1.firebasedatabase.app";
    const STORAGE_KEY_DATA = "alvas_cis_alvas_canteen";
    const STORAGE_KEY_DEVICE_STAFF = "alvas_cis_device_staff_name";
    const STORAGE_KEY_ADMIN_PWD = "alvas_cis_admin_password";
    const STORAGE_KEY_FIREBASE_URL = "alvas_cis_firebase_url";
    const STORAGE_KEY_GEMINI_KEY = "alvas_cis_gemini_key";

    const SESSIONS = ["BREAKFAST", "LUNCH", "HI-TEA", "DINNER"];
    const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

    const DEFAULT_WEEKLY_TEMPLATE = {
      0: {
        BREAKFAST: [
          { name: "MASALA DOSA", uom: "Pcs" },
          { name: "ALU BHAJI", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "PEAS CORN RICE", uom: "Kg" },
          { name: "MIX RAITHA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "M. CUCUMBER SAMBAR", uom: "Kg" },
          { name: "CURRY LEAF RASAM", uom: "Kg" },
          { name: "PEAS CABBAGE DRY", uom: "Kg" },
          { name: "MIX VEG SALAD", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "ONION PAKODA", uom: "Kg" },
          { name: "TOMATO SAUCE", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "CHICKEN MASALA / PANEER", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "DAL FRY", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      1: {
        BREAKFAST: [
          { name: "MENTHE BATH", uom: "Kg" },
          { name: "SEMIYA PULAV", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "VEG PULAV", uom: "Kg" },
          { name: "RAITHA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "BRINJAL SAMBAR", uom: "Kg" },
          { name: "TAMARIND RASAM", uom: "Kg" },
          { name: "RADDISH MOONG GASSI", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "MADDUR VADA", uom: "Pcs" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "MIX VEG KURMA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "TOMATO DAL", uom: "Kg" },
          { name: "PEPPER RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      2: {
        BREAKFAST: [
          { name: "IDLI", uom: "Pcs" },
          { name: "VADA", uom: "Pcs" },
          { name: "SAMBAR", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "ALOO MUTTER", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "DRUMSTICK SAMBAR", uom: "Kg" },
          { name: "GARLIC RASAM", uom: "Kg" },
          { name: "BEANS PORIYAL", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "BANANA BUNS", uom: "Pcs" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "JEERA RICE", uom: "Kg" },
          { name: "DAL MAKHANI", uom: "Kg" },
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "BHINDI FRY", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      3: {
        BREAKFAST: [
          { name: "POORI", uom: "Pcs" },
          { name: "ALOO SAGU", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "CHANA MASALA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "MIX VEG SAMBAR", uom: "Kg" },
          { name: "TOMATO RASAM", uom: "Kg" },
          { name: "CABBAGE PORIYAL", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "VEG PUFF", uom: "Pcs" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "EGG CURRY / PANEER BUTTER", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "DAL TADKA", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      4: {
        BREAKFAST: [
          { name: "SET DOSA", uom: "Pcs" },
          { name: "VEG KURMA", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "ALU BENDI MASALA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "BOILED RICE", uom: "Kg" },
          { name: "RED PUMPKIN SAMBAR", uom: "Kg" },
          { name: "CORIANDER RASAM", uom: "Kg" },
          { name: "CABBAGE PORIYAL", uom: "Kg" },
          { name: "FRYUMS", uom: "Pcs" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "BREAD PAKODA", uom: "Pcs" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "JEERA CHAPATHI", uom: "Pcs" },
          { name: "KADI PAKODA", uom: "Kg" },
          { name: "BEETROOT SAMBAR", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "HORSEGRAM RASAM", uom: "Kg" },
          { name: "ALU GOBHI DRY", uom: "Kg" },
          { name: "CHANADAL PAYASA", uom: "Kg" },
          { name: "PAPAD", uom: "Pcs" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      5: {
        BREAKFAST: [
          { name: "KHARA BATH", uom: "Kg" },
          { name: "PINEAPPLE SHEERA", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "VANGI BATH", uom: "Kg" },
          { name: "GARLIC CHUTNEY", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "BOILED RICE", uom: "Kg" },
          { name: "DALMA", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "SAMOSA", uom: "Pcs" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "MUTTER PANEER", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "DAL FRY", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      },
      6: {
        BREAKFAST: [
          { name: "TOMATO RICE", uom: "Kg" },
          { name: "POHA", uom: "Kg" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        LUNCH: [
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "RAJMA MASALA", uom: "Kg" },
          { name: "STEAM RICE", uom: "Kg" },
          { name: "VEG SAMBAR", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "BHINDI PORIYAL", uom: "Kg" },
          { name: "CURD", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ],
        "HI-TEA": [
          { name: "GOLI BAJE", uom: "Pcs" },
          { name: "CHUTNEY", uom: "Kg" },
          { name: "TEA", uom: "Ltr" },
          { name: "COFFEE", uom: "Ltr" },
          { name: "MILK", uom: "Ltr" }
        ],
        DINNER: [
          { name: "VEG FRIED RICE", uom: "Kg" },
          { name: "GOBI MANCHURIAN", uom: "Kg" },
          { name: "CHAPATHI", uom: "Pcs" },
          { name: "DAL TADKA", uom: "Kg" },
          { name: "RASAM", uom: "Kg" },
          { name: "PICKLE", uom: "Kg" }
        ]
      }
    };

/* =====================================================================
       APPLICATION STATE
    ===================================================================== */
    function getTodayStr() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

    const state = {
      selectedDate: getTodayStr(),
      activeTab: "staff",
      activeSession: "BREAKFAST",
      isAdmin: false,
      pendingTabAfterLogin: null,
      addModalSourceTab: "staff",
      reportShowAllItems: true,
      staffLayoutMode: localStorage.getItem("alvas_cis_staff_layout") || "table",
      editingItemTarget: null,
      db: {
        dayData: {},
        customMenusByDate: {},
        weeklyTemplate: JSON.parse(JSON.stringify(DEFAULT_WEEKLY_TEMPLATE)),
        auditLogs: [],
        adminPassword: localStorage.getItem(STORAGE_KEY_ADMIN_PWD) || "1234"
      }
    };

    let syncTimer = null;
    let pollInterval = null;
    let lastCloudTimestamp = 0;

/* =====================================================================
       UOM HELPERS & WEIGHT EXPRESSION EVALUATOR
    ===================================================================== */
    function evalWeightExpr(expr) {
      if (expr === null || expr === undefined) return 0;
      const str = String(expr).trim();
      if (!str) return 0;
      const cleaned = str.replace(/[^0-9.+]/g, "");
      if (!cleaned) return 0;
      return cleaned.split("+").reduce((sum, part) => {
        const n = parseFloat(part);
        return sum + (isNaN(n) ? 0 : n);
      }, 0);
    }

    function buildUomSelectHTML(currentUom, onchangeCall, disabledAttr = "") {
      const standards = ["Kg", "Pcs", "Ltr", "Gms", "Ml", "Pkt", "Box"];
      const norm = currentUom || "Kg";
      const hasCustom = !standards.includes(norm);
      let opts = standards
        .map(u => `<option value="${u}" ${u === norm ? "selected" : ""}>${u}</option>`)
        .join("");
      if (hasCustom) {
        opts += `<option value="${norm}" selected>${norm}</option>`;
      }
      opts += `<option value="__CUSTOM__">+ Custom...</option>`;
      return `<select ${disabledAttr} onchange="${onchangeCall}" class="bg-blue-50 border border-blue-200 text-blue-700 font-bold text-xs rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500">${opts}</select>`;
    }

    function onItemUomChange(isoStr, sessionName, itemName, selectEl) {
      let chosen = selectEl.value;
      if (chosen === "__CUSTOM__") {
        const custom = prompt("Enter custom unit (e.g. Tray, Tin, Can, Bunch):");
        if (!custom || !custom.trim()) {
          renderAll();
          return;
        }
        chosen = custom.trim();
      }
      const sessRec = getSessionRecord(isoStr, sessionName);
      if (!sessRec.items[itemName]) sessRec.items[itemName] = {};
      sessRec.items[itemName].uom = chosen;

      const list = getUnifiedSessionItems(isoStr, sessionName).map(it =>
        it.name === itemName ? { ...it, uom: chosen } : it
      );
      persistUnifiedOrder(isoStr, sessionName, list);
      saveAllData();
      renderAll();
    }

/* =====================================================================
       MASTER RENDER & ESCAPE HELPERS
    ===================================================================== */
    function renderAll() {
      updateSessionPillsUI();
      updateLockBannerUI();

      if (state.activeTab === "staff") {
        renderStaffTab();
      } else if (state.activeTab === "plan") {
        renderPlanTab();
      } else if (state.activeTab === "menu") {
        renderMenuTab();
      } else if (state.activeTab === "reports") {
        renderReportsTab();
      }
      syncStickyBarOffsets();
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function escapeJs(str) {
      return String(str ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    }

// web/js/wizard_controller.js
// Máquina de estados ortogonal atómica: R_Mode × R_MobilePane × R_RightPanel (INV-BEY-05, LCOM4=1)

import { t } from "./i18n.js";

const MODES = ["prepare", "desk", "verify"];
const MOBILE_PANES = ["inspector", "sheet"];
const TOTAL_STEPS = 4;

export function evaluateStepReadiness({ state, dagEval, hasValidDate }) {
  const step1Done =
    Boolean(String(state.promovente || "").trim()) &&
    Boolean(String(state.entidad || "").trim()) &&
    Boolean(hasValidDate);

  const factsLen = String(state.hechosSanitizados || "").trim().length;
  const markersCount =
    (state.liptMarkers?.length || 0) +
    (state.liptOtherEnabled && String(state.liptOtherText || "").trim() ? 1 : 0);
  const popperDone = Array.isArray(state.popperianChecks) && state.popperianChecks.every(Boolean);
  const step2Done =
    factsLen >= 15 &&
    markersCount >= 1 &&
    popperDone &&
    Boolean(String(state.canal || "").trim());

  const hasMonetaryInputs =
    (Number(state.antiguedadAnios) || 0) > 0 ||
    (Number(state.antiguedadMeses) || 0) > 0 ||
    (Number(state.salarioMensual) || 0) > 0 ||
    (Number(state.finiquitoPropuesto) || 0) > 0;
  const step3Done =
    Boolean(state.goldenBridgeAccepted) &&
    Boolean(state.step3Visited || hasMonetaryInputs || state.esValido);
  const step4Done = Boolean(dagEval?.canEmitCedula);

  const blockers = Array.isArray(dagEval?.blockingReasons)
    ? [...dagEval.blockingReasons]
    : (dagEval?.failFastReason ? [dagEval.failFastReason] : []);

  const stepsDone = [step1Done, step2Done, step3Done, step4Done];
  const completedCount = stepsDone.filter(Boolean).length;

  return {
    stepsDone,
    completedCount,
    totalSteps: TOTAL_STEPS,
    blockers
  };
}

export function createWizardController({ $, getState, getActiveProfile }) {
  const uiState = {
    mode: "prepare",
    step: 1,
    mobilePane: "inspector"
  };

  function applyDomState() {
    const leftMap = { prepare: "modePrepare", desk: "modeDesk", verify: "modeVerify" };
    const rightMap = { prepare: "sheetPane", desk: "deskRightPane", verify: "verifyRightPane" };

    Object.entries(leftMap).forEach(([m, id]) => {
      const el = $(id);
      if (!el) return;
      const active = m === uiState.mode;
      el.classList.toggle("hidden", !active);
      el.setAttribute("aria-hidden", String(!active));
    });

    Object.entries(rightMap).forEach(([m, id]) => {
      const el = $(id);
      if (!el) return;
      const active = m === uiState.mode;
      el.classList.toggle("hidden", !active);
      el.setAttribute("aria-hidden", String(!active));
    });

    document.querySelectorAll(".mode-tab").forEach((btn) => {
      const match = btn.dataset.mode === uiState.mode;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", String(match));
    });

    const isPrepare = uiState.mode === "prepare";
    document.querySelector(".mobile-view-bar")?.classList.toggle("hidden", !isPrepare);
    document.querySelector(".case-utility-bar")?.classList.toggle("hidden", !isPrepare);

    if (typeof document !== "undefined") {
      const effectiveMobilePane = isPrepare ? uiState.mobilePane : "inspector";
      document.body.setAttribute("data-mobile-pane", effectiveMobilePane);
      document.body.setAttribute("data-mode", uiState.mode);
      $("btnMobInspector")?.classList.toggle("btn-apple-primary", effectiveMobilePane === "inspector");
      $("btnMobInspector")?.classList.toggle("btn-apple-secondary", effectiveMobilePane !== "inspector");
      $("btnMobSheet")?.classList.toggle("btn-apple-primary", effectiveMobilePane === "sheet");
      $("btnMobSheet")?.classList.toggle("btn-apple-secondary", effectiveMobilePane !== "sheet");
    }

    for (let i = 1; i <= TOTAL_STEPS; i++) {
      const panel = $(`stepPanel${i}`);
      const isCurrent = i === uiState.step;
      if (panel) {
        panel.classList.toggle("hidden", !isCurrent);
        panel.setAttribute("aria-hidden", String(!isCurrent));
      }
      const pill = $(`btnStep${i}`);
      if (pill) {
        pill.classList.toggle("active", isCurrent);
        pill.setAttribute("aria-selected", String(isCurrent));
        if (isCurrent) pill.setAttribute("aria-current", "step");
        else pill.removeAttribute("aria-current");
      }
    }

    const prev = $("btnStepPrev");
    const next = $("btnStepNext");
    if (prev) {
      prev.disabled = uiState.step <= 1;
      prev.classList.toggle("hidden", uiState.step <= 1);
    }
    if (next) {
      next.disabled = uiState.step >= TOTAL_STEPS;
      next.classList.toggle("hidden", uiState.step >= TOTAL_STEPS);
    }
    updateAnchorStrip();
  }

  function transitionUiState(patch = {}) {
    const st = getState?.();
    if (patch.entryView && (patch.entryView === "entry" || patch.entryView === "workspace") && st) {
      st.entryView = patch.entryView;
    }
    if (patch.mode && MODES.includes(patch.mode)) {
      uiState.mode = patch.mode;
      if (st) st.entryView = "workspace";
      // Regla anti-trampa móvil: al cambiar de modo siempre vuelve al panel principal del modo destino.
      if (patch.mobilePane === undefined) {
        uiState.mobilePane = "inspector";
      }
    }
    if (patch.mobilePane && MOBILE_PANES.includes(patch.mobilePane) && uiState.mode === "prepare") {
      uiState.mobilePane = patch.mobilePane;
    }
    if (patch.step !== undefined) {
      uiState.step = Math.max(1, Math.min(TOTAL_STEPS, Number(patch.step) || 1));
      if (uiState.step === 3 && st) {
        st.step3Visited = true;
      }
    }
    applyDomState();
    return { ...uiState, entryView: st?.entryView || "workspace" };
  }

  function updateAnchorStrip(readiness = null) {
    const el = $("wizardAnchorStrip");
    const progTxt = $("singleProgressText");
    const progFill = $("singleProgressFill");
    if (!el && !progTxt) return;
    const state = getState();
    const prof = getActiveProfile();
    const scopeLbl = state.ambito === "laboral" ? t("scopeLaboral") : t("scopeEscolar");
    const activeSub = state.ambito === "laboral"
      ? (prof?.sub_gates || []).find((g) => g.id === state.subGate)?.label
      : "";
    const statusTxt = state.esValido ? t("anchorReady") : t("anchorBlocked");
    if (el) {
      el.textContent = t("anchorStepFmt")
        .replace("{scope}", activeSub ? `${scopeLbl} · ${activeSub}` : scopeLbl)
        .replace("{step}", String(uiState.step))
        .replace("{status}", statusTxt);
      el.classList.toggle("ready", Boolean(state.esValido));
    }
    if (readiness?.stepsDone) {
      readiness.stepsDone.forEach((done, idx) => {
        $(`btnStep${idx + 1}`)?.classList.toggle("completed", Boolean(done));
      });
      const doneN = Number(readiness.completedCount ?? readiness.stepsDone.filter(Boolean).length);
      const totN = Number(readiness.totalSteps ?? TOTAL_STEPS);
      if (progTxt) {
        progTxt.textContent = t("progressFmt").replace("{done}", String(doneN)).replace("{total}", String(totN));
      }
      if (progFill) {
        progFill.style.width = `${Math.round((doneN / Math.max(1, totN)) * 100)}%`;
      }
    }
  }

  function syncReadiness({ state, dagEval, hasValidDate }) {
    const readiness = evaluateStepReadiness({ state, dagEval, hasValidDate });
    updateAnchorStrip(readiness);
    const badge = $("integrityBadge");
    if (badge) {
      badge.className = state.esValido ? "integrity-status-badge ready mt6" : "integrity-status-badge mt6";
      if (state.esValido) {
        badge.textContent = t("integrityBadgeComplete");
      } else {
        const items = readiness.blockers.length ? readiness.blockers : [t("integrityBadgeIncomplete")];
        badge.innerHTML = items
          .map((msg) => `<div class="blocker-item">${String(msg).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`)
          .join("");
      }
    }
    return readiness;
  }

  return {
    transitionUiState,
    setMode: (mode) => transitionUiState({ mode }),
    setStep: (step) => transitionUiState({ step }),
    setMobilePane: (mobilePane) => transitionUiState({ mobilePane }),
    getMode: () => uiState.mode,
    getStep: () => uiState.step,
    getMobilePane: () => uiState.mobilePane,
    updateAnchorStrip,
    syncReadiness
  };
}

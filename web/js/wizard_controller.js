// web/js/wizard_controller.js
// Máquina de estados ortogonal atómica con montaje declarativo por modo activo (R_Entry x R_Mode x R_MobilePane x R_Step, LCOM4=1)

import { t } from "./i18n.js";
import { computeUiTransition, mountActiveSurface } from "./view_model.js";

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
  const stepBlockers = [
    step1Done ? "" : t("f0"),
    step2Done ? "" : (factsLen < 15 ? t("f0") : markersCount < 1 ? t("f1") : !popperDone ? t("f2") : t("f0")),
    step3Done ? "" : t("f4"),
    step4Done ? "" : (blockers[0] || "")
  ];

  return {
    stepsDone,
    stepBlockers,
    completedCount,
    totalSteps: TOTAL_STEPS,
    blockers
  };
}

export function createWizardController({ $, getState, getActiveProfile, getView = null, onSurfaceMounted = null }) {
  let uiState = {
    entryView: "entry",
    mode: "prepare",
    step: 1,
    mobilePane: "inspector"
  };

  function applyDomState() {
    const st = getState?.();
    const surface = uiState.entryView === "entry" ? "entry" : uiState.mode;
    const mountRoot = $("appMountRoot");
    let didRemount = false;
    if (mountRoot) {
      didRemount = mountActiveSurface({
        rootEl: mountRoot,
        surface,
        state: st,
        view: typeof getView === "function" ? getView() : null,
        onMounted: () => {}
      });
    }

    document.querySelectorAll(".mode-tab").forEach((btn) => {
      const match = btn.dataset.mode === uiState.mode;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", String(match));
    });

    const isPrepare = surface === "prepare";
    if (typeof document !== "undefined") {
      document.body.setAttribute("data-entry", uiState.entryView);
      const effectiveMobilePane = isPrepare ? uiState.mobilePane : "inspector";
      document.body.setAttribute("data-mobile-pane", effectiveMobilePane);
      document.body.setAttribute("data-mode", uiState.mode);
      $("btnMobInspector")?.classList.toggle("btn-apple-primary", effectiveMobilePane === "inspector");
      $("btnMobInspector")?.classList.toggle("btn-apple-secondary", effectiveMobilePane !== "inspector");
      $("btnMobSheet")?.classList.toggle("btn-apple-primary", effectiveMobilePane === "sheet");
      $("btnMobSheet")?.classList.toggle("btn-apple-secondary", effectiveMobilePane !== "sheet");
    }

    if (isPrepare) {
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
    }

    if (didRemount && typeof onSurfaceMounted === "function") {
      onSurfaceMounted(surface);
    }
    updateAnchorStrip();
  }

  function transitionUiState(patch = {}) {
    const st = getState?.();
    const prev = { ...uiState, entryView: st?.entryView || uiState.entryView };
    uiState = computeUiTransition(prev, patch);
    if (st) {
      st.entryView = uiState.entryView;
      if (uiState.step === 3 && uiState.entryView === "workspace" && uiState.mode === "prepare") {
        st.step3Visited = true;
      }
    }
    applyDomState();
    return { ...uiState };
  }

  function updateAnchorStrip(readiness = null) {
    const el = $("wizardAnchorStrip");
    const state = getState?.() || {};
    const prof = getActiveProfile?.() || {};
    const scopeLbl = state.ambito === "laboral" ? t("scopeLaboral") : t("scopeEscolar");
    const activeSub = state.ambito === "laboral"
      ? (prof?.sub_gates || []).find((g) => g.id === state.subGate)?.label
      : "";
    const statusTxt = state.esValido ? t("anchorReady") : t("anchorBlocked");
    if (el) {
      const doneN = Number(readiness?.completedCount ?? 0);
      const totN = Number(readiness?.totalSteps ?? TOTAL_STEPS);
      const baseTxt = t("anchorStepFmt")
        .replace("{scope}", activeSub ? `${scopeLbl} · ${activeSub}` : scopeLbl)
        .replace("{step}", String(uiState.step))
        .replace("{status}", statusTxt);
      const stepHint = readiness?.stepBlockers?.[uiState.step - 1] || readiness?.blockers?.[0] || "";
      const blockerHint = !state.esValido && stepHint ? ` · ${stepHint}` : "";
      el.textContent = `${baseTxt} (${doneN}/${totN})${blockerHint}`;
      el.classList.toggle("ready", Boolean(state.esValido));
    }
    if (readiness?.stepsDone) {
      readiness.stepsDone.forEach((done, idx) => {
        $(`btnStep${idx + 1}`)?.classList.toggle("completed", Boolean(done));
      });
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

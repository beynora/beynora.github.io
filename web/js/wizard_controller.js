// web/js/wizard_controller.js — Máquina de Estados Finos (3 Modos × 4 Pasos · LCOM4=1)

import { t } from "./i18n.js";

const MODES = ["prepare", "desk", "verify"];
const TOTAL_STEPS = 4;

/**
 * Evalúa qué pasos de Preparar están listos y construye los bloqueadores exactos
 * para mostrarlos junto al CTA de Paso 4 sin ocultar motivos de deshabilitación.
 */
function evaluateStepReadiness({ state, dagEval, hasValidDate }) {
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

  const step3Done = Boolean(state.goldenBridgeAccepted);
  const step4Done = Boolean(dagEval?.canEmitCedula);

  const blockers = Array.isArray(dagEval?.blockingReasons)
    ? [...dagEval.blockingReasons]
    : (dagEval?.failFastReason ? [dagEval.failFastReason] : []);

  return {
    stepsDone: [step1Done, step2Done, step3Done, step4Done],
    blockers
  };
}

export function createWizardController({ $, getState, getActiveProfile }) {
  let activeMode = "prepare";
  let activeStep = 1;

  function setMode(mode) {
    if (!MODES.includes(mode)) return;
    activeMode = mode;
    const map = {
      prepare: "modePrepare",
      desk: "modeDesk",
      verify: "modeVerify"
    };
    Object.entries(map).forEach(([m, id]) => {
      $(id)?.classList.toggle("hidden", m !== activeMode);
    });
    document.querySelectorAll(".mode-tab").forEach((btn) => {
      const match = btn.dataset.mode === activeMode;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-selected", String(match));
    });
    if (activeMode === "prepare" && typeof document !== "undefined") {
      document.body.setAttribute("data-mobile-pane", "inspector");
    }
  }

  function setStep(step) {
    const num = Math.max(1, Math.min(TOTAL_STEPS, Number(step) || 1));
    activeStep = num;
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      $(`stepPanel${i}`)?.classList.toggle("hidden", i !== activeStep);
      const pill = $(`btnStep${i}`);
      if (pill) {
        const isCurrent = i === activeStep;
        pill.classList.toggle("active", isCurrent);
        pill.setAttribute("aria-selected", String(isCurrent));
        if (isCurrent) pill.setAttribute("aria-current", "step");
        else pill.removeAttribute("aria-current");
      }
    }
    const prev = $("btnStepPrev");
    const next = $("btnStepNext");
    if (prev) {
      prev.disabled = activeStep <= 1;
      prev.classList.toggle("hidden", activeStep <= 1);
    }
    if (next) {
      next.disabled = activeStep >= TOTAL_STEPS;
      next.classList.toggle("hidden", activeStep >= TOTAL_STEPS);
    }
    updateAnchorStrip();
  }

  function updateAnchorStrip(readiness = null) {
    const el = $("wizardAnchorStrip");
    if (!el) return;
    const state = getState();
    const prof = getActiveProfile();
    const scopeLbl = state.ambito === "laboral" ? t("scopeLaboral") : t("scopeEscolar");
    const activeSub = state.ambito === "laboral"
      ? (prof?.sub_gates || []).find((g) => g.id === state.subGate)?.label
      : "";
    const statusTxt = state.esValido ? t("anchorReady") : t("anchorBlocked");
    const fmt = t("anchorStepFmt")
      .replace("{scope}", activeSub ? `${scopeLbl} · ${activeSub}` : scopeLbl)
      .replace("{step}", String(activeStep))
      .replace("{status}", statusTxt);
    el.textContent = fmt;
    el.classList.toggle("ready", Boolean(state.esValido));
    if (readiness?.stepsDone) {
      readiness.stepsDone.forEach((done, idx) => {
        $(`btnStep${idx + 1}`)?.classList.toggle("completed", Boolean(done));
      });
    }
  }

  function syncReadiness({ state, dagEval, hasValidDate }) {
    const readiness = evaluateStepReadiness({ state, dagEval, hasValidDate });
    updateAnchorStrip(readiness);
    const listEl = $("step4Blockers");
    if (listEl) {
      if (state.esValido || !readiness.blockers.length) {
        listEl.innerHTML = "";
        listEl.classList.add("hidden");
      } else {
        listEl.innerHTML = readiness.blockers
          .map((msg) => `<div class="blocker-item">${String(msg).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`)
          .join("");
        listEl.classList.remove("hidden");
      }
    }
    return readiness;
  }

  function getMode() {
    return activeMode;
  }

  function getStep() {
    return activeStep;
  }

  return {
    setMode,
    setStep,
    getMode,
    getStep,
    updateAnchorStrip,
    syncReadiness
  };
}

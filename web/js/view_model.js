// web/js/view_model.js — Proyector Single-Writer (State -> View), montaje por modo activo y tabla plana Harel (v3.4.0, LCOM4=1)

import { t } from "./i18n.js";
import { escHtml } from "./domain_labels.js";

const VALID_ENTRY = new Set(["entry", "workspace"]);
const VALID_MODES = new Set(["prepare", "desk", "verify"]);
const VALID_PANES = new Set(["inspector", "sheet"]);
const MAX_REENTRY_DEPTH = 16;

export function computeUiTransition(prev, patch = {}, depth = 0) {
  if (depth >= MAX_REENTRY_DEPTH) return { ...prev };
  const next = {
    entryView: VALID_ENTRY.has(patch.entryView) ? patch.entryView : (prev.entryView || "entry"),
    mode: VALID_MODES.has(patch.mode) ? patch.mode : (prev.mode || "prepare"),
    mobilePane: VALID_PANES.has(patch.mobilePane) ? patch.mobilePane : (prev.mobilePane || "inspector"),
    step: patch.step !== undefined ? Math.max(1, Math.min(4, Number(patch.step) || 1)) : (prev.step || 1)
  };
  if (patch.mode && VALID_MODES.has(patch.mode) && patch.entryView !== "entry") {
    next.entryView = "workspace";
    if (patch.mobilePane === undefined) next.mobilePane = "inspector";
  }
  if (next.mode !== "prepare") next.mobilePane = "inspector";
  return next;
}

export function preserveFocusAndSelection(rootEl, mutateFn) {
  const doc = rootEl?.ownerDocument || (typeof document !== "undefined" ? document : null);
  const active = doc?.activeElement;
  const activeId = active && rootEl?.contains?.(active) && active.id ? active.id : null;
  let selection = null;
  if (activeId && ("selectionStart" in active)) {
    try {
      if (active.selectionStart !== null && active.selectionStart !== undefined) {
        selection = [active.selectionStart, active.selectionEnd ?? active.selectionStart, active.selectionDirection || "none"];
      }
    } catch {
      selection = null;
    }
  }
  mutateFn();
  if (!activeId || !doc) return;
  const target = doc.getElementById(activeId);
  if (target && doc.activeElement !== target && typeof target.focus === "function") {
    try { target.focus({ preventScroll: true }); } catch { target.focus(); }
    if (selection && typeof target.setSelectionRange === "function") {
      try { target.setSelectionRange(selection[0], selection[1], selection[2]); } catch {}
    }
  }
}

export function buildCurrencyLabel(view) {
  const ccy = String(view?.currency || "").toUpperCase();
  return !ccy || ccy === "NONE" ? t("unitLocalCurrency") : ccy;
}

function formatCurrencyUnit(rawUnit, ccyLbl) {
  const stripped = String(rawUnit || "").replace(/\b(MXN|USD|EUR|ILS)\b/gi, "").replace(/\s{2,}/g, " ").trim();
  return stripped ? `${ccyLbl} ${stripped}` : ccyLbl;
}

function renderEntrySurfaceHtml() {
  return `<section id="entryScreen" class="entry-screen no-print" aria-labelledby="entryTitleHeading">
    <h1 id="entryTitleHeading" class="entry-title entry-hero">${escHtml(t("entryTitle"))}</h1>
    <p class="entry-subtitle entry-hero">${escHtml(t("entrySubtitle"))}</p>
    <div class="entry-cards-grid">
      <article class="card entry-card">
        <h2 class="entry-card-title">${escHtml(t("entryPrepareTitle"))}</h2>
        <p class="fh">${escHtml(t("entryPrepareDesc"))}</p>
        <button type="button" id="btnEntryPrepareLabor" class="btn-apple btn-apple-primary wf mt6">${escHtml(t("entryPrepareLabor"))}</button>
        <button type="button" id="btnEntryPrepareSchool" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("entryPrepareSchool"))}</button>
      </article>
      <article class="card entry-card">
        <h2 class="entry-card-title">${escHtml(t("entryDemoTitle"))}</h2>
        <p class="fh">${escHtml(t("entryDemoDesc"))}</p>
        <button type="button" id="btnEntryDemoLabor" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("entryDemoLabor"))}</button>
        <button type="button" id="btnEntryDemoSchool" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("entryDemoSchool"))}</button>
      </article>
      <article class="card entry-card">
        <h2 class="entry-card-title">${escHtml(t("entryVerifyTitle"))}</h2>
        <p class="fh">${escHtml(t("entryVerifyDesc"))}</p>
        <button type="button" id="btnEntryVerify" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("entryVerifyCta"))}</button>
      </article>
    </div>
  </section>`;
}

function renderScopeButtonsHtml(view, state) {
  const profiles = globalThis.__BEYNORA_DATA__?.profiles || {};
  const keys = Object.keys(profiles);
  const scopes = keys.length
    ? keys.map((k) => {
        const isSchool = k === "k12_school_bullying";
        const id = isSchool ? "btnScopeEscolar" : (k === "corporate_labor" ? "btnScopeLaboral" : `btnScope_${k}`);
        const scopeVal = isSchool ? "escolar" : (k === "corporate_labor" ? "laboral" : k);
        const label = isSchool ? t("scopeEscolar") : (k === "corporate_labor" ? t("scopeLaboral") : (profiles[k]?.title || k));
        return { id, scopeVal, label };
      })
    : [
        { id: "btnScopeLaboral", scopeVal: "laboral", label: t("scopeLaboral") },
        { id: "btnScopeEscolar", scopeVal: "escolar", label: t("scopeEscolar") }
      ];
  return scopes
    .map((s) => `<button type="button" id="${escHtml(s.id)}" class="${state?.ambito === s.scopeVal ? "active" : ""}" data-scope-val="${escHtml(s.scopeVal)}">${escHtml(s.label)}</button>`)
    .join("");
}

function renderSubGatesButtonsHtml(view, state) {
  const subGates = Array.isArray(view?.profile?.sub_gates) ? view.profile.sub_gates : [];
  if (!subGates.length) return "";
  return subGates
    .map((sg) => {
      const act = sg.id === state?.subGate ? " active" : "";
      return `<button type="button" class="subgate-btn${act}" data-subgate="${escHtml(sg.id)}">${escHtml(sg.label)}</button>`;
    })
    .join("");
}

function renderPrepareSurfaceHtml({ state, view }) {
  const caps = view?.capabilities || { calc: true, tax: false, subGates: true };
  const ccyLbl = buildCurrencyLabel(view);
  const perMonthTxt = formatCurrencyUnit(t("unitPerMonth"), ccyLbl);
  const totalTxt = formatCurrencyUnit(t("unitTotal"), ccyLbl);
  const sec3Title = caps.tax ? t("sec3LaborTitle") : t("sec3LaborTitleNoTax");
  const hasCalcData = Boolean(
    state?.isDemoCase ||
    (Number(state?.finiquitoPropuesto) || 0) > 0 ||
    (Number(state?.salarioMensual) || 0) > 0 ||
    (Number(state?.antiguedadAnios) || 0) > 0 ||
    (Number(state?.antiguedadMeses) || 0) > 0
  );

  return `<div class="mobile-view-bar no-print" role="tablist">
    <button type="button" id="btnMobInspector" class="btn-apple btn-apple-primary">${escHtml(t("mobInspector"))}</button>
    <button type="button" id="btnMobSheet" class="btn-apple btn-apple-secondary">${escHtml(t("mobSheet"))}</button>
  </div>
  <main id="workspaceS1" class="workspace-grid">
    <aside class="apple-inspector">
      <div class="case-utility-bar">
        <span id="wizardAnchorStrip" class="anchor-strip" aria-live="polite"></span>
      </div>
      <div id="modePrepare" role="tabpanel" aria-labelledby="tabModePrepare">
        <div id="demoCaseBanner" class="demo-banner hidden" role="status"><span>${escHtml(t("demoActiveBanner"))}</span><button type="button" id="btnNewCase" class="btn-apple btn-apple-secondary btn-compact">${escHtml(t("btnNewCase"))}</button></div>
        <div id="dateAlertBox" class="red-flag-box hidden" role="status"></div>
        <nav id="wizardStepper" class="wizard-stepper" role="tablist" aria-label="Steps">
          <button type="button" id="btnStep1" class="step-pill active" data-step="1" role="tab" aria-selected="true" aria-current="step" aria-controls="stepPanel1">${escHtml(t("step1Title"))}</button>
          <button type="button" id="btnStep2" class="step-pill" data-step="2" role="tab" aria-selected="false" aria-controls="stepPanel2">${escHtml(t("step2Title"))}</button>
          <button type="button" id="btnStep3" class="step-pill" data-step="3" role="tab" aria-selected="false" aria-controls="stepPanel3">${escHtml(t("step3Title"))}</button>
          <button type="button" id="btnStep4" class="step-pill" data-step="4" role="tab" aria-selected="false" aria-controls="stepPanel4">${escHtml(t("step4Title"))}</button>
        </nav>

        <section id="stepPanel1" class="card step-panel" role="tabpanel" aria-labelledby="btnStep1">
          <div id="scopeSegGroup" class="seg" role="group">${renderScopeButtonsHtml(view, state)}</div>
          <div class="ff mt6"><label for="inputPromovente" class="fl" id="lblPromovente">${escHtml(t(caps.calc ? "lp" : "sp"))}</label><input type="text" id="inputPromovente" class="inp" dir="auto"></div>
          <div class="ff"><label for="inputEntidad" class="fl" id="lblEntidad">${escHtml(t(caps.calc ? "le" : "se"))}</label><input type="text" id="inputEntidad" class="inp" dir="auto"></div>
          <div class="ff"><label for="inputFecha" class="fl">${escHtml(t("lblDate"))}</label><input type="date" id="inputFecha" class="inp" required></div>
          <div id="laboralSubGateWrap" class="ff mt6">
            <div class="fl-row"><span class="fl">${escHtml(t("lblSubGateVia"))}</span><span id="subGateDeadlineBadge" class="fh"></span></div>
            <div id="laboralSubGate" class="seg subgate-control" role="group">${renderSubGatesButtonsHtml(view, state)}</div>
          </div>
          <details class="optional-drawer mt6">
            <summary>${escHtml(t("lblDom"))}</summary>
            <div class="ff mt6"><label for="inputRfc" class="fl" id="lblRfc">${escHtml(t("lblRfc"))}</label><input type="text" id="inputRfc" class="inp ltr-iso" dir="ltr"></div>
            <div class="ff"><label for="inputDomicilio" class="fl">${escHtml(t("lblDomicilio"))}</label><input type="text" id="inputDomicilio" class="inp" dir="auto" placeholder="${escHtml(t("phDom"))}"></div>
          </details>
        </section>

        <section id="stepPanel2" class="card step-panel hidden" role="tabpanel" aria-labelledby="btnStep2">
          <div class="ff">
            <label for="inputHechos" class="fl">${escHtml(t("lblFacts"))}</label>
            <textarea id="inputHechos" class="ta" dir="auto" maxlength="1600" placeholder="${escHtml(t("factsPlaceholder"))}"></textarea>
            <div id="emergencyTriageBox" class="emergency-triage-box hidden" role="alert"></div>
            <details id="step2AlertsDrawer" class="legal-drawer mt6 hidden">
              <summary id="step2AlertsSummary"></summary>
              <div id="linterUndoChipWrap" class="chip-list mt6 hidden"></div>
              <div id="linterAlertsList" class="linter-alerts-list hidden mt6"></div>
              <div id="redFlagBox" class="red-flag-box hidden"></div>
            </details>
            <div id="sheetCapacityWrap" class="capacity-wrap">
              <div class="capacity-track"><div id="sheetCapacityBar" class="capacity-fill" style="width:20%"></div></div>
              <span id="sheetCapacityLabel" class="fh"></span>
            </div>
          </div>
          <div class="ff">
            <div class="fl-row"><span class="fl">${escHtml(t("lblMarkers"))} <span id="liptSelectedCountBadge" class="fh"></span></span><button type="button" id="btnOpenLiptCatalog" class="btn-link">${escHtml(t("btnOpenLiptCatalog"))}</button></div>
            <div id="liptContainer" class="tl"></div>
            <div id="liptExtraChips" class="chip-list mt6"></div>
            <label class="touch-check-card mt6"><input type="checkbox" id="chkLiptOther"><span>${escHtml(t("chkOtherMarker"))}</span></label>
            <input type="text" id="inputLiptOther" class="inp hidden mt6" dir="auto" maxlength="120" placeholder="${escHtml(t("phOtherMarker"))}">
          </div>
          <div class="ff">
            <span class="fl">${escHtml(t("lblFreq"))}</span>
            <p class="fh">${escHtml(t("leymannHint"))}</p>
            <div class="tl mt6">
              <label class="touch-check-card"><input type="checkbox" id="chkLeymannWeekly"><span>${escHtml(t("chkFreqWeek"))}</span></label>
              <label class="touch-check-card"><input type="checkbox" id="chkLeymannSixMonths"><span>${escHtml(t("chkFreq6m"))}</span></label>
            </div>
          </div>
          <div class="ff"><span class="fl">${escHtml(t("lblPopper"))}</span><div id="popperianContainer" class="tl"></div></div>
          <div class="ff"><label for="inputCanal" class="fl">${escHtml(t("lblProof"))}</label><input type="text" id="inputCanal" class="inp" dir="auto" placeholder="${escHtml(t("phProof"))}"></div>
        </section>

        <section id="stepPanel3" class="card step-panel hidden" role="tabpanel" aria-labelledby="btnStep3">
          <div class="ch"><span id="sec3DynamicTitle">${escHtml(sec3Title)}</span><span id="sec3LaborBadge">${escHtml(t("sec3LaborBadge"))}</span></div>
          <div class="ff"><label class="touch-check-card checked"><input type="checkbox" id="chkGoldenBridge" checked><span>${escHtml(t("chkBridge"))}</span></label></div>
          <div id="chkGardenLeaveWrap" class="ff"><label class="touch-check-card checked"><input type="checkbox" id="chkGardenLeave" checked><span>${escHtml(t("chkGardenLeave"))}</span></label></div>
          <details class="legal-drawer mt6"><summary id="legalDrawerSummary">${escHtml(t("sumLegal"))}</summary><div id="fiduciaryGateBox" class="fh mt6"></div><ul id="legalDrawerContent" class="drawer-list"></ul></details>
          <div id="laboralBridgeSection" class="mt6">
            <details id="step3CalcDrawer" class="optional-drawer mt6"${hasCalcData ? " open" : ""}>
              <summary id="step3CalcSummary">${escHtml(sec3Title)}</summary>
              <div class="ff r2 mt6">
                <div><label for="inputAntiguedadAnios" class="fl">${escHtml(t("lblYears"))}</label><input type="number" id="inputAntiguedadAnios" class="inp" min="0" max="60" step="1" value="0"></div>
                <div><label for="inputAntiguedadMeses" class="fl">${escHtml(t("lblMonths"))}</label><input type="number" id="inputAntiguedadMeses" class="inp" min="0" max="11" step="1" value="0"></div>
              </div>
              <div id="tenureRoundBadge" class="fh hidden"></div>
              <div class="ff r2 mt6">
                <div id="salarioFieldWrap"><label for="inputSalario" class="fl fl-row"><span>${escHtml(t("lblSalary"))}</span><span id="unitSalaryTag" class="input-unit-tag">${escHtml(perMonthTxt)}</span></label><input type="number" id="inputSalario" class="inp" min="0" step="500" value="0"></div>
                <div><label for="inputFiniquito" class="fl fl-row"><span>${escHtml(t("lblProposal"))}</span><span id="unitProposalTag" class="input-unit-tag">${escHtml(totalTxt)}</span></label><input type="number" id="inputFiniquito" class="inp" min="0" step="1000" value="0"></div>
              </div>
              <div id="umaFieldWrap" class="ff"><label for="inputUma" class="fl fl-row"><span>${escHtml(t("lblUma"))}</span><span class="input-unit-tag">${escHtml(t("unitPerDay"))}</span></label><input type="number" id="inputUma" class="inp" min="1" step="0.01" value="117.31"><div id="taxUmaYearBadge" class="fh hidden"></div></div>
              <div id="satBreakdownWrap">
                <div class="fg">
                  <div class="fb"><span class="fbl">${escHtml(t("lblTaxEx"))}</span><div id="lblFiscalExempt" class="fbv highlight"></div></div>
                  <div class="fb"><span class="fbl">${escHtml(t("lblTaxBase"))}</span><div id="lblFiscalTaxable" class="fbv"></div></div>
                  <div class="fb"><span class="fbl">${escHtml(t("lblTaxEst"))}</span><div id="lblFiscalIsr" class="fbv"></div></div>
                  <div class="fb"><span class="fbl">${escHtml(t("lblTaxNet"))}</span><div id="lblFiscalNet" class="fbv highlight"></div></div>
                </div>
                <div id="taxCapMeta" class="fh"></div>
                <div class="fbt"><div id="barExempt" class="fbe"></div><div id="barTaxable" class="fbx"></div></div>
                <div class="fbg"><span>${escHtml(t("taxBarEx"))}</span><span>${escHtml(t("taxBarTx"))}</span></div>
                <details id="taxDetailDrawer" class="optional-drawer mt6"><summary id="btnTaxDetailToggle">${escHtml(t("btnTaxDetailToggle"))}</summary><div id="taxDetailBox" class="fh mt6"></div><p class="fh mt6" id="lblTaxDisclaimer">${escHtml(t("taxDisclaimer"))}</p></details>
              </div>
              <p id="laboralTaxGuidance" class="fh hidden"></p>
            </details>
          </div>
          <div id="escolarBridgeSection" class="hidden mt6">
            <div class="ch"><span>${escHtml(t("sec3SchoolTitle"))}</span><span>${escHtml(t("sec3SchoolBadge"))}</span></div>
            <p class="fh">${escHtml(t("schoolBridgeHint"))}</p>
          </div>
        </section>

        <section id="stepPanel4" class="card step-panel hidden" role="tabpanel" aria-labelledby="btnStep4">
          <label for="inputEvidenceFile" class="file-btn mt6">
            <span>${escHtml(t("lblSealFile"))}</span>
            <input type="file" id="inputEvidenceFile" class="file-input-hidden" multiple accept="image/*,.pdf,.eml,.txt">
          </label>
          <div id="evidenceFileHashStatus" class="fh mt6"></div>
          <div id="evidenceFileList" class="chip-list mt6"></div>
          <div id="integrityBadge" class="integrity-status-badge mt6" role="status">${escHtml(t("integrityBadgeIncomplete"))}</div>
          <button type="button" id="btnSignAndPrint" class="btn-apple btn-apple-primary wf mt6" disabled>${escHtml(t("btnSignAndPrint"))}</button>
          <div class="r2 mt6">
            <button type="button" id="btnDownloadReceiptJson" class="btn-apple btn-apple-secondary" disabled>${escHtml(t("btnReceiptJson"))}</button>
            <button type="button" id="btnCopySha" class="btn-apple btn-apple-secondary" disabled>${escHtml(t("btnCopySha"))}</button>
          </div>
          <button type="button" id="btnCopyLawyerSummary" class="btn-apple btn-apple-secondary wf mt6" disabled>${escHtml(t("btnCopyLawyerSummary"))}</button>
          <div id="lawyerSummaryStatus" class="fh" role="status"></div>
          <p id="timestampLadderNote" class="fh mt6">${escHtml(t("timestampLadderNote"))}</p>
        </section>

        <div id="stepNavFooter" class="step-nav-footer">
          <button type="button" id="btnStepPrev" class="btn-apple btn-apple-secondary hidden" disabled>${escHtml(t("btnStepPrev"))}</button>
          <button type="button" id="btnStepNext" class="btn-apple btn-apple-primary">${escHtml(t("btnStepNext"))}</button>
        </div>
      </div>
    </aside>

    <section class="parchment-desk">
      <div id="sheetPane" class="sheet-scale-frame">
        <article class="notarial-sheet" id="cedulaDocument">
          <header class="sheet-header">
            <div class="sheet-badge-top">${escHtml(t("sheetHeaderBadge"))}</div>
            <h1 id="sheetTitle" class="sheet-title"></h1>
            <div class="sheet-subtitle">${escHtml(t("sheetSubtitle"))}</div>
            <div class="sheet-metadata-row"><span id="sheetDate" class="ltr-iso" dir="ltr"></span><span id="sheetRegime"></span></div>
          </header>
          <div class="sheet-section"><div class="section-caption">${escHtml(t("capDest"))}</div><div id="sheetDestinatario" class="sheet-meta-val"></div></div>
          <div class="sheet-section"><div class="section-caption">${escHtml(t("capProm"))}</div><div id="sheetPromovente" class="sheet-meta-val fw6"></div><div class="sheet-canal-line"><span>${escHtml(t("capProof"))}</span> <span id="sheetCanal"></span></div></div>
          <div class="sheet-section" style="flex:1"><div class="section-caption">${escHtml(t("capFacts"))}</div><div id="sheetFacts" class="section-body ghost"></div><div id="sheetMarkersList" class="sheet-markers-line"></div></div>
          <div id="sheetGoldenBridge" class="sheet-golden-bridge-box"></div>
          <footer class="sheet-footer">
            <div id="sheetQrContainer" class="sheet-qr-box ltr-iso" dir="ltr"></div>
            <div class="footer-signing-side">
              <div class="signing-clause">${escHtml(t("signingClause"))}</div>
              <div class="signing-label">${escHtml(t("capSign"))}</div>
              <div class="signing-hash-wrap"><span class="hash-label ltr-iso" dir="ltr">SHA-256:</span><div id="sheetSha256" class="hash-value ltr-iso" dir="ltr">0</div></div>
            </div>
            <div class="physical-stamp-box"><span class="stamp-box-label">${escHtml(t("stampBoxTitle"))}</span><span class="stamp-box-sub">${escHtml(t("stampBoxSub"))}</span><span class="stamp-box-seal">${escHtml(t("stampBoxSeal"))}</span></div>
          </footer>
        </article>
      </div>
    </section>
  </main>`;
}

function renderDeskSurfaceHtml() {
  return `<main id="workspaceS1" class="workspace-grid">
    <aside class="apple-inspector">
      <div id="modeDesk" role="tabpanel" aria-labelledby="tabModeDesk">
        <section class="card">
          <div class="ch"><span>${escHtml(t("sumKit"))}</span><span>${escHtml(t("badgeDesk45s"))}</span></div>
          <div id="deskQuick45sCard" class="red-flag-box mt6">
            <div><b>${escHtml(t("k0"))}:</b> <span id="deskGuion45sText"></span></div>
            <div class="mt6"><b>${escHtml(t("k2"))}:</b> <span id="deskAntiAmbushText"></span></div>
            <div class="mt6"><b>${escHtml(t("k1"))}:</b> <span id="deskRutaBText"></span></div>
          </div>
          <div class="kit-actions"><button type="button" id="btnCopyMinuta" class="btn-apple btn-apple-primary">${escHtml(t("btnMinuta"))}</button><span id="minutaCopyStatus" class="fh"></span></div>
          <div id="deskFoliosWrap" class="ff r2 mt6">
            <div><label for="actaFolios" class="fl">${escHtml(t("lblActaFolios"))}</label><input type="text" id="actaFolios" class="inp" dir="auto"></div>
            <div><label for="actaAnexos" class="fl">${escHtml(t("lblActaAnexos"))}</label><input type="text" id="actaAnexos" class="inp" dir="auto"></div>
          </div>
          <div id="deskItObsWrap" class="ff"><label for="actaObservaciones" class="fl">${escHtml(t("lblActaObs"))}</label><input type="text" id="actaObservaciones" class="inp" dir="auto"></div>
          <div id="deskActaItBtnWrap" class="mt6"><button type="button" id="btnCopyActaIt" class="btn-apple btn-apple-secondary wf">${escHtml(t("btnActaIt"))}</button></div>
          <details id="deskProtocolDrawer" class="legal-drawer mt6"><summary>${escHtml(t("k3"))} &amp; ${escHtml(t("k4"))}</summary><ul id="kitVentanillaList" class="drawer-list mt6"></ul></details>
          <details id="deskPrebunkDrawer" class="legal-drawer mt6"><summary>${escHtml(t("kitPrebunks"))}</summary><ul id="prebunkList" class="drawer-list"></ul></details>
          <details id="deskBackupSection" class="legal-drawer mt6"><summary>${escHtml(t("kitBackup"))}</summary><ul id="itChecklist" class="drawer-list"></ul></details>
        </section>
      </div>
    </aside>
    <section class="parchment-desk">
      <div id="deskRightPane" class="right-pane-panel">
        <section class="card">
          <div class="ch"><span>${escHtml(t("secHist"))}</span><span id="historyCountBadge">0</span></div>
          <div id="historySummary" class="fh"></div>
          <div id="historyTableWrap" class="history-table-wrap mt6"></div>
          <div class="r2 mt6">
            <button type="button" id="btnOpenFeedback" class="btn-apple btn-apple-primary">${escHtml(t("btnOpenFeedback"))}</button>
            <button type="button" id="btnExportTelemetryDesk" class="btn-apple btn-apple-secondary" disabled>${escHtml(t("btnExportHist"))}</button>
          </div>
          <div class="mt6">
            <button type="button" id="btnClearHistory" class="btn-apple btn-apple-secondary wf">${escHtml(t("btnClearHist"))}</button>
            <div id="clearHistoryConfirmWrap" class="r2 mt6 hidden">
              <button type="button" id="btnClearHistoryConfirm" class="btn-apple btn-apple-danger">${escHtml(t("btnClearHistoryConfirm"))}</button>
              <button type="button" id="btnClearHistoryCancel" class="btn-apple btn-apple-secondary">${escHtml(t("btnClearHistoryCancel"))}</button>
            </div>
          </div>
        </section>
        <section class="card">
          <div class="ch"><span>${escHtml(t("btnSpecialistGuide"))}</span><span></span></div>
          <div id="deskSpecialistGuideBody"></div>
        </section>
      </div>
    </section>
  </main>`;
}

function renderVerifySurfaceHtml() {
  return `<main id="workspaceS1" class="workspace-grid">
    <aside class="apple-inspector">
      <div id="modeVerify" role="tabpanel" aria-labelledby="tabModeVerify">
        <section class="card">
          <div class="ch"><span>${escHtml(t("sumVerify"))}</span><span>SHA-256</span></div>
          <p id="verifyPlainGuide" class="fh">${escHtml(t("verifyPlainGuide"))}</p>
          <label for="inputReceiptFile" class="file-btn mt6"><span>${escHtml(t("btnLoadReceipt"))}</span><input type="file" id="inputReceiptFile" class="file-input-hidden" accept=".json,application/json"></label>
          <label for="inputVerifyHash" class="fl mt6">${escHtml(t("verifyInputLbl"))}</label>
          <input type="text" id="inputVerifyHash" class="inp ltr-iso" dir="ltr" autocomplete="off" placeholder="${escHtml(t("phVerifyHash"))}">
          <label for="inputVerifyEvidenceFile" class="file-btn mt6"><span>${escHtml(t("btnCompareEvidence"))}</span><input type="file" id="inputVerifyEvidenceFile" class="file-input-hidden"></label>
          <div id="verifySealResult" class="verify-card hidden mt6" role="status"></div>
          <a id="linkLawyerSatellite" class="btn-link wf mt6" href="abogados/index.html" target="_blank" rel="noopener">${escHtml(t("linkLawyerSatelliteLbl"))}</a>
        </section>
      </div>
    </aside>
    <section class="parchment-desk">
      <div id="verifyRightPane" class="right-pane-panel">
        <section id="verifyRightEmpty" class="card">
          <div class="ch"><span>${escHtml(t("verifyRightEmptyTitle"))}</span><span>SHA-256</span></div>
          <p class="fh">${escHtml(t("verifyRightEmptyBody"))}</p>
          <p class="fh mt6">${escHtml(t("verifyDropReceiptHint"))}</p>
        </section>
        <section id="verifyForensicCard" class="card hidden"></section>
      </div>
    </section>
  </main>`;
}

export function mountActiveSurface({ rootEl, surface, state, view, onMounted }) {
  if (!rootEl) return false;
  if (rootEl.dataset.mountedSurface === surface) return false;
  let html = "";
  if (surface === "entry") html = renderEntrySurfaceHtml();
  else if (surface === "desk") html = renderDeskSurfaceHtml();
  else if (surface === "verify") html = renderVerifySurfaceHtml();
  else html = renderPrepareSurfaceHtml({ state, view });

  rootEl.innerHTML = html;
  rootEl.dataset.mountedSurface = surface;
  onMounted?.(surface);
  return true;
}

export function syncViewModelDynamicNodes({ $, state, view }) {
  const prof = view?.profile || {};
  const caps = view?.capabilities || {};
  const ccyLbl = buildCurrencyLabel(view);

  const scopeWrap = $("scopeSegGroup");
  if (scopeWrap) {
    scopeWrap.querySelectorAll("button[data-scope-val]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.scopeVal === state?.ambito);
    });
  }

  const subWrap = $("laboralSubGate");
  if (subWrap) {
    const subGates = Array.isArray(prof.sub_gates) ? prof.sub_gates : [];
    const expectedSig = subGates.map((g) => g.id).join("|");
    if (subWrap.dataset.sig !== expectedSig) {
      subWrap.innerHTML = renderSubGatesButtonsHtml(view, state);
      subWrap.dataset.sig = expectedSig;
    }
    subWrap.querySelectorAll(".subgate-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.subgate === state?.subGate);
    });
  }
  $("laboralSubGateWrap")?.classList.toggle("hidden", !caps.subGates);

  const dlBadge = $("subGateDeadlineBadge");
  if (dlBadge) {
    const days = Number(view?.prescriptionWarnDays) || 0;
    dlBadge.textContent = caps.subGates && days > 0 ? t("subGateDeadlineFmt").replace("{d}", String(days)) : "";
  }

  const sec3Title = caps.tax ? t("sec3LaborTitle") : t("sec3LaborTitleNoTax");
  if ($("sec3DynamicTitle")) $("sec3DynamicTitle").textContent = sec3Title;
  if ($("step3CalcSummary")) $("step3CalcSummary").textContent = sec3Title;
  if ($("unitSalaryTag")) $("unitSalaryTag").textContent = formatCurrencyUnit(t("unitPerMonth"), ccyLbl);
  if ($("unitProposalTag")) $("unitProposalTag").textContent = formatCurrencyUnit(t("unitTotal"), ccyLbl);
}

// web/js/views/delivery_surface.js
// Superficie dedicada de post-emisión: Al Entregar (45s + Acta IT) y Mis Seguimientos (Bitácora anónima local)

import { t } from "../i18n.js";
import { escHtml } from "../domain_labels.js";

export function renderDeliverySurfaceHtml() {
  return `<main id="workspaceS1" class="workspace-delivery">
    <section class="delivery-kit-col">
      <div class="card">
        <div class="ch"><span>${escHtml(t("sumKit"))}</span><span>${escHtml(t("badgeDesk45s"))}</span></div>
        <div id="deskQuick45sCard" class="red-flag-box mt6">
          <div><b>${escHtml(t("k0"))}:</b> <span id="deskGuion45sText"></span></div>
          <div class="mt6"><b>${escHtml(t("k2"))}:</b> <span id="deskAntiAmbushText"></span></div>
          <div class="mt6"><b>${escHtml(t("k1"))}:</b> <span id="deskRutaBText"></span></div>
        </div>
        <div class="kit-actions">
          <button type="button" id="btnCopyMinuta" class="btn-apple btn-apple-primary">${escHtml(t("btnMinuta"))}</button>
          <span id="minutaCopyStatus" class="fh" role="status"></span>
        </div>
        <div id="deskFoliosWrap" class="ff r2 mt6">
          <div><label for="actaFolios" class="fl">${escHtml(t("lblActaFolios"))}</label><input type="text" id="actaFolios" class="inp" dir="auto"></div>
          <div><label for="actaAnexos" class="fl">${escHtml(t("lblActaAnexos"))}</label><input type="text" id="actaAnexos" class="inp" dir="auto"></div>
        </div>
        <div id="deskItObsWrap" class="ff"><label for="actaObservaciones" class="fl">${escHtml(t("lblActaObs"))}</label><input type="text" id="actaObservaciones" class="inp" dir="auto"></div>
        <div id="deskActaItBtnWrap" class="kit-actions mt6">
          <button type="button" id="btnCopyActaIt" class="btn-apple btn-apple-secondary wf">${escHtml(t("btnActaIt"))}</button>
          <span id="actaItCopyStatus" class="fh" role="status"></span>
        </div>
        <details id="deskProtocolDrawer" class="legal-drawer mt6"><summary>${escHtml(t("k34Combined"))}</summary><ul id="kitVentanillaList" class="drawer-list mt6"></ul></details>
        <details id="deskPrebunkDrawer" class="legal-drawer mt6"><summary>${escHtml(t("kitPrebunks"))}</summary><ul id="prebunkList" class="drawer-list"></ul></details>
        <details id="deskBackupSection" class="legal-drawer mt6"><summary>${escHtml(t("kitBackup"))}</summary><ul id="itChecklist" class="drawer-list"></ul></details>
        <button type="button" id="btnBackToCedula" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("btnStepPrev"))}</button>
      </div>
    </section>
    <section id="deskRightPane" class="delivery-history-col">
      <section class="card">
        <div class="ch"><span>${escHtml(t("secHist"))}</span><span id="historyCountBadge">0</span></div>
        <div id="historySummary" class="fh"></div>
        <div id="historyTableWrap" class="history-table-wrap mt6"></div>
        <div class="r2 mt6">
          <button type="button" id="btnOpenFeedback" class="btn-apple btn-apple-primary">${escHtml(t("btnOpenFeedback"))}</button>
          <button type="button" id="btnExportTelemetryDesk" class="btn-apple btn-apple-secondary" disabled>${escHtml(t("btnExportHist"))}</button>
        </div>
        <p id="demoFeedbackHint" class="fh mt6 hidden">${escHtml(t("demoFeedbackDisabledHint"))}</p>
        <div class="mt6">
          <button type="button" id="btnClearHistory" class="btn-apple btn-apple-secondary wf hidden" disabled>${escHtml(t("btnClearHist"))}</button>
          <div id="clearHistoryConfirmWrap" class="r2 mt6 hidden">
            <button type="button" id="btnClearHistoryConfirm" class="btn-apple btn-apple-danger">${escHtml(t("btnClearHistoryConfirm"))}</button>
            <button type="button" id="btnClearHistoryCancel" class="btn-apple btn-apple-secondary">${escHtml(t("btnClearHistoryCancel"))}</button>
          </div>
        </div>
      </section>
    </section>
  </main>`;
}

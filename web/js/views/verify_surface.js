// web/js/views/verify_surface.js
// Superficie autónoma de ancho completo para "Verificar un Recibo" (desacoplada de .parchment-desk y 460px)

import { t } from "../i18n.js";
import { escHtml } from "../domain_labels.js";

export function renderVerifySurfaceHtml() {
  return `<main id="workspaceS1" class="workspace-verify">
    <section id="modeVerify" class="verify-input-col" role="region" aria-label="${escHtml(t("sumVerify"))}">
      <div class="card">
        <div class="ch"><span>${escHtml(t("sumVerify"))}</span><span>SHA-256</span></div>
        <p id="verifyPlainGuide" class="fh">${escHtml(t("verifyPlainGuide"))}</p>
        <label for="inputReceiptFile" class="file-btn mt6"><span>${escHtml(t("btnLoadReceipt"))}</span><input type="file" id="inputReceiptFile" class="file-input-hidden" accept=".json,application/json"></label>
        <label for="inputVerifyHash" class="fl mt6">${escHtml(t("verifyInputLbl"))}</label>
        <input type="text" id="inputVerifyHash" class="inp ltr-iso" dir="ltr" autocomplete="off" placeholder="${escHtml(t("phVerifyHash"))}">
        <div id="verifyEvidenceDropzone" class="verify-dropzone mt6">
          <label for="inputVerifyEvidenceFile" class="file-btn"><span>${escHtml(t("btnCompareEvidence"))}</span><input type="file" id="inputVerifyEvidenceFile" class="file-input-hidden" multiple></label>
        </div>
        <div id="verifyFactsCompareWrap" class="ff mt6 hidden">
          <label for="inputVerifyFactsCompare" class="fl">${escHtml(t("verifyFactsCompareLbl"))}</label>
          <textarea id="inputVerifyFactsCompare" class="ta" rows="2" dir="auto" placeholder="${escHtml(t("verifyFactsComparePh"))}"></textarea>
          <div id="verifyFactsCompareResult" class="fh mt6 hidden" role="status"></div>
        </div>
        <div id="verifySealResult" class="verify-card hidden mt6" role="status"></div>
        <a id="linkLawyerSatellite" class="btn-link wf mt6" href="abogados/index.html" target="_blank" rel="noopener">${escHtml(t("linkLawyerSatelliteLbl"))}</a>
      </div>
    </section>
    <section id="verifyRightPane" class="verify-results-col">
      <section id="verifyRightEmpty" class="card">
        <div class="ch"><span>${escHtml(t("verifyRightEmptyTitle"))}</span><span>SHA-256</span></div>
        <p class="fh">${escHtml(t("verifyRightEmptyBody"))}</p>
        <p class="fh mt6">${escHtml(t("verifyDropReceiptHint"))}</p>
      </section>
      <section id="verifyForensicCard" class="card hidden"></section>
    </section>
  </main>`;
}

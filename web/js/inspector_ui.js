// web/js/inspector_ui.js
// Renderizado del Inspector Socrático Apple HIG y perfiles fallback para dev (tree-shaken en Quine)

import { getPresetList } from "./presets.js";
import { DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";
import { t } from "./i18n.js";

const IS_QUINE_BUILD = typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__;

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DEV_FALLBACK_PROFILES = IS_QUINE_BUILD ? {} : {
  corporate_labor: {
    id: "corporate_labor",
    tax_regime: "MX_LISR_93",
    recipient_authority: "RRHH y Mesa de Partes",
    cc_authority: "Auditoría y Seguro D&O",
    lipt_questions: [
      { id: "LIPT-12", marker: "LIPT_12", prompt: "¿Exclusión de juntas, correo o sistemas?", legal_marker: "LIPT-12: Exclusión Canales" },
      { id: "LIPT-13", marker: "LIPT_13", prompt: "¿Represalia tras reporte o disenso?", legal_marker: "LIPT-13: Represalia Directa" },
      { id: "LIPT-03", marker: "LIPT_03", prompt: "¿Órdenes verbales contradictorias?", legal_marker: "LIPT-03: Órdenes Contradictorias" },
      { id: "LIPT-07", marker: "LIPT_07", prompt: "¿Prohíben a colegas hablarte?", legal_marker: "LIPT-07: Aislamiento Relacional" }
    ],
    golden_bridge: { uma_daily_cents: DEFAULT_UMA_DAILY_CENTS, rehire_clause_text: "Eligible for Rehire / Sin Estigma" },
    sub_gates: [
      {
        id: "corporate_sox",
        label: "Corporativo SOX",
        primary_statute: "SOX 301/806, LFT Art. 51 y Gobierno Corporativo",
        cc_authority: "Comité de Auditoría y Aseguradora de Responsabilidad D&O",
        clause_text: "Resguardo fiduciario con notificación preventiva a póliza D&O.",
        legal_citations: ["LFT Arts. 51, 53-I y 133-XII.", "LISR Arts. 93-XIII (90 UMAs/a), 95 y 96.", "SOX Sec. 301/806 y póliza D&O."]
      },
      {
        id: "pyme_stps",
        label: "PyME / STPS",
        primary_statute: "LFT Art. 51, NOM-035-STPS-2018 (multas 250-5000 UMAs) y CFCRL",
        cc_authority: "Inspección Federal del Trabajo (STPS) y Centro Federal de Conciliación (CFCRL)",
        clause_text: "Exhorto de cumplimiento NOM-035-STPS-2018 y conciliación ante CFCRL.",
        legal_citations: ["LFT Arts. 51, 53-I y 133-XII.", "LISR Arts. 93-XIII (90 UMAs/a), 95 y 96.", "NOM-035-STPS-2018 y conciliación CFCRL."]
      },
      {
        id: "public_oic",
        label: "Gobierno / OIC",
        primary_statute: "LGRA, LFTSE / LFT Art. 51, CONAPRED y Art. 1° Constitucional",
        cc_authority: "Órgano Interno de Control (OIC), Auditoría Superior y CONAPRED",
        clause_text: "Notificación preventiva LGRA ante OIC/ASF.",
        legal_citations: ["LGRA, LFTSE y LFT Art. 51.", "LISR Arts. 93-XIII (90 UMAs/a), 95 y 96.", "OIC, ASF, CONAPRED y Art. 1° Const."]
      }
    ],
    popperian_questions: [
      "¿Aplicaría igual a un par en tu puesto?",
      "¿Son hechos más allá de opinión?",
      "¿Afecta empleo, sueldo, salud o dignidad?",
      "¿Tienes al menos 1 prueba verificable?"
    ],
    legal_drawer: { summary_label: "LFT, LISR y D&O", citations: ["LFT 51, 53-I, 133-XII.", "LISR 93-XIII (90 UMAs/a), 95 y 96."] },
    kit_ventanilla: {
      guion_45s: "Entrego este escrito y pido sello con fecha, hora y firma en mi copia.",
      prebunks: ["No firmes renuncia en caliente", "Sin insultos; responde por escrito", "Redacta minuta dentro de 15 min", "Exige Entrega contra Pago (DvP) CFCRL", "No extraigas código ni clientes"],
      it_backup_checklist: ["Guarda CFDI y contrato", "Anota folios sin bajar bases", "Foto de bloqueo o credencial", "Cierra sesiones en PC ajena"]
    }
  },
  k12_school_bullying: {
    id: "k12_school_bullying",
    tax_regime: "NONE",
    recipient_authority: "Dirección y Supervisión Escolar",
    cc_authority: "OIC/SEP y Seguro RC Escolar",
    lipt_questions: [
      { id: "LIPT-42", marker: "LIPT_42", prompt: "¿Golpes, empujones o agresión física?", legal_marker: "LIPT-42: Agresión Física" },
      { id: "LIPT-17", marker: "LIPT_17", prompt: "¿Burlas o rumores en chats/aula?", legal_marker: "LIPT-17: Ciberacoso" },
      { id: "LIPT-11", marker: "LIPT_11", prompt: "¿Omitió dirección activar protocolos?", legal_marker: "LIPT-11: Omisión Custodia" },
      { id: "LIPT-39", marker: "LIPT_39", prompt: "¿Dañaron o quitaron útiles al menor?", legal_marker: "LIPT-39: Daño Pertenencias" }
    ],
    golden_bridge: { uma_daily_cents: DEFAULT_UMA_DAILY_CENTS, rehire_clause_text: "Resguardo Inmediato sin Estigma" },
    popperian_questions: [
      "¿Tolerarían esto con otra familia?",
      "¿Hay hechos verificables (chat/testigo)?",
      "¿Riesgo físico o educativo al menor?",
      "¿Tienes al menos 1 evidencia?"
    ],
    legal_drawer: { summary_label: "CCF 1924, LGDNNA y Ley Estatal", citations: ["CCF 425/1924 + Código Civil estatal.", "LGDNNA 57/59, SEP y Ley Educación estatal."] },
    kit_ventanilla: {
      guion_45s: "Entrego este escrito de resguardo escolar y pido sello con fecha y firma.",
      prebunks: ["Sin acuerdos verbales; pide acuse", "Gestiona solo ante autoridad escolar", "Redacta minuta dentro de 15 min", "Resguardo sin estigma ni cambio", "Conserva partes y capturas"],
      it_backup_checklist: ["Guarda capturas con fecha", "Pide boleta y bitácora médica", "Anota fechas y responsables", "Protege identidad del menor"]
    }
  }
};

export function activeProfileForScope(ambito) {
  const pid = ambito === "laboral" ? "corporate_labor" : "k12_school_bullying";
  return globalThis.__BEYNORA_DATA__?.profiles?.[pid] || DEV_FALLBACK_PROFILES[pid];
}

export function renderPresetPills({ wrap, presetId, onSelect }) {
  if (!wrap) return;
  wrap.innerHTML = getPresetList()
    .map((p) => `<button type="button" class="preset-pill${p.id === presetId ? " active" : ""}" data-preset="${escapeHtml(p.id)}">${escapeHtml(p.shortLabel)}</button>`)
    .join("");
  wrap.querySelectorAll(".preset-pill").forEach((btn) => {
    btn.addEventListener("click", () => onSelect(btn.dataset.preset));
  });
}

export function renderProfileControls({ profile, state, onChange }) {
  const $ = (id) => document.getElementById(id);
  const liptWrap = $("liptContainer");
  if (liptWrap) {
    liptWrap.innerHTML = (profile.lipt_questions || [])
      .map((q) => {
        const checked = state.liptMarkers.includes(q.marker);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-lipt="${escapeHtml(q.marker)}" ${checked ? "checked" : ""}><span>${escapeHtml(q.prompt)}</span></label>`;
      })
      .join("");
    liptWrap.querySelectorAll("input[data-lipt]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const m = cb.dataset.lipt;
        if (cb.checked && !state.liptMarkers.includes(m)) state.liptMarkers.push(m);
        if (!cb.checked) state.liptMarkers = state.liptMarkers.filter((x) => x !== m);
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        onChange();
      });
    });
  }

  const popWrap = $("popperianContainer");
  if (popWrap) {
    popWrap.innerHTML = (profile.popperian_questions || [])
      .map((q, idx) => {
        const checked = Boolean(state.popperianChecks[idx]);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-pop="${idx}" ${checked ? "checked" : ""}><span>${escapeHtml(q)}</span></label>`;
      })
      .join("");
    popWrap.querySelectorAll("input[data-pop]").forEach((cb) => {
      cb.addEventListener("change", () => {
        state.popperianChecks[Number(cb.dataset.pop)] = cb.checked;
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        onChange();
      });
    });
  }

  const kitList = $("kitVentanillaList");
  if (kitList && profile.kit_ventanilla) {
    const k = profile.kit_ventanilla;
    const rows = [
      k.guion_45s && [t("k0"), k.guion_45s],
      k.ruta_b_sepomex && [t("k1"), k.ruta_b_sepomex],
      k.anti_emboscada_regla && [t("k2"), k.anti_emboscada_regla],
      k.minuta_15m_plantilla && [t("k3"), k.minuta_15m_plantilla],
      k.aviso_opsec_impresion && [t("k4"), k.aviso_opsec_impresion]
    ].filter(Boolean);
    kitList.innerHTML = rows.map(([lbl, val]) => `<li><b>${escapeHtml(lbl)}:</b> ${escapeHtml(val)}</li>`).join("");
  }

  [["prebunkList", profile.kit_ventanilla?.prebunks], ["itChecklist", profile.kit_ventanilla?.it_backup_checklist]].forEach(([id, items]) => {
    const el = $(id);
    if (el) el.innerHTML = (items || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("");
  });
}

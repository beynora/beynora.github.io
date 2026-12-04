/**
 * BEYNORA v0.6 — Módulo de Expansión para Sistemas 2 y 3 (Apple HIG)
 * Provee la lógica interactiva para los simuladores y vistas de la Trilogía:
 * - Sistema 2: Calculadora de Paridad a Ciegas (EEOC 4/5ths Rule) y Notificador de Póliza D&O.
 * - Sistema 3: Visor del Grafo de Financiamiento Upstream y Denuncia Tributaria IRS 13909.
 */

/**
 * Calcula la tasa de impacto adverso o paridad a ciegas bajo la regla de 4/5ths de la EEOC.
 * @param {number} tasaGrupoEnfocado - Tasa de éxito/selección o tasa inversa de despidos (0 a 1).
 * @param {number} tasaGrupoControl - Tasa del grupo mayoritario o de control (0 a 1).
 * @returns {object} { ratio, existeImpactoDispar, porcentajeDisparidad }
 */
export function calculateDisparateImpact(tasaGrupoEnfocado, tasaGrupoControl) {
  if (!tasaGrupoControl || tasaGrupoControl <= 0) {
    return { ratio: 1.0, existeImpactoDispar: false, mensaje: 'Tasa de control inválida' };
  }
  const ratio = Math.round((tasaGrupoEnfocado / tasaGrupoControl) * 1000) / 1000;
  const existeImpactoDispar = ratio < 0.80; // Regla de las 4/5 partes (80%)
  return {
    ratio,
    existeImpactoDispar,
    porcentajeDisparidad: Math.round((1 - ratio) * 100),
    estatusLegal: existeImpactoDispar 
      ? '⚠️ ACREDITACIÓN DE IMPACTO DISPAR (EEOC / Art. 51 LFT)' 
      : '✅ Dentro del margen de paridad estadística fiduciaria'
  };
}

/**
 * Catálogo fiduciario de aseguradoras y corredores de pólizas D&O.
 */
export const DO_BROKER_REGISTRY = [
  { id: 'chubb', nombre: 'Chubb Seguros México / Chubb Global', tipo: 'Aseguradora D&O Primaria', plazoAvisoHoras: 72 },
  { id: 'aig', nombre: 'AIG Insurance / American International', tipo: 'Reasegurador Corporativo', plazoAvisoHoras: 48 },
  { id: 'marsh', nombre: 'Marsh & McLennan Agente de Seguros', tipo: 'Corredor de Riesgos Fiduciarios', plazoAvisoHoras: 72 },
  { id: 'zurich', nombre: 'Zurich Insurance Group', tipo: 'Aseguradora de Responsabilidad Civil', plazoAvisoHoras: 72 },
  { id: 'travelers', nombre: 'Travelers Bond & Specialty Insurance', tipo: 'Pólizas de Fidelidad y D&O', plazoAvisoHoras: 48 }
];

/**
 * Genera un borrador formal de notificación de siniestro para el corredor de póliza D&O.
 */
export function generateDoNoticeDraft(empresa, promovente, fechaIncidente, sha256Digest) {
  return `NOTIFICACIÓN FORMAL DE RIESGO FIDUCIARIO Y RESERVA DE COBERTURA D&O
A: DEPARTAMENTO DE RIESGOS / CORREDOR DE SEGUROS DE ${empresa.toUpperCase()}
ASUNTO: AVISO PREVENTIVO DE CONDUCTA DOLOSA INHABILITANTE DE PÓLIZA D&O

Por medio del presente instrumento se informa que en fecha ${fechaIncidente}, la entidad ${empresa} ha sido formalmente emplazada por ${promovente} mediante Cédula de Preclusión sellada criptográficamente (SHA-256 RFC 8785: ${sha256Digest}).

Se formula reserva expresa de derechos: en caso de negativa al Puente de Oro en el plazo fiduciario de 72 horas, se procederá a la denuncia por omisión deliberada del deber de cuidado y dolo eventual de directivos, lo cual invalida la exclusión de cobertura en la póliza D&O institucional.`;
}

/**
 * Calcula el Coeficiente de Parasitismo Intermediario (CPI) de Charlie Munger.
 * CPI = (Donación Bruta / Entregable Directo a la Víctima)
 */
export function calculateParasiticCpi(donacionBruta, entregableDirecto) {
  if (!entregableDirecto || entregableDirecto <= 0) return { cpi: 0, nivel: 'Indefinido' };
  const cpi = Math.round((donacionBruta / entregableDirecto) * 10) / 10;
  return {
    cpi,
    esParasitario: cpi >= 10.0,
    diagnostico: cpi >= 10.0 
      ? `🚨 PARASITISMO EXTREMO (CPI = ${cpi}x): Más del 90% se disipa en intermediarios burocráticos.` 
      : `✅ Eficiencia Fiduciaria Aceptable (CPI = ${cpi}x).`
  };
}

/**
 * Nodos demostrativos del Grafo de Dinero Upstream (Sistema 3).
 */
export const SAMPLE_MONEY_GRAPH = [
  { id: 'fund_01', entidad: 'Tides Foundation / Sponsor 501(c)(3)', rol: 'Fondo Sombrilla Fiscal', montoAnualUSD: '$420,000,000' },
  { id: 'fund_02', entidad: 'Open Society Initiatives / DAF Pool', rol: 'Patrocinador Upstream', montoAnualUSD: '$310,000,000' },
  { id: 'fund_03', entidad: 'WESP Colectivo Operativo Universitario', rol: 'Célula Receptora en Campus', montoAnualUSD: '$12,500,000' }
];

/**
 * Genera el borrador formal de la Denuncia Tributaria Formulario IRS 13909.
 */
export function generateIrs13909Draft(entidadSombrilla, montoDesvio, descripcion) {
  return `FORM 13909 — TAX-EXEMPT ORGANIZATION COMPLAINT (IRS REFERRAL)
TARGET EXEMPT ENTITY: ${entidadSombrilla.toUpperCase()}
VIOLATION CODE: IRC § 501(c)(3) — DIVERSION OF CHARITABLE ASSETS & MATERIAL MISREPRESENTATION

ESTIMATED AMOUNT DIVERTED: ${montoDesvio}
FACTUAL SUMMARY:
${descripcion}

REQUESTED ENFORCEMENT:
Immediate revocation of tax-exempt status under Treasury Regulations § 1.501(c)(3)-1(c)(1) and assessment of intermediate sanctions under IRC § 4958.`;
}

// web/js/telemetry.js
// BEYNORA v2.0.0 — Telemetría Estadística Anónima Local (C = 0 bits salientes)
// Los borradores de casos sensibles viven exclusivamente en RAM (nunca en texto plano en localStorage).

const TELEMETRY_KEY = "beynora_anonymous_telemetry_v1";

/**
 * Registra únicamente parámetros estadísticos agregados anónimos (sin nombres, empresa ni relato).
 */
export function recordAnonymousOutcome(outcome) {
  try {
    if (outcome?.isDemo) {
      const realCount = getAnonymousTelemetry().length;
      return { success: true, count: realCount, excludedDemo: true };
    }
    const current = getAnonymousTelemetry();
    const entry = {
      id: `m_${Date.now().toString(36)}`,
      ambito: outcome.ambito || "laboral",
      subGate: outcome.subGate || "",
      antiguedadAnios: Number(outcome.antiguedad) || 0,
      resultadoRadicacion: outcome.resultadoRadicacion || "acuse_firmado",
      respuestaPuenteOro: outcome.respuestaPuenteOro || "aceptado",
      diasRespuesta: Number(outcome.diasRespuesta) || 3,
      exencionArt93Aplicada: Boolean(outcome.exencionArt93Aplicada),
      fechaRegistro: new Date().toISOString().slice(0, 10)
    };
    current.push(entry);
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(current));
    return { success: true, count: current.length, excludedDemo: false };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

function getAnonymousTelemetry() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(TELEMETRY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    let scrubbed = false;
    const clean = parsed
      .filter((r) => r && !r.isDemo)
      .map((r) => {
        if ("canal" in r) {
          scrubbed = true;
          const { canal: _removed, ...rest } = r;
          return rest;
        }
        return r;
      });
    if (scrubbed) {
      localStorage.setItem(TELEMETRY_KEY, JSON.stringify(clean));
    }
    return clean;
  } catch {
    return [];
  }
}

export function getAnonymousTelemetrySummary() {
  const entries = getAnonymousTelemetry().map((r) => ({
    ambito: r.ambito || "laboral",
    subGate: r.subGate || "",
    antiguedadAnios: Number(r.antiguedadAnios) || 0,
    resultadoRadicacion: r.resultadoRadicacion || "acuse_firmado",
    respuestaPuenteOro: r.respuestaPuenteOro || "aceptado",
    diasRespuesta: Number(r.diasRespuesta) || 0,
    exencionArt93Aplicada: Boolean(r.exencionArt93Aplicada),
    fechaRegistro: String(r.fechaRegistro || "")
  }));
  const count = entries.length;
  const acceptedCount = entries.filter((e) => e.respuestaPuenteOro === "aceptado").length;
  const acceptedRatePct = count ? Math.round((acceptedCount / count) * 100) : 0;
  const sortedDays = entries.map((e) => e.diasRespuesta).sort((a, b) => a - b);
  const mid = Math.floor(sortedDays.length / 2);
  const medianDays = !count
    ? 0
    : (sortedDays.length % 2 === 1 ? sortedDays[mid] : Math.round(((sortedDays[mid - 1] + sortedDays[mid]) / 2) * 10) / 10);
  return { count, acceptedRatePct, medianDays, entries };
}

export function exportAnonymousTelemetry() {
  const data = getAnonymousTelemetry();
  return JSON.stringify(
    {
      schema: "beynora.sovereign.telemetry.v1",
      exportedAt: new Date().toISOString(),
      totalCases: data.length,
      records: data
    },
    null,
    2
  );
}

export function downloadAnonymousTelemetryJson() {
  if (typeof document === "undefined" || typeof Blob === "undefined") return false;
  const json = exportAnonymousTelemetry();
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `beynora-precedentes-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Purga destructiva inmediata (< 10 ms) de toda clave de Beynora en almacenamiento local.
 */
export function purgeAllLocalData() {
  try {
    if (typeof localStorage === "undefined") return { success: true, purgedKeys: 0 };
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("beynora_")) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    return { success: true, purgedKeys: keysToRemove.length };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

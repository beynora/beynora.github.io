// tests/readability_gate.test.js
// Compuerta determinista de legibilidad (0 bytes en el Quine de producción)
// GOLD-706 (INFLESZ / Szigriszt-Pazos) + Fernández-Huerta + Exención Cowan (< 5 palabras)

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function countSpanishSyllablesWord(rawWord) {
  let w = rawWord
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^a-záéíóúüñ]/g, "");
  if (!w) return 0;
  // Dígrafos mudos qu / gu ante e/i se comportan como consonante única
  w = w.replace(/qu([eiéí])/g, "k$1").replace(/gu([eiéí])/g, "g$1");

  const isVowel = (c) => /[aeiouáéíóúü]/.test(c);
  const isWeakUnstressed = (c) => c === "i" || c === "u" || c === "ü";

  let syllables = 0;
  let i = 0;
  while (i < w.length) {
    if (!isVowel(w[i])) {
      i++;
      continue;
    }
    syllables++;
    // Avanza núcleo vocálico (diptongos / triptongos vs hiato)
    while (i + 1 < w.length && isVowel(w[i + 1])) {
      const a = w[i];
      const b = w[i + 1];
      if (isWeakUnstressed(a) || isWeakUnstressed(b)) {
        i++;
      } else {
        break;
      }
    }
    i++;
  }
  return Math.max(1, syllables);
}

export function scoreSpanishReadability(text) {
  const clean = String(text || "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\b[A-Z0-9-]{2,}\b/g, (tok) => (tok.length <= 5 ? "ley" : tok))
    .trim();
  const sentences = clean.split(/[.!?¡¿\n]+/).map((s) => s.trim()).filter(Boolean);
  const words = clean.split(/\s+/).filter((w) => /[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ]/.test(w));
  if (words.length < 5) {
    return { skippedShortCowan: true, words: words.length, fernandezHuerta: 100, inflesz: 100 };
  }
  const f = Math.max(1, sentences.length);
  const s = words.reduce((acc, w) => acc + countSpanishSyllablesWord(w), 0);
  const P = (s / words.length) * 100; // Sílabas por cada 100 palabras
  const F = words.length / f; // Promedio de palabras por frase
  const fernandezHuerta = 206.84 - 0.60 * P - 1.02 * F;
  const inflesz = 206.835 - 62.3 * (s / words.length) - F;
  return { skippedShortCowan: false, words: words.length, syllables: s, sentences: f, fernandezHuerta, inflesz };
}

test("PRD §17.4 Legibilidad ES: UI dirigida a víctima cumple Fernández-Huerta >= 70 e INFLESZ >= 55", () => {
  const stringsEs = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "es", "strings.json"), "utf-8"));
  const corp = JSON.parse(fs.readFileSync(path.join(ROOT, "profiles", "corporate_labor.json"), "utf-8"));
  const school = JSON.parse(fs.readFileSync(path.join(ROOT, "profiles", "k12_school_bullying.json"), "utf-8"));

  // Textos humanos orientados a la víctima (excluyendo títulos notariales/citas estatutarias formales)
  const victimUiKeys = [
    "factsPlaceholder",
    "integrityBadgeIncomplete",
    "integrityBadgeComplete",
    "webviewWarning",
    "capacityCompact",
    "capacityOver",
    "minutaCopied",
    "minutaCopyError",
    "overflowBlocked",
    "verifySealMatch",
    "verifySealMismatch",
    "iframeBlockedWarning",
    "verifyReceiptOk",
    "verifyReceiptTampered",
    "verifyReceiptInvalid"
  ];
  const uiCorpus = victimUiKeys.map((k) => stringsEs[k]).filter(Boolean).join(". ");
  const uiScore = scoreSpanishReadability(uiCorpus);
  assert.ok(uiScore.fernandezHuerta >= 70, `FH en UI demasiado bajo: ${uiScore.fernandezHuerta.toFixed(2)}`);
  assert.ok(uiScore.inflesz >= 55, `INFLESZ en UI demasiado bajo: ${uiScore.inflesz.toFixed(2)}`);

  const promptItems = [
    ...corp.lipt_questions.map((q) => q.prompt),
    ...corp.popperian_questions,
    ...school.lipt_questions.map((q) => q.prompt),
    ...school.popperian_questions,
    corp.kit_ventanilla.guion_45s,
    corp.kit_ventanilla.ruta_b_sepomex,
    corp.kit_ventanilla.anti_emboscada_regla,
    corp.kit_ventanilla.minuta_15m_plantilla,
    corp.kit_ventanilla.aviso_opsec_impresion,
    school.kit_ventanilla.guion_45s,
    school.kit_ventanilla.ruta_b_sepomex,
    school.kit_ventanilla.anti_emboscada_regla,
    school.kit_ventanilla.minuta_15m_plantilla,
    school.kit_ventanilla.aviso_opsec_impresion
  ].filter((item) => !scoreSpanishReadability(item).skippedShortCowan);
  const questionsCorpus = promptItems.join(" ");
  const qScore = scoreSpanishReadability(questionsCorpus);
  assert.ok(qScore.fernandezHuerta >= 70, `FH en preguntas+kit demasiado bajo: ${qScore.fernandezHuerta.toFixed(2)}`);
  assert.ok(qScore.inflesz >= 55, `INFLESZ en preguntas+kit demasiado bajo: ${qScore.inflesz.toFixed(2)}`);

  // Exención Cowan (< 5 palabras) para etiquetas de botón
  const shortBtn = scoreSpanishReadability(stringsEs.btnPanicFull);
  assert.equal(shortBtn.skippedShortCowan, true);

  // Control negativo: jerga jurídica densa e interminable debe reprobar
  const denseLegalese =
    "Consiguientemente desprendiéndose de la inobservancia sistemática de las prerrogativas jurisprudenciales establecidas en los ordenamientos constitucionales supranacionales correspondientes resulta juridicamente improcedente cualquier consideración subyacente sobre las atribuciones extracontractuales administrativas.";
  const negScore = scoreSpanishReadability(denseLegalese);
  assert.ok(negScore.fernandezHuerta < 50, `Control negativo debe reprobar FH (<50), midió ${negScore.fernandezHuerta.toFixed(2)}`);
});

function countLatinSyllables(rawWord, silentFinalE = true) {
  let w = rawWord.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  w = w.replace(/qu([ei])/g, "k$1");
  if (silentFinalE) w = w.replace(/(?:[^le]e|es|ed)$/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function scoreFormula(text, { intercept, wCoeff, sylCoeff }) {
  const clean = String(text || "").replace(/\b[A-Z0-9-]{2,}\b/g, (tok) => (tok.length <= 5 ? "act" : tok)).trim();
  const sents = clean.split(/[.!?¡¿\n]+/).map((s) => s.trim()).filter(Boolean);
  const words = clean.split(/\s+/).filter((w) => /[a-zA-ZÀ-ÿ]/.test(w));
  if (words.length < 5) return { skippedShortCowan: true, score: 100 };
  const asl = words.length / Math.max(1, sents.length);
  const asw = words.reduce((a, w) => a + countLatinSyllables(w), 0) / words.length;
  return { skippedShortCowan: false, score: intercept - wCoeff * asl - sylCoeff * asw };
}

test("v1.0.0 SLICE-79: Cobertura 100% Multi-Quine y legibilidad EN (Flesch >= 60) / FR (Kandel-Moles >= 55)", () => {
  const esKeys = Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "es", "strings.json"), "utf-8")));
  for (const slug of ["en-us", "fr-fr", "he-il"]) {
    const cand = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", slug, "strings.json"), "utf-8"));
    const missing = esKeys.filter((k) => typeof cand[k] !== "string" || !cand[k].trim());
    assert.deepEqual(missing, [], `${slug} tiene claves faltantes`);
  }

  const uiKeys = [
    "factsPlaceholder", "integrityBadgeIncomplete", "integrityBadgeComplete", "webviewWarning",
    "overflowBlocked", "verifySealMatch", "verifySealMismatch",
    "iframeBlockedWarning", "verifyReceiptOk", "verifyReceiptTampered", "verifyReceiptInvalid"
  ];
  for (const [slug, minScore, formula] of [
    ["en-us", 60, { intercept: 206.835, wCoeff: 1.015, sylCoeff: 84.6 }],
    ["fr-fr", 55, { intercept: 207.0, wCoeff: 1.015, sylCoeff: 73.6 }]
  ]) {
    const str = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", slug, "strings.json"), "utf-8"));
    const corp = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", slug, "profiles", "corporate_labor.json"), "utf-8"));
    const sch = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", slug, "profiles", "k12_school_bullying.json"), "utf-8"));
    assert.equal(sch.lipt_catalog.length, 18, `${slug} k12_school_bullying debe tener catálogo de 18 conductas`);
    const corpus = [
      ...uiKeys.map((k) => str[k]),
      ...corp.lipt_questions.map((q) => q.prompt),
      ...corp.popperian_questions,
      ...sch.lipt_questions.map((q) => q.prompt),
      ...sch.popperian_questions
    ].filter((x) => x && !scoreFormula(x, formula).skippedShortCowan).join(". ");
    const res = scoreFormula(corpus, formula);
    assert.ok(res.score >= minScore, `${slug} legibilidad baja: ${res.score.toFixed(2)} (< ${minScore})`);
  }
});

export function scoreHebrewAbjadReadability(text) {
  const clean = String(text || "").trim();
  const hebrewWords = clean.match(/[\u05D0-\u05EA]+/g) || [];
  if (hebrewWords.length < 5) {
    return { skippedShortCowan: true, words: hebrewWords.length, meanLettersPerWord: 0, meanWordsPerSentence: 0 };
  }
  const sentences = clean
    .split(/[.!?:\n]+/)
    .map((s) => (s.match(/[\u05D0-\u05EA]+/g) || []).length)
    .filter((cnt) => cnt > 0);
  const totalLetters = hebrewWords.reduce((acc, w) => acc + w.length, 0);
  const sCount = Math.max(1, sentences.length);
  return {
    skippedShortCowan: false,
    words: hebrewWords.length,
    sentences: sCount,
    meanLettersPerWord: totalLetters / hebrewWords.length,
    meanWordsPerSentence: hebrewWords.length / sCount
  };
}

test("v1.0.1 SLICE-89: Compuerta Abjad he-IL (<= 5.8 letras/palabra, <= 14 palabras/oración + control negativo)", () => {
  const strHe = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "he-il", "strings.json"), "utf-8"));
  const corpHe = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "he-il", "profiles", "corporate_labor.json"), "utf-8"));
  const schHe = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "he-il", "profiles", "k12_school_bullying.json"), "utf-8"));

  const corpusItems = [
    strHe.integrityBadgeIncomplete,
    strHe.integrityBadgeComplete,
    strHe.webviewWarning,
    strHe.overflowBlocked,
    strHe.verifyReceiptOk,
    strHe.verifyReceiptTampered,
    strHe.draftBanner,
    strHe.errFileInv,
    strHe.errFileBig,
    ...corpHe.lipt_questions.map((q) => q.prompt),
    ...corpHe.popperian_questions,
    ...schHe.lipt_questions.map((q) => q.prompt),
    ...schHe.popperian_questions
  ].filter(Boolean);

  const score = scoreHebrewAbjadReadability(corpusItems.join("\n"));
  assert.equal(schHe.lipt_catalog.length, 18, "he-IL k12_school_bullying debe tener catálogo de 18 conductas");
  assert.equal(score.skippedShortCowan, false);
  assert.ok(score.meanLettersPerWord <= 5.8, `he-IL promedio letras/palabra Abjad excede 5.8: ${score.meanLettersPerWord.toFixed(2)}`);
  assert.ok(score.meanWordsPerSentence <= 14.0, `he-IL promedio palabras/oración excede 14: ${score.meanWordsPerSentence.toFixed(2)}`);

  const denseHebrewLegalese =
    "בהתארגנויותיו הבירוקרטיות האינטנסיביות המתמשכות בהתאמה לתקנותיהם המינהליות המורכבות של הרשויות המוניציפליות וההתנהלותיות האזוריות מתגבשת אחריותיותם הפיקוחית המצטברת שאינה מתיישבת עקרונית עם חובותיהם החוקתיות והמוסדיות המתמשכות בכל נסיבותיהן הקודמות והנוכחיות ללא סייג";
  const neg = scoreHebrewAbjadReadability(denseHebrewLegalese);
  assert.ok(
    neg.meanLettersPerWord > 5.8 || neg.meanWordsPerSentence > 14.0,
    `Control negativo hebreo debe reprobar (letras=${neg.meanLettersPerWord.toFixed(2)}, pal/or=${neg.meanWordsPerSentence.toFixed(2)})`
  );
});

test("v5.0 Lenguaje llano (0 DvP / Garden Leave / (1:1 crypto.rs) / Zona destructiva / Sub-compuerta / RAM) y 0 claves tx:", () => {
  const strEs = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "es", "strings.json"), "utf-8"));
  const strEn = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", "en-us", "strings.json"), "utf-8"));
  const corpEs = JSON.parse(fs.readFileSync(path.join(ROOT, "profiles", "corporate_labor.json"), "utf-8"));
  const blobEs = JSON.stringify({ strEs, corpEs });
  assert.equal(/\bDvP\b/i.test(blobEs), false, "No debe permanecer jerga 'DvP' en ES");
  assert.equal(/Garden Leave/i.test(blobEs), false, "No debe permanecer 'Garden Leave' en ES");
  assert.equal(/Eligible for Rehire/i.test(blobEs), false, "No debe permanecer 'Eligible for Rehire' en ES");
  for (const [label, obj] of [["es", strEs], ["en-us", strEn]]) {
    const raw = JSON.stringify(obj);
    assert.equal(raw.includes("crypto.rs"), false, `Jerga crypto.rs en ${label}`);
    assert.equal(/Zona destructiva|Destructive action/i.test(raw), false, `Jerga destructiva en ${label}`);
    assert.equal(/Sub-compuerta|Sub-gate/i.test(raw), false, `Jerga sub-compuerta en ${label}`);
    assert.equal(/\bRAM\b/.test(raw), false, `Jerga RAM en ${label}`);
  }
  for (const slug of ["es", "en-us", "fr-fr", "he-il"]) {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, "languages", slug, "strings.json"), "utf-8"));
    for (const [k, v] of Object.entries(s)) {
      assert.equal(String(v).includes("tx:"), false, `Cadena ${slug}/${k} contiene tx: crudo`);
    }
  }
});

import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8'));
}

function deriveProfileCaps(profile) {
  const isSchool = profile.id === 'k12_school_bullying';
  const hasChk = Array.isArray(profile?.kit_ventanilla?.it_backup_checklist) && profile.kit_ventanilla.it_backup_checklist.length > 0;
  const hasSubGates = Array.isArray(profile?.sub_gates) && profile.sub_gates.length > 0;
  const isMxTax = !isSchool && profile?.tax_regime === 'MX_LISR_93';
  const rehireText = String(profile?.golden_bridge?.rehire_clause_text || '').trim();
  const rehireEnabled = profile?.golden_bridge?.rehire_option_present !== false;
  return {
    tax: isMxTax,
    calc: !isSchool,
    itActa: !isSchool,
    itChk: hasChk,
    liptCodes: !isSchool,
    subGates: hasSubGates,
    rehire: !isSchool && rehireEnabled && rehireText.length > 0
  };
}

function buildDevSsotPayload() {
  const profilesDir = path.join(ROOT_DIR, 'profiles');
  const entries = fs.readdirSync(profilesDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.json') && d.name !== 'forensic_rules.json')
    .map((d) => d.name)
    .sort((a, b) => {
      const rank = { 'corporate_labor.json': 0, 'k12_school_bullying.json': 1 };
      const ra = rank[a] ?? 99;
      const rb = rank[b] ?? 99;
      return ra !== rb ? ra - rb : a.localeCompare(b);
    });

  const profiles = {};
  for (const file of entries) {
    const raw = readJson(path.join('profiles', file));
    const { bridge_body_html: _drop, ...cleanBridge } = raw.golden_bridge || {};
    profiles[raw.id] = {
      ...raw,
      caps: deriveProfileCaps(raw),
      golden_bridge: cleanBridge
    };
  }

  const rulesRaw = readJson('profiles/forensic_rules.json');
  const strings = readJson('languages/es/strings.json');
  const presets = readJson('languages/es/presets.json');
  const guide = readJson('languages/es/guide.json');

  return {
    lang: {
      code: 'es',
      slug: 'es-mx',
      jurisdiction_id: 'MX',
      defaultJurisdiction: 'MX',
      status: 'human',
      page_size: 'letter',
      navPrefix: './',
      direction: 'ltr',
      locale: 'es-MX',
      currency: 'MXN'
    },
    overlays: [
      { id: 'UNIVERSAL', status: 'universal_ready', page_size: 'A4', currency: 'NONE', locale: 'es-MX', is_universal: true },
      { id: 'MX', status: 'human', page_size: 'letter', currency: 'MXN', locale: 'es-MX', is_universal: false }
    ],
    strings,
    presets,
    profiles,
    forensicRules: rulesRaw.rules || [],
    redFlagTerms: rulesRaw.red_flag_terms || [],
    emergencyTriageTerms: rulesRaw.emergency_triage_terms || [],
    guide
  };
}

function beynoraDevSsotPlugin() {
  return {
    name: 'beynora-dev-ssot',
    apply: 'serve',
    transformIndexHtml(html) {
      const json = JSON.stringify(buildDevSsotPayload()).replace(/</g, '\\u003c');
      return html.replace('</head>', `<script>window.__BEYNORA_DATA__=${json};</script>\n</head>`);
    }
  };
}

export default defineConfig(({ mode }) => {
  const isMx = mode !== 'intl';
  return {
    root: 'web',
    plugins: [beynoraDevSsotPlugin()],
    define: {
      __BEYNORA_QUINE_BUILD__: 'true',
      __BEYNORA_MX_TAX__: isMx ? 'true' : 'false'
    },
    server: {
      port: 5174,
      strictPort: true,
      open: false
    },
    build: {
      outDir: isMx ? '../dist_webapp_mx' : '../dist_webapp_intl',
      emptyOutDir: true,
      modulePreload: false,
      assetsInlineLimit: 0
    }
  };
});

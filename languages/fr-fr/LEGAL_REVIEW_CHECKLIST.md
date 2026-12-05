# Liste de Contrôle Juridique — Français (`fr-fr`)

- **Paquet cible :** `languages/fr-fr/lang.toml`
- **Statut actuel :** `draft_legal_review` (signature d'un avocat ou juriste requise avant de passer `status = "human"`)
- **Format papier & écriture :** `A4` (`210mm x 297mm`), `ltr`, `fr_FR`, `EUR`

## 1. Compétence Territoriale et Fondements Légaux
- [ ] Vérifier les références de `languages/fr-fr/profiles/corporate_labor.json` (`Code du travail L1152-1`, `L4121-1`, `Loi Sapin II`, `CSE`, `CGFP L133-2`, `CGI art. 80 duodecies`).
- [ ] Vérifier les références de `languages/fr-fr/profiles/k12_school_bullying.json` (`Code de l'éducation L111-6`, programme `pHARe`, `Code civil art. 1242` / `371-1`).
- [ ] Confirmer l'absence totale de termes juridiques étrangers (0 fuite MX/US).

## 2. Délais de Prescription et Alertes
- [ ] Auditer `prescription_warn_days = 300` dans `languages/fr-fr/lang.toml` par rapport aux délais applicables devant le Conseil de prud'hommes (notamment 12 mois en rupture, art. L1471-1).
- [ ] Vérifier que `strings.json["rx"]` oriente vers une vérification juridique sans créer de faux sentiment de suspension des délais.

## 3. Mentions Fiscales et Responsabilité
- [ ] Vérifier que `tax_guidance_text` et `taxDisclaimer` rappellent que le traitement fiscal (`CGI art. 80 duodecies`) requiert validation par un conseil.
- [ ] Maintenir `#draftLegalBanner` actif tant que la revue humaine n'est pas archivée ci-dessous.

## 4. Terminologie Procédurale et Confidentialité (`C = 0 bits`)
- [ ] Valider le lexique de `languages/fr-fr/strings.json` (`ACTE DE CONSTAT`, `ACCUSÉ DE RÉCEPTION`, `reçu`, messages d'erreur) pour sa neutralité probatoire.
- [ ] Confirmer le fonctionnement 100 % hors ligne sans collecte ni serveur tiers.

## 5. Protocole de Validation (`Sign-off Protocol`)
Pour promouvoir `languages/fr-fr/lang.toml` vers `status = "human"` :
- Nom & Barreau du réviseur : `____________________`
- Date de validation (UTC ISO-8601) : `____________________`
- Périmètres approuvés : `[ ] Travail  [ ] Protection scolaire`

## Gouvernance Duale (v3.0.0)
- **Mode Universel (`UNIVERSAL`, défaut mondial)** : statut `universal_ready` — fondé uniquement sur des invariants factuels et probatoires sans article national contraignant (prêt pour usage mondial en français).
- **Superposition France (`FR`, opt-in)** : statut `draft_legal_review` — affiche `#draftLegalBanner` dès activation et oriente vers le Guide Avocat Spécialiste (Droit social / Droit public TA 2 mois / L911-4 C. éduc.) ainsi que DREETS, Défenseur des droits, `3018`/`119`/`17`. Ne pas basculer `lang.toml` sur `human` sans validation écrite d'un avocat inscrit au CNB.

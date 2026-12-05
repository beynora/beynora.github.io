# Legal Review Sign-Off Checklist — English (US / `en-us`)

- **Target Pack:** `languages/en-us/lang.toml`
- **Current Status:** `draft_legal_review` (requires attorney sign-off below before setting `status = "human"`)
- **Paper Geometry & Script:** `letter` (`215.9mm x 279.4mm`), `ltr`, `en_US`, `USD`

## 1. Jurisdiction & Statutory Scope
- [ ] Verify citations in `languages/en-us/profiles/corporate_labor.json` (`Title VII`, `EEOC`, `SOX §301/§806`, `IRC §104(a)(2)`) reflect current federal statutory rules without unauthorized legal advice.
- [ ] Verify citations in `languages/en-us/profiles/k12_school_bullying.json` (`Title VI`, `Title IX`, `FERPA`, state duty of care) match mandatory reporting boundaries.
- [ ] Confirm `0` foreign jurisdiction terminology leaks (no MX statutes).

## 2. Prescription & Deadline Window
- [ ] Audit `prescription_warn_days = 150` in `languages/en-us/lang.toml` against EEOC 180-day base charge window (`300`-day FEPA extension varies by state).
- [ ] Validate `strings.json["rx"]` warning clearly advises timely counsel/EEOC verification rather than guaranteeing tolling.

## 3. Statutory & Tax Disclaimers
- [ ] Confirm `tax_guidance_text` and `taxDisclaimer` accurately emphasize IRC §104(a)(2) physical-injury/sickness taxability limits (no automatic exemption claim).
- [ ] Confirm `#draftLegalBanner` remains active until formal written sign-off is archived below.

## 4. Procedural Terminology & Privacy (`C = 0 bits`)
- [ ] Review all labels in `languages/en-us/strings.json` (`sheetTitleLaboral`, `sheetTitleEscolar`, `signingClause`, `receipt`, `error` notices) for neutral, admissible phrasing.
- [ ] Confirm zero cloud submission, telemetry collection, or PII storage exists.

## 5. Sign-Off Protocol
To promote `languages/en-us/lang.toml` from `status = "draft_legal_review"` to `status = "human"`:
- Reviewer Name & Bar License State/Number: `____________________`
- Review Date (UTC ISO-8601): `____________________`
- Scope Approved: `[ ] Corporate Labor  [ ] K-12 School Safety`


## Dual Governance (v3.0.0)
- **Universal Mode (`UNIVERSAL`, global default)**: `universal_ready` — relies strictly on neutral factual/evidentiary invariants across Common Law and Civil Law without statutory lock-in.
- **US Country Overlay (`US`, explicit opt-in)**: `draft_legal_review` — surfaces `#draftLegalBanner` when selected and renders the Specialist-Attorney Selector Guide (Plaintiff Employment / Federal EEO-OSC / Title IX-504) plus free public routes (EEOC, NLRB, U.S. OSC, OCR, `988`, Childhelp). Do not promote `lang.toml` to `human` without written bar counsel sign-off.

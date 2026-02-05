# DPIA (Draft, Sandbox) — Arc Unified Core + Learning App

**Status:** Draft (sandbox/MVP – syntetisk data, ingen egress)  
**Datum:** 2025-11-6 • **Ägare:** Produkt/Privacy (Team) • **Version:** 0.1

> **Not:** Detta dokument avser **lokal sandbox** utan verklig personuppgiftsbehandling. Full DPIA enligt art. 35 GDPR upprättas **innan** produktion med riktiga användare/data. Denna draft följer strukturen i IMY:s mall.

---

## 1. Systematisk beskrivning av behandling och syfte
**Komponenter:** Arc Unified Core (Express/TS API), Learning App (UI), Postgres (app.*), RabbitMQ (events), lokal filyta `./artifacts`, observability-stack (Loki/Grafana).

**Behandling i sandbox:**  
- Läsning av demo-CSV, skapande av syntetiska poster (kommun, skola, lärare, elev, kurs, uppgift).  
- Uppladdning av **dummyfiler** till lokal `./artifacts`.  
- Loggning av anrop (korrelations-ID), händelser (`app.submission_events`) och aggregerad användning (`app.usage_daily`).  
- **Ingen** extern överföring (egress blockeras i kod).

**Syfte:**  
- Demonstration, utveckling och test av app-flöden, roller och spårbarhet inför framtida produktion.

**Kategorier av uppgifter (sandbox):**  
- Referensdata (syntetisk): kommun, skola, lärare, elev, kurs.  
- Uppgifts-/inlämningsmetadata (syntetisk).  
- Användningsmätningar (aggregerade, syntetiska).  
- Artifacts: syntetiska filer i lokal katalog.

---

## 2. Behov och proportionalitet
- **Behov:** Verifiera arkitektur, roller, loggning och kontroller innan produktion.  
- **Proportionalitet:** Endast syntetiska uppgifter, lokalt, minimal omfattning, ingen egress.  
- **Dataminimering:** Endast nödvändiga fält för flöden; inga personnummer/känsliga uppgifter.  
- **Åtkomst:** Begränsad till utvecklare lokalt; admin-vägar bakom dev-JWT; API-nyckel för publika testendpoints.

---

## 3. Laglig grund (sandbox)
- **Ej tillämplig** (ingen verklig personuppgiftsbehandling; syntetisk data).  
- **Produktion (att komplettera):** Ändamål och laglig grund per kategori (t.ex. allmänt intresse/kontrakt/rättslig förpliktelse), se avsnitt 11.

---

## 4. Intressenter och roller
- **Personuppgiftsansvarig (sandbox):** Internt demo-/utvecklingsteam.  
- **Personuppgiftsbiträden:** Inga (allt lokalt i samma team).  
- **Registrerade:** Inga (syntetiska poster).  
- **DPO/dataskyddsansvarig:** (Att komplettera inför produktion)

---

## 5. Flöden, lagring och egress
- **Ingress:** UI → Core via HTTP (API-nyckel), dev-JWT för admin.  
- **Bearbetning:** Core (Express/TS), events till RabbitMQ.  
- **Lagring:** Postgres (`app.*`), lokal `./artifacts`.  
- **Egress:** **Blockerad** via kod (fetch-guard) + negativ testrutt `/__sandbox/prove-egress-block`.  
- **Observability:** korrelations-ID, `app.submission_events`, `app.usage_daily`.  
Se även `/docs/privacy/DATA_FLOWS.md` och diagram.

---

## 6. Riskbedömning (översikt)
| Risk | Beskrivning | Sannolikhet | Konsekvens | Risknivå | Kontroller |
|---|---|---|---|---|---|
| R1 | Oavsiktlig egress | Låg | Medel | Låg | Kod-guard + test-endpoint, lokal nätpolicy |
| R2 | Överdriven loggning | Medel | Låg | Låg | Kompakt JSON, inga request-bodies, korrelations-ID |
| R3 | Retention glider | Låg | Låg | Låg | Dokumenterad retention för sandbox, purge-rutin |
| R4 | Svag auth i demo | Låg | Medel | Låg | API-nyckel + dev-JWT, CORS lokala origins |
| R5 | Verklig data av misstag | Låg | Medel/Hög | Låg/Medel | Policy: endast syntetisk data; kod-guardrails |

> **Metod:** Kvalitativ bedömning utifrån IMY:s mall (art. 35.7 c).

---

## 7. Åtgärdsplan (riskhantering)
- **Egress:** Bibehåll fetch-guard + CI-test för “no outbound”.  
- **Loggning:** Granska fältlista före prod; maskera ev. riskfält.  
- **Retention:** Definiera tydliga tider och raderingsrutiner före prod.  
- **Auth:** Byt dev-JWT/API-nyckel till SSO/MFA och rollmodell i prod.  
- **Data policy:** Lägg in validering som avvisar verkliga personuppgifter i sandbox.

---

## 8. Samråd och intressentinput
- **DPO-samråd:** Ej tillämpligt i sandbox (kompletteras inför prod).  
- **Registrerade:** Ej tillämpligt (syntetisk data).  
- **Övriga:** Säkerhet/arkitektur team – genomgång i samband med prod-förberedelser.

---

## 9. Efterlevnad och uppförandekoder
- Inga uppförandekoder tillämpade i sandbox.  
- För produktion: utvärdera relevanta branchpraxis/ISO27001/SS-standards.

---

## 10. Uppföljning/översyn
- **Sandbox:** Översyn vid större ändring av flöden/lagring/loggning.  
- **Produktion:** Minst årligen eller vid väsentlig ändring; incidenter triggar extra översyn.

---

## 11. Produktions-addendum (att komplettera före go-live)
- **Laglig grund & ändamål per kategori** (art. 6)  
- **Särskilda kategorier/straffrättsliga** (art. 9–10, om aktuellt)  
- **Registerförteckning (ROPA)**  
- **Roller/biträdesavtal & underbiträden**  
- **Registrerades rättigheter – process & SLA**  
- **Detaljerad retention & radering/arkiv**  
- **Säkerhet:** SSO/MFA, kryptering, nätverk, SIEM, incidentprocess  
- **Överföringar/tredje land**, plats/regioner  
- **Riskmatris (kvantitativ) & beslut**

---

## Bilagor
- **B1:** Data Classification – `/docs/privacy/DATA_CLASSIFICATION.md`  
- **B2:** Data Flows – `/docs/privacy/DATA_FLOWS.md` (inkl. diagram)  
- **B3:** Observability – arkitektur/queries (lokalt)

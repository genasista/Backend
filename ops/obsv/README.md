# Genasista Backend – Observability Setup

## Detta dokument beskriver hur du startar och använder den **lokala observability-stack** som används i projektet.  
## Stacken inkluderar **Grafana**, **Promtail** och **Loki** för logginsamling, visualisering och alerting.  
## Här finns också instruktioner för att **exportera och spara dashboards och alerts i Git-repot** så att alla i teamet kan använda samma setup.

---

## Innehåll

- [Struktur](#-struktur)
- [Förutsättningar](#-förutsättningar)
- [Starta observability-stack](#-starta-observability-stack)
- [Exportera och dela dashboards & alerts](#-exportera-och-dela-dashboards--alerts)
- [Importera dashboards och alerts](#-importera-dashboards-och-alerts)
- [Simulera loggar för test](#-simulera-loggar-för-test)
- [Verifiera att allt fungerar](#-verifiera-att-allt-fungerar)
- [Vanliga problem](#-vanliga-problem)
- [Info för kollegor](#-info-för-kollegor)
- [Hålla observability-stack stabil](#-hålla-observability-stack-stabil)
- [Licens / Info](#-licens--info)

---

## Struktur


```bash
ops/
  obsv/
    docker-compose.obsv.yml         # Startar Grafana + Loki + Promtail
    promtail-config.yml             # Konfig för att läsa backend-loggar
    grafana-dashboard-genassista-backend.json  # Exporterad dashboard
    grafana-alerts-backend.yaml     # Exporterade alert-regler
```
## Backend-loggar antas skrivas till:

- backend-1/logs/app.log

## Förutsättningar

### Du behöver ha:

- Docker installerat

- Projektet klonat lokalt

- Backend kan köras med npm run dev på port 3001

## Starta observability-stack

### Kör följande kommando i projektroten:

```bash
docker compose -f ops/obsv/docker-compose.obsv.yml -p obsv up -d
```

### Detta startar:

- Grafana på http://localhost:3002

- Loki på http://localhost:3100

- Promtail som läser loggar från backend-1/logs/app.log

### Standardinloggning till Grafana:

- Username: admin
- password ges intärnt

## Importera dashboards och alerts

### Importera dashboard

- Gå till Grafana → Dashboards → New → Import

- Klicka på Upload JSON file

- Välj filen:

ops/obsv/grafana-dashboard-genassista-backend.json

- Klicka Import
→ Dashboarden “Genasista Backend – Observability” visas.

## Importera alert rules

- Gå till Alerting → Alert rules

- Klicka på Import

- Välj filen:

ops/obsv/grafana-alerts-backend.yaml

- ops/obsv/grafana-alerts-backend.yaml

# Licens / Info

## Detta är en lokal utvecklings-stack för Genasista Backend, skapad som en del av SCRUM-15.
## För produktionsövervakning rekommenderas molninstanser via Grafana Cloud eller Azure DevOps.




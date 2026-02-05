# Data Flows (Sandbox) — Arc + Learning App

## Diagram (Mermaid)
> Renderas direkt på GitHub. Lägg även PNG under `docs/privacy/diagrams/` om ni vill.

```mermaid
flowchart LR
  UI[Client UI] -->|HTTP (API key / dev JWT)| CORE[Arc Unified Core (Express/TS)]
  CORE --> PG[(Postgres app.*)]
  CORE --> FS[(Local FS ./artifacts)]
  CORE --> MQ[(RabbitMQ events)]

  subgraph Observability
    CORE --> LOGS[Correlation logs]
    CORE --> USAGE[usage_daily]
    CORE --> SUBM[submission_events]
  end

  EG[Egress guard]:::guard
  CORE -. outbound blocked .-> EG

  classDef guard fill:#fee,stroke:#f66,stroke-width:1.5px;

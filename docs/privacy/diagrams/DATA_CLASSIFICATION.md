# Data Classification (Sandbox Draft)

> Gäller **endast sandbox/MVP** med syntetiska data. Produktion kräver komplettering med laglig grund, retention-tider, mottagare, plats och säkerhet per kategori.

| Category                 | Examples                                         | Storage              | Retention (sandbox) | Logs/Trace                              | Access (role)        |
|--------------------------|--------------------------------------------------|----------------------|---------------------|------------------------------------------|----------------------|
| Reference data (demo)    | municipality, school, teacher, student, course   | Postgres `app.*`     | För demo            | request logs (corrId)                    | developer (local)    |
| Assignment metadata      | assignment id/title/due                          | Postgres `app.*`     | För demo            | request logs (corrId)                    | developer (local)    |
| Submission metadata      | submission_id, mime, size, extraction status     | Postgres `app.*`     | För demo            | `app.submission_events`, corrId          | developer (local)    |
| Submission artifact (fs) | `./artifacts/original.ext`                       | Local FS `./artifacts` | För demo          | (path only in DB)                        | developer (local)    |
| Usage metrics            | `app.usage_daily` (day, school_id, count)        | Postgres `app.*`     | För demo            | request logs (corrId), `app.usage_daily` | developer (local)    |

**Länkar / spårbarhet**
- Audit/usage: `app.submission_events`, `app.usage_daily`
- Observability (lokalt): korrelations-ID i alla requests

---

## Production Addendum (template)
Kompletteras inför go-live:
- **Purpose & Lawful basis per kategori**
- **Retention (exakta tider) & raderingsrutiner**
- **Mottagare/överföringar (inkl. tredje land)**
- **Åtkomstmodeller (teacher/admin/support) & SSO/MFA**
- **Kryptering at rest/in transit, nyckelhantering**
- **Backups/DR – retention & åtkomst**

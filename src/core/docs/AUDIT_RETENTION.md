# Audit Log Retention (Draft)

Environment: Local dev (no egress)

- Purpose: GDPR accountability (who/what/when/why/correlationId) for admin actions & selected data reads.
- Scope: app.audit_log metadata only; no personal content stored.
- Retention (dev): 30 days rolling, or manual purge:
  DELETE FROM app.audit_log WHERE created_at < NOW() - INTERVAL '30 days';
- Pseudonymous IDs: actor_sub from dev JWT (demo-only).
- Access: Admin-only via /audit (and viewer in Control Center).

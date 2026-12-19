# NextGen Testing Academy (NGTA) LMS - Database Migration Safety

**Document Version:** 1.0  
**Phase:** Phase 24 — Database Backup, Restore, Disaster Recovery & Migration Safety  
**Date:** August 31, 2026  

---

## 1. Migration Command Policies

- **Production Command:** `prisma migrate deploy` (Applies validated, versioned SQL migration files).
- **Prohibited in Production:**
  - `prisma migrate reset` (Strictly blocked by pre-flight guards).
  - `prisma db push` (Prohibited in production pipelines to prevent schema drift).

---

## 2. Expand-and-Contract Migration Pattern

To ensure zero-downtime database upgrades without breaking active client transactions:

```
Phase 1: Expand
  ├── Add new nullable column or table in schema
  └── Deploy application code supporting both old and new schema

Phase 2: Dual-Write & Backfill
  ├── Write to new column while falling back to old column for reads
  └── Execute background data backfill

Phase 3: Contract
  ├── Update application queries to read exclusively from new column
  └── Remove legacy column in subsequent migration
```

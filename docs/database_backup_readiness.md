# NextGen Testing Academy (NGTA) LMS - Database Backup Readiness

**Document Version:** 1.0  
**Phase:** Phase 24 — Database Backup, Restore, Disaster Recovery & Migration Safety  
**Date:** August 31, 2026  

---

## 1. Backup Strategy & Cadence

| Tier | Frequency | Retention Period | Storage Location | Encryption |
| :--- | :--- | :--- | :--- | :--- |
| **Point-in-Time (WAL)** | Continuous | 7 days | Dedicated Cloud Blob Storage | AES-256 / KMS Managed |
| **Daily Full Snapshot** | Daily at 02:00 UTC | 14 days | Multi-Region Bucket | AES-256 / KMS Managed |
| **Weekly Archive** | Sunday at 03:00 UTC | 8 weeks | Cold Archive Storage | AES-256 / KMS Managed |
| **Monthly Compliance** | 1st of month | 12 months | Immutable WORM Storage | AES-256 / KMS Managed |

---

## 2. RPO & RTO Operational Targets

- **Recovery Point Objective (RPO):** $\le 1$ hour (Target with WAL archiving: $< 5$ minutes).
- **Recovery Time Objective (RTO):** $\le 4$ hours for complete database recreation and integrity validation.

---

## 3. Data Protection & Access Separation

- Application database runtime uses restricted credentials without backup deletion or snapshot drop privileges.
- Backup storage bucket credentials and KMS keys are managed strictly by infrastructure SREs.

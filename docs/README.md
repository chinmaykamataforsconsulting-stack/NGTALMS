# NextGen Testing Academy (NGTA) LMS - Documentation Index

Welcome to the architectural and engineering documentation repository for **NGTA LMS**. This documentation suite defines the complete product specifications, architecture, UX/UI design system, data model, security frameworks, and implementation roadmap.

## 📚 Document Registry

| # | Document | File | Description |
|---|---|---|---|
| **01** | **Product Architecture** | [`01_product_architecture.md`](./01_product_architecture.md) | Ecosystem architecture, core subsystems, high-level diagrams, and foundational design principles. |
| **02** | **Information Architecture** | [`02_information_architecture.md`](./02_information_architecture.md) | Taxonomy, ontology, content hierarchy, domain relationships, and global sitemap. |
| **03** | **Navigation Architecture** | [`03_navigation_architecture.md`](./03_navigation_architecture.md) | Multi-persona navigation systems (Learner, Instructor, Admin, Staff, Guest) and responsive mobile strategy. |
| **04** | **Role & Access Control (RBAC)** | [`04_role_access_matrix.md`](./04_role_access_matrix.md) | Granular role-permission matrices, tier-based entitlement gates, and least-privilege policies. |
| **05** | **Design System Specification** | [`05_design_system_specification.md`](./05_design_system_specification.md) | Complete "NextGen Horizon" design system: tokens, typography, colors, layout grids, components, and motion rules. |
| **06** | **Page Inventory** | [`06_page_inventory.md`](./06_page_inventory.md) | Exhaustive inventory of every route, page, sub-view, URL params, and state across all personas. |
| **07** | **Component Inventory** | [`07_component_inventory.md`](./07_component_inventory.md) | Atomic UI, compound widgets, domain-specific components, props interfaces, and accessibility specs. |
| **08** | **Database & Domain Model** | [`08_database_domain_model.md`](./08_database_domain_model.md) | Fully normalized PostgreSQL relational schema, entities, indexes, constraints, and ER diagrams. |
| **09** | **API & Domain Service Proposal** | [`09_api_domain_service_proposal.md`](./09_api_domain_service_proposal.md) | RESTful API specifications, service layer boundaries, request/response contracts, and error structures. |
| **10** | **Security Model & Governance** | [`10_security_model.md`](./10_security_model.md) | Authentication, session management, CSRF/XSS mitigations, upload protection, rate limiting, and audit logging. |
| **11** | **Testing Strategy** | [`11_testing_strategy.md`](./11_testing_strategy.md) | Testing pyramid, Unit/Integration/E2E test suites, Primary & Secondary BRD acceptance scenarios. |
| **12** | **Implementation Roadmap & Technical DAG** | [`12_implementation_roadmap.md`](./12_implementation_roadmap.md) | Phased implementation sequence, dependency DAG, milestones, and deliverable tracking. |
| **13** | **Risk Register** | [`13_risk_register.md`](./13_risk_register.md) | Risk analysis, probability/impact scoring, early warning signals, and actionable mitigation plans. |
| **14** | **Capability-Required Items** | [`14_capability_required_items.md`](./14_capability_required_items.md) | Catalog of external dependencies (WhatsApp API, Payment Gateways, Video CDN, Live Video RTC) and out-of-scope boundaries. |
| **15** | **Governance-Required Decisions** | [`15_governance_required_decisions.md`](./15_governance_required_decisions.md) | Business decisions, commercial parameters, policy configurations, and stakeholder sign-off items. |

---

> [!NOTE]
> All specifications are strictly grounded in the **NGTA LMS Business Requirements Document (BRD v1.0)** as the source of truth, avoiding CRUD-screen anti-patterns and establishing a commercial-grade, world-class learning platform.

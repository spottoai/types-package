# Shared contract specifications

Core features define product behavior. These specifications describe the shared
contracts consumed by API, UI and provider runtimes; package contracts alone do
not establish workflow implementation or deployment.

| Capability                          | Contract specification                                                                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Currency conversion                 | [Display-conversion metadata, discovery and validators](billing/currency-conversion/currency-conversion-types-package.md)                                             |
| Commitments                         | [Nonadditive unused value and current assessment authority](../specs/billing/commitments/commitments-types-package.md)                                                |
| Features and permissions            | [Promotion templates, access metadata and mixed audit contracts](access/features-and-permissions/features-and-permissions-types-package.md)                           |
| Company context                     | [Sources, retrieval, coverage and chat metadata](ai-chat/company-context/company-context-types-package.md)                                                            |
| Company memory                      | [Shared entries, organization, review, promotion and meeting extraction](ai-chat/company-memory/company-memory-types-package.md)                                      |
| Context harvesting                  | [Designed background runs, restricted drafts and reviewed change batches](ai-chat/context-harvesting/context-harvesting-types-package.md)                             |
| Environment memory                  | [Core generations, optional licensing documents and evidence identities](../specs/ai-chat/environment-memory/environment-memory-types-package.md)                     |
| Company Notes                       | [Immutable note revisions and concurrency](companies/company-notes/company-notes-types-package.md)                                                                    |
| Background report generation        | [Jobs, scheduled Report Packs and filename contracts](reporting/background-report-generation/background-report-generation-types-package.md)                           |
| License inventory                   | [Microsoft 365 evidence, storage, lifecycle and related Azure spend](licensing/license-inventory/license-inventory-types-package.md)                                  |
| License optimization                | [Private candidates, subscription terms and anonymous priced recommendations](licensing/license-optimization/license-optimization-types-package.md)                   |
| Hybrid benefit                      | [Windows usage and licence-charge calculation evidence](licensing/hybrid-benefit/hybrid-benefit-types-package.md), [decisions](licensing/hybrid-benefit/DECISIONS.md) |
| Microsoft 365 activity history      | [Daily sign-in, report, person and quantity observations](licensing/license-inventory/license-inventory-types-package.md#activity-history)                            |
| Microsoft 365 application directory | [Anonymous application names, observed coverage and distinct account windows](licensing/license-inventory/license-inventory-types-package.md#application-directory)   |
| Patch management evidence           | [Nullable counters, count provenance and reader-first compatibility](security/patch-management-evidence/patch-management-evidence-types-package.md)                   |
| Availability SLA                    | [SLA assessments, graph availability fields and availability models](protection/availability-sla/availability-sla-types-package.md)                                   |
| Backup posture                      | [Distinct per-kind backup job history](protection/backup-posture/backup-posture-types-package.md)                                                                     |

- [Reporting access](reporting/reporting-access/reporting-access-types-package.md)
- [Monitoring and alerting report](reporting/monitoring-and-alerting-report/monitoring-and-alerting-report-types-package.md)

# Monitoring and alerting report contracts

Type: repo
Status: living
Owner: Product and Platform
Last updated: 2026-12-01
Core feature: [Monitoring and alerting report](../../../../core/specs/reporting/products/monitoring-and-alerting-report/monitoring-and-alerting-report.md)

The package defines version-one monitoring report evidence and the matching
authorized response. It exports their dependency-free validators for engine,
API and reporting consumers. The first supported scope is an Azure
subscription.

## Evidence and response

- `MonitoringReportEvidenceV1` binds a company's subscription report to an
  immutable artifact generation and requested UTC window. Supply the
  independently verified binding to `isMonitoringReportEvidenceV1` on
  storage reads. The guard verifies shape and identity against that binding.
- `MonitoringReportResponseV1` returns a bounded batch of authorized
  subscriptions over one UTC window. Each available result carries its
  generation and report data. An unavailable result carries a reason.
  Verify company and subscription authority before assembly and before
  serving referenced evidence.
- Source coverage varies independently from rule inventory, configuration,
  telemetry and routing. An inventory-only record can have a measured count
  with definition detail absent. Rule matches, verified gaps, unverified
  conditions, configured paths and verified delivery have distinct fields.
  The response can carry authorized channel types, an owner, support hours,
  a detection objective and an opaque runbook reference. Evidence references
  stay scoped to the subscription result.
- A complete history observation covers the requested window. Fire counts
  reconcile by UTC date and severity. Report ungrouped fires explicitly when
  a rule or target is unresolved. Partial and stale observations carry their
  bounds and the reason for the limitation. The historical disabled state
  and other unobserved states carry only their status. Unknown active-condition,
  response and suppression counts are optional.
- Monetary values distinguish historically billed spend from standalone
  scenario estimates. Available figures carry basis, provenance, currency,
  period and minor-unit scale. Scenarios carry a range and precise meter
  rates, quantities and observation time. Unavailable amounts carry a reason.

## Publication and compatibility

The contracts live in `src/reporting/monitoring/` and are exported from the
package root. Existing Azure Monitor collection, Portal generation,
scheduling and Report Pack contracts have independent schemas. A completed
generation without report evidence can be represented as
`state: 'unavailable', reason: 'not-collected'` in the report response.
Use a reader-first rollout or a new schema version when changing the strict
version-one shape.

The package checks allowed keys, bounded rows, identities, time windows,
count consistency and declared evidence sources. The engine owns source
collection and claim evaluation. The API owns authorization, generation
selection, size limits before decoding and safe projection of display text.
Raw Azure payloads, receiver identifiers, query text and credential-bearing
URLs have no fields in these contracts.

## Verification

The [configuration-only example](../../../examples/monitoring-report-evidence-v1.json)
includes inventory-only log rules, unverified delivery, historical disabled
history and a retail estimate. `npm run build` compiles the types for package
consumers. `npm run check:monitoring-report-contracts` exercises real root
exports in ESM and CommonJS, including stale history, empty observations,
generation mismatch, private fields and monetary evidence.

# Monitoring and alerting report contracts

Type: repo
Status: living
Owner: Product and Platform
Last updated: 2026-12-02
Core feature: [Monitoring and alerting report](../../../../core/specs/reporting/products/monitoring-and-alerting-report/monitoring-and-alerting-report.md)

The package defines version-one monitoring report evidence and the matching
authorized response. It exports their dependency-free validators for engine,
API and reporting consumers. The first supported scope is an Azure
subscription.

## Evidence and response

- `MonitoringReportEvidence` binds a company's subscription report to an
  immutable artifact generation and requested UTC window. Supply the
  independently verified binding to `isMonitoringReportEvidence` on
  storage reads. The guard verifies shape and identity against that binding.
- `MonitoringReportResponse` returns a bounded batch of authorized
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

## Conditions, map, rule inventory and open alerts

These optional version-one sections support the
[monitoring map](../../../../core/specs/reporting/products/monitoring-and-alerting-report/monitoring-and-alerting-report.md#monitoring-map-and-current-state)
and are designed in the
[Azure solution](../../../../core/specs/reporting/products/monitoring-and-alerting-report/monitoring-and-alerting-report-azure.md#monitoring-map-rule-inventory-and-open-alerts).

- `conditions`: one row per assessed baseline condition. Each row carries
  the condition ID, title, rule family, the resource types or subscription
  it applies to, what it detects, why it matters, default criticality and
  severity, an optional recommended signal and its catalogue reference
  within the report's baseline version. The recommended signal uses the
  same display-safe summary as collected rules. Metric criteria can carry
  Azure's greater-or-less dynamic comparison. Activity Log signals can
  carry a Service Health incident type filter alongside the category.
  When the list is complete,
  every finding, matched condition and setting comparison resolves to a row.
  The catalogue reference is an ID, not a URL.
- `rules`: bounded rows with stable ID, display name, family, enabled
  state, severity, a structured signal summary, resolved target references
  or a scope description, action group references, matched condition IDs
  and fired and open counts. A structured setting comparison replaces
  sentence parsing for variance. Metric summaries carry bounded criteria
  and their dimension filters. Publish only display-safe filter values and
  count withheld values as omitted. Query text and receiver fields stay in
  their protected sources.
- `openAlerts`: bounded rows with instance and rule references, target,
  severity, and start and last-change times. A row needs a firing condition
  or a new or acknowledged response. Condition, response and
  statefulness are independent. Resolved conditions can still await
  acknowledgement, and a closed response can still have a firing condition.
  Unknown statefulness leaves ongoing status unverified. The scan list shares
  its alert observation with activity, including the window, timestamp and
  generation ID.
- `topology`: bounded nodes and edges. Node kinds cover the subscription,
  resources, groups of one resource type with the same evidence-qualified
  path, telemetry components,
  workspaces, data collection rules, other diagnostic destinations, rules
  and action groups. Edge kinds are `sends-telemetry`, `sends-logs`,
  `collected-by`, `stores-in`, `watches`, `queries` and `notifies`. Each edge
  carries `configured`, `observed` or `inferred` evidence and a source
  reference. One path can have both configured and observed evidence.
  Edges reference node IDs within the same result. Group members reuse
  their individual target IDs and carry retained and omitted counts. The
  Portal can expand those retained members using the shared path. A
  platform signal with no rule is distinct from missing telemetry. Machine
  and machine-group nodes can carry `monitoringAgent`: the Azure Monitor
  agent, the retired Log Analytics agent, both, or none. It requires observed
  `data-collection-associations` evidence; absence means the extensions were
  not read.
- `externalTopologyScopes` binds resolved external nodes to their owning
  subscriptions in stored evidence. The API checks access under the same
  company before exposing external details or conclusions derived from
  them. An unauthorized action group stays an opaque reference. The
  public response excludes the storage bindings.
- The live open-alerts response carries the requested window and the same
  `openAlerts` evidence. A live result can be complete or partial. A scan
  fallback requires a reason and retains its observation window. A scan that
  was complete for its own window is stale if it cannot cover the live
  request. An unavailable result carries the fallback reason and an
  unobserved state. Partial results count only the instances observed, so an
  empty partial result leaves the total for the window unknown.

Two configuration sources qualify the map: `diagnostic-settings` and
`data-collection-associations`. An edge requires an observed source that can
substantiate its kind. For example, diagnostic settings substantiate a
configured export, data collection rule records substantiate machine
collection and workspace destinations, telemetry can substantiate observed
flow, and a rule definition substantiates a notification link. Resolved action-group details
require an observed action-group source. Rule definitions require
observed evidence from their rule family and inventory-only rows require
observed inventory. A configured match that resolves to a rule row requires
an enabled definition. When the rule list is complete, configured matches,
rule nodes and joined alert instances resolve to rule rows.

Roll out reader-first because version one rejects unknown keys: publish
validators that accept the optional sections, adopt them in the API and
Portal, then let the engine write them.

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

The [configuration-only example](../../../examples/monitoring-report-evidence.json)
includes inventory-only log rules, unverified delivery, historical disabled
history and a retail estimate. `npm run build` compiles the types for package
consumers. `npm run check:monitoring-report-contracts` exercises real root
exports in ESM and CommonJS, including stale history, empty observations,
generation mismatch, private fields and monetary evidence. It also covers the map,
condition, map, rule inventory and open-alert sections: condition references, inventory-only limits, query-text
rejection, edge direction and evidence, denied sources, unresolved rule
references and the live response fallback.

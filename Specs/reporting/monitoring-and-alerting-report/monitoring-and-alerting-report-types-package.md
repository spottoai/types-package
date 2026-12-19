# Monitoring and alerting report contracts

Type: repo
Status: living
Owner: Product and Platform
Last updated: 2026-12-19
Core feature: [Monitoring and alerting report](../../../../core/specs/reporting/products/monitoring-and-alerting-report/monitoring-and-alerting-report.md)

The package defines version-one monitoring report evidence and the matching
authorized response. It exports their dependency-free validators for engine,
API and reporting consumers. The summary accepts Azure subscriptions and
AWS accounts.

## Evidence and response

- `MonitoringReportEvidence` binds a company's provider scope report to an
  immutable artifact generation and requested UTC window. Supply the
  independently verified binding to `isMonitoringReportEvidence` on
  storage reads. The guard verifies shape and identity against that binding.
- `MonitoringReportResponse` returns a bounded batch of authorized
  subscriptions and accounts over one UTC window. Each available result carries its
  generation and report data. An unavailable result carries a reason.
  Verify company and scope authority before assembly and before
  serving referenced evidence.
- Source coverage varies independently from rule inventory, configuration,
  telemetry and routing. An inventory-only record can have a measured count
  with definition detail absent. Rule matches, verified gaps, unverified
  conditions, configured paths and verified delivery have distinct fields.
  The response can carry authorized channel types, an owner, support hours,
  a detection objective and an opaque runbook reference. Evidence references
  stay scoped to the report result.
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

## AWS summary evidence

- `scope.providerName` selects the provider rules in schema version 1. An
  AWS account ID is an exact 12-digit string, including leading zeros.
  Stored AWS reports require `awsBinding` with the connection
  `cloudAccountId` and `incarnationId`. Pass the trusted
  `MonitoringReportStoredEvidenceBinding` to verify both fields on a read.
  The authorized response excludes this binding.
- CloudWatch metric rules reuse the common metric criteria. Composite
  alarms have their own inventory family and can link to child alarm nodes
  through `depends-on` edges. `cloudWatch.currentState` records scan-time
  state and timestamps independently of firing counts. A transition can
  predate the requested history. `cloudWatch.actionsEnabled` qualifies
  actions independently of rule evaluation, and `notificationTargetIds`
  names opaque SNS topic IDs. AWS rule activity carries observed firing
  counts and omits Azure open or acknowledgement counts.
- An SNS topic can expose only aggregate confirmed subscription channels
  and counts. The producer qualifies topic and subscriber ownership. An
  opaque referenced topic uses the label `SNS topic` and carries no
  subscriber data. A configured route needs a qualified observed SNS source
  and matching channels. Delivery remains independent evidence.
- The AWS posture policy retains the shared 30-day window and firing
  threshold. Partial or stale evidence qualifies the observed counts,
  including counts limited by unread pages. Azure live-alert and filterable
  detail validators keep their Azure scope until those consumers adopt AWS.
- Consumer adoption maps account and SNS topic nodes into the Portal's
  existing layout columns. The AWS manifest can use `monitoring-report`
  as its artifact type and still store the shared report envelope.

The [AWS example](../../../examples/monitoring-report-aws-evidence.json)
is checked with the existing Azure fixtures in the CommonJS and ESM builds
by `npm run check:monitoring-report-contracts`.

## Filterable monitoring detail

The optional companion uses its own version 1 index and pages. The existing
summary and response wire shapes also support generations without the companion.
`MonitoringReportDetailIndex` and `MonitoringReportDetailPage` bind the company,
subscription, immutable run and exact requested UTC window to the summary.
The reader validates the index against the authorized summary, then validates
each requested page against the index from the same completed run. Storage paths,
manifest membership, access checks, bounded decoding and public API
projection belong to the producer and readers. An index or page is limited to
1 MiB decoded JSON. Each section can declare up to 128 pages of up to 500 rows.
Array position in the index is the zero-based page number. Only nonempty pages
are declared.

- Findings contain one compact row per assessed condition and target with the
  criticality, environment, rule outcome, routing state and delivery evidence
  needed to recompute filtered coverage. The exact omitted count and the sum of
  published page row counts reconcile to the full assessed finding count.
  Condition and target IDs match the summary and inventory.
- Activity pages partition the observed firings by rule, reported target,
  affected resource when verified, UTC day, severity and caller. Each firing
  contributes to one bucket. Environment comes from the evidenced workload in
  that scan. Workspace classification alone leaves the firing environment unknown.
  Each bucket records its first and last firing and the known-duration and
  short-lived counts. The index states the duration threshold in seconds. Use
  the known-duration count as the denominator for short-lived firings.
- Reported targets preserve the target Azure included, such as the workspace.
  A firing target may carry a display-safe `target.label` of up to 200 characters,
  using the same plain-text rules as summary labels. The publisher may derive a
  role assignment label from its authorized parent scope when the alert supplies
  that scope. Keep raw provider paths and caller identities out of labels.
  Grouping and filters use the target kind and opaque ID. Older pages may omit
  labels. Adopt the updated API and Portal validators before emitting labels.
  An affected resource uses the same opaque target ID as report inventory.
  The source evidence must substantiate this attribution. The caller field
  distinguishes user, service principal, managed identity, unclassified when the
  event is available but its identity type cannot be established, unknown when
  the caller evidence is unavailable and not applicable for other signals.
  Callers can carry a kind alone. Readers also accept legacy keyed pseudonyms.
  Original events and caller details stay in protected activity sources. An
  identity kind alone provides no deployment evidence.
- Observed activity distinguishes source coverage, firings with no resolved rule
  or reported target, and exact firings omitted by the publication budget.
  Declared page firing counts plus these two exclusions reconcile to the observed
  summary total. Unobserved activity carries its state only. The producer writes
  each bucket and finding key at most once across the section. Readers treat a
  partially loaded section or production omissions as incomplete for filtered
  denominators. Findings still carry unverified assessment outcomes when source
  evidence is incomplete.

The shared guards validate wire shapes, scan bindings, page receipts, count
reconciliation and within-page uniqueness. The package exports the contracts
and guards. Engine emission and API and Portal adoption require consumer changes.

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
  count withheld values as omitted. Log criteria can carry the aggregation,
  measure column, comparison, threshold, failing periods and dimension names
  with value counts. Metric and log rule definitions can carry resolution
  behavior, and log rules can carry the configured notification mute duration.
  An enabled rule with a collected definition may include bounded `qualityFindings`.
  Each finding names the review and carries its baseline comparison reference,
  timing, query criterion count, configured route, related rule IDs or measured
  firing counts as applicable. The list contains review candidates. Query text,
  private detection fingerprints and receiver identities stay out of the report.
  An enabled Azure rule definition can also carry `effectiveRouting`, the
  scan's assessment after applicable alert processing rules. The outcome
  is `configured`, `verified-gap`, `suppressed`, or `unverified`. A verified
  gap or unverified outcome carries a reason code. A confirmed missing
  or empty action group is a gap when the scan establishes no alternate
  route. A group outside authorized scope and a readable group in another
  subscription whose effective route remains unresolved have distinct
  unverified reasons. These outcomes describe routing configuration.
  Delivery verification stays separate. When readiness totals are
  present, retained rule outcomes cannot exceed their corresponding totals.
  If an API response withholds a rule's action group, the rule's published
  assessment becomes unverified with reason `outside-authorized-scope`.
  Older reports can omit the field. Upgrade the shared validators in the
  API and Portal before the engine emits it.
  Query text, log dimension values, author notes and raw receiver values
  stay in their protected sources.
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

## Response readiness and workspace cap evidence

- Rule inventory counts enabled definitions with an explicit empty direct
  action-group list separately from definitions whose direct references could
  not be read. These are counts before the display limit. Effective routing
  also considers applicable alert processing rules.
- Alert activity counts distinct rules joined to the observed fires before
  display limits. Unmatched fires remain separate. `suppressionObservedCount`
  counts fires with an explicit suppression outcome. `knownSuppressedCount`
  is the subset Azure marked suppressed. Unobserved fires have no outcome.
- `responseReadiness` partitions the enabled definitions observed in the
  rule inventory into configured routes, verified gaps, applicable suppression
  and unverified routes. Verified delivery is an optional subset of configured
  routes and requires receipt or test evidence. Use rule source coverage to
  qualify the denominator. When redacting an external node, withhold the
  aggregate until all contributing destination evidence can be authorized.
- An unread action group can carry an enumerated reason. `not-found` means
  an authorized read found no resource. No provider error text is exposed.
- Workspace `capHistory` counts distinct UTC dates with cap events within its
  observed window. A rolling 30-day window may span 31 UTC dates. The reset
  timestamp is a separate workspace configuration observation. An optional
  `capIncrease` links the proposed quota and modeled additional billable
  ingestion per day to an available ingestion scenario in `costs`. The cost
  row supplies the period, currency, rates and assumptions.
- Cap and routing action rows can include a stable `reasonCode` alongside
  their evidence references and fallback text. Formatted wording stays a
  consumer concern. Activity Log instance severity and processing rule
  recurrences use the existing fields.

## Coverage and alert activity comparison

Optional `coverageSummary` counts all assessed findings, including omitted
rows. Optional `previousScan` identifies a prior completed generation with
comparable coverage counts or an alert count and its observation window.
Field absence represents unavailable comparison evidence. The report's
billing periods remain independent of scan comparisons.

Rule activity can include optional counts for new and acknowledged responses,
active stateful conditions, resolved alerts and known suppression. These
counts use the report's observed alert window and are independent of the
open-alert rows retained for display. Reported suppression is limited to
instances with suppression evidence.

## Workspace architecture

`workspaceArchitecture` is optional in storage and the authorized response.
Each workspace row is scoped to current local inventory. Independent route
coverage describes Application Insights attachments, diagnostic settings,
machine associations and Heartbeat. Grouped source counts include location,
declared environment and configured or observed evidence. Unresolved routes
are counted without identifying an external workspace.

Workspace rows reference retained log rules and the section's bounded review
actions by opaque ID.
The review kind identifies cross-region routing, mixed environments or
Application Insights consolidation. Sentinel evidence references the separate
workspace recommendation. Optional workspace spend is billing-backed, scoped
to its original resource window and currency, and excludes estimates. Reject
dangling references and external topology bindings for architecture entries.

The optional logging design projection carries bounded design checks, score
bounds, region groups, per-hop routes, target layout, duplicate collection,
spend, savings and planning waves. Query-backed breakdowns record access and
coverage independently of billed spend. Observed overlap stays distinct from
a confirmed copy. An estimate carries the applied materiality bands, source
rates and dependency checks. A retirement review carries a review date.

Monitoring Policy can carry optional logging design settings and approved
windows. Each window binds a scope, schedule, time zone, expected activity and
severities that still page. Policy inputs carry the window settings. The saved
contract also carries the server-recorded approval.

The [Alert Investigation](../../../../core/specs/monitoring/alert-investigation/alert-investigation.md)
contracts bind the alert instance and authorized scope to the execution grant,
timeline, pinned evidence and result. Queue requests carry only company and
run identity. A stored result records source access requirements. The projected
result carries only evidence cited by visible claims and timeline entries.
Change, diff and deployment entries carry evidence references. Attribution
distinguishes an unrecorded actor from an actor withheld pending named access
requirements. A completed result has one verdict. A projected result can
withhold the verdict with named access requirements. Company Context cites an
authorized claim by result revision.

## Receiver, telemetry and processing rule details

The optional detail blocks have their own coverage and generation. A read
that was denied or unavailable carries that state without data. A partial
or stale read preserves its reason and observation. Complete empty lists
represent checked sources that returned zero rows. Bounds and omitted
counts apply to stored and projected rows.

- Action group nodes can carry `receivers`. The report counts configured
  receivers by channel from an observed action group definition. Each
  retained row can show its type, safe display label, enablement state,
  common alert schema setting, and an email domain, webhook hostname or
  Azure resource name where appropriate. Counts include disabled receivers.
  Shared exports use channel counts by default. The API
  checks the owning scope before returning external receiver details or
  derived conclusions. Receiver configuration and tested delivery remain
  separate evidence.
- Workspace nodes can carry `workspaceSettings`. Configuration records the
  pricing tier, default retention, daily cap and Azure ingestion status at
  the read time. Table definitions carry plan and effective interactive and
  total retention. `billableIngestion` carries workspace Usage totals by
  table in decimal GB, with the actual UTC window of at most 31 days. Join
  names case-insensitively to current table definitions. A cap status
  describes the read instant. Billable GB measures volume.
- Application Insights nodes can carry `applicationInsightsSettings`.
  The component's ingestion sampling percentage and retention property are
  independent of its daily cap. A workspace-based component uses its
  workspace table settings for effective retention. `traceSeverity`
  reports AppTraces record counts and billable bytes by severity for an
  actual UTC window of at most seven days. The producer attributes rows to
  the component before aggregation. The observed severity mix describes
  ingested telemetry. App and SDK settings are outside this contract.
- Data collection rule nodes can carry `collectionSettings`. Performance
  inputs show the sampling interval and number of configured counter
  specifiers. A specifier can expand to multiple counters. Windows event
  inputs show a query count and known channels and levels. Syslog inputs
  can show facilities and levels. Streams identify the configured output.
  Collection settings and workspace usage are independent evidence, so a
  shared stream alone cannot establish which rule caused a volume of data.
- `processingRules` records the observed scope, state, known filter count,
  action and schedule of Azure alert processing rules. Azure can suppress
  notifications or add action groups. A rule can scope multiple resource
  groups and individual resources together. Schedules support one-time UTC
  windows and daily, weekly or monthly local recurrence in the provider's
  time zone. Unresolved schedule evidence is unverified. Findings can
  reference the enabled rules proved applicable to the evaluated route
  through `routing.processingRuleIds`. The engine evaluates scope, filters,
  time and overlapping rules before classifying suppression or routing.
  Service Health alerts are outside alert processing rules. The API applies
  the owning-scope check to groups added by processing rules and to routing
  conclusions derived from those groups.

Raw destinations, addresses, phone numbers, credential-bearing URLs, XPath,
queries and trace messages stay in the protected source. Optional blocks
let readers accept previous scans while Cloud Engine adopts the new fields.

## Withholding other subscriptions' map nodes

- `withholdMonitoringReportNodes(report, hiddenNodeIds)` turns the named map nodes into opaque references (an action
  group becomes `referenced` with a generic label) and drops the channels from findings whose rule notifies a hidden
  action group, keeping their route state so counts still reconcile. The API passes the nodes whose owning scope the
  caller cannot view; the report worker passes every node in `externalTopologyScopes`, because an unattended report
  cannot check the reader's access.
- The Reports catalogue id `monitoring-coverage` (`REPORT_PACK_REPORT_IDS`) requires the `monitoring_coverage` feature;
  its disabled failure code is `monitoring-coverage-disabled`.

## Resource coverage, golden signals and priority proofs

- `resourceCoverage` counts every eligible and excluded resource in the verified
  inventory as confirmed route, unconfirmed route, no alert, unknown or
  excluded. It also groups them by environment and, under the scan's policy,
  by monitoring tier and resource criticality. Bounded resource rows carry the
  exclusion reason, observed coverage reason, tier, criticality, custom-alert
  match, availability check identity and one state per golden signal
  (`latency`, `traffic`, `errors`, `saturation`): configured, missing,
  unknown with its reason, or not applicable, with an optional reviewed
  condition for a gap. Counts include rows omitted from the drill-down.
  `resourceCoverageUnavailableReason` explains a missing assessment.
  `policyRevision` and `scanPolicyRevision` bind the scan to the company policy
  it applied.
- `priorityProofs` (at most 500) are positive scan evidence that a tracked
  priority is resolved. Each proof kind names the complete sources it requires,
  such as inventory, metric rules, action groups and processing rules for a
  configured metric route, or availability tests as well for an availability
  check. `previousIds` carries unambiguous historical identities of the same
  finding.
- `MonitoringDeliveryReceiptInput` is the engineer-confirmed destination test.
  The API stores `MonitoringDeliveryReceipt` with the action group, scope,
  recording time and recorder; a client cannot supply those fields.
  `MonitoringPriorityVerification` reports verified, still found or could not
  verify, bound to the observing run. `MonitoringActionGroupsResponse` lists
  live action groups for the destination picker.

## External monitoring and unknown causes

These optional sections let the report show monitoring services outside the
cloud provider, such as Datadog, and explain each unknown resource. They are
reprojected with `resourceCoverage` when current policy is applied.

- **Evidence kinds.** `MONITORING_REPORT_EXTERNAL_SERVICES` names the
  services.
  - `MONITORING_REPORT_EXTERNAL_RESOURCE_EVIDENCE_KINDS` lists evidence that
    marks a resource, strongest first: partner integration, agent extension,
    site extension, diagnostic destination, log forwarder and monitoring tag.
    The order breaks ties.
  - `MONITORING_REPORT_EXTERNAL_PRESENCE_EVIDENCE_KINDS` lists evidence that
    shows only possible presence: integration identity, activity caller,
    platform infrastructure and alert relay. It never appears on a row or a
    map edge.
- **Rows.** A coverage row can carry:
  - `external`: per service, at most 4. The path is `declared` for a tag
    alone, `observed` only with a partner list, and `configured` otherwise.
  - `externalExclusions`: services tagged not monitored. An exclusion removes
    only that service's tag evidence.
  - `creditPath`: native, or the external service that earned a covered
    row's credit.
  - `primaryCause`: on an unknown row. It is eligibility, configuration, a
    rule or an external service.
  - `uncertaintyRuleIds`, which are the secondary causes, and
    `platformHealthRuleIds`.

  The `external-monitoring-unverified` reason appears exactly when the
  primary cause is an external service with evidence on the row.
- **Totals.** `resourceCoverage.unknownCauses` (at most 50 causes) and
  `omittedResourceCount` add up to the unknown count.
  `resourceCoverage.external` holds:
  - per-service evidence counts, failed installations, unconfirmed and
    credited totals;
  - the owner-exclusion count;
  - one collection status per evidence kind, reusing the observed and
    unobserved coverage shapes;
  - native and external credit, which add up to the covered resources.

  A service with only possible presence earns and explains nothing.
  `external` requires the scope source `external-monitoring`.
- **Map.** An `external-service` node is local to the report scope. There is
  at most one per service, and it cannot appear in `externalTopologyScopes`.
  A `sends-telemetry` edge reaches it only with source
  `external-monitoring`. That source creates no other edge.
- **Private coverage input.** `MonitoringCoverageInput`
  (`monitoring-coverage-input.json`) is the policy-neutral input that the
  API and report worker reproject. `isMonitoringCoverageInput`:
  - accepts version 1 and version 2, where version 2 requires `external`;
  - checks the generation binding, subscription-scoped lowercase IDs, rule
    and tag references and the existing limits;
  - rejects policy fields and external credit in stored rows.

  The reader still checks target hashes and the row count against the
  report.

- **Managed Prometheus.** `prometheus-rule-groups` is an optional Azure rule
  family and configuration source, listed in
  `MONITORING_REPORT_OPTIONAL_RULE_FAMILIES`. `MONITORING_REPORT_RULE_FAMILIES`
  stays the required set, because consumers use it to decide whether rule
  evidence is complete. A rule group's `prometheus` signal carries counts of
  alerting and recording rules, whether it narrows its workspace to one
  cluster, and its interval, never its expressions. Groups can watch their
  targets and query only an Azure Monitor workspace on the map.
- **Coverage evaluation.** `resourceCoverage.evaluation` records whether the
  served coverage re-applied the current policy (`current-policy`, which
  requires `policyRevision`) or is the scan-time result (`scan`), and when.
  Only a served response carries it, never stored evidence, and it cannot
  predate the generation. The Portal, exports and scheduled reports therefore
  state the same basis.
- **Reconciliation with visible rows.** Visible rows give lower bounds for
  cause, credit, exclusion and evidence totals. When no row is omitted, the
  totals must match the rows exactly. A row lists at most four services, so a
  full list may omit some. Evidence totals are then lower bounds, capped by the
  full rows that do not list the service. Reported unknowns fit within the
  visible unknown rows plus the omitted rows. Unlisted
  services and other unlisted causes share the omitted cause count. A rule
  that could still reach a resource outranks an external cause, the primary
  rule is never repeated among the secondary rules, and tier uncertainty is an
  eligibility cause. A not-monitored tag needs no detected service.
- **Map agreement.** An edge to an external service needs the published
  summary to show resource-level evidence, and an `observed` edge needs
  partner-list evidence there. Every visible resource it leaves, including
  group members, needs that service's evidence unless its service list is
  full. The distinct resources a service's edges and rows claim never exceed
  its summary counts: partner lists for `observed`, and any kind other than a
  tag for `configured`. A declared tag draws an `inferred` edge, and configured evidence never
  draws an `observed` one. Inferred edges and omitted group members count
  towards the same limits; omitted members raise only the lower bound, since
  they may be visible rows. A service's unconfirmed and credited resources
  never exceed its resource-level evidence. Prometheus rule groups query only a workspace
  typed `microsoft.monitor/accounts`, and only rule groups make Prometheus
  queries. Other query edges keep their existing rules.
- **Row lists.** A published row lists at most four services with evidence.
  A private coverage-input row keeps every detected service, because policy
  can credit any of them, and the cap applies after projection. Owner
  exclusions can name every supported service. A row carries at most 100
  secondary and 100 platform-health rule IDs; producers keep the rules that
  reach the most resources. Empty optional lists are accepted and mean no
  entries.
- **Presence.** A service can be possibly present on a resource-level kind
  whose resources could not be read, such as a denied partner list. A summary
  is `resource` only when some resource-level kind counts at least one
  resource.

## Monitoring policy

`MonitoringPolicyConfiguration` is the company's revisioned Monitoring Policy:
environment weights, tier, criticality and custom-alert tags, approved windows
and logging design answers. Every key is optional and the validators reject
unknown keys, so readers must deploy before writers save a new key.
`MonitoringPolicyResponse` adds the storage revision for conditional updates,
the scan-applied `scanPolicyRevision` and `loggingDesignRevision`, which
changes only when the logging design answers change.

- **Approved windows.** `MonitoringPolicyConfigurationInput` accepts
  `MonitoringApprovedWindowInput`: identity, scope (subscription, workload,
  resource group or tag within one provider scope), a one-time or weekly
  schedule, IANA time zone, purpose (maintenance, deployment or test),
  expected activity and the severities that still page. The stored and
  returned `MonitoringApprovedWindow` adds `approval` with the approving user
  and time, which the API stamps on an authorized edit. The input validator
  rejects an approval and the stored validator requires one. A policy holds at
  most 32 windows.
- **Logging design.** `MonitoringLoggingDesignPolicy` holds the explicitly
  answered design choices: allowed geographies, regional co-location,
  production separation, security destination, access mode, naming
  convention, minimum production retention and spend materiality thresholds
  in minor currency units. `isMonitoringLoggingDesignPolicy` validates it on
  its own.
- **External monitoring.** `externalMonitoring` has two parts.
  - **Confirmations.** Each holds at most 200 answers
    (`MONITORING_EXTERNAL_ALERTING_ANSWERS`: pages on-call, notifies,
    telemetry only, not sure), per service and scope.
    - **Scopes:** company, lowercase subscription GUID, lowercase resource
      type, or tag with a trimmed lowercase value.
    - **Audit fields:** the input shape rejects `confirmedByUserId` and
      `confirmedAtUtc`, and the stored shape requires them.
    - **Duplicates:** a duplicate service and scope is rejected, with tag
      keys compared case-insensitively.
  - **Tag mappings.** At most 20, each with at most 20 lowercase values.
    They replace the built-in vocabulary for their key. Answers and mappings
    apply when coverage is read and do not change `scanPolicyRevision`.

## Logging design sections

The workspace architecture accepts optional logging design sections:
`designChecks`, `designScore`, `regions`, `routes`, `blueprint`,
`duplicateCollection`, `spend`, `savings` and `waves`. Checks belong to one
of eleven groups and are pass, fail, review or unknown, each citing typed
evidence sources. A score with any unknown check is provisional, and a range
collapses to one value only when it is not provisional. A saving carries an
estimated amount only when every listed gate (target plan, alert rules,
security detections, provider insights, workbooks, query usage and retention)
has passed. Readers that predate these sections reject a report that contains
them.

- **Check catalogue.** `MONITORING_LOGGING_DESIGN_CHECKS` lists the known
  check IDs with their group and the wave each joins. A check row's ID is
  unique in the report. A known ID must keep its catalogue group. Readers
  accept an unknown ID, so a provider can add a check before every reader
  knows it. An unknown check joins no wave. `affectedNodeIds` holds at most
  25 examples, and the optional `affectedNodeCount` holds the total.
- **Saving kinds.** A saving's optional `kind` is one of
  `MONITORING_LOGGING_SAVING_KINDS`. `MONITORING_LOGGING_SAVING_RULES` fixes
  the exact gates each kind lists and the wave it joins. Pricing-only kinds
  (`commitment-tier` and `dedicated-cluster`) list no gates. Only a
  `table-plan` saving names a target plan.
- **Waves.** `MONITORING_LOGGING_WAVE_KINDS` gives the wave order. The API
  places checks and savings by the catalogue and saving rules, and derives
  retirement reviews from `retire-reminder` fixes.
- **Section validation.** `hasValidMonitoringLoggingDesignSections` validates
  the logging sections on their own, so a producer can drop them without
  losing the rest of the report.

Readers that predate `kind`, `affectedNodeCount` or `loggingDesignRevision`
reject them, so readers deploy first, before an engine publishes them or the
API returns the revision.

## Alert investigation

The contracts in `alertInvestigation.ts` support the
[alert investigation](../../../../core/specs/monitoring/alert-investigation/alert-investigation.md)
feature. No producer or reader uses them yet.

- **Start and execution.** `AlertInvestigationStartRequest` names the scope
  and an opaque alert instance identifier. The queue message
  (`AlertInvestigationJobRequested`) carries only the company and run. The
  protected `AlertInvestigationExecution` adds the trigger (`portal`,
  `ask-spotto` or `mcp`), admitting user, authority revision, expiry,
  capability grants with their scope and access, and read, row, byte, model
  call and elapsed-time limits. A start response returns a new run or the
  existing run's identity and stage, never its evidence.
  `AlertInvestigationRun` can carry the alert instance and scope, always
  together, so earlier runs of one alert can be listed and resumed;
  `isAlertInvestigationRun` checks each state's fields and that a stage is
  known.
- **Timeline request.** `AlertTimelineRequest` adds an optional
  `lookbackMinutes` to the start request: whole minutes before the first
  firing, 120 by default (`ALERT_TIMELINE_DEFAULT_LOOKBACK_MINUTES`) and at
  most 1440 (`ALERT_TIMELINE_MAX_LOOKBACK_MINUTES`). The API turns it into an
  `AlertTimelineEngineRequest` for the provider engine: the company, the
  scope and provider alert identifier the API resolved, the window, and what
  the reader may see (change actors and operation details, and the connected
  deployment integrations visible to them). It never carries the opaque
  Portal identifier or a client-chosen scope, and an Azure alert identifier
  must sit under the authorized subscription.
- **Timeline.** `AlertTimeline` reports coverage per source (alert history,
  activity, configuration history, GitHub Actions, Azure Pipelines, resource
  and service health, relationships graph, approved windows and Monitoring
  Context) as complete, partial, unavailable, not connected or not entitled.
  An actor is observed, not recorded or withheld with its access requirements.
  Change, difference and deployment entries cite at least one evidence item. A
  deployment run carries its actor, outcome, start and finish. A run is exact
  only when its binding evidence is among the entry's evidence.
- **Result.** The stored result has exactly one verdict (actionable incident,
  expected activity, platform issue, noisy rule or inconclusive) and binds
  every claim to the access its evidence requires. The projected result cites
  only evidence present in it. When the verdict is withheld it carries a
  `restrictedConclusion` naming the missing access requirements.
  `AlertInvestigationFeedback` records the engineer's confirmation or
  correction separately from the result. Clients submit
  `AlertInvestigationFeedbackInput` (the result, the decision and, only with
  a correction, the actual cause); the server adds who recorded it and when.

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
generation mismatch, private fields and monetary evidence. It covers
condition references, inventory-only limits, query-text rejection, edge
direction and evidence, denied sources, unresolved rules and the live
response fallback. It also checks receiver counts and redaction, independent
observation windows, aggregate-only telemetry, and processing rule references.
The external monitoring checks cover:
- cause and credit reconciliation, including capped cause lists;
- the reason and cause pairing, evidence paths and owner exclusions;
- presence-only services;
- the scope-local map node and its edge source;
- the policy input and stored shapes, scopes, normalisation, duplicates and
  limits;
- both coverage input versions, their bindings, and stored rows that stay
  policy-neutral;
- Prometheus rule groups, which have no expressions and need a matching
  family and source;
- the coverage evaluation basis.

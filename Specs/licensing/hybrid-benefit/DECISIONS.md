# Hybrid benefit contract decisions

- Attach optional calculation evidence to the current Azure licence charge because resource and recommendation projections already share that contract; older artifacts remain readable without fabricated evidence.
- Keep directly billed licence components and retail-estimated licence components distinct because a combined Windows compute meter does not reveal a separately billed licence charge.
- Label the complete window total as billed, retail-estimated or mixed; retain source precision until monthly normalization and use inclusive UTC calendar-day labels so readers cannot conflate provenance, timestamp duration or display rounding with the calculation basis.
- Publish the full calendar denominator, window exposure, aggregate hour availability and explicit 30-day projection assumption because off-days and partial windows must remain explainable without consumer-side arithmetic.
- Unknown hours carry a reason and no numeric value; known billed money remains usable because missing usage units do not make identifiable charges disappear.
- Reuse the existing purchase scenario because licence acquisition commitments stay fixed when runtime drops, and duplicated prices would create conflicting financial authorities.
- Keep these declarations free of runtime calculation or validation logic; producer and reader boundary checks remain necessary because TypeScript types cannot establish numeric, source or currency validity at runtime.
- Attach the existing UtilizationProfile optionally to licensing resources because At a Glance and resource details already share that DTO, its validation and evidence semantics. Do not introduce a licensing-specific profile or wrapper.
- Keep running-only colouring in the shared presentation because hiding CPU intensity does not require a second data model. Reuse the profile's existing window, provenance, owner, capacity and unknown/intermittent states; they remain separate from licence-bearing billing hours and committed acquisition cost.
- Publish the engine-assigned assessment on each resource item because restricted reads remove the financial evidence that the assessment table needs; readers recompute only for legacy items.
- Add opportunity-only family totals beside the unchanged per-currency summary, with coverage counts instead of completeness flags, because the counts already say whether a subtotal is partial and changing the existing array would mislead older readers.
- Keep shape-change evidence on resource economics, not the charge, because a recent resize leaves no charge to carry it and the charge calculation must explain only its parent.
- Extend billing freshness through a subtype so `LicensingFreshness.billing` stays assignable from legacy values and other freshness inputs are unchanged.

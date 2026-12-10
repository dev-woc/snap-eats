# snap-eats PRD (v1)

Status: approved by jayy1312 in #snap-eats (2026-12-10). This doc captures
the 7 PRD questions, jayy1312's answers, and the Boston incentive-program
research done before locking question 3/6.

## 1. Who's it for first

**Boston, MA** (not Detroit). v1 targets Boston SNAP/EBT holders and the
restaurants/vendors/retailers in Boston that participate in SNAP-adjacent
healthy-food incentive programs.

## 2. Payments

**Default #2 confirmed: v1 does NOT process EBT payments.** The app
surfaces where/how to use SNAP incentives (which vendors qualify, what the
incentive is, any steps needed at checkout) but does not touch EBT card
numbers, PIN entry, or payment processing. EBT payment integration needs
real compliance/PCI-adjacent research (state EBT processor agreements,
USDA FNS rules) before it's attempted in a later version — out of scope
for v1.

That research has since been done (WAY-55, 2026-12-10): see
`docs/PRD-ebt-compliance-addendum.md` for the USDA FNS SNAP-online
authorization path, Massachusetts' EBT vendor (now FIS, not Conduent —
DTA switched in April 2025), the federal PAN/PIN/PCI rules, and effort
estimates. It confirms the boundary above rather than changing it.

## 3. Which healthy spots qualify — Boston incentive-program research

jayy1312 accepted the default *framework* (surface vendors tied to
real incentive programs, don't invent a generic "healthy" filter) but
asked for actual research on which programs apply in Boston. Findings
(as of 2026-12-10, sources: boston.gov Office of Food Justice,
bostonfoodaccesscouncil.org, USDA NIFA GusNIP site):

### Healthy Incentives Program (HIP) — state-funded, ACTIVE, primary v1 target
- Run by Massachusetts DTA, year-round, no city-specific suspension risk.
- SNAP/EBT households get an automatic $40–$80/month (by household size)
  back on their EBT card when buying fresh fruits/vegetables at
  participating **farmers markets, farm stands, mobile markets, and CSA
  programs** — not at grocery stores or restaurants.
- Requires $0.01+ remaining SNAP balance on the EBT card to trigger.
- This is the most reliable, currently-funded incentive in Boston and
  should be v1's primary data category (farmers markets / farm stands /
  mobile markets / CSAs, tagged "HIP eligible").

### Boston Double Up Food Bucks (DUFB) — SNAP incentive, CURRENTLY SUSPENDED
- City of Boston program (Office of Food Justice) + USDA GusNIP funding,
  gives 50% off (up to $20/day) fresh fruit/veg at a short list of
  participating **grocery stores**: La Union Market and Butchery (East
  Boston), Bella's Market, El Valle de la Sultana, Davey's Super Market
  of Roxbury, Nubian Markets (Roxbury), Dorchester Food Co-op.
- **As of the most recent program update, DUFB is temporarily suspended**
  due to the end of a federal grant; the City is seeking alternate
  funding. v1 should still model DUFB vendors (so the data model and UI
  support "grocery-store SNAP incentive" as a type) but must show a
  clear "program currently suspended — check back" status rather than
  implying the discount is live. Do not let users believe they'll get
  the discount today.

### GusNIP (federal umbrella program) — not a standalone Boston vendor list
- GusNIP is the federal grant program *funding* Boston DUFB (and similar
  nutrition-incentive / produce-prescription projects elsewhere, e.g.
  "Metropolitan Boston Double Up Food Bucks" appears in USDA's own
  FY2026 funded-projects list). It is not a separate incentive consumers
  redeem directly in Boston — DUFB *is* the local GusNIP-funded
  implementation. No separate GusNIP produce-prescription program was
  found specifically live for general Boston consumers (produce
  prescription programs are typically clinical/healthcare-referral
  based, not something a general delivery app user can just walk into).

### v1 implication
Two incentive categories for Boston, both sourced to real, named
programs rather than a generic "healthy" label:
1. **HIP vendors** (farmers markets / farm stands / mobile markets /
   CSAs) — tag as "HIP eligible," active, $40–$80/mo auto-credit.
2. **DUFB grocery stores** — tag as "DUFB — currently suspended," the
   named 6 stores, 50% off up to $20/day when funding resumes.

No restaurant-based SNAP incentive program was found operating in
Boston as of this research; v1's "vendor" concept should stay broad
enough (farmers market / farm stand / mobile market / CSA / grocery
store) to match what's actually funded, rather than assuming
restaurant delivery is the dominant case. This is a meaningful scope
note for the product name ("snap-eats" implies restaurants) — flagged
for revisit, not a silent decision: v1's real value is a
farmers-market/grocery incentive finder, not restaurant delivery.

## 4. Core flow

Defaults accepted: user finds nearby participating vendors (filtered by
incentive type and SNAP/EBT acceptance), sees what the incentive is and
how to redeem it, no in-app payment step (see #2).

## 5. Platform

Defaults accepted: **Next.js PWA deployed on Vercel**, **Neon Postgres**
for data. Per `autonomous-project-execution` policy, Vercel project
linked for auto-deploy and Neon project provisioned once there's a real
shipped build to host; connection string goes only into Vercel env vars
and a gitignored local `.env`, never the repo.

## 6. Data

Default source accepted: **USDA SNAP Retailer Locator** (general
SNAP-accepting retailer data) **+ a curated incentive list**, with the
curated list now tailored to the Boston research above instead of being
generic:
- HIP vendor list: Massachusetts DTA / boston.gov Office of Food Justice
  published farmers-market lists (multilingual PDFs linked from
  boston.gov are the city's own source of truth — scrape/transcribe
  these rather than guessing).
- DUFB vendor list: the 6 named grocery stores above, with suspended
  status tracked as a field (not hardcoded as permanently inactive —
  this can flip back to active if city funding is restored, so the data
  model needs a status/last-verified field, not just a boolean).
- USDA SNAP Retailer Locator: general EBT-accepting retailer backdrop
  for context/completeness, clearly distinguished in the UI from the
  two named incentive programs above (plain SNAP acceptance is not the
  same claim as "gets you a bonus").

## 7. Accounts / PII

Defaults accepted: **no EBT account numbers stored**, optional
**email-only** account (no SNAP case numbers, no EBT PAN/PIN, no other
benefits-eligibility PII collected in v1). Repo stays public under this
constraint; revisit public/private if a later version needs to handle
real EBT numbers or other benefits PII (per SOUL.md boundary).

## Out of scope for v1
- EBT payment processing / checkout.
- Restaurant-based incentive redemption (none found funded in Boston).
- Any city/vendor outside Boston.
- GusNIP produce-prescription referral flows (clinical, not consumer
  self-serve).

# EBT Payment Compliance Research (v1.1 addendum to PRD §2)

Status: research only (WAY-55). No EBT handling code was written from this
issue — PRD §2's "v1 does NOT process EBT payments" stands. This records
what a future version would need, so a go/no-go call can be made with real
numbers instead of guesses.

Sources (checked 2026-12-10):
- https://www.fna.usda.gov/snap/retailer/online/requirements (FNS SNAP online
  purchasing retailer criteria)
- https://www.fna.usda.gov/snap/retailer/online/onboarding (FNS onboarding
  process/timeline)
- https://www.nutritionincentivehub.org/media/dbniey2s/snap-online-toolkit.pdf
  (SNAP online purchasing toolkit, step-by-step)
- https://www.federalregister.gov/documents/2026/10/23/2026-21658/supplemental-nutrition-assistance-program-electronic-benefits-transfer-card-security-measures
  (Oct 2026 final rule, 7 CFR Part 274 — EBT card security measures;
  PAN/PIN/PCI/tokenization requirements)
- https://fna-bwbufwdzbabpezgc.z01.azurefd.us/sites/default/files/resource-files/snap-appendixAPart274EBToperatingStandards.pdf
  (Appendix A to Part 274 — EBT Operating Standards, the detailed technical
  rules the Federal Register entry summarizes)
- https://www.mass.gov/news/dta-transitions-to-new-third-party-ebt-vendor and
  https://www.mass.gov/info-details/ebt-vendor-change-important-information
  (Massachusetts DTA's EBT vendor)
- https://archives.lib.state.ma.us/server/api/core/bitstreams/0b594c1c-c804-4413-91ff-243fc6f6309f/content
  (Mass DTA EBT cash BIN / merchant backdrop — older, cites the pre-2025 vendor)

## 1. Who actually processes Massachusetts EBT

Massachusetts DTA changed EBT vendors in **April 2025**: the prior vendor,
**Conduent** (operating under the name Affiliated Computer Systems/ACS
before that — this repo and some older state docs still say Conduent/ACS;
treat that as stale), was replaced by **Fidelity Information Services
(FIS)**. Any integration work has to be scoped against FIS's current
merchant/TPP program, not Conduent's. This is a correction to carry forward:
anywhere our docs or code comments say "Conduent," that's now outdated.

snap-eats itself would never become "the EBT processor" — no merchant in
this space talks to the state system directly. The path is always:
retailer/app → an **authorized Third-Party Processor (TPP)** → the state's
EBT host (FIS, for MA) → USDA's EBT switch. There is no "partner directly
with MA DTA" shortcut; onboarding is a federal (FNS) process layered on a
state EBT system, and the TPP is the thing that actually touches card data.

## 2. The USDA FNS authorization path (this is the real gate, not a state one)

Becoming an app where people can spend SNAP/EBT is federally gated by
USDA's Food and Nutrition Service (FNS), via SNAP online purchasing rules.
Two sequential authorizations are required, and snap-eats as a pure
discovery/incentive app (no storefront) does not currently hold either:

1. **Base SNAP retailer authorization.** A firm must first be an
   authorized SNAP retailer accepting SNAP in a real storefront (physical
   or online). snap-eats is not a retailer — we point users at vendors;
   we don't sell anything. This alone rules out "snap-eats processes SNAP
   payments" as a near-term goal: there would need to be a retail entity
   behind the transaction (a partner grocer/market, not us) or snap-eats
   would have to become a retailer of record, which is a different company
   than a listings app.
2. **SNAP online purchasing addendum (per retailer).** Even an existing
   brick-and-mortar SNAP retailer needs a *separate* FNS authorization to
   accept SNAP online. Steps, per FNS's published onboarding process:
   - Retailer emails a Letter of Intent / interest email to
     `SNAPOnline@usda.gov`, with an existing SNAP authorization (FNA)
     number, or applies as online-only.
   - FNS issues an Internet Retailer Application Package; all of that
     retailer's brick-and-mortar locations go through **reauthorization**
     before the online application can proceed.
   - Retailer and/or its e-commerce platform submit a Business
     Requirements Document; FNS reviews.
   - Retailer's platform must already support (non-exhaustive, from the
     FNS retailer criteria page and the SNAP online toolkit): secure
     online PIN entry via a TPP's API, SNAP-specific error handling,
     refunds tied to the original purchase, split-tender transactions
     (SNAP-eligible items vs. taxable/delivery fees), one SNAP card per
     customer account, filtering to SNAP-eligible items only, and no
     sales tax on SNAP items.
   - End-to-end testing with FNS in a production-like environment,
     coordinated with the state agency, using EBT test cards.
   - Only after testing passes does FNS green-light public launch.

   There is no fixed published timeline; onboarding guides describe it as
   multi-step and sequential (reauthorization gates the application), which
   in practice runs **months**, not weeks, and is per-retailer, not
   per-platform — i.e. snap-eats "integrating once" doesn't cover every
   vendor; each vendor that wants in-app EBT checkout needs its own FNS
   online authorization and TPP relationship.

## 3. PCI-DSS / PAN/PIN scope (why "never store PAN/PIN ourselves" is the
   only sane default, confirmed by the Oct 2026 federal rule)

The October 2026 final rule amending 7 CFR Part 274 (EBT card security
measures) is explicit and directly confirms PRD §7's existing boundary:

- **"SNAP-authorized retailers must never store (i.e., maintain a record
  of) a SNAP household's card number (unless tokenized), PIN, expiration
  date, or CVV/CSC."** This is a hard federal rule, not a best practice —
  it forecloses any design where snap-eats itself persists raw PAN/PIN,
  even temporarily, even for a partner retailer's checkout flow.
- **PIN entry must go through a secure PIN-entry TPP.** Online/app SNAP
  transactions cannot do PIN entry in first-party UI talking to a generic
  payment gateway; it has to be the TPP's own PIN-entry component/API
  (PIN data is encrypted into an ANSI X9.8/ISO 9564-1 PIN block before it
  ever reaches anyone's server).
- **SNAP EBT transactions "must generally conform to" PCI-DSS**, with one
  carve-out: processors must still meet federal requirements for sharing
  PAN data between parties (i.e. PCI doesn't override FNS's own data-
  sharing rules). Any web/app surface and intermediary service provider
  "responsible for use of SNAP EBT card numbers must continue to maintain
  PCI certification" — i.e. PCI compliance isn't optional for whichever
  component touches the PAN, even briefly.
- **Tokenization is the named best practice**, and for mobile specifically
  the rule calls for a **Token Service Provider (TSP)** issuing a Device
  PAN (DPAN) once a card is provisioned into a wallet, so the real PAN is
  never what's stored on-device or passed around after initial setup.

Net effect for snap-eats: **the only architecture that keeps us out of
PCI-DSS/PAN scope is never touching PAN/PIN at all** — i.e. for any future
checkout feature, embed a TPP's hosted PIN-entry widget/SDK (iframe or
TPP-provided mobile SDK) so raw card data never transits our servers or
client code, and treat the TPP (not us) as the thing that needs PCI
certification for that component. This matches PRD §7's existing "no EBT
account numbers stored" boundary — this research didn't change that
boundary, it gave it a federal citation and the mechanism (TPP-hosted PIN
entry + tokenization) that would make it enforceable in a real build.

## 4. Estimated effort / timeline if this were greenlit later

Rough, non-binding order of magnitude, assuming "snap-eats enables
in-app checkout for partner Boston vendors" as the target, not "snap-eats
becomes a retailer" (that would be a much bigger, different undertaking):

- **Business/legal, not engineering, is the long pole.** Each partner
  vendor needs to already be a SNAP retailer, then go through FNS's online
  addendum (reauthorization + BRD + testing) — this is mostly the
  *vendor's* lift, with snap-eats as the e-commerce platform provider
  submitting/supporting the BRD. Realistic estimate: 2–4 months per
  vendor's FNS approval, assuming the vendor is responsive, and it cannot
  be parallelized away because reauthorization is sequential per FNS's own
  process.
- **One TPP integration, done once, reused per vendor.** Picking a TPP
  (the onboarding research flagged Novo Dia Group's Mobile Market Plus as
  one platform already live for MA HIP wireless EBT — worth a direct
  conversation as a potential partner/TPP, alongside Forage, which markets
  itself specifically as an EBT-in-apps TPP) and integrating its hosted
  PIN-entry SDK/API: 4–8 weeks of engineering, mostly integration and
  SNAP-specific UX work (split tender, eligible-item filtering, no sales
  tax on SNAP items, refund matching) rather than novel payments code.
- **PCI scope reduction work.** If the TPP SDK is used correctly (hosted
  PIN entry, tokenized PAN only), snap-eats' own PCI scope should reduce to
  SAQ A-ish territory (no cardholder data environment) rather than full
  PCI-DSS — but that needs a real PCI assessor's sign-off before relying on
  it, not just this doc's reading of the rule.
- **Recommended next step:** do NOT build toward this in v1 or v1.1. If
  Jordan wants to pursue it later, the first real step is a conversation
  with one or two Boston DUFB/HIP vendors (e.g. a grocery partner, not a
  farmers market) about whether they already have or want FNS SNAP-online
  authorization, and a scoping call with a candidate TPP (Forage or Novo
  Dia) to get a real quote/timeline instead of this doc's estimates.

## Out of scope note

This addendum does not change PRD §2 or §7. It exists so a future "should
we build EBT checkout" decision has real citations instead of a guess.

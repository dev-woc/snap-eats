export const metadata = { title: "About — snap-eats" };

export default function About() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">About / how it works</h1>
      <p>snap-eats helps Boston SNAP households find vendors tied to real healthy-food incentive programs.</p>
      <h2 className="text-lg font-semibold">HIP — Healthy Incentives Program</h2>
      <p>
        State-funded by the Massachusetts DTA. Households get $40–$80 per month (by household size) back on their EBT
        card when buying fresh fruits and vegetables at participating farmers markets, farm stands, mobile markets and
        CSAs. You need at least $0.01 of SNAP balance left to trigger it.
      </p>
      <h2 className="text-lg font-semibold">DUFB — Boston Double Up Food Bucks</h2>
      <p>
        50% off fresh produce, up to $20 per day, at a few participating grocery stores, funded by the City of Boston
        and USDA GusNIP. <strong>DUFB is currently suspended</strong> after a federal grant ended; the City is seeking
        new funding. Do not expect the discount today.
      </p>
      <h2 className="text-lg font-semibold">Plain SNAP acceptance</h2>
      <p>Some listings only show that a store accepts SNAP/EBT. That is not a bonus program.</p>
      <h2 className="text-lg font-semibold">Privacy</h2>
      <p>
        This app does not process EBT payments and does not collect EBT card numbers, PINs or case numbers. An account,
        if you want one, is just an email address.
      </p>
    </div>
  );
}

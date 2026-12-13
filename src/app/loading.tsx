const SKELETON_CARDS = [0, 1, 2, 3];

export default function Loading() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Find healthy-food incentives in Massachusetts — including ones that come to you</h1>
      <ul role="status" aria-label="Loading vendors" className="space-y-3">
        {SKELETON_CARDS.map((i) => (
          <li key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-4" aria-hidden="true">
            <div className="h-5 w-1/2 rounded bg-gray-200" />
            <div className="mt-2 h-4 w-3/4 rounded bg-gray-200" />
            <div className="mt-3 flex gap-2">
              <div className="h-5 w-16 rounded-full bg-gray-200" />
              <div className="h-5 w-20 rounded-full bg-gray-200" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

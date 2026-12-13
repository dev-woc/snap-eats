import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Loading from "./loading";

describe("app/loading", () => {
  it("renders the heading and 4 pulsing skeleton cards in a status region", () => {
    const html = renderToStaticMarkup(<Loading />);
    expect(html).toContain("Find healthy-food incentives in Massachusetts");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Loading vendors"');
    expect(html.match(/animate-pulse/g)?.length).toBe(4);
  });
});

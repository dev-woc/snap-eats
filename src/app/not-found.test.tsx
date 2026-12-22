import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import NotFound from "./not-found";

describe("app/not-found", () => {
  it("renders a heading and a link back to /", () => {
    const html = renderToStaticMarkup(<NotFound />);
    expect(html).toMatch(/<h1[^>]*>.*<\/h1>/);
    expect(html).toMatch(/<a [^>]*href="\/"/);
  });
});

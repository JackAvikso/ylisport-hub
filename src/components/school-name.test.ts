import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SchoolLogos, SchoolName } from "./school-name";

describe("kõrgkoolide logovaade", () => {
  const render = (logos: Record<string, string>, logoOnly = true) => {
    const props = {
      logos,
      logoOnly,
      shortNames: { "Tartu Ülikool": "TÜ" },
      children: createElement(SchoolName, { name: "Tartu Ülikool" }),
    };
    return renderToStaticMarkup(createElement(SchoolLogos, props));
  };
  it("kuvab puuduva logo asemel kooli lühendi", () => {
    expect(render({})).toContain(">TÜ</span>");
    expect(render({})).not.toContain("Tartu Ülikool");
  });
  it("kuvab logo ilma nähtava nimetekstita", () => {
    const html = render({ "Tartu Ülikool": "data:image/png;base64,AAAA" });
    expect(html).toContain("<img");
    expect(html).toContain('alt="Tartu Ülikool"');
    expect(html).not.toContain("school-name-text");
  });
  it("säilitab nimed teistes sisestamise vaadetes", () => {
    expect(render({}, false)).toContain("school-name-text");
  });
});

import { describe, expect, it } from "vitest";
import { buildExternalArtworkPrompt, schoolUniformPrompt } from "@/lib/externalArtworkPrompt";

describe("hidden external artwork branding", () => {
  it("keeps the scene unchanged when neither option is checked", () => {
    expect(buildExternalArtworkPrompt("School celebration", { uniform: false, footer: false })).toBe("School celebration");
  });
  it("switches to pure white exactly at Monday midnight IST", () => {
    expect(schoolUniformPrompt(new Date("2027-01-03T18:29:59Z"))).toContain("#D77A32");
    const monday = schoolUniformPrompt(new Date("2027-01-03T18:30:00Z"));
    expect(monday).toContain("#FFFFFF");
    expect(monday).not.toContain("#C7B28B");
  });
  it("switches back to orange and khaki at Tuesday midnight IST", () => {
    expect(schoolUniformPrompt(new Date("2027-01-04T18:29:59Z"))).toContain("#FFFFFF");
    const regular = schoolUniformPrompt(new Date("2027-01-04T18:30:00Z"));
    expect(regular).toContain("#D77A32");
    expect(regular).toContain("#C7B28B");
    expect(regular).not.toContain("#FFFFFF");
  });
  it("adds uniform without footer when only uniform is checked", () => {
    const result = buildExternalArtworkPrompt("Children learning", { uniform: true, footer: false });
    expect(result).toContain("SCHOOL UNIFORM CODE");
    expect(result).not.toContain("WhatsApp:");
  });
  it("adds exact footer details and design without uniform when only footer is checked", () => {
    const result = buildExternalArtworkPrompt("Celebration", { uniform: false, footer: true });
    for (const text of ["NETHAJI VIDHYALAYAM • NURSERY AND PRIMARY SCHOOL", "+91 9841594945", "nethajividhyalayam@gmail.com", "www.nethajividhyalayam.org", "5/325, Rajiv Nagar, S. Kolathur Main Road, Kovilambakkam, Chennai – 600129", "#E69B43", "#102B46", "#104D35", "12–15%", "green phone, red email and purple website icons"]) expect(result).toContain(text);
    expect(result).not.toContain("SCHOOL UNIFORM CODE");
  });
  it("adds both sections once and never copies additions for an empty scene", () => {
    const result = buildExternalArtworkPrompt("Celebration", { uniform: true, footer: true });
    expect(result.match(/SCHOOL UNIFORM CODE/g)).toHaveLength(1);
    expect(result.match(/MANDATORY SCHOOL FOOTER/g)).toHaveLength(1);
    expect(buildExternalArtworkPrompt(" ", { uniform: true, footer: true })).toBe("");
  });
});
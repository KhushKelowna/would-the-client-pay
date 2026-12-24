import { describe, expect, it } from "vitest";
import { parseCsv } from "./csv.ts";

describe("parseCsv", () => {
  it("REQ-JOB-004: reads quoted commas, quotes and new lines, and keeps spaces", () => {
    expect(parseCsv('a,b\n"x, ""y""\nz", 1 \n')).toEqual({ columns: ["a", "b"], rows: [{ a: 'x, "y"\nz', b: " 1 " }] });
  });
  it("REQ-JOB-004: reads Windows line ends and a last line without one", () => {
    expect(parseCsv("a,b\r\n1,2\r\n3,").rows).toEqual([{ a: "1", b: "2" }, { a: "3", b: "" }]);
  });
  it("REQ-JOB-004: rejects an empty file, an uneven row and an open quote", () => {
    expect(() => parseCsv("")).toThrow("empty");
    expect(() => parseCsv("a,b\n1\n")).toThrow("row 2 has 1 cells");
    expect(() => parseCsv('a\n"1\n')).toThrow("quoted");
  });
});

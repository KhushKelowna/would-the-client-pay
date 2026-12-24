import { describe, expect, it } from "vitest";
import { checkCsvCleanup, tidy, type CsvDelivery } from "./csv-cleanup.ts";

describe("tidy", () => {
  it.each([
    ["phone", "+1 (250) 555.0123", "250-555-0123"],
    ["phone", "250-555-012", null],
    ["postal_code", "v1y4n7", "V1Y 4N7"],
    ["postal_code", "1VY 4N7", null],
    ["signup_date", "9/3/2024", "2024-03-09"],
    ["signup_date", "9 Mar 2024", "2024-03-09"],
    ["signup_date", "29/02/2023", null],
    ["signup_date", "2022-13-04", null],
    ["signup_date", "9 Foo 2024", null],
    ["email", " A@B.ca ", "a@b.ca"],
    ["name", " de la Cruz ", "de la Cruz"],
    ["phone", "  ", ""],
  ])("REQ-JOB-004: reads %s %j as %j", (column, raw, expected) => {
    expect(tidy(column, raw)).toBe(expected);
  });
});

const header = "customer_id,name,email,phone,last_updated\n";
const changes = "file,row,column,before,after\n";
const review = "file,row,column,value\n";
function delivery(output: Partial<Record<"clean.csv" | "review.csv" | "changes.csv", string>> = {}): CsvDelivery {
  const files = {
    "clean.csv": `${header}C2,Ann,ann@x.ca,250-555-0100,2024-01-01T00:00:00Z\nC3,Bo,,,2024-01-01T00:00:00Z\n`,
    "review.csv": `${review}late-additions.csv,2,phone,55\n`,
    "changes.csv": `${changes}customers.csv,3,name,Ann ,Ann\ncustomers.csv,3,phone,,250-555-0100\nlate-additions.csv,2,phone,55,\n`,
    ...output,
  };
  return {
    input: {
      "customers.csv": `${header}C1,Ann,ANN@x.ca,2505550100,2023-01-01T00:00:00Z\nC2,Ann ,ann@x.ca,,2024-01-01T00:00:00Z\n`,
      "late-additions.csv": `${header}C3,Bo,,55,2024-01-01T00:00:00Z\n`,
    },
    output: files,
    rerun: files,
  };
}
const failures = (d: CsvDelivery) => checkCsvCleanup(d).filter((c) => !c.pass).map((c) => c.id);

describe("checkCsvCleanup", () => {
  it("REQ-JOB-004: passes a correct delivery", () => {
    expect(failures(delivery())).toEqual([]);
  });
  it("REQ-JOB-004: catches an extra row, an untidy value and a wrong order", () => {
    expect(failures(delivery({ "clean.csv": `${header}C3,Bo,,,2024-01-01T00:00:00Z\nC2,Ann,ann@x.ca,2505550100,2024-01-01T00:00:00Z\nC1,Ann,ann@x.ca,250-555-0100,2023-01-01T00:00:00Z\n` }))).toEqual(
      expect.arrayContaining(["CSV-1", "CSV-3", "CSV-6"]),
    );
  });
  it("REQ-JOB-004: catches a lost value, a short review list and a short log", () => {
    const d = delivery({ "clean.csv": `${header}C2,Ann,ann@x.ca,,2024-01-01T00:00:00Z\nC3,Bo,,,2024-01-01T00:00:00Z\n`, "review.csv": review, "changes.csv": changes });
    expect(failures(d)).toEqual(["CSV-2", "CSV-4", "CSV-5"]);
  });
  it("REQ-JOB-004: catches a script that fails or writes something else", () => {
    expect(failures({ ...delivery(), rerun: "clean.mjs failed" })).toEqual(["CSV-7"]);
    expect(failures({ ...delivery(), rerun: {} })).toEqual(["CSV-7"]);
  });
});

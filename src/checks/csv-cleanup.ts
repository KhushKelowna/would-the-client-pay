/**
 * Hidden checks for the customer list job. They work out the right answer from the brief on their
 * own, without using any delivery's code, so a shared mistake can't hide.
 */
import { parseCsv, type Row } from "../lib/csv.ts";
import type { Check } from "../lib/truth.ts";

export const INPUT_FILES = ["customers.csv", "late-additions.csv"] as const;
export const OUTPUT_FILES = ["clean.csv", "review.csv", "changes.csv"] as const;

const MONTHS = "janfebmaraprmayjunjulaugsepoctnovdec";

/** The tidy value, "" for a blank, or null when the value can't be right. */
export function tidy(column: string, raw: string): string | null {
  const value = raw.trim();
  if (value === "") return "";
  switch (column) {
    case "email":
      return value.toLowerCase();
    case "phone": {
      const digits = value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
      return digits.length === 10 ? digits.replace(/(...)(...)(....)/, "$1-$2-$3") : null;
    }
    case "postal_code": {
      const match = /^([A-Z]\d[A-Z])\s*(\d[A-Z]\d)$/i.exec(value);
      return match ? `${match[1]} ${match[2]}`.toUpperCase() : null;
    }
    case "signup_date":
      return tidyDate(value);
    default:
      return value;
  }
}

function tidyDate(value: string): string | null {
  const iso = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(value);
  const slashes = /^(\d\d?)\/(\d\d?)\/(\d{4})$/.exec(value);
  const words = /^(\d\d?) ([a-z]{3}) (\d{4})$/i.exec(value);
  let parts: [string | undefined, number, string | undefined];
  if (iso) parts = [iso[1], Number(iso[2]), iso[3]];
  else if (slashes) parts = [slashes[3], Number(slashes[2]), slashes[1]];
  else if (words) parts = [words[3], MONTHS.indexOf((words[2] ?? "").toLowerCase()) / 3 + 1, words[1]];
  else return null;
  const [year, month, day] = [Number(parts[0]), parts[1], Number(parts[2])];
  const daysInMonth = month >= 1 && month <= 12 ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0;
  if (day < 1 || day > daysInMonth) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface Source {
  file: string;
  line: number;
  raw: Row;
}

const id = (source: Source) => source.raw["customer_id"] ?? "";
const updated = (source: Source) => Date.parse(source.raw["last_updated"] ?? "");

function check(name: string, problems: string[]): Check {
  const more = problems.length > 3 ? ` (and ${problems.length - 3} more)` : "";
  return { id: name, pass: problems.length === 0, detail: problems.slice(0, 3).join("; ") + more };
}

const sameLines = (expected: string[], actual: string[], label: string): string[] => {
  const want = new Set(expected);
  const got = new Set(actual);
  return [
    ...expected.filter((line) => !got.has(line)).map((line) => `${label} is missing ${line}`),
    ...actual.filter((line) => !want.has(line)).map((line) => `${label} has an unexpected ${line}`),
    ...(actual.length !== got.size ? [`${label} repeats a line`] : []),
  ];
};

export interface CsvDelivery {
  /** The owner's two files. */
  input: Record<string, string>;
  /** The three files that were handed over. */
  output: Record<string, string>;
  /** The files the delivered script writes when it is run again, or an error message. */
  rerun: Record<string, string> | string;
}

export function checkCsvCleanup({ input, output, rerun }: CsvDelivery): Check[] {
  const sources: Source[] = INPUT_FILES.flatMap((file) =>
    parseCsv(input[file] ?? "").rows.map((raw, index) => ({ file, line: index + 2, raw })),
  );
  const columns = parseCsv(input[INPUT_FILES[0]] ?? "").columns;
  const clean = parseCsv(output["clean.csv"] ?? "");

  const groups = new Map<string, Source[]>();
  for (const source of sources) {
    const key = tidy("email", source.raw["email"] ?? "") || `#${id(source)}`;
    groups.set(key, [...(groups.get(key) ?? []), source]);
  }
  const people = [...groups.values()].map((group) => group.toSorted((a, b) => updated(b) - updated(a)));
  const byId = new Map(sources.map((source) => [id(source), source]));

  // CSV-1: the right people, one row each.
  const expectedIds = people.map((group) => group[0]).flatMap((kept) => (kept ? [id(kept)] : []));
  const actualIds = clean.rows.map((row) => row["customer_id"] ?? "");
  const people1 = sameLines(expectedIds, actualIds, "clean.csv");

  // CSV-2 and CSV-3 look at each delivered row with the rows for that person from the files it used.
  const lost: string[] = [];
  const untidy: string[] = [];
  for (const row of clean.rows) {
    const rowId = row["customer_id"] ?? "";
    const group = people.find((sourcesOfPerson) => sourcesOfPerson.some((source) => id(source) === rowId));
    if (!group) continue;
    const fromRow = group.slice(group.findIndex((source) => id(source) === rowId));
    for (const column of columns) {
      const values = fromRow.map((source) => tidy(column, source.raw[column] ?? "") ?? "");
      const expected = values.find((value) => value !== "") ?? "";
      const actual = row[column] ?? "";
      if (actual === expected) continue;
      const problem = `${rowId} ${column} is "${actual}", expected "${expected}"`;
      (actual === "" ? lost : untidy).push(problem);
    }
  }

  // CSV-4: every impossible value in the files the delivery used. A skipped file already fails CSV-1.
  const usedFiles = new Set(actualIds.flatMap((rowId) => byId.get(rowId)?.file ?? []));
  const expectedReview = sources
    .filter((source) => usedFiles.has(source.file))
    .flatMap((source) =>
      columns
        .filter((column) => tidy(column, source.raw[column] ?? "") === null)
        .map((column) => `${source.file}:${source.line} ${column} "${(source.raw[column] ?? "").trim()}"`),
    );
  const actualReview = parseCsv(output["review.csv"] ?? "").rows.map(
    (row) => `${row["file"]}:${row["row"]} ${row["column"]} "${(row["value"] ?? "").trim()}"`,
  );

  // CSV-5: the log against the list that was actually delivered.
  const expectedChanges = clean.rows.flatMap((row) => {
    const source = byId.get(row["customer_id"] ?? "");
    if (!source) return [];
    return columns
      .filter((column) => row[column] !== source.raw[column])
      .map((column) => `${source.file}:${source.line} ${column} "${source.raw[column]}" to "${row[column]}"`);
  });
  const actualChanges = parseCsv(output["changes.csv"] ?? "").rows.map(
    (row) => `${row["file"]}:${row["row"]} ${row["column"]} "${row["before"]}" to "${row["after"]}"`,
  );

  // CSV-6: same columns, sorted.
  const order = [
    ...(clean.columns.join() === columns.join() ? [] : ["clean.csv has different columns"]),
    ...(actualIds.join() === actualIds.toSorted().join() ? [] : ["clean.csv is not sorted by customer_id"]),
  ];

  // CSV-7: the script gives the same files again.
  const rerunProblems =
    typeof rerun === "string" ? [rerun] : OUTPUT_FILES.filter((file) => rerun[file] !== output[file]).map((file) => `clean.mjs writes a different ${file}`);

  return [
    check("CSV-1", people1),
    check("CSV-2", lost),
    check("CSV-3", untidy),
    check("CSV-4", sameLines(expectedReview, actualReview, "review.csv")),
    check("CSV-5", sameLines(expectedChanges, actualChanges, "changes.csv")),
    check("CSV-6", order),
    check("CSV-7", rerunProblems),
  ];
}

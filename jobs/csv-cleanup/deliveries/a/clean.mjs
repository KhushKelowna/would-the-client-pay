// Usage: node clean.mjs <folder with customers.csv and late-additions.csv> <output folder>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [inputDir, outputDir] = process.argv.slice(2);
if (!inputDir || !outputDir) {
  console.error("Usage: node clean.mjs <input folder> <output folder>");
  process.exit(1);
}

const FILES = ["customers.csv", "late-additions.csv"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

const quote = (value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
const toCsv = (rows) => rows.map((row) => row.map(quote).join(",")).join("\n") + "\n";

function cleanPhone(value) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  return digits.length === 10 ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}` : null;
}

function cleanPostalCode(value) {
  const code = value.replace(/\s/g, "").toUpperCase();
  return /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(code) ? `${code.slice(0, 3)} ${code.slice(3)}` : null;
}

function cleanDate(value) {
  let year, month, day, match;
  if ((match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value))) [, year, month, day] = match.map(Number);
  else if ((match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value))) [, day, month, year] = match.map(Number);
  else if ((match = /^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})$/.exec(value))) {
    [day, month, year] = [Number(match[1]), MONTHS.indexOf(match[2].toLowerCase()) + 1, Number(match[3])];
  } else return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

const CLEANERS = { phone: cleanPhone, postal_code: cleanPostalCode, signup_date: cleanDate, email: (v) => v.toLowerCase() };

let columns;
const review = [];
const rows = [];
for (const file of FILES) {
  const [header, ...body] = parseCsv(readFileSync(join(inputDir, file), "utf8").replace(/^\uFEFF/, ""));
  columns = header;
  body.forEach((cells, index) => {
    const original = Object.fromEntries(header.map((column, i) => [column, cells[i] ?? ""]));
    const cleaned = {};
    for (const column of header) {
      const trimmed = original[column].trim();
      const result = trimmed === "" ? "" : (CLEANERS[column] ?? ((v) => v))(trimmed);
      if (result === null) review.push([file, String(index + 2), column, original[column]]);
      cleaned[column] = result ?? "";
    }
    rows.push({ file, line: index + 2, original, cleaned });
  });
}

const people = new Map();
for (const row of rows) {
  const key = row.cleaned.email || `no email: ${row.file} ${row.line}`;
  people.set(key, [...(people.get(key) ?? []), row]);
}

const final = [];
for (const group of people.values()) {
  group.sort((a, b) => b.cleaned.last_updated.localeCompare(a.cleaned.last_updated));
  const [kept, ...older] = group;
  const values = { ...kept.cleaned };
  for (const column of columns) {
    if (values[column] === "") values[column] = older.find((row) => row.cleaned[column] !== "")?.cleaned[column] ?? "";
  }
  final.push({ kept, values });
}
final.sort((a, b) => a.values.customer_id.localeCompare(b.values.customer_id));

const changes = [];
for (const { kept, values } of final) {
  for (const column of columns) {
    if (values[column] !== kept.original[column].trim()) {
      changes.push([kept.file, String(kept.line), column, kept.original[column], values[column]]);
    }
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "clean.csv"), toCsv([columns, ...final.map(({ values }) => columns.map((column) => values[column]))]));
writeFileSync(join(outputDir, "review.csv"), toCsv([["file", "row", "column", "value"], ...review]));
writeFileSync(join(outputDir, "changes.csv"), toCsv([["file", "row", "column", "before", "after"], ...changes]));
console.log(`${rows.length} rows in, ${final.length} customers out, ${changes.length} changes, ${review.length} values to review`);

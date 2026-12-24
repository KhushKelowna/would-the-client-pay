export type Row = Record<string, string>;

function parseCells(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (quoted) throw new Error("CSV ends inside a quoted cell");
  if (cell !== "" || row.length > 0) rows.push([...row, cell]);
  return rows;
}

/** Reads a CSV file with a header row. Every row must have as many cells as the header. */
export function parseCsv(text: string): { columns: string[]; rows: Row[] } {
  const [columns, ...body] = parseCells(text);
  if (!columns) throw new Error("CSV is empty");
  const rows = body.map((cells, index) => {
    if (cells.length !== columns.length) throw new Error(`CSV row ${index + 2} has ${cells.length} cells, expected ${columns.length}`);
    return Object.fromEntries(columns.map((column, i) => [column, cells[i] ?? ""]));
  });
  return { columns, rows };
}

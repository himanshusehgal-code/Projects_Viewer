export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += char;
  }
  if (quoted) throw new Error("CSV contains an unclosed quote.");
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  const useful = rows.filter((line) => line.some((value) => String(value).trim() !== ""));
  if (useful.length < 2) throw new Error("CSV must contain a header row and at least one data row.");
  const headers = useful[0].map((value) => String(value).trim().replace(/^\uFEFF/, "").toLowerCase());
  if (new Set(headers).size !== headers.length) throw new Error("CSV contains duplicate column headings.");
  return useful.slice(1).map((line, index) => {
    if (line.length > headers.length) throw new Error(`CSV row ${index + 2} has more cells than the header.`);
    const item = {};
    headers.forEach((header, i) => { item[header] = line[i] ?? ""; });
    return item;
  });
}

export function makeCsv(records, fields) {
  const columns = ["id", "created_at", "updated_at", ...fields.map((field) => field.key)];
  const quote = (value) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [columns.join(","), ...records.map((record) => columns.map((column) => quote(record[column])).join(","))].join("\r\n");
}

export function downloadText(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["\uFEFF", content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
}

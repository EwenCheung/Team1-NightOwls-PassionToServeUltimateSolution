// helpers/ics.js
const CRLF = "\r\n";

function esc(s = "") {
  // RFC5545 escaping
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function dtUTC(iso) {
  // YYYYMMDDTHHMMSSZ from ISO string
  const s = new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
  return s; // already UTC Zulu
}

function fold(line) {
  // fold lines >75 octets (simple char-length fold)
  if (line.length <= 75) return line;
  const parts = [];
  let i = 0;
  while (i < line.length) {
    parts.push(line.slice(i, i + 75));
    i += 75;
    if (i < line.length) parts.push(CRLF + " ");
  }
  return parts.join("");
}

export function buildICS(
  events,
  { prodId = "-//CampusApp//Personal Calendar//EN" } = {}
) {
  const now = dtUTC(new Date().toISOString());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${prodId}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const ev of events) {
    const uid = `${ev.source}-${ev.source_id}@campusapp`; // stable per row
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${now}`);
    lines.push(`DTSTART:${dtUTC(ev.start_ts)}`);
    lines.push(`DTEND:${dtUTC(ev.end_ts)}`);
    if (ev.title) lines.push(`SUMMARY:${esc(ev.title)}`);
    if (ev.location) lines.push(`LOCATION:${esc(ev.location)}`);
    if (ev.description) lines.push(`DESCRIPTION:${esc(ev.description)}`);
    // Optional categorisation:
    lines.push(
      `CATEGORIES:Event`
    );
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(fold).join(CRLF) + CRLF; // ensure trailing CRLF
}

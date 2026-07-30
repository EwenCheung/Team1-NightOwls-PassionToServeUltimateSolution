const toIcsUtc = (input) => {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) throw new Error("Invalid date");
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
};

const icsEscape = (s = "") =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

const foldLine = (line, limit = 75) => {
  const out = [];
  let rest = line;
  while (rest.length > limit) {
    out.push(rest.slice(0, limit));
    rest = " " + rest.slice(limit);
  }
  out.push(rest);
  return out;
};
const pushFolded = (lines, raw) => {
  for (const l of foldLine(raw)) lines.push(l);
};

const pick = (obj, keys) => {
  for (const k of keys) if (obj?.[k] != null) return obj[k];
  return undefined;
};

const normalizeEvent = (ev) => ({
  operator_id: pick(ev, ["operator_id", "operatorId", "club_id"]),
  event_id: pick(ev, ["event_id", "eventId", "id"]),
  title: pick(ev, ["title", "name"]),
  subheader: pick(ev, ["subheader", "subtitle"]),
  description: pick(ev, ["description", "desc"]),
  location: pick(ev, ["location", "venue", "place"]),
  start: pick(ev, [
    "start_ts",
    "startTs",
    "start_time",
    "startTime",
    "start",
    "startsAt",
  ]),
  end: pick(ev, ["end_ts", "endTs", "end_time", "endTime", "end", "endsAt"]),
  signup_link: pick(ev, ["signup_link", "signupLink", "url"]),
  poster: pick(ev, ["poster", "image", "imageUrl"]),
  created_at: pick(ev, ["created_at", "createdAt"]),
  updated_at: pick(ev, ["updated_at", "updatedAt"]),
});

const buildUid = (ev) =>
  `operator-${ev.operator_id ?? "na"}-event-${
    ev.event_id ?? Math.random().toString(36).slice(2)
  }@yourapp`;

export function buildIcsFromEvents(
  events,
  {
    productId = "-//YourApp//Event Export 1.0//EN",
    method = "PUBLISH",
    calendarName = null,
    addAlarmMinutes = null,
  } = {}
) {
  const nowUtc = toIcsUtc(new Date());

  const lines = [];
  lines.push("BEGIN:VCALENDAR");
  lines.push("VERSION:2.0");
  lines.push("CALSCALE:GREGORIAN");
  lines.push(`PRODID:${productId}`);
  lines.push(`METHOD:${method}`);
  if (calendarName)
    pushFolded(lines, `X-WR-CALNAME:${icsEscape(calendarName)}`);

  let total = 0,
    included = 0,
    skipped = 0;

  for (const rawEv of Array.isArray(events) ? events : []) {
    total++;
    const ev = normalizeEvent(rawEv);

    if (!ev.start || !ev.end) {
      skipped++;
      continue;
    }

    let dtStart, dtEnd, created, modified;
    try {
      dtStart = toIcsUtc(ev.start);
      dtEnd = toIcsUtc(ev.end);
      created = ev.created_at ? toIcsUtc(ev.created_at) : nowUtc;
      modified = ev.updated_at ? toIcsUtc(ev.updated_at) : nowUtc;
    } catch {
      skipped++;
      continue; 
    }

    const descParts = [];
    if (ev.subheader) descParts.push(`Subheader: ${ev.subheader}`);
    if (ev.description) descParts.push(ev.description);
    if (ev.signup_link) descParts.push(`Signup: ${ev.signup_link}`);
    if (ev.poster) descParts.push(`Poster: ${ev.poster}`);
    const desc = icsEscape(descParts.join("\n"));

    lines.push("BEGIN:VEVENT");
    pushFolded(lines, `UID:${buildUid(ev)}`);
    pushFolded(lines, `DTSTAMP:${nowUtc}`);
    pushFolded(lines, `DTSTART:${dtStart}`);
    pushFolded(lines, `DTEND:${dtEnd}`);
    pushFolded(lines, `CREATED:${created}`);
    pushFolded(lines, `LAST-MODIFIED:${modified}`);
    pushFolded(lines, "STATUS:CONFIRMED");
    pushFolded(lines, `SUMMARY:${icsEscape(ev.title || "")}`);
    if (ev.location) pushFolded(lines, `LOCATION:${icsEscape(ev.location)}`);
    if (desc) pushFolded(lines, `DESCRIPTION:${desc}`);
    if (ev.signup_link) pushFolded(lines, `URL:${icsEscape(ev.signup_link)}`);

    if (Number.isInteger(addAlarmMinutes) && addAlarmMinutes > 0) {
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      pushFolded(lines, `DESCRIPTION:${icsEscape(ev.title || "Reminder")}`);
      lines.push(`TRIGGER:-PT${addAlarmMinutes}M`);
      lines.push("END:VALARM");
    }

    lines.push("END:VEVENT");
    included++;
  }

  lines.push("END:VCALENDAR");

  const ics = lines.join("\r\n") + "\r\n";

  return ics;
}

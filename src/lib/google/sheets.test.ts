import { describe, expect, it } from "vitest";
import { createSheetsLedger, SHEET_COLUMNS } from "./sheets";
import type { AppointmentRow } from "./types";

function recorder(responses: Response[]) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    const next = responses.shift();
    if (!next) throw new Error("unexpected fetch");
    return next;
  }) as typeof fetch;
  return { calls, fetchImpl };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

const row: AppointmentRow = {
  id: "bkg_1",
  createdAt: "2026-11-19T11:02:00.000Z",
  status: "confirmed",
  service: "intro-30",
  startsAt: "2026-11-21T07:30:00.000Z",
  endsAt: "2026-11-21T08:00:00.000Z",
  timezone: "Europe/Istanbul",
  name: "Ayşe Yılmaz",
  email: "ayse@example.com",
  phone: "+90 555 000 00 00",
  topic: "Kariyer geçişi",
  calendarEventId: "evt_1",
  cancelToken: "token_1",
  notes: "",
  idempotencyKey: "key-1",
};

const base = {
  spreadsheetId: "sheet_1",
  tab: "Appointments",
  getAccessToken: async () => "access-token",
};

describe("SHEET_COLUMNS", () => {
  it("is append-only: new fields go on the end so old rows stay readable", () => {
    expect(SHEET_COLUMNS).toEqual([
      "id",
      "created_at",
      "status",
      "service",
      "starts_at",
      "ends_at",
      "timezone",
      "name",
      "email",
      "phone",
      "topic",
      "calendar_event_id",
      "cancel_token",
      "notes",
      "idempotency_key",
    ]);
  });
});

describe("createSheetsLedger.append", () => {
  it("appends one row in header order, as raw values", async () => {
    const { calls, fetchImpl } = recorder([json({}, 200)]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await ledger.append(row);

    const call = calls[0];
    expect(call?.init?.method).toBe("POST");
    expect(call?.url).toContain("/spreadsheets/sheet_1/values/Appointments!A1:append");
    expect(call?.url).toContain("valueInputOption=RAW");
    expect(call?.url).toContain("insertDataOption=INSERT_ROWS");
    const body = JSON.parse(String(call?.init?.body)) as { values: string[][] };
    expect(body.values).toEqual([
      [
        "bkg_1",
        "2026-11-19T11:02:00.000Z",
        "confirmed",
        "intro-30",
        "2026-11-21T07:30:00.000Z",
        "2026-11-21T08:00:00.000Z",
        "Europe/Istanbul",
        "Ayşe Yılmaz",
        "ayse@example.com",
        "+90 555 000 00 00",
        "Kariyer geçişi",
        "evt_1",
        "token_1",
        "",
        "key-1",
      ],
    ]);
  });
});

describe("createSheetsLedger.findById", () => {
  it("maps a sheet row back to the domain shape", async () => {
    const values = [
      SHEET_COLUMNS.map((c) => c),
      SHEET_COLUMNS.map((column) => String(row[toKey(column)])),
    ];
    const { fetchImpl } = recorder([json({ values })]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await expect(ledger.findById("bkg_1")).resolves.toEqual(row);
  });

  it("returns null when the id is absent", async () => {
    const { fetchImpl } = recorder([json({ values: [SHEET_COLUMNS.slice()] })]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await expect(ledger.findById("missing")).resolves.toBeNull();
  });

  it("returns null when the sheet is empty", async () => {
    const { fetchImpl } = recorder([json({})]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await expect(ledger.findById("missing")).resolves.toBeNull();
  });
});

describe("createSheetsLedger.updateStatus", () => {
  it("rewrites only the status cell of the matching row", async () => {
    const values = [
      SHEET_COLUMNS.slice(),
      SHEET_COLUMNS.map((column) => String(row[toKey(column)])),
    ];
    const { calls, fetchImpl } = recorder([json({ values }), json({})]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await ledger.updateStatus("bkg_1", "cancelled");

    const write = calls[1];
    expect(write?.init?.method).toBe("PUT");
    expect(write?.url).toContain("/values/Appointments!C2");
    expect(JSON.parse(String(write?.init?.body))).toEqual({ values: [["cancelled"]] });
  });

  it("does nothing when the row is gone", async () => {
    const { calls, fetchImpl } = recorder([json({ values: [SHEET_COLUMNS.slice()] })]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await ledger.updateStatus("missing", "cancelled");

    expect(calls).toHaveLength(1);
  });
});

describe("createSheetsLedger.deleteRow", () => {
  it("deletes the row via batchUpdate deleteDimension", async () => {
    const values = [
      SHEET_COLUMNS.slice(),
      SHEET_COLUMNS.map((column) => String(row[toKey(column)])),
    ];
    const metadata = {
      sheets: [{ properties: { sheetId: 12345, title: "Appointments" } }],
    };
    const { calls, fetchImpl } = recorder([
      json({ values }),
      json(metadata),
      json({}),
    ]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await ledger.deleteRow("bkg_1");

    const batchCall = calls.find((c) => c.url.includes(":batchUpdate"));
    expect(batchCall).toBeDefined();
    expect(batchCall?.init?.method).toBe("POST");
    const payload = JSON.parse(String(batchCall?.init?.body));
    expect(payload).toEqual({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: 12345,
              dimension: "ROWS",
              startIndex: 1,
              endIndex: 2,
            },
          },
        },
      ],
    });
  });

  it("does nothing when the row is not found", async () => {
    const { calls, fetchImpl } = recorder([json({ values: [SHEET_COLUMNS.slice()] })]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    await ledger.deleteRow("missing");

    expect(calls).toHaveLength(1);
  });
});

describe("createSheetsLedger.listConfirmed", () => {
  const sheetRow = (overrides: Partial<AppointmentRow> = {}): string[] => {
    const merged = { ...row, ...overrides };
    return SHEET_COLUMNS.map((column) => String(merged[toKey(column)]));
  };

  it("returns only confirmed rows starting at or after the cutoff", async () => {
    const values = [
      SHEET_COLUMNS.slice(),
      sheetRow(),
      sheetRow({ id: "bkg_2", status: "cancelled" }),
      sheetRow({ id: "bkg_3", startsAt: "2026-11-20T07:30:00.000Z" }),
      sheetRow({ id: "bkg_4", startsAt: "not-a-date" }),
      sheetRow({ id: "bkg_5", startsAt: "2026-11-21T00:00:00.000Z" }),
    ];
    const { fetchImpl } = recorder([json({ values })]);
    const ledger = createSheetsLedger({ ...base, fetch: fetchImpl });

    const found = await ledger.listConfirmed(new Date("2026-11-21T00:00:00.000Z"));

    expect(found.map((candidate) => candidate.id)).toEqual(["bkg_1", "bkg_5"]);
  });
});

function toKey(column: string): keyof AppointmentRow {
  const map: Record<string, keyof AppointmentRow> = {
    id: "id",
    created_at: "createdAt",
    status: "status",
    service: "service",
    starts_at: "startsAt",
    ends_at: "endsAt",
    timezone: "timezone",
    name: "name",
    email: "email",
    phone: "phone",
    topic: "topic",
    calendar_event_id: "calendarEventId",
    cancel_token: "cancelToken",
    notes: "notes",
    idempotency_key: "idempotencyKey",
  };
  const key = map[column];
  if (!key) throw new Error(`unmapped column ${column}`);
  return key;
}

import { asArray, asObject, asString, authHeaders, columnLetter, readResponse } from "./http";
import type { AppointmentRow, AppointmentStatus, LedgerGateway } from "./types";

/**
 * The ledger's column order. **Append-only**: add new fields to the end, never
 * insert, because a human reads this sheet and old rows must keep their meaning.
 */
export const SHEET_COLUMNS = [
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
] as const;

type SheetColumn = (typeof SHEET_COLUMNS)[number];

const FIELD_BY_COLUMN: Record<SheetColumn, keyof AppointmentRow> = {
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

const STATUSES: readonly AppointmentStatus[] = ["confirmed", "cancelled", "moved"];

function toStatus(value: string): AppointmentStatus {
  return STATUSES.find((status) => status === value) ?? "confirmed";
}

function toValues(row: AppointmentRow): string[] {
  return SHEET_COLUMNS.map((column) => row[FIELD_BY_COLUMN[column]]);
}

/** Map a header + row pair onto the domain shape, by column name not position. */
function toRow(header: readonly string[], values: readonly string[]): AppointmentRow | null {
  const cell = (column: SheetColumn): string => {
    const index = header.indexOf(column);
    return index === -1 ? "" : (values[index] ?? "");
  };

  const id = cell("id").trim();
  if (!id) return null;

  return {
    id,
    createdAt: cell("created_at"),
    status: toStatus(cell("status").trim()),
    service: cell("service"),
    startsAt: cell("starts_at"),
    endsAt: cell("ends_at"),
    timezone: cell("timezone"),
    name: cell("name"),
    email: cell("email"),
    phone: cell("phone"),
    topic: cell("topic"),
    calendarEventId: cell("calendar_event_id"),
    cancelToken: cell("cancel_token"),
    notes: cell("notes"),
    idempotencyKey: cell("idempotency_key"),
  };
}

const DEFAULT_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

export type SheetsLedgerDeps = {
  spreadsheetId: string;
  tab: string;
  getAccessToken: () => Promise<string>;
  fetch: typeof fetch;
  baseUrl?: string;
};

/**
 * Google Sheets over plain REST.
 *
 * Deliberately dumb: no caching, no retries, no transactions. Sheets offers no
 * atomicity, so the booking service — not this adapter — owns the "write the row
 * or undo the event" compensation (ADR-0003).
 */
export function createSheetsLedger(deps: SheetsLedgerDeps): LedgerGateway {
  const base = deps.baseUrl ?? DEFAULT_BASE;
  const sheetUrl = `${base}/${encodeURIComponent(deps.spreadsheetId)}`;
  const rangeUrl = (range: string) => `${sheetUrl}/values/${encodeURIComponent(range)}`;

  async function request(url: string, init: RequestInit, context: string): Promise<unknown> {
    return readResponse(await deps.fetch(url, init), context);
  }

  async function authInit(method: string, body?: unknown): Promise<RequestInit> {
    return {
      method,
      headers: authHeaders(await deps.getAccessToken()),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    };
  }

  /** Header + rows, as Google returns them. Missing `values` means empty sheet. */
  async function readGrid(): Promise<{ header: string[]; rows: string[][] }> {
    const body = asObject(
      await request(
        rangeUrl(`${deps.tab}!A1:${columnLetter(SHEET_COLUMNS.length - 1)}Z`),
        await authInit("GET"),
        "Sheets values.get",
      ),
    );
    const grid = asArray(body?.values).map((row) =>
      asArray(row).map((cell) => asString(cell) ?? String(cell ?? "")),
    );
    const [header = [], ...rows] = grid;
    return { header, rows };
  }

  async function find(predicate: (row: AppointmentRow) => boolean): Promise<AppointmentRow | null> {
    const { header, rows } = await readGrid();
    for (const values of rows) {
      const row = toRow(header, values);
      if (row && predicate(row)) return row;
    }
    return null;
  }

  return {
    async append(row: AppointmentRow): Promise<void> {
      const url = `${rangeUrl(`${deps.tab}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
      await request(url, await authInit("POST", { values: [toValues(row)] }), "Sheets values.append");
    },

    findById(id: string): Promise<AppointmentRow | null> {
      return find((row) => row.id === id);
    },

    findByIdempotencyKey(key: string): Promise<AppointmentRow | null> {
      return find((row) => row.idempotencyKey !== "" && row.idempotencyKey === key);
    },

    async listConfirmed(since: Date): Promise<AppointmentRow[]> {
      const { header, rows } = await readGrid();
      const cutoff = since.getTime();
      return rows
        .map((values) => toRow(header, values))
        .filter((candidate): candidate is AppointmentRow => candidate !== null)
        .filter((candidate) => {
          const start = Date.parse(candidate.startsAt);
          return candidate.status === "confirmed" && !Number.isNaN(start) && start >= cutoff;
        });
    },

    async updateStatus(id: string, status: AppointmentStatus): Promise<void> {
      const { header, rows } = await readGrid();
      const statusColumn = header.indexOf("status");
      const idColumn = header.indexOf("id");
      if (statusColumn === -1 || idColumn === -1) return;

      // +1 for the header row; Google ranges are 1-based.
      const rowNumber = rows.findIndex((values) => values[idColumn] === id) + 1;
      if (rowNumber === 0) return;

      const cell = `${deps.tab}!${columnLetter(statusColumn)}${rowNumber + 1}`;
      await request(
        `${rangeUrl(cell)}?valueInputOption=RAW`,
        await authInit("PUT", { values: [[status]] }),
        "Sheets values.update",
      );
    },

    async deleteRow(id: string): Promise<void> {
      const { header, rows } = await readGrid();
      const idColumn = header.indexOf("id");
      if (idColumn === -1) return;

      const rowIndex = rows.findIndex((values) => values[idColumn] === id);
      if (rowIndex === -1) return;

      const startRow = rowIndex + 1;
      const endRow = startRow + 1;

      const metadata = asObject(
        await request(
          `${sheetUrl}?fields=sheets.properties(sheetId,title)`,
          await authInit("GET"),
          "Sheets getMetadata",
        ),
      );
      const sheetList = asArray(metadata?.sheets);
      let targetSheetId = 0;
      for (const item of sheetList) {
        const props = asObject(asObject(item)?.properties);
        if (props?.title === deps.tab) {
          targetSheetId = typeof props.sheetId === "number" ? props.sheetId : Number(props.sheetId) || 0;
          break;
        }
      }

      await request(
        `${sheetUrl}:batchUpdate`,
        await authInit("POST", {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId: targetSheetId,
                  dimension: "ROWS",
                  startIndex: startRow,
                  endIndex: endRow,
                },
              },
            },
          ],
        }),
        "Sheets batchUpdate.deleteDimension",
      );
    },

    async ensureHeader(): Promise<void> {
      const { header } = await readGrid();
      if (header.length > 0) return;
      await request(
        `${rangeUrl(`${deps.tab}!A1`)}?valueInputOption=RAW`,
        await authInit("PUT", { values: [[...SHEET_COLUMNS]] }),
        "Sheets values.update",
      );
    },
  };
}

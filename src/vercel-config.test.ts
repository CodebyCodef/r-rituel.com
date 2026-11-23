import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The Hobby plan rejects any cron that runs more than once a day, and it does so
 * at deploy time, not at `next build`. Pinning the shape here keeps a future
 * "just make it every 15 minutes" edit from breaking the deployment.
 */

const config = JSON.parse(
  readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
) as { crons?: { path: string; schedule: string }[] };

describe("vercel.json cron", () => {
  it("schedules the reconcile endpoint", () => {
    const paths = (config.crons ?? []).map((cron) => cron.path);
    expect(paths).toContain("/api/cron/reconcile");
  });

  it("runs at most once per day, as the Hobby plan requires", () => {
    for (const cron of config.crons ?? []) {
      expect(cron.schedule).toMatch(/^\d{1,2} \d{1,2} \* \* \*$/);
    }
  });
});

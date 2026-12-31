import { test } from "node:test";
import assert from "node:assert/strict";
import { salesSeries, expectedAmazonPayouts } from "../lib/dashboard-metrics.ts";
import type { Snapshot } from "../lib/reporting.ts";
const snapshot = {
  daily: [{date:"2026-09-15",daily:4,cumulative:4},{date:"2026-09-20",daily:2,cumulative:6},{date:"2026-12-29",daily:1,cumulative:7}],
  ingramMonthly: [{month:"2026-12",copies:2}],
  sales: [{date:"2026-09-15",marketplace:"Amazon.com",royaltyUsd:10},{date:"2026-09-20",marketplace:"Amazon.ca",royaltyUsd:3},{date:"2026-12-29",marketplace:"Amazon.com",royaltyUsd:8}],
  payments: [{salesStart:"2026-09-01",salesEnd:"2026-09-30",marketplace:"Amazon.com",paymentStatus:"Paid",payoutAmount:12}],
} as unknown as Snapshot;
test("combined monthly sales never invent distributor sale dates", () => {
  assert.deepEqual(salesSeries(snapshot,"all"),[{period:"2026-09",copies:6,cumulative:6},{period:"2026-12",copies:3,cumulative:9}]);
  assert.deepEqual(salesSeries(snapshot,"ingram"),[{period:"2026-12",copies:2,cumulative:2}]);
  assert.equal(salesSeries(snapshot,"amazon").at(-1)?.cumulative,7);
});
test("unpaid royalty estimate excludes matched paid periods and marketplaces, not cash amount", () => {
  assert.deepEqual(expectedAmazonPayouts(snapshot),[{month:"2026-09",royalties:3},{month:"2026-12",royalties:8}]);
});

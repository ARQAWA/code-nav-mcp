import { describe, expect, it } from "vitest";
import { planQuery } from "../src/core/planner.js";

describe("planQuery", () => {
  it("extracts useful code terms", () => {
    const plan = planQuery(
      'fix InvoiceService for "recurring invoice" after cancel_subscription',
      "billing subscription src/billing/invoice_service.py FEATURE_FLAG_X",
    );
    expect(plan.exact_patterns).toContain("InvoiceService");
    expect(plan.exact_patterns).toContain("recurring invoice");
    expect(plan.exact_patterns).toContain("cancel_subscription");
    expect(plan.exact_patterns).toContain("FEATURE_FLAG_X");
    expect(plan.file_queries).toContain("src/billing/invoice_service.py");
  });
});

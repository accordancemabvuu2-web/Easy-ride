import { describe, expect, it } from "vitest";
import { hasDashboardAccess, hasSellerAccess, isBuyerAccount } from "@/lib/authNavigation";
import type { EasyRideUser } from "@/Types/user";

const buyer = (overrides: Partial<EasyRideUser> = {}) => ({
  id: "user-1",
  email: "buyer@example.test",
  name: "Buyer Example",
  role: "user",
  accountType: "buyer",
  capabilities: ["buy"],
  ...overrides,
}) as EasyRideUser;

describe("buyer and seller dashboard access", () => {
  it("keeps buyer dashboard access after seller approval grants both capabilities", () => {
    const approvedSeller = buyer({ accountType: "seller", capabilities: ["buy", "sell"] });
    expect(isBuyerAccount(approvedSeller)).toBe(true);
    expect(hasDashboardAccess(approvedSeller, ["buyer"])).toBe(true);
    expect(hasSellerAccess(approvedSeller)).toBe(true);
  });

  it("does not grant seller dashboard access from accountType alone", () => {
    const unapproved = buyer({ accountType: "seller", capabilities: ["buy"] });
    expect(isBuyerAccount(unapproved)).toBe(true);
    expect(hasSellerAccess(unapproved)).toBe(false);
    expect(hasDashboardAccess(unapproved, ["seller"])).toBe(false);
  });
});

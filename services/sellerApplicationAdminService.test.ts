import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));

vi.mock("@/lib/apiClient", () => ({ api: apiMocks }));

import { getSellerApplications, reviewSellerApplication } from "@/services/sellerApplicationAdminService";

describe("admin seller application API", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads applications with applicant details, decision history, and bounded pagination", async () => {
    apiMocks.get.mockResolvedValue({
      data: [{
        id: "507f1f77bcf86cd799439011",
        status: "pending",
        submissions: [{ contactPhone: "+27123456789", city: "Cape Town", country: "South Africa", about: "Private seller", submittedAt: "2026-11-27T08:00:00.000Z" }],
        history: [{ decision: "rejected", reason: "Please update your contact number.", reviewedAt: "2026-11-26T08:00:00.000Z", reviewerId: "admin-1" }],
        createdAt: "2026-11-26T08:00:00.000Z",
        updatedAt: "2026-11-27T08:00:00.000Z",
        applicant: { id: "user-1", firstName: "Avery", lastName: "Morgan", email: "avery@example.test", phoneNumber: null, createdAt: "2026-11-20T08:00:00.000Z" },
      }],
      meta: { page: 2, pageSize: 25, total: 31 },
    });

    const result = await getSellerApplications("pending", 2, 25);
    expect(result).toMatchObject({ page: 2, total: 31, applications: [{ status: "pending", applicant: { email: "avery@example.test" }, history: [{ decision: "rejected" }] }] });
    expect(apiMocks.get).toHaveBeenCalledWith("/admin/seller-applications?status=pending&page=2&pageSize=25");
  });

  it("requires a rejection reason and sends authorized review decisions to the backend", async () => {
    await expect(reviewSellerApplication("507f1f77bcf86cd799439011", "reject", " ")).rejects.toThrow("reason is required");
    expect(apiMocks.patch).not.toHaveBeenCalled();

    await reviewSellerApplication("507f1f77bcf86cd799439011", "reject", " Please update your contact number. ");
    expect(apiMocks.patch).toHaveBeenCalledWith("/admin/seller-applications/507f1f77bcf86cd799439011/review", {
      decision: "reject",
      reason: "Please update your contact number.",
    });
  });
});

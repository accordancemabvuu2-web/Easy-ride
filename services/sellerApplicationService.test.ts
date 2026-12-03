import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("@/lib/apiClient", () => ({ api: apiMocks }));

import { getMySellerApplication, submitSellerApplication } from "@/services/sellerApplicationService";

const application = {
  id: "seller-application-1",
  status: "pending",
  submissions: [{ contactPhone: "+27123456789", city: "Cape Town", country: "South Africa", about: "Selling my car", submittedAt: "2026-11-27T08:00:00.000Z" }],
  history: [],
  createdAt: "2026-11-27T08:00:00.000Z",
  updatedAt: "2026-11-27T08:00:00.000Z",
};

describe("seller application API service", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads application status from the authenticated backend account", async () => {
    apiMocks.get.mockResolvedValue({ success: true, data: application });
    await expect(getMySellerApplication()).resolves.toMatchObject({ id: application.id, status: "pending" });
    expect(apiMocks.get).toHaveBeenCalledWith("/seller-applications/me");
  });

  it("returns not applied only when the backend explicitly returns null", async () => {
    apiMocks.get.mockResolvedValue({ success: true, data: null });
    await expect(getMySellerApplication()).resolves.toBeNull();
  });

  it("validates and submits only supported application fields", async () => {
    apiMocks.post.mockResolvedValue({ success: true, data: application });
    await expect(submitSellerApplication({
      contactPhone: " +27 (12) 345-6789 ",
      city: " Cape Town ",
      country: " South Africa ",
      about: " Selling my car ",
    })).resolves.toMatchObject({ status: "pending" });
    expect(apiMocks.post).toHaveBeenCalledWith("/seller-applications", {
      contactPhone: "+27 (12) 345-6789",
      city: "Cape Town",
      country: "South Africa",
      about: "Selling my car",
    });
  });

  it("rejects invalid frontend fields before making a request", async () => {
    await expect(submitSellerApplication({ contactPhone: "123", city: "C", country: "South Africa" })).rejects.toThrow("valid contact phone");
    expect(apiMocks.post).not.toHaveBeenCalled();
  });
});

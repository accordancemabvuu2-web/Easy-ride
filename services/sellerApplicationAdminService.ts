import { api } from "@/lib/apiClient";
import { parseSellerApplication, type SellerApplication } from "@/services/sellerApplicationService";

export type SellerApplicationListStatus = "all" | "pending" | "approved" | "rejected";

export interface SellerApplicationsPage {
  applications: SellerApplication[];
  page: number;
  pageSize: number;
  total: number;
}

export async function getSellerApplications(
  status: SellerApplicationListStatus = "pending",
  page = 1,
  pageSize = 25,
): Promise<SellerApplicationsPage> {
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new Error("The seller application page is invalid.");
  }
  const response = await api.get<unknown>(
    `/admin/seller-applications?status=${status}&page=${page}&pageSize=${pageSize}`,
  );
  if (!Array.isArray(response.data)) throw new Error("The seller application response was invalid.");
  const meta = typeof response.meta === "object" && response.meta !== null ? response.meta as Record<string, unknown> : {};
  if (meta.page !== page || meta.pageSize !== pageSize || typeof meta.total !== "number" || meta.total < 0) {
    throw new Error("The seller application pagination was invalid.");
  }
  return { applications: response.data.map(parseSellerApplication), page, pageSize, total: meta.total };
}

export async function reviewSellerApplication(
  applicationId: string,
  decision: "approve" | "reject",
  reason?: string,
): Promise<void> {
  if (!/^[0-9a-f]{24}$/i.test(applicationId)) throw new Error("The seller application ID is invalid.");
  const normalizedReason = reason?.trim();
  if (decision === "reject" && !normalizedReason) throw new Error("A rejection reason is required.");
  if (normalizedReason && normalizedReason.length > 1000) throw new Error("The review reason must be 1,000 characters or fewer.");
  await api.patch(`/admin/seller-applications/${encodeURIComponent(applicationId)}/review`, {
    decision,
    ...(normalizedReason ? { reason: normalizedReason } : {}),
  });
}

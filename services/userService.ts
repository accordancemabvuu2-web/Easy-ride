import { api } from "@/lib/apiClient";

export async function updateCurrentUserProfile(payload: {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  preferredCurrency?: string;
  preferredLanguage?: string;
}): Promise<void> {
  await api.patch("/users/me", payload);
}

import { api } from "@/lib/apiClient";

export type SellerApplicationStatus = "pending" | "approved" | "rejected";
export type SellerApplicationDecision = "approved" | "rejected";

export interface SellerApplicationInput {
  contactPhone: string;
  city: string;
  country: string;
  about?: string;
}

export interface SellerApplicationSubmission extends SellerApplicationInput {
  submittedAt: string;
}

export interface SellerApplicationReview {
  decision: SellerApplicationDecision;
  reason: string | null;
  reviewedAt: string;
  reviewerId?: string;
}

export interface SellerApplication {
  id: string;
  status: SellerApplicationStatus;
  submissions: SellerApplicationSubmission[];
  history: SellerApplicationReview[];
  createdAt: string;
  updatedAt: string;
  applicant?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phoneNumber: string | null;
    createdAt: string | null;
  };
}

type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue {
  return typeof value === "object" && value !== null ? value as RecordValue : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function parseSellerApplication(value: unknown): SellerApplication {
  const record = asRecord(value);
  const id = record.id ?? record._id;
  if (
    typeof id !== "string" ||
    (record.status !== "pending" && record.status !== "approved" && record.status !== "rejected") ||
    !Array.isArray(record.submissions) ||
    !Array.isArray(record.history)
  ) {
    throw new Error("The seller application response was invalid.");
  }

  const submissions = record.submissions.map((value) => {
    const submission = asRecord(value);
    if (
      typeof submission.contactPhone !== "string" ||
      typeof submission.city !== "string" ||
      typeof submission.country !== "string" ||
      typeof submission.submittedAt !== "string"
    ) {
      throw new Error("The seller application submission was invalid.");
    }
    return {
      contactPhone: submission.contactPhone,
      city: submission.city,
      country: submission.country,
      about: asString(submission.about),
      submittedAt: submission.submittedAt,
    };
  });

  const history = record.history.map((value) => {
    const review = asRecord(value);
    if (
      (review.decision !== "approved" && review.decision !== "rejected") ||
      typeof review.reviewedAt !== "string"
    ) {
      throw new Error("The seller application review history was invalid.");
    }
    return {
      decision: review.decision as SellerApplicationDecision,
      reason: typeof review.reason === "string" ? review.reason : null,
      reviewedAt: review.reviewedAt,
      ...(typeof review.reviewerId === "string" ? { reviewerId: review.reviewerId } : {}),
    };
  });

  const applicantRecord = asRecord(record.applicant);
  const applicantId = applicantRecord.id ?? applicantRecord._id;
  const applicant = typeof applicantId === "string"
    ? {
        id: applicantId,
        firstName: asString(applicantRecord.firstName),
        lastName: asString(applicantRecord.lastName),
        email: typeof applicantRecord.email === "string" ? applicantRecord.email : null,
        phoneNumber: typeof applicantRecord.phoneNumber === "string" ? applicantRecord.phoneNumber : null,
        createdAt: typeof applicantRecord.createdAt === "string" ? applicantRecord.createdAt : null,
      }
    : undefined;

  return {
    id,
    status: record.status,
    submissions,
    history,
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
    ...(applicant ? { applicant } : {}),
  };
}

function normalizeInput(input: SellerApplicationInput): SellerApplicationInput {
  const contactPhone = input.contactPhone.trim();
  const digits = contactPhone.replace(/\D/g, "");
  const city = input.city.trim();
  const country = input.country.trim();
  const about = input.about?.trim() ?? "";
  if (!/^[+()\-\s\d]+$/.test(contactPhone) || digits.length < 7 || contactPhone.length > 32) {
    throw new Error("Enter a valid contact phone number with at least 7 digits.");
  }
  if (city.length < 2 || city.length > 100) throw new Error("Enter a city between 2 and 100 characters.");
  if (country.length < 2 || country.length > 100) throw new Error("Enter a country between 2 and 100 characters.");
  if (about.length > 1000) throw new Error("Your note must be 1,000 characters or fewer.");
  return { contactPhone, city, country, ...(about ? { about } : {}) };
}

export async function getMySellerApplication(): Promise<SellerApplication | null> {
  const response = await api.get<unknown>("/seller-applications/me");
  return response.data === null ? null : parseSellerApplication(response.data);
}

export async function submitSellerApplication(input: SellerApplicationInput): Promise<SellerApplication> {
  const response = await api.post<unknown>("/seller-applications", normalizeInput(input));
  return parseSellerApplication(response.data);
}

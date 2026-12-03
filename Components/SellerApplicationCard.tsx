"use client";

import { getMySellerApplication, submitSellerApplication, type SellerApplication, type SellerApplicationInput } from "@/services/sellerApplicationService";
import { formatDateTime } from "@/lib/format";
import { ArrowRight, Loader2, Store } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";

const fieldClass = "w-full rounded-xl border border-[#DCE5DF] bg-white px-4 py-3 text-sm outline-none focus:border-[#08784D] focus:ring-2 focus:ring-[#08784D]/10";

export default function SellerApplicationCard() {
  const { profile, refreshUser } = useAuth();
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [contactPhone, setContactPhone] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [about, setAbout] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getMySellerApplication();
      setApplication(result);
      const priorSubmission = result?.submissions.at(-1);
      if (result?.status === "rejected" && priorSubmission) {
        setContactPhone(priorSubmission.contactPhone);
        setCity(priorSubmission.city);
        setCountry(priorSubmission.country);
        setAbout(priorSubmission.about ?? "");
      }
      if (result?.status === "approved") {
        try {
          await refreshUser();
        } catch {
          setMessage("Seller approval is confirmed. Reload your dashboard if Seller Mode is not available yet.");
        }
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Seller application status could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setSubmitError(null);
    try {
      const result = await submitSellerApplication({ contactPhone, city, country, about } satisfies SellerApplicationInput);
      setApplication(result);
      setMessage("Your seller application was submitted. You can keep using your buyer dashboard while it is reviewed.");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "The seller application could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  const latestRejection = [...(application?.history ?? [])].reverse().find((entry) => entry.decision === "rejected");
  const sellerAccessActive = Boolean(profile?.accountType === "seller" && profile.capabilities?.includes("sell"));
  const visibleStatus = sellerAccessActive ? "approved" : application?.status;

  return (
    <section id="seller-application" aria-labelledby="seller-application-heading" className="mt-6 rounded-2xl border border-[#DCE5DF] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-[#08784D]"><Store size={20} aria-hidden="true" /></div>
          <div>
            <h2 id="seller-application-heading" className="text-lg font-black">Start selling on Easy Ride</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">Apply from this account. Your buyer tools remain available while administrators review your application.</p>
          </div>
        </div>
        {visibleStatus ? <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold capitalize ${visibleStatus === "approved" ? "bg-emerald-100 text-emerald-800" : visibleStatus === "rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>{sellerAccessActive ? "Seller access active" : visibleStatus}</span> : null}
      </div>

      {loading ? <div className="mt-5 flex items-center gap-2 text-sm text-gray-500" role="status"><Loader2 size={16} className="animate-spin" /> Loading application status…</div> : null}
      {loadError ? <div role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800"><p>{loadError}</p><button type="button" className="mt-2 font-bold underline" onClick={() => void load()}>Try again</button></div> : null}

      {!loading && !loadError && (sellerAccessActive || application?.status === "approved") ? (
        <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-bold">Seller Mode is active. Your buyer access is still available.</p>
          {message ? <p role="status" className="mt-2">{message}</p> : null}
          <Link href="/dashboard/seller" className="mt-3 inline-flex items-center gap-2 font-bold underline">Open seller dashboard <ArrowRight size={15} /></Link>
        </div>
      ) : null}

      {!loading && !loadError && !sellerAccessActive && application?.status === "pending" ? (
        <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Your application is awaiting admin approval.</p>
          <p className="mt-1">Submitted {application.submissions.at(-1)?.submittedAt ? formatDateTime(application.submissions.at(-1)!.submittedAt) : "recently"}. We will update this status after review.</p>
          {message ? <p role="status" className="mt-2">{message}</p> : null}
          {latestRejection?.reason ? <p className="mt-3 border-t border-amber-200 pt-3"><strong>Previous review:</strong> {latestRejection.reason}</p> : null}
        </div>
      ) : null}

      {!loading && !loadError && !sellerAccessActive && (!application || application.status === "rejected") ? (
        <div className="mt-5">
          {application?.status === "rejected" ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-bold">Your application needs changes before approval.</p>
              <p className="mt-1">{latestRejection?.reason || "The administrator did not provide a reason."}</p>
            </div>
          ) : <p className="mb-4 text-sm text-gray-600">No seller application has been submitted for this account.</p>}
          {message ? <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p> : null}
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-gray-700">Contact phone
              <input required type="tel" minLength={7} maxLength={32} value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} className={`${fieldClass} mt-1.5`} placeholder="+27 12 345 6789" />
            </label>
            <label className="text-sm font-semibold text-gray-700">City
              <input required minLength={2} maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} className={`${fieldClass} mt-1.5`} placeholder="Your city" />
            </label>
            <label className="text-sm font-semibold text-gray-700">Country
              <input required minLength={2} maxLength={100} value={country} onChange={(event) => setCountry(event.target.value)} className={`${fieldClass} mt-1.5`} placeholder="Your country" />
            </label>
            <label className="text-sm font-semibold text-gray-700 sm:col-span-2">About your selling plans <span className="font-normal text-gray-500">(optional)</span>
              <textarea maxLength={1000} rows={3} value={about} onChange={(event) => setAbout(event.target.value)} className={`${fieldClass} mt-1.5`} placeholder="Tell us briefly what you plan to sell." />
            </label>
            {submitError ? <p role="alert" className="text-sm text-red-700 sm:col-span-2">{submitError}</p> : null}
            <button type="submit" disabled={submitting} className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-[#08784D] px-5 py-3 text-sm font-bold text-white hover:bg-[#063F2C] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2">
              {submitting ? <><Loader2 size={16} className="animate-spin" /> Sending application…</> : <>Submit seller application <ArrowRight size={16} /></>}
            </button>
          </form>
        </div>
      ) : null}

      {application?.history.length ? (
        <details className="mt-5 border-t border-[#DCE5DF] pt-4 text-sm">
          <summary className="cursor-pointer font-bold text-[#08784D]">Application review history ({application.history.length})</summary>
          <ol className="mt-3 space-y-2">
            {application.history.map((entry, index) => <li key={`${entry.reviewedAt}-${index}`} className="rounded-lg bg-gray-50 p-3"><span className="font-semibold capitalize">{entry.decision}</span> · {formatDateTime(entry.reviewedAt)}{entry.reason ? <p className="mt-1 text-gray-600">{entry.reason}</p> : null}</li>)}
          </ol>
        </details>
      ) : null}

    </section>
  );
}

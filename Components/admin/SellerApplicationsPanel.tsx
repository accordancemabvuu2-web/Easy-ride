"use client";

import Button from "@/Components/admin/Button";
import EmptyState from "@/Components/admin/EmptyState";
import Panel, { PanelHeader } from "@/Components/admin/Panel";
import { formatDateTime } from "@/lib/format";
import { getSellerApplications, reviewSellerApplication, type SellerApplicationListStatus } from "@/services/sellerApplicationAdminService";
import type { SellerApplication } from "@/services/sellerApplicationService";
import { Loader2, RefreshCw, UserRoundCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const PAGE_SIZE = 25;

export default function SellerApplicationsPanel() {
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [status, setStatus] = useState<SellerApplicationListStatus>("pending");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (nextPage = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setLoadError(null);
    try {
      const result = await getSellerApplications(status, nextPage, PAGE_SIZE);
      setApplications((current) => append ? [...current, ...result.applications] : result.applications);
      setPage(result.page);
      setTotal(result.total);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Seller applications could not be loaded.";
      setLoadError(message);
      if (append) toast.error(message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [status]);

  useEffect(() => { void load(); }, [load]);

  async function review(application: SellerApplication, decision: "approve" | "reject") {
    const applicantName = `${application.applicant?.firstName ?? "Seller"} ${application.applicant?.lastName ?? ""}`.trim();
    const reason = decision === "reject"
      ? window.prompt(`Enter the reason for rejecting ${applicantName}'s seller application:`)
      : undefined;
    if (decision === "reject" && !reason?.trim()) {
      if (reason !== null) toast.error("A rejection reason is required.");
      return;
    }
    if (decision === "approve" && !window.confirm(`Approve seller access for ${applicantName}? This will not publish any vehicle listings.`)) return;

    setBusyId(application.id);
    try {
      await reviewSellerApplication(application.id, decision, reason ?? undefined);
      toast.success(decision === "approve" ? "Seller application approved." : "Seller application rejected.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The seller review could not be saved.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-labelledby="seller-application-queue-title" className="space-y-4 border-t border-hairline pt-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="seller-application-queue-title" className="text-2xl font-black text-ink">Individual seller applications</h2>
          <p className="mt-1 text-sm text-subtle">Review applicant details and prior decisions. Approval grants seller access; vehicle listings still enter moderation separately.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold text-subtle">Status
            <select value={status} onChange={(event) => setStatus(event.target.value as SellerApplicationListStatus)} className="ml-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink">
              <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All</option>
            </select>
          </label>
          <Button type="button" variant="outline" onClick={() => void load()} disabled={loading || busyId !== null} aria-label="Refresh seller applications"><RefreshCw size={15} aria-hidden="true" /> Refresh</Button>
        </div>
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{total} {status === "all" ? "applications" : `${status} applications`}</p>

      {loadError ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p>{loadError}</p><Button type="button" variant="outline" className="mt-3" onClick={() => void load()}>Try again</Button></div> : null}
      {loading ? <div role="status" className="flex min-h-40 items-center justify-center text-subtle"><Loader2 className="animate-spin" size={25} /><span className="sr-only">Loading seller applications</span></div> : null}
      {!loading && !loadError && applications.length === 0 ? <EmptyState icon={UserRoundCheck} title={`No ${status === "all" ? "seller" : status} applications`} message="Seller applications will be listed here when available." /> : null}

      {!loading && !loadError ? <div className="space-y-4">
        {applications.map((application) => {
          const submission = application.submissions.at(-1);
          const applicantName = `${application.applicant?.firstName ?? "Unknown applicant"} ${application.applicant?.lastName ?? ""}`.trim();
          return <Panel key={application.id} aria-label={`Seller application from ${applicantName}`}>
            <PanelHeader title={applicantName} count={<span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${application.status === "approved" ? "bg-emerald-100 text-emerald-900" : application.status === "rejected" ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"}`}>{application.status}</span>} />
            <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0 space-y-4 text-sm">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div><dt className="text-xs font-semibold uppercase tracking-wide text-subtle">Account email</dt><dd className="mt-1 break-all text-ink">{application.applicant?.email ?? "Not available"}</dd></div>
                  <div><dt className="text-xs font-semibold uppercase tracking-wide text-subtle">Contact phone</dt><dd className="mt-1 break-words text-ink">{submission?.contactPhone ?? "Not supplied"}</dd></div>
                  <div><dt className="text-xs font-semibold uppercase tracking-wide text-subtle">Location</dt><dd className="mt-1 text-ink">{submission ? `${submission.city}, ${submission.country}` : "Not supplied"}</dd></div>
                  <div><dt className="text-xs font-semibold uppercase tracking-wide text-subtle">Last submitted</dt><dd className="mt-1 text-ink">{submission ? formatDateTime(submission.submittedAt) : "—"}</dd></div>
                </dl>
                <div><p className="text-xs font-semibold uppercase tracking-wide text-subtle">Seller information</p><p className="mt-1 whitespace-pre-wrap break-words text-ink">{submission?.about || "No additional information supplied."}</p></div>
                {application.history.length ? <details className="rounded-lg bg-gray-50 p-3"><summary className="cursor-pointer font-semibold">Application history ({application.submissions.length} submissions, {application.history.length} decisions)</summary><div className="mt-3 space-y-3">
                  {application.submissions.map((item, index) => <div key={`${item.submittedAt}-${index}`} className="border-l-2 border-gray-300 pl-3"><p className="font-semibold">Submission {index + 1} · {formatDateTime(item.submittedAt)}</p><p className="text-gray-600">{item.city}, {item.country} · {item.contactPhone}</p>{item.about ? <p className="text-gray-600">{item.about}</p> : null}</div>)}
                  {application.history.map((entry, index) => <div key={`${entry.reviewedAt}-${index}`} className="border-l-2 border-amber-300 pl-3"><p className="font-semibold capitalize">{entry.decision} · {formatDateTime(entry.reviewedAt)}</p>{entry.reason ? <p className="text-gray-600">{entry.reason}</p> : null}<p className="text-xs text-subtle">Reviewer: {entry.reviewerId ?? "Unavailable"}</p></div>)}
                </div></details> : null}
              </div>
              {application.status === "pending" ? <div className="flex flex-row gap-2 lg:flex-col lg:justify-center">
                <Button type="button" variant="primary" onClick={() => void review(application, "approve")} disabled={busyId !== null}>{busyId === application.id ? <Loader2 className="animate-spin" size={15} aria-hidden="true" /> : null} Approve</Button>
                <Button type="button" variant="danger" onClick={() => void review(application, "reject")} disabled={busyId !== null}>Reject</Button>
              </div> : null}
            </div>
          </Panel>;
        })}
        {applications.length < total ? <div className="flex justify-center"><Button type="button" variant="outline" onClick={() => void load(page + 1, true)} disabled={loadingMore}>{loadingMore ? "Loading…" : "Load more"}</Button></div> : null}
      </div> : null}
    </section>
  );
}

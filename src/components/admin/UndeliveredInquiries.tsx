"use client";

import { useState } from "react";
import { AdminSection } from "@/components/admin/MetricCard";
import { useAdminResource } from "@/components/admin/useAdminResource";
import { formatAdminActivityAt } from "@/lib/admin-ops/utils";
import type { UndeliveredInquiry } from "@/lib/quick-inquiry/core/undelivered";

/**
 * 이메일·텔레그램이 모두 실패해 보관된 문의(2026-12-06).
 * 서버(/api/admin/undelivered)가 관리자에게만 복호화해 보여 준다. 30일 뒤 자동으로 지워진다.
 */
export function UndeliveredInquiries() {
  const { data, error, reload } = useAdminResource<{
    configured: boolean;
    items: UndeliveredInquiry[];
  }>("/api/admin/undelivered");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function markDone(id: string) {
    if (!window.confirm("연락을 마쳤나요? 처리 완료로 지우면 내용을 다시 볼 수 없습니다.")) return;
    setBusyId(id);
    setActionError(null);
    const res = await fetch(`/api/admin/undelivered/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    setBusyId(null);
    if (!res.ok) {
      setActionError("지우지 못했습니다. 새로고침 후 다시 시도하세요.");
      return;
    }
    await reload();
  }

  const items = data?.items ?? [];

  return (
    <div id="undelivered">
      <AdminSection title={`전달되지 않은 문의${items.length ? ` ${items.length}건` : ""}`}>
        {error && !data ? (
          <p className="admin-empty">불러오지 못했습니다: {error}</p>
        ) : !data ? (
          <p className="admin-empty">불러오는 중</p>
        ) : !data.configured ? (
          <p className="admin-alert admin-alert--info">
            보관함이 꺼져 있습니다. Cloudflare에 ADMIN_KV와 ADMIN_SESSION_SECRET(32자 이상)이 있어야 메일·텔레그램이 모두
            실패한 문의를 보관합니다.
          </p>
        ) : items.length === 0 ? (
          <p className="admin-empty">없음 — 메일·텔레그램이 모두 실패한 문의만 여기에 남습니다.</p>
        ) : (
          <>
            <p className="admin-alert admin-alert--critical">
              손님 화면에는 &lsquo;접수됐지만 확인이 늦어질 수 있다&rsquo;고 안내됐습니다. 먼저 연락한 뒤 처리 완료를
              누르세요. 보관 30일이 지나면 자동으로 지워집니다.
            </p>
            {actionError ? <p className="admin-alert admin-alert--critical">{actionError}</p> : null}
            <ul className="admin-undelivered">
              {items.map((item) => {
                const when = formatAdminActivityAt(item.at);
                const q = item.inquiry;
                return (
                  <li key={item.id} className="admin-panel">
                    <p className="admin-summary">
                      <strong title={when.title}>
                        {when.dateLabel} {when.timeLabel}
                      </strong>
                      {" · "}
                      {item.reason === "no_channel" ? "전달 채널 미설정" : "메일·텔레그램 전송 실패"}
                    </p>
                    {q ? (
                      <>
                        <p>
                          연락처:{" "}
                          <a href={q.contactKind === "email" ? `mailto:${q.contact}` : `tel:${q.contact.replace(/[^\d+]/g, "")}`}>
                            {q.contact}
                          </a>
                          {q.receiptEmail ? ` · 확인 메일 ${q.receiptEmail}` : ""}
                        </p>
                        <p className="admin-muted">
                          유입 페이지: {q.pageTitle}
                          {q.pageUrl ? ` (${q.pageUrl})` : ""}
                        </p>
                        <pre className="admin-undelivered__message">{q.message}</pre>
                      </>
                    ) : (
                      <p className="admin-alert admin-alert--info">
                        내용을 풀지 못했습니다(ADMIN_SESSION_SECRET이 바뀐 경우). 처리 완료로 지워도 됩니다.
                      </p>
                    )}
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary"
                      disabled={busyId === item.id}
                      onClick={() => void markDone(item.id)}
                    >
                      {busyId === item.id ? "지우는 중" : "처리 완료"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </AdminSection>
    </div>
  );
}

"use client";

import { InquiryFailureFallback } from "@/components/conversion/InquiryFailureFallback";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { InquiryAltChannels } from "@/components/conversion/InquiryAltChannels";
import { NaverSmartPlaceCta } from "@/components/cta/NaverSmartPlaceCta";
import { InquiryDeliverySuccess } from "@/components/quick-inquiry/InquiryDeliverySuccess";
import {
  isTurnstileConfigured,
  TurnstileWidget,
} from "@/components/quick-inquiry/TurnstileWidget";
import { trackB2BEvent } from "@/lib/analytics/track-b2b";
import {
  PARTNER_OPTIONS,
  PREP_STAGE_OPTIONS,
  SERVICE_OPTIONS,
  SIZE_BAND_OPTIONS,
  partnerLabel,
  serviceLabel,
} from "@/lib/b2b/options";
import type {
  PartnerType,
  PrepStage,
  ProjectSizeBand,
  ServiceType,
} from "@/lib/b2b/types";
import {
  clientParseContact,
  submitQuickInquiry,
} from "@/lib/quick-inquiry/client";
import { HONEYPOT_FIELD } from "@/lib/quick-inquiry/shared";
import { PrivacyConsentLabel } from "@/components/legal/PrivacyConsentLabel";
import { Button } from "@/components/ui/Button";
import {
  FormAlert,
  FormCheck,
  FormField,
  SelectInput,
  TextArea,
  TextInput,
  useFocusFirstInvalid,
} from "@/components/ui/form";

type FormState = {
  partner: PartnerType | "";
  service: ServiceType | "";
  name: string;
  phone: string;
  email: string;
  summary: string;
  agreed: boolean;
  orgName: string;
  role: string;
  location: string;
  registryOffice: string;
  sizeBand: ProjectSizeBand | "";
  buildingType: string;
  dongCount: string;
  unitCount: string;
  desiredDate: string;
  deadline: string;
  prepStage: PrepStage | "";
  trustRelated: string;
  loanRelated: string;
  recurring: string;
  preferredContact: string;
  contactTime: string;
  extra: string;
  receiptDate: string;
  correctionStatus: string;
  deliveryMethod: string;
  listingFile: string;
  followOnRegs: string;
  agencyType: string;
  bidRelated: string;
  quoteDeadline: string;
};

const initial: FormState = {
  partner: "",
  service: "",
  name: "",
  phone: "",
  email: "",
  summary: "",
  agreed: false,
  orgName: "",
  role: "",
  location: "",
  registryOffice: "",
  sizeBand: "",
  buildingType: "",
  dongCount: "",
  unitCount: "",
  desiredDate: "",
  deadline: "",
  prepStage: "",
  trustRelated: "",
  loanRelated: "",
  recurring: "",
  preferredContact: "",
  contactTime: "",
  extra: "",
  receiptDate: "",
  correctionStatus: "",
  deliveryMethod: "",
  listingFile: "",
  followOnRegs: "",
  agencyType: "",
  bidRelated: "",
  quoteDeadline: "",
};

function buildBody(form: FormState): string {
  return [
    "[다옴법무사사무소 협업·프로젝트 문의]",
    `문의자 유형: ${partnerLabel(form.partner) || "미선택"}`,
    `업무 유형: ${serviceLabel(form.service) || "미선택"}`,
    `담당자: ${form.name}`,
    `전화: ${form.phone || "미기재"}`,
    `이메일: ${form.email || "미기재"}`,
    `회사·기관·사무소: ${form.orgName || "미기재"}`,
    `직책: ${form.role || "미기재"}`,
    `소재지: ${form.location || "미기재"}`,
    `관할 등기소: ${form.registryOffice || "미기재"}`,
    `예상 건수: ${form.sizeBand || "미선택"}`,
    `건물 유형: ${form.buildingType || "미기재"}`,
    `동 수: ${form.dongCount || "미기재"}`,
    `호실 수: ${form.unitCount || "미기재"}`,
    `희망 일정: ${form.desiredDate || "미기재"}`,
    `잔금·사용승인·마감: ${form.deadline || "미기재"}`,
    `준비 단계: ${form.prepStage || "미선택"}`,
    `신탁 여부: ${form.trustRelated || "미기재"}`,
    `담보대출 여부: ${form.loanRelated || "미기재"}`,
    `반복 의뢰: ${form.recurring || "미기재"}`,
    `선호 연락: ${form.preferredContact || "미기재"}`,
    `연락 가능 시간: ${form.contactTime || "미기재"}`,
    `접수 희망일: ${form.receiptDate || "미기재"}`,
    `보정 여부: ${form.correctionStatus || "미기재"}`,
    `원본 전달 방식: ${form.deliveryMethod || "미기재"}`,
    `목록 파일: ${form.listingFile || "미기재"}`,
    `후속 등기: ${form.followOnRegs || "미기재"}`,
    `기관 유형: ${form.agencyType || "미기재"}`,
    `입찰·용역: ${form.bidRelated || "미기재"}`,
    `견적 기한: ${form.quoteDeadline || "미기재"}`,
    "",
    "문의 내용:",
    form.summary,
    "",
    "추가 설명:",
    form.extra || "없음",
    "",
    "※ 주민등록번호·인감·등기필정보·금융정보 등 민감서류는 보내지 마세요.",
  ].join("\n");
}

function resolveContact(phone: string, email: string): string | null {
  const phoneParsed = clientParseContact(phone);
  if (phoneParsed) return phone.trim();
  const emailParsed = clientParseContact(email);
  if (emailParsed) return email.trim();
  return null;
}

function mapTypeParam(raw: string | null): Partial<FormState> {
  if (!raw) return {};
  const map: Record<string, Partial<FormState>> = {
    delegation: { service: "delegation" },
    recurring: { service: "other", recurring: "예" },
    urgent: { prepStage: "urgent" },
    project: { service: "bulk" },
    quote: { service: "quote" },
    "local-support": { service: "delegation" },
  };
  return map[raw] ?? {};
}

function mapFromSearchParams(
  searchParams: URLSearchParams | { get: (key: string) => string | null },
): Partial<FormState> {
  const partner = searchParams.get("partner") as PartnerType | null;
  const service = searchParams.get("service") as ServiceType | null;
  const type = searchParams.get("type");
  const fromType = mapTypeParam(type);
  return {
    ...fromType,
    partner:
      partner && PARTNER_OPTIONS.some((o) => o.value === partner)
        ? partner
        : undefined,
    service:
      service && SERVICE_OPTIONS.some((o) => o.value === service)
        ? service
        : fromType.service,
  };
}

export function ProjectBriefForm({ sourcePage = "협업문의" }: { sourcePage?: string }) {
  const searchParams = useSearchParams();
  const formId = useId();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<FormState>(() => ({
    ...initial,
    ...mapFromSearchParams(searchParams),
  }));
  const [submitted, setSubmitted] = useState(false);
  const [queued, setQueued] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorSummary, setErrorSummary] = useState<string | null>(null);
  const [deliveryFailed, setDeliveryFailed] = useState(false);
  const [token, setToken] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const startedRef = useRef(false);
  const [showErrors, setShowErrors] = useState(false);
  const [formRef, focusFirstInvalid] = useFocusFirstInvalid<HTMLFormElement>();

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackB2BEvent("project_brief_start", {
      source_page: sourcePage,
      category: form.partner === "public" ? "PUBLIC_SECTOR" : undefined,
      partner_type: form.partner || undefined,
    });
  }, [sourcePage, form.partner]);

  const pageMeta = useMemo(() => {
    if (typeof window === "undefined") {
      return {
        pageTitle: `협업문의 · ${sourcePage}`,
        pageUrl: "https://다옴법무사사무소.kr/협업문의",
      };
    }
    return {
      pageTitle: document.title || `협업문의 · ${sourcePage}`,
      pageUrl: window.location.href,
    };
  }, [sourcePage]);

  const step1Errors = {
    partner: form.partner === "" ? "문의자 유형을 골라 주세요." : undefined,
    service: form.service === "" ? "업무 유형을 골라 주세요." : undefined,
    name: form.name.trim() ? undefined : "성명 또는 담당자명을 적어 주세요.",
    contact: resolveContact(form.phone, form.email)
      ? undefined
      : "회신받을 전화번호 또는 이메일을 확인해 주세요.",
    summary:
      form.summary.trim().length >= 5
        ? undefined
        : "문의 내용을 다섯 글자 이상 적어 주세요.",
    agreed: form.agreed ? undefined : "개인정보 수집·이용에 동의해 주세요.",
  };
  const step1ErrorCount = Object.values(step1Errors).filter(Boolean).length;
  const step1Valid = step1ErrorCount === 0;
  /** 한 번 막힌 뒤부터 칸마다 오류를 보인다(처음부터 빨간 칸으로 맞이하지 않는다) */
  const fieldErrors: Partial<typeof step1Errors> = showErrors ? step1Errors : {};

  function blockStep1() {
    setStep(1);
    setShowErrors(true);
    setErrorSummary(null);
    focusFirstInvalid();
  }

  const handleTurnstileToken = useCallback((nextToken: string) => {
    setToken(nextToken);
    if (nextToken) setErrorSummary(null);
  }, []);

  const handleTurnstileError = useCallback(() => {
    setErrorSummary("보안 확인을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.");
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function goStep2() {
    if (!step1Valid) {
      blockStep1();
      return;
    }
    setErrorSummary(null);
    setStep(2);
    trackB2BEvent("project_brief_step_complete", {
      source_page: sourcePage,
      category: form.partner === "public" ? "PUBLIC_SECTOR" : undefined,
      partner_type: form.partner || undefined,
      service_type: form.service || undefined,
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const contact = resolveContact(form.phone, form.email);
    if (!step1Valid || !contact) {
      blockStep1();
      return;
    }
    if (isTurnstileConfigured() && !token) {
      setErrorSummary("보안 확인을 완료해 주세요.");
      focusFirstInvalid();
      return;
    }

    setSubmitting(true);
    setErrorSummary(null);
    setDeliveryFailed(false);

    trackB2BEvent("project_brief_submit", {
      source_page: sourcePage,
      category: form.partner === "public" ? "PUBLIC_SECTOR" : undefined,
      partner_type: form.partner || undefined,
      service_type: form.service || undefined,
      lead_size_band: form.sizeBand || undefined,
      urgency_band: form.prepStage === "urgent" ? "urgent" : undefined,
    });

    try {
      const result = await submitQuickInquiry({
        message: buildBody(form),
        contact,
        consent: form.agreed,
        turnstileToken: token,
        website: honeypot,
        pageTitle: pageMeta.pageTitle,
        pageUrl: pageMeta.pageUrl,
        analyticsMeta: {
          kind: "collaboration",
          field: String(form.service || form.partner || "").slice(0, 40),
        },
      });

      if (result.ok) {
        setQueued(Boolean(result.queued));
        setSubmitted(true);
        setToken("");
        setResetSignal((n) => n + 1);
        return;
      }

      setErrorSummary(result.message);
      focusFirstInvalid();
      // 연락처·필수 항목처럼 고칠 수 있는 오류가 아니면(보안 확인·전달 실패 등) 대체 채널을 보여 준다
      setDeliveryFailed(result.field !== "contact" && result.field !== "consent" && result.field !== "message");
      setToken("");
      setResetSignal((n) => n + 1);
    } catch {
      setErrorSummary(
        "네트워크 연결을 확인해 주세요. 작성하신 내용은 그대로 유지됩니다.",
      );
      setDeliveryFailed(true);
      focusFirstInvalid();
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    const detailParts = [
      serviceLabel(form.service),
      partnerLabel(form.partner),
    ].filter(Boolean);
    return (
      <div id="project-brief">
        <InquiryDeliverySuccess
          title="협업 문의가 정상적으로 전달되었습니다"
          queued={queued}
          description="남겨주신 프로젝트 요약을 확인한 뒤 담당자가 연락드립니다. 메일 앱을 열 필요 없이 사무소로 바로 전달됩니다."
          detail={detailParts.join(" · ") || undefined}
          secondaryHref="/법무사협업"
          secondaryLabel="협업 안내로 돌아가기"
          resetLabel="새 협업 문의 작성"
          onReset={() => {
            setSubmitted(false);
            setStep(1);
            setForm({ ...initial, ...mapFromSearchParams(searchParams) });
            setErrorSummary(null);
            setShowErrors(false);
            setHoneypot("");
            setToken("");
            setResetSignal((n) => n + 1);
          }}
        />
      </div>
    );
  }

  const showDelegation =
    form.service === "delegation" || form.service === "receipt-correction";
  const showPreservation = form.service === "preservation";
  const showBulk = form.service === "bulk";
  const showPublic = form.service === "public" || form.partner === "public";

  return (
    <form
      ref={formRef}
      id="project-brief"
      onSubmit={(e) => void handleSubmit(e)}
      className="card-surface space-y-5 p-5 md:p-8"
      noValidate
      aria-labelledby="project-brief-title"
      aria-busy={submitting}
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy/70">
          이메일 문의 접수
        </p>
        <h2 id="project-brief-title" className="section-heading mt-1">
          협업·프로젝트 문의
        </h2>
        <p className="body-text mt-2 text-sm text-navy/75">
          기본 항목만 적고 ‘바로 메일 보내기’를 누르면 사무소 이메일로 바로
          전달됩니다. 메일 앱을 열 필요가 없고, 건물·일정 같은 상세정보는 원하실
          때만 더 적으시면 됩니다.
        </p>
        <p className="mt-2 text-xs text-navy/70" aria-live="polite">
          {step === 1 ? "기본 정보 입력 중" : "상세정보 입력 중 (선택 항목)"}
        </p>
      </div>

      {showErrors && !step1Valid ? (
        <FormAlert>
          확인이 필요한 칸이 {step1ErrorCount}곳 있습니다. 표시된 칸을 고쳐 주세요.
        </FormAlert>
      ) : errorSummary ? (
        <FormAlert>{errorSummary}</FormAlert>
      ) : null}
      {deliveryFailed ? <InquiryFailureFallback /> : null}

      {step === 1 ? (
        <fieldset className="space-y-4" disabled={submitting}>
          <legend className="sr-only">기본 정보</legend>
          <FormField label="문의자 유형" required error={fieldErrors.partner}>
            <SelectInput
              value={form.partner}
              onChange={(e) => update("partner", e.target.value as PartnerType)}
              required
            >
              <option value="">선택</option>
              {PARTNER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </FormField>
          <FormField label="업무 유형" required error={fieldErrors.service}>
            <SelectInput
              value={form.service}
              onChange={(e) => update("service", e.target.value as ServiceType)}
              required
            >
              <option value="">선택</option>
              {SERVICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </FormField>
          <FormField label="성명 또는 담당자명" required error={fieldErrors.name}>
            <TextInput
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              autoComplete="name"
              required
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="전화번호" error={fieldErrors.contact} hint="전화 또는 이메일 중 하나는 꼭 적어 주세요.">
              <TextInput
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                autoComplete="tel"
                inputMode="tel"
              />
            </FormField>
            <FormField label="이메일">
              <TextInput
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                autoComplete="email"
                aria-invalid={fieldErrors.contact ? true : undefined}
              />
            </FormField>
          </div>
          <FormField label="간단한 문의 내용" required error={fieldErrors.summary}>
            <TextArea
              value={form.summary}
              onChange={(e) => update("summary", e.target.value)}
              required
            />
          </FormField>
          <FormCheck
            checked={form.agreed}
            onChange={(e) => update("agreed", e.target.checked)}
            required
            error={fieldErrors.agreed}
          >
            <PrivacyConsentLabel
              lead="문의 처리를 위한"
              suffix="민감 원본서류는 초기 문의에 첨부하지 않습니다."
            />
          </FormCheck>
        </fieldset>
      ) : (
        <fieldset className="space-y-4" disabled={submitting}>
          <legend className="sr-only">2단계 선택 상세정보</legend>
          <p className="text-sm text-navy/70" aria-live="polite">
            아래는 선택 입력입니다. 해당되는 항목만 적어 주세요.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="회사·기관·사무소명">
              <TextInput
                value={form.orgName}
                onChange={(e) => update("orgName", e.target.value)}
              />
            </FormField>
            <FormField label="직책">
              <TextInput
                value={form.role}
                onChange={(e) => update("role", e.target.value)}
              />
            </FormField>
            <FormField label="부동산 소재지">
              <TextInput
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </FormField>
            <FormField label="예상 건수">
              <SelectInput
                value={form.sizeBand}
                onChange={(e) =>
                  update("sizeBand", e.target.value as ProjectSizeBand)
                }
              >
                <option value="">선택</option>
                {SIZE_BAND_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="희망 일정">
              <TextInput
                value={form.desiredDate}
                onChange={(e) => update("desiredDate", e.target.value)}
              />
            </FormField>
            <FormField label="잔금일·사용승인일·마감일">
              <TextInput
                value={form.deadline}
                onChange={(e) => update("deadline", e.target.value)}
              />
            </FormField>
            <FormField label="현재 준비 단계">
              <SelectInput
                value={form.prepStage}
                onChange={(e) => update("prepStage", e.target.value as PrepStage)}
              >
                <option value="">선택</option>
                {PREP_STAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="선호 연락 방법">
              <TextInput
                value={form.preferredContact}
                onChange={(e) => update("preferredContact", e.target.value)}
                placeholder="전화 / 카카오톡 / 이메일"
              />
            </FormField>
          </div>

          {showDelegation ? (
            <div className="grid gap-4 rounded-lg border border-beige-dark bg-beige/20 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-semibold text-navy">
                복대리·접수 관련
              </p>
              <FormField label="관할 등기소">
                <TextInput
                  value={form.registryOffice}
                  onChange={(e) => update("registryOffice", e.target.value)}
                />
              </FormField>
              <FormField label="접수 희망일">
                <TextInput
                  value={form.receiptDate}
                  onChange={(e) => update("receiptDate", e.target.value)}
                />
              </FormField>
              <FormField label="보정 여부">
                <TextInput
                  value={form.correctionStatus}
                  onChange={(e) => update("correctionStatus", e.target.value)}
                />
              </FormField>
              <FormField label="원본서류 전달 방식">
                <TextInput
                  value={form.deliveryMethod}
                  onChange={(e) => update("deliveryMethod", e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          {showPreservation ? (
            <div className="grid gap-4 rounded-lg border border-beige-dark bg-beige/20 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-semibold text-navy">
                보존등기 관련
              </p>
              <FormField label="건물 유형">
                <TextInput
                  value={form.buildingType}
                  onChange={(e) => update("buildingType", e.target.value)}
                />
              </FormField>
              <FormField label="동 수">
                <TextInput
                  value={form.dongCount}
                  onChange={(e) => update("dongCount", e.target.value)}
                />
              </FormField>
              <FormField label="호실 수">
                <TextInput
                  value={form.unitCount}
                  onChange={(e) => update("unitCount", e.target.value)}
                />
              </FormField>
              <FormField label="신탁 여부">
                <TextInput
                  value={form.trustRelated}
                  onChange={(e) => update("trustRelated", e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          {showBulk ? (
            <div className="grid gap-4 rounded-lg border border-beige-dark bg-beige/20 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-semibold text-navy">
                집단·대량등기 관련
              </p>
              <FormField label="목록 파일 보유 여부">
                <TextInput
                  value={form.listingFile}
                  onChange={(e) => update("listingFile", e.target.value)}
                />
              </FormField>
              <FormField label="후속 이전·설정·말소 여부">
                <TextInput
                  value={form.followOnRegs}
                  onChange={(e) => update("followOnRegs", e.target.value)}
                />
              </FormField>
              <FormField label="담보대출 여부">
                <TextInput
                  value={form.loanRelated}
                  onChange={(e) => update("loanRelated", e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          {showPublic ? (
            <div className="grid gap-4 rounded-lg border border-beige-dark bg-beige/20 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-semibold text-navy">
                공공기관 관련
              </p>
              <FormField label="기관 유형">
                <TextInput
                  value={form.agencyType}
                  onChange={(e) => update("agencyType", e.target.value)}
                />
              </FormField>
              <FormField label="계약·입찰 여부">
                <TextInput
                  value={form.bidRelated}
                  onChange={(e) => update("bidRelated", e.target.value)}
                />
              </FormField>
              <FormField label="견적 제출 기한">
                <TextInput
                  value={form.quoteDeadline}
                  onChange={(e) => update("quoteDeadline", e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          <FormField label="추가 설명">
            <TextArea
              value={form.extra}
              onChange={(e) => update("extra", e.target.value)}
            />
          </FormField>
        </fieldset>
      )}

      <div className="space-y-3 border-t border-beige-dark pt-4">
        <label className="inquiry-form__hp" htmlFor={`${formId}-hp`}>
          웹사이트
          <input
            id={`${formId}-hp`}
            name={HONEYPOT_FIELD}
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </label>

        <div>
          <TurnstileWidget
            onToken={handleTurnstileToken}
            onError={handleTurnstileError}
            resetSignal={resetSignal}
          />
        </div>

        {submitting ? (
          <p className="flex items-center gap-2 text-sm text-navy/70" aria-live="polite">
            <span className="inquiry-form__spinner" aria-hidden />
            문의 내용을 안전하게 전달하는 중입니다…
          </p>
        ) : null}

        {step === 1 ? (
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={submitting}>
              바로 메일 보내기
            </Button>
            <NaverSmartPlaceCta
              variant="reservation"
              placement="page_conversion"
              tone="brand"
              size="lg"
              label="네이버 예약하기"
              className="!rounded-lg px-6"
            />
            <Button variant="secondary" onClick={goStep2} disabled={submitting}>
              상세정보 더 적기(선택)
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setStep(1)} disabled={submitting}>
              이전
            </Button>
            <Button type="submit" loading={submitting}>
              메일 보내기
            </Button>
            <NaverSmartPlaceCta
              variant="reservation"
              placement="page_conversion"
              tone="brand"
              size="lg"
              label="네이버 예약하기"
              className="!rounded-lg px-6"
            />
          </div>
        )}
      </div>

      <InquiryAltChannels
        placement="page_conversion"
        pageSlug={sourcePage}
        title="메일 대신 바로 연락하셔도 됩니다"
        description="업무 종류·소재지·일정만 전화나 카카오톡, 네이버톡톡으로 먼저 말씀하셔도 됩니다. 안윤정 법무사가 직접 확인합니다."
      />

      <ul className="space-y-1 text-xs leading-relaxed text-navy/70">
        <li>제출하시면 사무소 이메일로 안전하게 전달됩니다.</li>
        <li>남겨 주신 내용은 사무소 담당자에게 메시지·이메일로 전달되며, 사이트 데이터베이스에는 따로 저장하지 않습니다(전달 장애 때만 암호화해 최대 30일 보관).</li>
        <li>초기 문의에는 민감한 원본서류를 첨부하지 마세요.</li>
      </ul>
    </form>
  );
}

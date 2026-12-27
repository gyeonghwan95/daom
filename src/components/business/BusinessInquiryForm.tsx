"use client";

import { InquiryFailureFallback } from "@/components/conversion/InquiryFailureFallback";
import { useCallback, useId, useMemo, useState } from "react";
import { InquiryAltChannels } from "@/components/conversion/InquiryAltChannels";
import { NaverSmartPlaceCta } from "@/components/cta/NaverSmartPlaceCta";
import { InquiryDeliverySuccess } from "@/components/quick-inquiry/InquiryDeliverySuccess";
import {
  isTurnstileConfigured,
  TurnstileWidget,
} from "@/components/quick-inquiry/TurnstileWidget";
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

const COMPANY_TYPES = [
  "중소기업",
  "스타트업·초기기업",
  "제조·산업단지",
  "유통·서비스",
  "공공기관 거래기업",
  "기타",
] as const;

const WORK_OPTIONS = [
  "법인설립",
  "임원변경",
  "본점이전",
  "목적·상호 변경",
  "증자·감자",
  "해산·청산",
  "기업 부동산등기",
  "근저당 설정·말소",
  "미수금 내용증명",
  "지급명령",
  "가압류·가처분 신청서류",
  "공탁",
  "공공기관 등기",
  "복대리·대량등기",
  "법인등기 정기점검",
  "기업 법률교육",
  "기타",
] as const;

type FormState = {
  companyName: string;
  contactName: string;
  department: string;
  phone: string;
  email: string;
  companyType: string;
  workType: string;
  deadline: string;
  documents: string;
  summary: string;
  agreed: boolean;
};

const initialState: FormState = {
  companyName: "",
  contactName: "",
  department: "",
  phone: "",
  email: "",
  companyType: "",
  workType: "",
  deadline: "",
  documents: "",
  summary: "",
  agreed: false,
};

type FieldErrors = {
  companyName?: string;
  contactName?: string;
  phone?: string;
  workType?: string;
  summary?: string;
  agreed?: string;
  turnstile?: string;
  form?: string;
};

function buildBody(form: FormState): string {
  return [
    "[다옴법무사사무소 기업 업무 문의]",
    `회사명: ${form.companyName}`,
    `담당자: ${form.contactName}`,
    `부서: ${form.department || "미기재"}`,
    `연락처: ${form.phone}`,
    `이메일: ${form.email || "미기재"}`,
    `기업 유형: ${form.companyType || "미선택"}`,
    `문의 업무: ${form.workType || "미선택"}`,
    `관련 기한: ${form.deadline || "미기재"}`,
    `보유 서류: ${form.documents || "미기재"}`,
    "",
    "문의 요약:",
    form.summary,
    "",
    "※ 주민등록번호·인감 비밀번호·인증서·통장 전체 사본은 보내지 마세요.",
  ].join("\n");
}

export function BusinessInquiryForm() {
  const formId = useId();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [queued, setQueued] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [token, setToken] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [formRef, focusFirstInvalid] = useFocusFirstInvalid<HTMLFormElement>();

  const pageMeta = useMemo(() => {
    if (typeof window === "undefined") {
      return {
        pageTitle: "기업업무문의",
        pageUrl: "https://다옴법무사사무소.kr/기업업무문의",
      };
    }
    return {
      pageTitle: document.title || "기업업무문의",
      pageUrl: window.location.href,
    };
  }, []);

  const handleTurnstileToken = useCallback((nextToken: string) => {
    setToken(nextToken);
    if (!nextToken) return;
    setErrors((prev) => {
      if (!prev.turnstile) return prev;
      const rest = { ...prev };
      delete rest.turnstile;
      return rest;
    });
  }, []);

  const handleTurnstileError = useCallback(() => {
    setErrors((prev) => ({
      ...prev,
      turnstile: "보안 확인을 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.",
    }));
  }, []);

  function validateLocal(): FieldErrors {
    const next: FieldErrors = {};
    if (!form.companyName.trim()) next.companyName = "회사명을 입력해 주세요.";
    if (!form.contactName.trim()) next.contactName = "담당자명을 입력해 주세요.";
    if (!clientParseContact(form.phone)) {
      next.phone = "전화번호 또는 이메일 형식을 확인해 주세요.";
    }
    if (!form.workType) next.workType = "문의 업무를 선택해 주세요.";
    if (form.summary.trim().length < 5) {
      next.summary = "문의 요약을 조금 더 구체적으로 적어 주세요.";
    }
    if (!form.agreed) {
      next.agreed = "개인정보 수집·이용에 동의해 주세요.";
    }
    if (isTurnstileConfigured() && !token) {
      next.turnstile = "보안 확인을 완료해 주세요.";
    }
    return next;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const localErrors = validateLocal();
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      focusFirstInvalid();
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const result = await submitQuickInquiry({
        message: buildBody(form),
        contact: form.phone.trim(),
        consent: form.agreed,
        turnstileToken: token,
        website: honeypot,
        pageTitle: pageMeta.pageTitle,
        pageUrl: pageMeta.pageUrl,
        analyticsMeta: {
          kind: "business",
          field: String(form.workType || "").slice(0, 40),
        },
        qualifyText: form.summary,
      });

      if (result.ok) {
        setQueued(Boolean(result.queued));
        setSubmitted(true);
        setToken("");
        setResetSignal((n) => n + 1);
        return;
      }

      const fieldErrors: FieldErrors = {};
      if (result.field === "contact") fieldErrors.phone = result.message;
      else if (result.field === "consent") fieldErrors.agreed = result.message;
      else if (result.field === "turnstile") fieldErrors.turnstile = result.message;
      else if (result.field === "message") fieldErrors.summary = result.message;
      else fieldErrors.form = result.message;
      setErrors(fieldErrors);
      focusFirstInvalid();
      setToken("");
      setResetSignal((n) => n + 1);
    } catch {
      setErrors({
        form: "네트워크 연결을 확인해 주세요. 작성하신 내용은 그대로 유지됩니다.",
      });
      focusFirstInvalid();
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <InquiryDeliverySuccess
        title="기업 업무 문의가 정상적으로 전달되었습니다"
        queued={queued}
        description="남겨주신 내용을 확인한 뒤 담당자가 연락드립니다. 메일 앱을 열 필요 없이 사무소로 바로 전달됩니다."
        detail={form.workType || undefined}
        secondaryHref="/부산기업법률자문"
        secondaryLabel="기업 등기·서류 안내 전체 보기"
        resetLabel="새 기업 문의 작성"
        onReset={() => {
          setSubmitted(false);
          setForm(initialState);
          setErrors({});
          setHoneypot("");
          setToken("");
          setResetSignal((n) => n + 1);
        }}
      />
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 rounded-2xl border border-beige-dark bg-white p-5 md:p-6"
      noValidate
      aria-busy={submitting}
    >
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy/70">
          이메일 문의 접수
        </p>
        <h2 className="text-lg font-semibold text-navy">기업 업무 문의</h2>
        <p className="text-sm text-navy/70">
          제출하시면 사무소 이메일로 안전하게 전달됩니다. 주민등록번호, 법인인감
          비밀번호, 금융·인증서 정보, 통장 전체 사본은 기재하지 마세요.
        </p>
      </header>

      {errors.form ? <FormAlert>{errors.form}</FormAlert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="회사명" required error={errors.companyName}>
          <TextInput
            required
            disabled={submitting}
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
        </FormField>
        <FormField label="담당자명" required error={errors.contactName}>
          <TextInput
            required
            disabled={submitting}
            value={form.contactName}
            onChange={(e) => setForm({ ...form, contactName: e.target.value })}
          />
        </FormField>
        <FormField label="부서" optional>
          <TextInput
            disabled={submitting}
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            placeholder="경영지원·총무·재무 등"
          />
        </FormField>
        <FormField label="연락처" required error={errors.phone}>
          <TextInput
            required
            disabled={submitting}
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </FormField>
        <FormField label="이메일" optional>
          <TextInput
            disabled={submitting}
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </FormField>
        <FormField label="기업 유형" optional>
          <SelectInput
            disabled={submitting}
            value={form.companyType}
            onChange={(e) => setForm({ ...form, companyType: e.target.value })}
          >
            <option value="">선택</option>
            {COMPANY_TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <FormField label="문의 업무" required error={errors.workType}>
          <SelectInput
            required
            disabled={submitting}
            value={form.workType}
            onChange={(e) => setForm({ ...form, workType: e.target.value })}
          >
            <option value="">선택</option>
            {WORK_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </SelectInput>
        </FormField>
        <FormField label="관련 기한" optional>
          <TextInput
            disabled={submitting}
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            placeholder="잔금일·임기만료·제출기한 등"
          />
        </FormField>
      </div>
      <FormField label="보유 서류" optional>
        <TextInput
          disabled={submitting}
          value={form.documents}
          onChange={(e) => setForm({ ...form, documents: e.target.value })}
          placeholder="등기부등본, 계약서, 세금계산서 등 (목록만)"
        />
      </FormField>
      <FormField label="문의 요약" required error={errors.summary}>
        <TextArea
          required
          disabled={submitting}
          rows={5}
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          placeholder="상황과 확인하고 싶은 점을 간단히 적어 주세요."
        />
      </FormField>
      <FormCheck
        required
        disabled={submitting}
        checked={form.agreed}
        onChange={(e) => setForm({ ...form, agreed: e.target.checked })}
        error={errors.agreed}
      >
        <PrivacyConsentLabel
          lead="상담 연락을 위한"
          suffix="민감정보는 제출하지 않습니다."
        />
      </FormCheck>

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

      {/* 사이트 키가 빌드에 없어도 실행 시점에 받아 표시한다. 끝내 없으면 위젯 자리에 대체 채널이 나온다 */}
      <div>
        <TurnstileWidget
          onToken={handleTurnstileToken}
          onError={handleTurnstileError}
          resetSignal={resetSignal}
        />
        {errors.turnstile ? (
          <div className="mt-2">
            <FormAlert>{errors.turnstile}</FormAlert>
          </div>
        ) : null}
      </div>

      {errors.form || errors.turnstile ? <InquiryFailureFallback /> : null}

      {submitting ? (
        <p className="flex items-center gap-2 text-sm text-navy/70" aria-live="polite">
          <span className="inquiry-form__spinner" aria-hidden />
          문의 내용을 안전하게 전달하는 중입니다…
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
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
      </div>

      <InquiryAltChannels
        placement="page_conversion"
        pageSlug="기업업무문의"
        title="메일 대신 바로 연락하셔도 됩니다"
        description="회사명과 문의 업무만 전화나 카카오톡, 네이버톡톡으로 먼저 말씀하셔도 됩니다. 담당 법무사가 직접 확인합니다."
      />
    </form>
  );
}


"use client";

import { InquiryQueuedNote } from "@/components/quick-inquiry/InquiryQueuedNote";
import { InquiryFailureFallback } from "@/components/conversion/InquiryFailureFallback";
import { PostInquiryNextSteps } from "@/components/consultation/PostInquiryNextSteps";
import { PostInquiryPhoneCta } from "@/components/consultation/PostInquiryPhoneCta";
import { useCallback, useState, type FormEvent } from "react";
import { getContactInfo, getPhoneHref } from "@/lib/contact";
import { submitQuickInquiry, clientParseContact } from "@/lib/quick-inquiry/client";
import { quickInquiryCopy as copy } from "@/lib/quick-inquiry/copy";
import { useConsultationAvailability } from "@/hooks/useConsultationAvailability";
import {
  HONEYPOT_FIELD,
  MESSAGE_MAX,
  MESSAGE_MIN,
} from "@/lib/quick-inquiry/shared";
import { TurnstileWidget, isTurnstileConfigured } from "./TurnstileWidget";
import { useDialogIds } from "./useDialogA11y";
import { PrivacyConsentLabel } from "@/components/legal/PrivacyConsentLabel";
import { useFocusFirstInvalid } from "@/components/ui/form/useFocusFirstInvalid";

type QuickInquiryFormProps = {
  pageTitle: string;
  pageUrl: string;
  onSuccess?: () => void;
  onClose?: () => void;
  variant?: "panel" | "inline";
};

type FieldErrors = {
  message?: string;
  contact?: string;
  consent?: string;
  turnstile?: string;
  form?: string;
};

export function QuickInquiryForm({
  pageTitle,
  pageUrl,
  onSuccess,
  onClose,
  variant = "panel",
}: QuickInquiryFormProps) {
  const ids = useDialogIds();
  const { phone, kakao } = getContactInfo();
  const { isOpen, isResolved } = useConsultationAvailability();
  const phoneReady = Boolean(phone) && isResolved && isOpen;
  const phoneHref = phoneReady && phone ? getPhoneHref(phone) : kakao || "/contact";

  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [queued, setQueued] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formRef, focusFirstInvalid] = useFocusFirstInvalid<HTMLFormElement>();

  const resetForm = useCallback(() => {
    setMessage("");
    setContact("");
    setConsent(false);
    setHoneypot("");
    setToken("");
    setErrors({});
    setResetSignal((n) => n + 1);
  }, []);

  const validateLocal = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < MESSAGE_MIN) {
      next.message = "문의 내용을 조금 더 구체적으로 적어 주세요.";
    } else if (trimmedMessage.length > MESSAGE_MAX) {
      next.message = "문의 내용이 너무 깁니다. 조금 줄여 주세요.";
    }
    if (!clientParseContact(contact)) {
      next.contact = "전화번호 또는 이메일 형식을 확인해 주세요.";
    }
    if (!consent) {
      next.consent = "개인정보 수집·이용에 동의해 주세요.";
    }
    if (isTurnstileConfigured() && !token) {
      next.turnstile = "보안 확인을 완료해 주세요.";
    }
    return next;
  };

  const onSubmit = async (event: FormEvent) => {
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
        message,
        contact,
        consent,
        turnstileToken: token,
        website: honeypot,
        pageTitle,
        pageUrl,
        analyticsMeta: { kind: "inquiry" },
        qualifyText: message,
      });

      if (result.ok) {
        setQueued(Boolean(result.queued));
        setDone(true);
        resetForm();
        onSuccess?.();
        return;
      }

      const fieldErrors: FieldErrors = {};
      if (result.field === "message") fieldErrors.message = result.message;
      else if (result.field === "contact") fieldErrors.contact = result.message;
      else if (result.field === "consent") fieldErrors.consent = result.message;
      else if (result.field === "turnstile") fieldErrors.turnstile = result.message;
      else {
        fieldErrors.form = result.message;
        // 설정·전송 오류 상세(hint)는 고객 화면에 보이지 않고 콘솔에만 남긴다.
        if ("hint" in result && result.hint) console.warn("[quick-inquiry]", result.hint);
      }
      setErrors(fieldErrors);
      focusFirstInvalid();
      setResetSignal((n) => n + 1);
      setToken("");
    } catch {
      setErrors({
        form: "네트워크 연결을 확인해 주세요. 작성하신 내용은 그대로 유지됩니다.",
      });
      focusFirstInvalid();
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="quick-inquiry__success" role="status" aria-live="polite">
        <div className="quick-inquiry__success-badge" aria-hidden>
          <svg
            className="quick-inquiry__success-check"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.12" />
            <path
              d="M7.5 12.5l3 3 6-6.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h3 className="quick-inquiry__success-title">{copy.successTitle}</h3>
        {queued ? <InquiryQueuedNote className="quick-inquiry__success-text" /> : null}
        <PostInquiryNextSteps />
        <PostInquiryPhoneCta
          className="quick-inquiry__success-phone-card"
          hintClassName="quick-inquiry__success-phone-hint"
          buttonClassName="btn-primary quick-inquiry__success-call"
          phoneNumClassName="quick-inquiry__success-phone-num"
        />
        <div className="quick-inquiry__success-actions">
          {onClose ? (
            <button
              type="button"
              className="font-medium text-navy underline decoration-navy/25 underline-offset-4"
              onClick={onClose}
            >
              {copy.close}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      className={`quick-inquiry__form quick-inquiry__form--${variant}`}
      onSubmit={onSubmit}
      noValidate
    >
      <div className="quick-inquiry__fields">
        <div className="quick-inquiry__field">
          <label htmlFor={ids.messageId} className="quick-inquiry__label">
            {copy.messageLabel}
          </label>
          <textarea
            id={ids.messageId}
            name="message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={copy.messagePlaceholder}
            className="quick-inquiry__textarea"
            aria-invalid={Boolean(errors.message)}
            aria-describedby={`${ids.cautionId}${errors.message ? ` ${ids.errorId}-message` : ""}`}
            maxLength={MESSAGE_MAX + 50}
            disabled={submitting}
            required
          />
          {errors.message ? (
            <p id={`${ids.errorId}-message`} className="quick-inquiry__error" role="alert">
              {errors.message}
            </p>
          ) : null}
        </div>

        <div className="quick-inquiry__field">
          <label htmlFor={ids.contactId} className="quick-inquiry__label">
            {copy.contactLabel}
          </label>
          <input
            id={ids.contactId}
            name="contact"
            type="text"
            inputMode="email"
            autoComplete="tel"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={copy.contactPlaceholder}
            className="quick-inquiry__input"
            aria-invalid={Boolean(errors.contact)}
            aria-describedby={errors.contact ? `${ids.errorId}-contact` : undefined}
            disabled={submitting}
            required
          />
          {errors.contact ? (
            <p id={`${ids.errorId}-contact`} className="quick-inquiry__error" role="alert">
              {errors.contact}
            </p>
          ) : null}
        </div>

        <p id={ids.cautionId} className="quick-inquiry__caution">
          {copy.caution}
        </p>

        <div className="quick-inquiry__consent">
          <input
            id={ids.consentId}
            name="consent"
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="quick-inquiry__checkbox"
            disabled={submitting}
            aria-invalid={Boolean(errors.consent)}
          />
          <label htmlFor={ids.consentId} className="quick-inquiry__consent-label">
            <PrivacyConsentLabel linkClassName="font-medium underline underline-offset-2" />
          </label>
        </div>
        {errors.consent ? (
          <p className="quick-inquiry__error" role="alert">
            {errors.consent}
          </p>
        ) : null}

        {/* honeypot */}
        <div className="quick-inquiry__hp" aria-hidden="true">
          <label htmlFor={`${ids.messageId}-hp`}>회사 웹사이트</label>
          <input
            id={`${ids.messageId}-hp`}
            name={HONEYPOT_FIELD}
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <TurnstileWidget
          onToken={setToken}
          onError={() =>
            setErrors((prev) => ({
              ...prev,
              turnstile: "보안 확인을 불러오지 못했습니다.",
            }))
          }
          resetSignal={resetSignal}
        />
        {errors.turnstile ? (
          <p className="quick-inquiry__error" role="alert">
            {errors.turnstile}
          </p>
        ) : null}

        <div aria-live="polite" className="sr-only">
          {submitting ? copy.submitting : ""}
        </div>

        {errors.form ? (
          <div className="quick-inquiry__form-error" role="alert" data-form-alert tabIndex={-1}>
            <p>{errors.form}</p>
            <a
              href={phoneHref}
              className="btn-secondary mt-3 inline-flex min-h-11 items-center justify-center"
              {...(!phoneReady && kakao
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {phoneReady ? copy.callNow : kakao ? "카카오톡으로 문의하기" : "문의 페이지로 이동"}
            </a>
          </div>
        ) : null}
        {errors.form || errors.turnstile ? (
          <InquiryFailureFallback className="mt-3" reason={errors.form ? "delivery" : "turnstile"} />
        ) : null}
      </div>

      <div className="quick-inquiry__footer">
        <button
          type="submit"
          className="btn-primary quick-inquiry__submit"
          disabled={submitting}
        >
          {submitting ? copy.submitting : copy.submit}
        </button>
      </div>
    </form>
  );
}

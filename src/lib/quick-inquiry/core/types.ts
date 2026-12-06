export type ContactKind = "phone" | "email";

export type QuickInquiryPayload = {
  message: string;
  contact: string;
  consent: boolean;
  turnstileToken: string;
  /** honeypot — must be empty */
  website?: string;
  pageTitle?: string;
  pageUrl?: string;
  pagePath?: string;
  /** 신청자가 접수 확인 메일을 원할 때만 */
  receiptEmail?: string;
};

export type ValidatedInquiry = {
  message: string;
  contact: string;
  contactKind: ContactKind;
  pageTitle: string;
  pageUrl: string;
  receiptEmail?: string;
};

export type InquiryResult =
  | {
      ok: true;
      channels: ("telegram" | "email")[];
      receiptSent?: boolean;
      /** 이메일·텔레그램이 모두 실패해 미전달 보관함에 저장됨 — 확인이 늦어질 수 있다 */
      queued?: boolean;
    }
  | {
      ok: false;
      code:
        | "method_not_allowed"
        | "invalid_json"
        | "validation"
        | "honeypot"
        | "turnstile"
        | "origin"
        | "rate_limit"
        | "duplicate"
        | "no_channel"
        | "delivery_failed";
      message: string;
      field?: "message" | "contact" | "consent" | "turnstile" | "receiptEmail";
      /** 운영 진단용 짧은 힌트 (비밀·개인정보 없음) */
      hint?: string;
    };

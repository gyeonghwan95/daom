import { normalizeSenderAddress, type DeliveryAttempt, type NotifyEnv } from "./notify";
import { formatKstNow } from "./sanitize";

/**
 * 이 폴더는 빌드 때 functions/_lib 로 복사되어 Pages Functions에서도 돌아가므로 @/lib 를 import할 수 없다.
 * 사무소 정보가 바뀌면 business-info·contact 와 함께 고친다.
 */
const OFFICE = {
  name: "다옴법무사사무소",
  representative: "안윤정 법무사",
  phone: "010-4277-1279",
  address: "부산광역시 해운대구 센텀동로 200 D동 1층 LAB9호",
  site: "https://xn--2j1br1na42lvxja38mk8r.kr",
} as const;

const REPLY_RULE =
  "평일 업무시간(09:00–18:00)에는 2시간 안에, 야간·주말에 남기신 문의는 다음 영업일 오전 10시 전에 연락드립니다.";

/**
 * 받는 주소를 신청자가 정하므로, 본문에는 신청자가 쓴 글을 싣지 않는다(제3자에게 임의 문구를 보내는 통로가 되지 않게).
 */
function buildReceiptText(receivedAt: string): string {
  return [
    `${OFFICE.name} 상담 신청이 접수되었습니다.`,
    "",
    `접수 시각: ${receivedAt} (KST)`,
    REPLY_RULE,
    "",
    `급하시면 전화 ${OFFICE.phone} 로 연락 주세요.`,
    `${OFFICE.representative} · ${OFFICE.address}`,
    OFFICE.site,
    "",
    "본 메일은 발신 전용입니다. 직접 신청하지 않으셨다면 이 메일은 무시하셔도 됩니다.",
  ].join("\n");
}

function buildReceiptHtml(receivedAt: string): string {
  const font = "font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;";
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>상담 신청 접수 확인</title>
</head>
<body style="margin:0;padding:0;background:#f5f1ea;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1ea;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6dccb;">
          <tr>
            <td style="background:#152a45;padding:22px 24px;${font}">
              <div style="font-size:12px;color:rgba(255,255,255,0.75);">${OFFICE.name}</div>
              <div style="font-size:20px;font-weight:800;color:#ffffff;margin-top:6px;">상담 신청이 접수되었습니다</div>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 24px;${font}color:#152a45;">
              <div style="font-size:13px;color:#64748b;">접수 시각 ${receivedAt} (KST)</div>
              <p style="font-size:15px;line-height:1.7;margin:14px 0 0;">${REPLY_RULE}</p>
              <p style="font-size:15px;line-height:1.7;margin:14px 0 0;">
                급하시면 전화로 연락 주세요.<br>
                <a href="tel:${OFFICE.phone.replace(/\D/g, "")}" style="font-size:18px;font-weight:800;color:#152a45;text-decoration:none;">${OFFICE.phone}</a>
              </p>
              <div style="margin-top:20px;padding-top:14px;border-top:1px solid #eee5d6;font-size:13px;line-height:1.6;color:#475569;">
                ${OFFICE.representative} · ${OFFICE.address}<br>
                <a href="${OFFICE.site}" style="color:#152a45;">다옴법무사사무소.kr</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 24px 18px;background:#faf7f2;border-top:1px solid #eee5d6;${font}font-size:12px;color:#94a3b8;line-height:1.6;">
              본 메일은 발신 전용입니다. 직접 신청하지 않으셨다면 이 메일은 무시하셔도 됩니다.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function canSendReceipt(env: NotifyEnv): boolean {
  const from = env.INQUIRY_FROM_EMAIL?.trim() ?? "";
  return Boolean(env.RESEND_API_KEY?.trim() && from.includes("@"));
}

export async function sendReceiptEmail(env: NotifyEnv, to: string): Promise<DeliveryAttempt> {
  const apiKey = env.RESEND_API_KEY?.trim();
  const fromRaw = env.INQUIRY_FROM_EMAIL?.trim();
  if (!apiKey || !fromRaw) return { ok: false, hint: "email_not_configured" };

  const receivedAt = formatKstNow();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: normalizeSenderAddress(fromRaw),
        to: [to],
        subject: `[${OFFICE.name}] 상담 신청이 접수되었습니다`,
        html: buildReceiptHtml(receivedAt),
        text: buildReceiptText(receivedAt),
      }),
    });
    if (res.ok) return { ok: true, status: res.status };
    return { ok: false, status: res.status, hint: `receipt_http_${res.status}` };
  } catch {
    return { ok: false, hint: "receipt_network_error" };
  }
}

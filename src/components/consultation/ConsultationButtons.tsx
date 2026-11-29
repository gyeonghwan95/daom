"use client";

import Link from "next/link";
import type { ConsultationChannel, ConsultationChannelId } from "@/lib/contact";
import { InquiryStartButton } from "@/components/consultation/InquiryStartButton";
import { ConsultationPanel } from "@/components/consultation/ConsultationPanel";
import { useOrderedConsultationChannels } from "@/hooks/useOrderedConsultationChannels";
import {
  CalendarIcon,
  FormIcon,
  KakaoIcon,
  LocationIcon,
  NaverIcon,
  PhoneIcon,
} from "@/components/consultation/ConsultationIcons";
import { NaverPlaceActions } from "@/components/cta/NaverPlaceActions";
import { trackCTA } from "@/lib/analytics/track-cta";
import { trackNaverPlaceClick } from "@/lib/admin-ops/track-client";
import type { NaverSmartPlacePlacement } from "@/lib/naver-smartplace/cta";
import { usePathname } from "next/navigation";
import { useConsultChatLaunch } from "@/hooks/useConsultChatLaunch";
import { getConsultEmpathy } from "@/lib/consultation-empathy";
import { consultChatButtonLabel } from "@/lib/open-consult-chat";

type ConsultationButtonsProps = {
  channels: ConsultationChannel[];
  theme?: "dark" | "light";
  /** grid: 2열 / stack: 세로 / equal: 채널 수만큼 균등 열 / tile: 아이콘 위·라벨 아래 타일 */
  layout?: "grid" | "stack" | "equal" | "tile";
  showLabels?: "full" | "short";
  showQrCodes?: boolean;
  className?: string;
  pageSlug?: string;
  /** 채널 버튼 아래에 「네이버 예약 · 네이버 지도」 한 쌍을 붙인다 */
  naverPlace?: boolean;
  naverPlacement?: NaverSmartPlacePlacement;
};

function getButtonClass(
  id: ConsultationChannelId,
  theme: "dark" | "light",
  layout: ConsultationButtonsProps["layout"] = "grid",
): string {
  const isTile = layout === "tile";
  const base = isTile
    ? "interactive-surface inline-flex min-h-[4.75rem] w-full flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-center text-xs font-semibold leading-tight sm:min-h-[5.25rem] sm:gap-2 sm:text-sm"
    : "interactive-surface inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold sm:px-4";

  if (theme === "dark") {
    switch (id) {
      case "phone":
        return `${base} bg-[#f4efe8] text-navy hover:bg-beige`;
      case "kakao":
        return `${base} bg-[#FEE500] text-[#191919] hover:brightness-95`;
      case "naver":
        return `${base} bg-[var(--naver-green-strong)] text-white hover:opacity-90`;
      case "reservation":
        return `${base} border-2 border-[var(--naver-green-strong)] bg-white text-[var(--naver-green-strong)] hover:bg-[#f2faf5]`;
      case "location":
        return `${base} border-2 border-white/40 text-white hover:bg-white/10`;
      case "inquiry":
        return `${base} border-2 border-white/40 text-white hover:bg-white/10`;
      default:
        return `${base} border-2 border-white/40 text-white hover:bg-white/10`;
    }
  }

  switch (id) {
    case "phone":
      return `${base} bg-navy text-white hover:bg-navy-dark`;
    case "kakao":
      return `${base} bg-[#FEE500] text-[#191919] hover:brightness-95`;
    case "naver":
      return `${base} bg-[var(--naver-green-strong)] text-white hover:opacity-90`;
    case "reservation":
      return `${base} border-2 border-[var(--naver-green-strong)] bg-white text-[var(--naver-green-strong)] hover:bg-[#f2faf5]`;
    case "location":
      return `${base} border-2 border-beige-muted bg-white text-navy hover:border-navy-light hover:bg-beige`;
    case "inquiry":
      return `${base} border-2 border-beige-muted bg-white text-navy hover:border-navy-light hover:bg-beige`;
    default:
      return `${base} border-2 border-beige-muted bg-white text-navy hover:border-navy-light hover:bg-beige`;
  }
}

function ChannelIcon({ id }: { id: ConsultationChannelId }) {
  const className = "h-5 w-5 shrink-0";

  switch (id) {
    case "phone":
      return <PhoneIcon className={className} />;
    case "kakao":
      return <KakaoIcon className={className} />;
    case "naver":
      return <NaverIcon className={className} />;
    case "reservation":
      return <CalendarIcon className={className} />;
    case "location":
      return <LocationIcon className={className} />;
    case "inquiry":
      return <FormIcon className={className} />;
    default:
      return <PhoneIcon className={className} />;
  }
}

function ChannelLink({
  channel,
  label,
  className,
  tile = false,
  theme = "light",
  onChat,
}: {
  channel: ConsultationChannel;
  label: string;
  className: string;
  tile?: boolean;
  theme?: "dark" | "light";
  onChat?: () => void;
}) {
  const iconWrap =
    channel.id === "phone"
      ? theme === "dark"
        ? "bg-navy text-white"
        : "bg-white/15 text-white"
      : channel.id === "naver"
        ? "bg-white/20 text-white"
        : channel.id === "reservation"
          ? "bg-[#f2faf5] text-[var(--naver-green-strong)]"
          : channel.id === "kakao"
          ? "bg-black/5 text-[#191919]"
          : "bg-black/5";

  const content = tile ? (
    <>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${iconWrap}`}
      >
        <ChannelIcon id={channel.id} />
      </span>
      <span className="max-w-full px-0.5 break-keep">{label}</span>
    </>
  ) : (
    <>
      <ChannelIcon id={channel.id} />
      <span className="truncate">{label}</span>
    </>
  );

  const onClick = () => {
    if (channel.id === "reservation") {
      trackNaverPlaceClick({
        variant: "reservation",
        placement: "other",
        href: channel.href,
      });
      return;
    }
    const kind =
      channel.id === "phone"
        ? "phone"
        : channel.id === "kakao"
          ? "kakao"
          : channel.id === "naver"
            ? "naver-talk"
            : channel.id === "location"
              ? "location"
              : "contact";
    trackCTA(kind, "", channel.href);
    if (channel.id === "kakao" || channel.id === "naver") onChat?.();
  };

  if (channel.external) {
    return (
      <a
        href={channel.href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        {content}
      </a>
    );
  }

  if (channel.href.startsWith("/")) {
    return (
      <Link href={channel.href} className={className} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <a href={channel.href} className={className} onClick={onClick}>
      {content}
    </a>
  );
}

export function ConsultationButtons({
  channels,
  theme = "light",
  layout = "grid",
  showLabels = "full",
  showQrCodes,
  className = "",
  pageSlug,
  naverPlace = false,
  naverPlacement = "other",
}: ConsultationButtonsProps) {
  const orderedChannels = useOrderedConsultationChannels(channels);
  const pathname = usePathname() ?? "/";
  const { status, launch } = useConsultChatLaunch();
  const example = getConsultEmpathy(pathname).example;
  const onChat = () => launch(example);
  const labelFor = (channel: ConsultationChannel) => {
    const idle = showLabels === "short" ? channel.shortLabel : channel.label;
    if (channel.id === "kakao" || channel.id === "naver") {
      return consultChatButtonLabel(status, idle);
    }
    return idle;
  };

  const naverActions = naverPlace ? (
    <NaverPlaceActions
      placement={naverPlacement}
      theme={theme}
      size="md"
      className="mt-2 sm:mt-3 sm:gap-3"
      buttonClassName="!min-h-11 !px-3"
    />
  ) : null;

  const wantsQrPanel =
    (showQrCodes ?? layout === "grid") &&
    layout === "grid" &&
    orderedChannels.some(
      (channel) =>
        (channel.id === "kakao" || channel.id === "naver") && channel.configured,
    );

  if (wantsQrPanel) {
    const panel = (
      <ConsultationPanel
        channels={orderedChannels}
        theme={theme}
        showLabels={showLabels}
        className={naverActions ? "" : className}
        pageSlug={pageSlug}
      />
    );
    if (!naverActions) return panel;
    return (
      <div className={className || undefined}>
        {panel}
        {naverActions}
      </div>
    );
  }

  const count = Math.max(orderedChannels.length, 1);
  const gridClass =
    layout === "stack"
      ? "flex flex-col gap-2.5 sm:gap-3"
      : layout === "equal" || layout === "tile"
        ? `grid gap-2 sm:gap-3 ${
            count === 1
              ? "grid-cols-1"
              : count === 2
                ? "grid-cols-2"
                : "grid-cols-3"
          }`
        : "grid grid-cols-2 gap-2 sm:gap-3 [&>*:last-child:nth-child(odd)]:col-span-2";

  const isTile = layout === "tile";

  return (
    <div className={className}>
      <div className={gridClass}>
        {orderedChannels.map((channel) =>
          channel.id === "inquiry" ? (
            <InquiryStartButton
              key={channel.id}
              source="cta"
              pageSlug={pageSlug}
              className={getButtonClass(channel.id, theme, layout)}
            >
              <ChannelIcon id={channel.id} />
              <span className="truncate">{labelFor(channel)}</span>
            </InquiryStartButton>
          ) : (
            <ChannelLink
              key={channel.id}
              channel={channel}
              label={labelFor(channel)}
              className={getButtonClass(channel.id, theme, layout)}
              tile={isTile}
              theme={theme}
              onChat={onChat}
            />
          ),
        )}
      </div>
      {naverActions}
    </div>
  );
}

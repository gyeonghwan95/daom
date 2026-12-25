/**
 * 본문 낱말 위에 뜨는 작은 카드(용어 풀이 TermPeek·기한 미리보기 MyCaseReading 공용, 2026-12-25).
 *
 * - 마우스(정밀 포인터): 올리고 잠깐 머물면 열리고, 카드로 옮겨도 남는다. 벗어나면 조금 뒤 닫힌다.
 * - 누르기(터치·키보드 Enter): 열고 닫기. 바깥을 누르거나 Esc면 닫히고, Esc는 초점을 단추로 돌려준다.
 * - 카드는 popover가 아닌 고정 층 — popover(최상위 층)는 고급 커서를 가려 기본 커서로 바뀐다.
 * - 단추 위(자리가 없으면 아래)에 붙고, 스크롤·창 크기가 바뀌면 따라간다. 꼬리 위치는 --peek-x.
 */

export type PeekCardOptions = {
  root: HTMLElement;
  /** 카드를 여는 단추 선택자 */
  trigger: string;
  /** 카드 id — 단추의 aria-controls와 같게 */
  id: string;
  /** 카드 class(꾸밈은 .term-peek-card 공통 + 덧붙인 class) */
  className: string;
  /** 처음 한 번 카드 뼈대를 만든다 */
  build: (card: HTMLDivElement) => void;
  /** 열 때 이 단추에 맞춰 카드를 채운다 — false면 열지 않는다 */
  fill: (trigger: HTMLButtonElement, card: HTMLDivElement) => boolean;
  openDelay?: number;
  closeDelay?: number;
};

export type PeekCard = {
  close: () => void;
  destroy: () => void;
};

export function createPeekCard(options: PeekCardOptions): PeekCard {
  const { root, trigger, id, className, build, fill, openDelay = 160, closeDelay = 220 } = options;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let card: HTMLDivElement | null = null;
  let active: HTMLButtonElement | null = null;
  let openTimer = 0;
  let closeTimer = 0;

  const ensureCard = () => {
    if (card) return card;
    card = document.createElement("div");
    card.className = className;
    card.id = id;
    card.setAttribute("role", "tooltip");
    card.setAttribute("aria-hidden", "true");
    build(card);
    card.addEventListener("pointerenter", () => window.clearTimeout(closeTimer));
    card.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") scheduleClose();
    });
    document.body.append(card);
    return card;
  };

  const place = () => {
    if (!card || !active) return;
    // 줄바꿈으로 두 줄에 걸친 단추는 첫 조각 기준
    const r = active.getClientRects()[0] ?? active.getBoundingClientRect();
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    const gap = 10;
    const vw = document.documentElement.clientWidth;
    const above = r.top - h - gap > 72;
    const top = above ? r.top - h - gap : r.bottom + gap;
    const center = r.left + r.width / 2;
    const left = Math.min(vw - w - 12, Math.max(12, center - w / 2));
    card.style.top = `${Math.round(top)}px`;
    card.style.left = `${Math.round(left)}px`;
    card.style.setProperty("--peek-x", `${Math.round(center - left)}px`);
    card.dataset.side = above ? "top" : "bottom";
  };

  const open = (button: HTMLButtonElement) => {
    const el = ensureCard();
    if (!fill(button, el)) return;
    if (active && active !== button) active.setAttribute("aria-expanded", "false");
    active = button;
    button.setAttribute("aria-expanded", "true");
    el.removeAttribute("aria-hidden");
    place();
    el.classList.add("is-open");
  };

  const close = () => {
    window.clearTimeout(openTimer);
    if (active) active.setAttribute("aria-expanded", "false");
    active = null;
    if (card) {
      card.classList.remove("is-open");
      card.setAttribute("aria-hidden", "true");
    }
  };

  const scheduleClose = () => {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(close, closeDelay);
  };

  const find = (target: EventTarget | null) =>
    (target instanceof Element ? target.closest<HTMLButtonElement>(trigger) : null);

  const onOver = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !finePointer.matches) return;
    const button = find(event.target);
    if (!button) return;
    window.clearTimeout(closeTimer);
    window.clearTimeout(openTimer);
    openTimer = window.setTimeout(() => open(button), active ? 0 : openDelay);
  };

  const onOut = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || !find(event.target)) return;
    window.clearTimeout(openTimer);
    scheduleClose();
  };

  const onClick = (event: MouseEvent) => {
    const button = find(event.target);
    if (!button) return;
    event.preventDefault();
    if (active === button && card?.classList.contains("is-open")) close();
    else open(button);
  };

  const onDocDown = (event: PointerEvent) => {
    if (!active) return;
    const target = event.target as Node | null;
    if ((card && target && card.contains(target)) || find(event.target)) return;
    close();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !active) return;
    const button = active;
    close();
    button.focus();
  };

  const onMove = () => {
    if (active) place();
  };

  root.addEventListener("pointerover", onOver);
  root.addEventListener("pointerout", onOut);
  root.addEventListener("click", onClick);
  document.addEventListener("pointerdown", onDocDown);
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onMove, { passive: true });
  window.addEventListener("resize", onMove);

  return {
    close,
    destroy: () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerout", onOut);
      root.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onDocDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
      close();
      card?.remove();
      card = null;
    },
  };
}

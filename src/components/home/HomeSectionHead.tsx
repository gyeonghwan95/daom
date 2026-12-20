import type { ReactNode } from "react";

type HomeSectionHeadProps = {
  label: string;
  title: ReactNode;
  description?: ReactNode;
  /** 제목 오른쪽(넓은 화면)·아래(좁은 화면)에 놓는 링크 묶음 */
  action?: ReactNode;
  dark?: boolean;
  id?: string;
  className?: string;
};

/**
 * 홈 섹션 머리 — 스크립트 없는 서버 컴포넌트. 제목과 링크를 한 줄에 놓아 한 화면 높이를 아낀다.
 * 등장 애니메이션은 [data-animate](globals.css '홈 화면 등장')가 맡는다.
 */
export function HomeSectionHead({
  label,
  title,
  description,
  action,
  dark = false,
  id,
  className = "",
}: HomeSectionHeadProps) {
  return (
    <div className={`home-head ${dark ? "home-head--dark" : ""} ${className}`.trim()}>
      <div className="home-head__copy" data-animate>
        <p className="home-head__label">{label}</p>
        <h2 id={id} className="home-head__title">
          {title}
        </h2>
        {description ? <p className="home-head__desc">{description}</p> : null}
      </div>
      {action ? (
        <div className="home-head__action" data-animate>
          {action}
        </div>
      ) : null}
    </div>
  );
}

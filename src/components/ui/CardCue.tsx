type CardCueProps = {
  children?: string;
};

export function CardCue({ children = "자세히 보기" }: CardCueProps) {
  return (
    <span className="card-action__cue">
      {children}
      <span aria-hidden>→</span>
    </span>
  );
}

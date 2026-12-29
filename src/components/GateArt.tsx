/** Gate composition: 道場錄 (OGKK) + KATA FLOW (JKF fist) with compact 30秒小修煉 button below. */
export function GateArt({ onOpenDrill }: { onOpenDrill: () => void }) {
  return (
    <div className="absolute inset-0 bg-[#FBF6EC] text-ink">
      <div className="absolute left-0 right-0 top-[8%] text-center">
        <p className="font-serif text-[clamp(2.1rem,8.2vw,4.7rem)] font-bold tracking-[0.2em] text-gold">
          榮心館
        </p>
        <p className="mt-1 text-[clamp(0.68rem,2vw,1.1rem)] font-medium tracking-[0.32em] text-gold">
          OGKK · 道場錄App
        </p>
      </div>

      <div
        className="absolute left-0 box-border border-y border-l border-gold/70"
        style={{ top: '27.34375%', width: '50%', height: '53.54167%' }}
      >
        <div className="flex h-[5.64%] items-center justify-center bg-ink">
          <span className="text-[clamp(0.75rem,2.2vw,1.15rem)] tracking-[0.42em] text-cream">道場錄</span>
        </div>
        <div className="flex h-[70%] items-center justify-center">
          <img
            src="/ogkk-logo.png"
            alt="OGKK 沖縄剛柔流空手道協会"
            draggable={false}
            className="h-[min(42vw,34vh)] w-[min(42vw,34vh)] object-contain"
          />
        </div>
        <div className="text-center">
          <p className="font-serif text-[clamp(1.25rem,3.8vw,2.35rem)] font-semibold">道場錄</p>
          <p className="mt-1 text-[clamp(0.6rem,1.7vw,0.95rem)] tracking-[0.38em] text-[#8A7A4A]">DOJOLOG</p>
        </div>
      </div>

      <div
        className="absolute right-0 box-border border-y border-r border-gold/70 bg-[#F3F6FB]"
        style={{ top: '27.34375%', width: '50%', height: '53.54167%' }}
      >
        <div className="flex h-[5.64%] items-center justify-center bg-navy">
          <span className="text-[clamp(0.72rem,2.1vw,1.1rem)] tracking-[0.2em] text-cream">
            KATA FLOW
          </span>
        </div>
        <div className="flex h-[70%] items-center justify-center">
          <img
            src="/jkf-gojukai-logo.png"
            alt="JKF 剛柔会"
            draggable={false}
            className="h-[min(42vw,34vh)] w-[min(42vw,34vh)] object-contain"
          />
        </div>
        <div className="text-center">
          <p className="font-serif text-[clamp(1.1rem,3.4vw,2.1rem)] font-semibold tracking-[0.06em]">
            KataFlow
          </p>
          <p className="mt-1 text-[clamp(0.55rem,1.55vw,0.85rem)] tracking-[0.2em] text-[#5A6A90]">
            AI 型力學分析
          </p>
        </div>
      </div>

      <div className="absolute bottom-[4.2%] left-0 right-0 flex flex-col items-center">
        <div className="mb-3 flex w-full items-center gap-4 px-8">
          <span className="h-px flex-1 bg-gold" />
          <span className="font-serif text-[clamp(0.8rem,2vw,1.1rem)] text-gold">點選進入</span>
          <span className="h-px flex-1 bg-gold" />
        </div>

        <button
          type="button"
          onClick={onOpenDrill}
          className="relative z-20 mb-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-navy/30 bg-[#F3F6FB] px-5 py-2 text-navy shadow-[0_2px_6px_rgba(28,43,107,0.08)] transition hover:border-navy hover:bg-navy hover:text-cream active:scale-[0.98]"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
          <span className="font-serif text-[clamp(0.8rem,2.2vw,1.02rem)] font-semibold tracking-[0.14em]">
            30秒小修煉
          </span>
          <span className="text-[clamp(0.62rem,1.5vw,0.78rem)] tracking-[0.12em] opacity-75">
            進入 ›
          </span>
        </button>

        <div className="flex w-full items-end justify-between px-7 text-gold">
          <span className="font-serif text-[clamp(0.85rem,2.2vw,1.2rem)]">榮心館</span>
          <span className="text-[clamp(0.65rem,1.8vw,0.95rem)] tracking-[0.3em]">EISHINKAN</span>
        </div>
      </div>
    </div>
  )
}

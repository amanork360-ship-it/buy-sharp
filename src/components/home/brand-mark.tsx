import Image from "next/image";

export function BrandMark({
  inverted = false,
  compact = false,
}: {
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform duration-300 group-hover:scale-105 ${
          inverted
            ? "bg-[#111111] shadow-md shadow-black/30 ring-1 ring-white/20"
            : "bg-[#111111] shadow-md shadow-black/15 ring-1 ring-black/10"
        }`}
      >
        <Image
          src="/images/buy-sharp-logo.jpg"
          alt="Buy Sharp logo"
          width={36}
          height={36}
          className="h-full w-full object-cover"
          priority
        />
      </span>
      <span className="flex flex-col leading-none">
        <span className="flex items-center gap-1.5">
          <span
            className={`font-display text-lg font-extrabold tracking-[-0.03em] ${
              inverted ? "text-white" : "text-[#111111]"
            }`}
          >
            Buy Sharp
          </span>
          {!compact && (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                inverted
                  ? "bg-[#FF5C00]/20 text-[#FF7A2F] ring-1 ring-[#FF5C00]/40"
                  : "bg-[#FFF1E8] text-[#FF5C00] ring-1 ring-[#FF5C00]/25"
              }`}
            >
              OS
            </span>
          )}
        </span>
        {!compact && (
          <span
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${
              inverted ? "text-neutral-400" : "text-neutral-500"
            }`}
          >
            Commerce · GHS
          </span>
        )}
      </span>
    </span>
  );
}

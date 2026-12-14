export function PartyBackdropShapes() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Top-left gold diamond */}
      <svg
        viewBox="0 0 28 28"
        className="w-6 h-6 sm:w-7 sm:h-7 absolute top-24 left-4 sm:left-8 opacity-85"
        fill="none"
      >
        <path d="M14 2L26 14L14 26L2 14L14 2Z" fill="#FFC24B" />
      </svg>

      {/* Upper-left small paper-white dot */}
      <span className="w-2.5 h-2.5 rounded-full bg-[#F5F7FB]/55 absolute top-44 left-12 hidden md:block" />

      {/* Top-right gold ring */}
      <svg
        viewBox="0 0 40 40"
        className="w-8 h-8 sm:w-10 sm:h-10 absolute top-24 right-5 sm:right-10 opacity-85"
        fill="none"
      >
        <circle cx="20" cy="20" r="14" stroke="#FFC24B" strokeWidth="5" />
      </svg>

      {/* Mid-right small white dot */}
      <span className="w-3 h-3 rounded-full bg-[#F5F7FB]/45 absolute top-1/2 right-6 sm:right-10 hidden sm:block" />

      {/* Bottom-left gold + sign */}
      <svg
        viewBox="0 0 32 32"
        className="w-7 h-7 sm:w-8 sm:h-8 absolute bottom-24 left-5 sm:left-10 opacity-90"
        fill="none"
      >
        <path
          d="M16 4V28M4 16H28"
          stroke="#FFC24B"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom-right gold diamond & white dot */}
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5 sm:w-6 sm:h-6 absolute bottom-28 right-8 sm:right-14 opacity-85"
        fill="none"
      >
        <path d="M12 2L22 12L12 22L2 12L12 2Z" fill="#FFC24B" />
      </svg>
      <span className="w-2.5 h-2.5 rounded-full bg-[#F5F7FB]/50 absolute bottom-44 left-8 hidden lg:block" />
    </div>
  );
}

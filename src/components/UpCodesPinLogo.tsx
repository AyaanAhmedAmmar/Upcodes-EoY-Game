import { useState } from 'react';

const UPCODES_PIN_SRC =
  '/assets/aistudio/dca65d10-c511-4269-b8d2-fb4d317f7e9d_12a5f333.png';

interface UpCodesPinLogoProps {
  className?: string;
}

export function UpCodesPinLogo({ className = 'w-11 h-11' }: UpCodesPinLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      {!imgFailed ? (
        <img
          src={UPCODES_PIN_SRC}
          alt="UpCodes Pin Logo"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-full h-full"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16 3C9.92 3 5 7.92 5 14C5 18.6 7.82 22.54 11.83 24.18C12.76 24.56 13.52 25.25 14.02 26.12L15.42 28.56C15.68 29.01 16.32 29.01 16.58 28.56L17.98 26.12C18.48 25.25 19.24 24.56 20.17 24.18C24.18 22.54 27 18.6 27 14C27 7.92 22.08 3 16 3ZM16 20.5C19.59 20.5 22.5 17.59 22.5 14C22.5 10.41 19.59 7.5 16 7.5C12.41 7.5 9.5 10.41 9.5 14C9.5 17.59 12.41 20.5 16 20.5Z"
            fill="#1D4ED8"
          />
        </svg>
      )}
    </span>
  );
}

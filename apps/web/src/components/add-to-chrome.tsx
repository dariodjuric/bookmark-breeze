import { CHROME_WEB_STORE_URL } from '../site';

export default function AddToChrome() {
  return (
    <div className="flex flex-col items-center gap-3.5">
      <a
        href={CHROME_WEB_STORE_URL}
        className="flex h-15 items-center gap-3 rounded-[14px] bg-primary-strong pr-7.5 pl-6 text-[19px] leading-6 font-bold text-primary-foreground shadow-[inset_0_1px_0_#ffffff40,0_10px_24px_#ee792b59,0_2px_4px_#a54a0d33] transition-[translate,box-shadow] duration-200 hover:-translate-y-px hover:shadow-[inset_0_1px_0_#ffffff40,0_14px_28px_#ee792b66,0_2px_4px_#a54a0d33] active:translate-y-0"
      >
        <ChromeIcon />
        Add to Chrome
      </a>
      <p className="text-[15px] leading-5 text-muted-foreground">
        Free on the Chrome Web Store
      </p>
    </div>
  );
}

function ChromeIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="10" fill="#fff" />
      <circle
        cx="12"
        cy="12"
        r="4.2"
        fill="var(--color-primary-strong)"
        stroke="#fff"
        strokeWidth="1.6"
      />
      <path
        d="M12 7.8H21.07M15.64 14.1L11.1 21.95M8.36 14.1L3.83 6.25"
        fill="none"
        stroke="var(--color-primary-strong)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

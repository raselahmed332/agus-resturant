export function PlateCutleryIcon({ className, strokeWidth = 2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="5.5" />
      <path d="M2.5 3v5M4.5 3v5M6.5 3v5" />
      <path d="M2.5 8h4" />
      <path d="M4.5 8v13" />
      <path d="M20.5 21V3" />
      <path d="M20.5 3c-1.7 0-3 1.8-3 4.5s1.3 4.5 3 4.5" />
    </svg>
  )
}

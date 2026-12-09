// The TeenCareer rocket logo. Same artwork as the favicon (app/icon.svg).
export default function RocketMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="#2563eb" />
      <path d="M32 9c8.5 6.5 11.5 16 9.5 27h-19C20.5 25 23.5 15.5 32 9z" fill="#fff" />
      <circle cx="32" cy="23" r="4.2" fill="#2563eb" />
      <path d="M22.8 29.5L15 40h8.5zM41.2 29.5L49 40h-8.5z" fill="#fff" />
      <path d="M26.5 37.5h11L32 50z" fill="#fbbf24" />
    </svg>
  );
}

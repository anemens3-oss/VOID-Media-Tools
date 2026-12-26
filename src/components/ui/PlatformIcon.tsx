import type { PlatformInfo } from '@/data/platforms';

export function PlatformIcon({
  id,
  className = 'h-5 w-5',
}: {
  id: PlatformInfo['id'];
  className?: string;
}) {
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="4" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 9.2L15.2 12L10 14.8V9.2Z" fill="currentColor" />
        </svg>
      );
    case 'youtube-music':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
          <path d="M10.4 9.5L14.8 12L10.4 14.5V9.5Z" fill="currentColor" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M11.2 14.6L10.2 19M12.2 7.5C9.7 7.5 8 9.2 8 11.4C8 12.6 8.6 13.4 9.4 13.8C9.7 13.9 9.7 13.6 9.8 13.2L10.1 12.1M12.2 7.5C14.7 7.5 16.2 9.1 16.2 11.5C16.2 13.9 14.7 15.6 12.7 15.6C11.9 15.6 11.3 15.2 11.1 14.6L12 10.6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="17" cy="7" r="1.1" fill="currentColor" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M13.2 21V13.2H15.7L16.1 10.2H13.2V8.4C13.2 7.5 13.5 6.9 14.8 6.9H16.2V4.3C15.9 4.2 15.1 4.1 14.1 4.1C11.9 4.1 10.3 5.4 10.3 7.9V10.2H7.8V13.2H10.3V21"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

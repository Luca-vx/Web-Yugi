import type { SVGProps } from 'react';

export type IconName =
  | 'home'
  | 'catalog'
  | 'decks'
  | 'account'
  | 'sparkles'
  | 'trophy'
  | 'settings'
  | 'dashboard'
  | 'users'
  | 'card'
  | 'arrowRight'
  | 'plus'
  | 'image'
  | 'edit'
  | 'trash';

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  const shared = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <svg
      className="ui-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {name === 'home' && (
        <g {...shared}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5.5 9v11h13V9M9.5 20v-6h5v6" />
        </g>
      )}
      {name === 'catalog' && (
        <g {...shared}>
          <rect x="4" y="4" width="13" height="16" rx="2" />
          <path d="M8 8h5M8 12h5M8 16h3" />
          <path d="M17 7h2a2 2 0 0 1 2 2v11h-4" />
        </g>
      )}
      {name === 'decks' && (
        <g {...shared}>
          <path d="M5 5.5 17 3l3 14.5-12 2.5L5 5.5Z" />
          <path d="m5 9-2 1 .8 3.8M8 8l8-1.7M9 12l6-1.3M10 16l4-.8" />
          <path d="M6 21h12" />
        </g>
      )}
      {name === 'account' && (
        <g {...shared}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
          <path d="M18 5.5h3M19.5 4v3" />
        </g>
      )}
      {name === 'sparkles' && (
        <g {...shared}>
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15ZM5 3l.7 1.8L7.5 5.5l-1.8.7L5 8l-.7-1.8-1.8-.7 1.8-.7L5 3Z" />
        </g>
      )}
      {name === 'trophy' && (
        <g {...shared}>
          <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
          <path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4l2 4H8l2-4Z" />
        </g>
      )}
      {name === 'settings' && (
        <g {...shared}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          <circle cx="12" cy="12" r="8" />
        </g>
      )}
      {name === 'dashboard' && (
        <g {...shared}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </g>
      )}
      {name === 'users' && (
        <g {...shared}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.3a3.2 3.2 0 0 1 0 6.2M17 14.5a5.5 5.5 0 0 1 3.5 5.1" />
        </g>
      )}
      {name === 'card' && (
        <g {...shared}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 7h8M8 17h8" />
          <path d="m12 9 1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 11.3l2-.3 1-2Z" />
        </g>
      )}
      {name === 'arrowRight' && (
        <g {...shared}>
          <path d="M4 12h15M13 6l6 6-6 6" />
        </g>
      )}
      {name === 'plus' && (
        <g {...shared}>
          <path d="M12 5v14M5 12h14" />
        </g>
      )}
      {name === 'image' && (
        <g {...shared}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="m21 15-5-5L5 20" />
        </g>
      )}
      {name === 'edit' && (
        <g {...shared}>
          <path d="m14 5 5 5M4 20l4.5-.9L19 8.6a2.1 2.1 0 0 0-3-3L5.5 16.1 4 20Z" />
          <path d="M12 20h8" />
        </g>
      )}
      {name === 'trash' && (
        <g {...shared}>
          <path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
        </g>
      )}
    </svg>
  );
}

// SVG-иконки меню. Каждая принимает active: в активном пункте меню иконка
// становится залитой (как в макете у Home). Цвет — currentColor, т.е. цвет текста
const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function HomeIcon({ active }) {
  return (
    <svg {...base} fill={active ? 'currentColor' : 'none'}>
      <path d="M3 10.2 12 3l9 7.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function SearchIcon({ active }) {
  return (
    <svg {...base} strokeWidth={active ? 3 : 2}>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

export function ExploreIcon({ active }) {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="9.5" fill={active ? 'currentColor' : 'none'} />
      <path
        d="M15.8 8.2 13.9 13.9 8.2 15.8 10.1 10.1z"
        fill={active ? '#fff' : 'none'}
        stroke={active ? '#fff' : 'currentColor'}
      />
    </svg>
  );
}

export function MessagesIcon({ active }) {
  return (
    <svg {...base} strokeWidth={active ? 2.5 : 2}>
      <path d="M12 2.8c-5.2 0-9.2 3.8-9.2 8.9 0 2.7 1.1 5 3 6.6v3l2.9-1.6c1 .3 2.1.4 3.3.4 5.2 0 9.2-3.8 9.2-8.9S17.2 2.8 12 2.8z" />
      <path d="m7.2 14.2 3.3-3.6 2.4 1.9 3.9-3.7-3.3 3.6-2.4-1.9z" fill="currentColor" />
    </svg>
  );
}

export function HeartIcon({ active }) {
  return (
    <svg {...base} fill={active ? 'currentColor' : 'none'}>
      <path d="M12 20.3S3.5 15.4 3.5 9.4A4.6 4.6 0 0 1 8.1 4.8c1.6 0 3 .8 3.9 2.1a4.7 4.7 0 0 1 3.9-2.1 4.6 4.6 0 0 1 4.6 4.6c0 6-8.5 10.9-8.5 10.9z" />
    </svg>
  );
}

export function CreateIcon({ active }) {
  return (
    <svg {...base} strokeWidth={active ? 2.5 : 2}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

export function LogoutIcon() {
  return (
    <svg {...base}>
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l-5-5 5-5M5 12h11" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg {...base}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function CommentIcon() {
  return (
    <svg {...base}>
      <path d="M20.5 17a9.5 9.5 0 1 0-3.6 3.5l4 .9z" />
    </svg>
  );
}

export function EmojiIcon() {
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 14c1 1.8 2.4 2.7 4 2.7s3-.9 4-2.7M8.5 9.2v.1M15.5 9.2v.1" />
    </svg>
  );
}

export function MoreIcon() {
  return (
    <svg {...base} fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

export function LinkIcon() {
  return (
    <svg {...base} width={16} height={16}>
      <path d="M10 14a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 3.9l-1 1M14 10a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 20.1l1-1" />
    </svg>
  );
}

export function UploadIcon() {
  return (
    <svg {...base} width={64} height={64} strokeWidth={1.2}>
      <path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8.6 4.7 4.7 0 0 1 17.5 18M12 20v-8m-3.2 3L12 11.8l3.2 3.2" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg {...base}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

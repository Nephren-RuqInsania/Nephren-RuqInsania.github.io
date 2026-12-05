const paths = {
  'arrow-left': 'M13 5 6 12l7 7M6 12h13',
  'arrow-right': 'm11 5 7 7-7 7M18 12H5',
  book: 'M4 19V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1 0-4h13M8 7h7m-7 4h5',
  chevron: 'm6 9 6 6 6-6',
  github: 'M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7a5.44 5.44 0 0 0-1.5-3.78 5.07 5.07 0 0 0-.09-3.78S17.73.65 15 2.48a13.38 13.38 0 0 0-7 0C5.27.65 4.09 1 4.09 1A5.07 5.07 0 0 0 4 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 8 18.13V22',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  palette: 'M12 3a9 9 0 1 0 0 18h1.5a1.75 1.75 0 0 0 1.27-2.95 1.75 1.75 0 0 1 1.27-2.95H18a3 3 0 0 0 3-3c0-5-4-9.1-9-9.1ZM7.5 12h.01M10 7.5h.01M15 7.5h.01M17.5 11h.01',
  'turn-right': 'M5 5v9h14m-4-4 4 4-4 4',
}

export default function Icon({ name, className = '' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      className={`size-4 shrink-0 ${className}`}>
      <path d={paths[name]} />
    </svg>
  )
}

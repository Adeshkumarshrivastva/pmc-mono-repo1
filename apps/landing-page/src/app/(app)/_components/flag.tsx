import type { Country } from '@/lib/country'

/* SVG flags: Windows has no flag emoji and shows the two letters instead. */
export default function Flag({ country }: { country: Country }) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden className="h-3.5 w-5 shrink-0 rounded-[2px]">
      {country === 'india' ? (
        <>
          <path fill="#ff9933" d="M0 0h24v5.34H0z" />
          <path fill="#fff" d="M0 5.33h24v5.34H0z" />
          <path fill="#138808" d="M0 10.66h24V16H0z" />
          <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth=".7" />
        </>
      ) : (
        <>
          <path fill="#00732f" d="M0 0h24v5.34H0z" />
          <path fill="#fff" d="M0 5.33h24v5.34H0z" />
          <path fill="#000" d="M0 10.66h24V16H0z" />
          <path fill="#f00" d="M0 0h6v16H0z" />
        </>
      )}
    </svg>
  )
}

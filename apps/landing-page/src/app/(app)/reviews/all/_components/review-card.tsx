'use client'

import { useState } from 'react'
import { RatingStars } from '../../_components/rating-stars'

const AVATAR_COLORS = [
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-600',
  'bg-green-600',
  'bg-teal-600',
  'bg-blue-600',
  'bg-indigo-600',
  'bg-purple-600',
  'bg-pink-600',
]

function colorFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

type ReviewCardProps = {
  name: string
  rating: number
  message: string
  timeAgo: string
  photoUrl?: string
  profileUrl?: string
  source?: 'google'
}

export function ReviewCard({ name, rating, message, timeAgo, photoUrl, profileUrl, source }: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <li className="rounded-2xl border bg-background p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center gap-3">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={`${name} profile photo`} referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-medium text-white ${colorFor(name)}`}
          >
            {name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          {profileUrl ? (
            <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="block truncate font-medium hover:underline">
              {name}
            </a>
          ) : (
            <p className="truncate font-medium">{name}</p>
          )}
        </div>
        {source === 'google' && <span className="ml-auto text-xs font-semibold text-muted-foreground">G&nbsp;Google</span>}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <RatingStars rating={rating} className="size-4" />
        <span className="text-sm text-muted-foreground">{timeAgo}</span>
      </div>
      <p
        className={`mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-foreground/90 ${
          expanded ? '' : 'line-clamp-6'
        }`}
      >
        {message}
      </p>
      {message.length > 240 && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </li>
  )
}

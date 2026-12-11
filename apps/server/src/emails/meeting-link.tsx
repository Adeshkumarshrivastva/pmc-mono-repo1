/** @jsxImportSource react */

import { Button, Link, Text } from '@react-email/components'

// Join button plus the plain link (some mail apps drop buttons). The link is missing only when
// Google Calendar couldn't be reached while the booking was being confirmed.
export function MeetingLink({ href }: { href: string | null | undefined }) {
  if (!href) {
    return (
      <Text className="text-sm text-gray-900 m-0">The meeting link will be shared with you before the session.</Text>
    )
  }
  return (
    <>
      <Button href={href} className="bg-blue-600 text-white py-2 px-5 rounded text-sm no-underline font-semibold">
        Join Meeting
      </Button>
      <Text className="text-xs text-gray-600 mt-2 mb-0">
        <Link href={href} className="text-blue-600">
          {href}
        </Link>
      </Text>
    </>
  )
}

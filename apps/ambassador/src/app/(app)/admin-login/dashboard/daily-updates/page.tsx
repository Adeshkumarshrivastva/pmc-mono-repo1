import { getAdminDailyUpdateReports } from '../reports/actions'
import DailyUpdatesClient, { type DailyUpdate } from './_components/daily-updates-client'

export default async function DailyUpdatesPage() {
  const dailyUpdates = await getAdminDailyUpdateReports()
  return <DailyUpdatesClient dailyUpdates={dailyUpdates as unknown as DailyUpdate[]} />
}

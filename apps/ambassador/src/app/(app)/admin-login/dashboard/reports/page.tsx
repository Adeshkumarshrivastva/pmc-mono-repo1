import { getAdminTaskReports, getAdminDailyUpdateReports } from './actions'
import ReportsClient, { type TaskReport, type DailyUpdateReport } from './_components/reports-client'

export default async function AdminReportsPage() {
  const [tasks, dailyUpdates] = await Promise.all([
    getAdminTaskReports(),
    getAdminDailyUpdateReports(),
  ])

  return (
    <ReportsClient
      tasks={tasks as unknown as TaskReport[]}
      dailyUpdates={dailyUpdates as unknown as DailyUpdateReport[]}
    />
  )
}

import { getAdminTaskReports } from '../reports/actions'
import TaskReportsClient, { type Task } from './_components/task-reports-client'

export default async function TaskReportsPage() {
  const tasks = await getAdminTaskReports()
  return <TaskReportsClient tasks={tasks as unknown as Task[]} />
}

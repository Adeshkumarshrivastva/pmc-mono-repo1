import Link from "next/link";
import { EmployeesTable } from "@/components/EmployeesTable";
import { requireAdmin } from "@/lib/auth";
import { listDepartments, listEmployees } from "@/lib/queries";

type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function EmployeesPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = first(sp.q).trim().toLowerCase();
  const dept = first(sp.dept);
  const status = first(sp.status);

  const [all, departments] = await Promise.all([listEmployees(), listDepartments()]);
  const employees = all.filter((e) => {
    if (dept && e.department !== dept) return false;
    if (status === "active" && !e.active) return false;
    if (status === "inactive" && e.active) return false;
    if (!q) return true;
    return [e.name, e.phone, e.email, e.emp_code, e.designation].some((v) => v.toLowerCase().includes(q));
  });
  const filtered = !!(q || dept || status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Employees</h1>
          <p className="text-sm text-muted">
            {all.filter((e) => e.active).length} active · {all.length} total
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/employees/setup" className="btn">Departments &amp; designations</Link>
          <Link href="/employees/new" className="btn btn-primary">+ Add employee</Link>
        </div>
      </div>

      <form className="card flex flex-wrap items-end gap-3 py-3">
        <div className="min-w-56 flex-1">
          <label className="label" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={first(sp.q)} placeholder="Name, mobile, email, code…" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="dept">Department</label>
          <select id="dept" name="dept" defaultValue={dept} className="input">
            <option value="">All</option>
            {departments.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status} className="input">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <button className="btn btn-primary">Filter</button>
        {filtered && <Link href="/employees" className="btn">Clear</Link>}
      </form>

      {!filtered && employees.length > 1 && (
        <p className="text-xs text-muted">Drag the <span aria-hidden>⠿</span> handle to reorder employees.</p>
      )}

      <div className="card overflow-x-auto p-0">
        <EmployeesTable key={`${q}|${dept}|${status}`} employees={employees} reorderable={!filtered} />
      </div>
    </div>
  );
}

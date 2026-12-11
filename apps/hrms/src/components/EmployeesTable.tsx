"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DndContext, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers";
import { SortableContext, arrayMove, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { reorderEmployeeAction } from "@/app/actions";
import { Avatar } from "./Avatar";
import type { Employee } from "@/lib/types";

// Drag handles only show when the caller passes reorderable=true - a filtered/searched view's
// neighbours aren't adjacent in the real list, so "drop between them" would silently reorder wrong.
// The caller remounts this component (via a `key` keyed on the search/filter) whenever those change,
// so `employees` here is always the fresh unfiltered list when reordering is on.
export function EmployeesTable({ employees: initial, reorderable }: { employees: Employee[]; reorderable: boolean }) {
  const [employees, setEmployees] = useState(initial);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, {}),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = employees.findIndex((e) => e.id === active.id);
    const newIndex = employees.findIndex((e) => e.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const newOrder = arrayMove(employees, oldIndex, newIndex);
    setEmployees(newOrder);
    const prevId = newOrder[newIndex - 1]?.id ?? null;
    const nextId = newOrder[newIndex + 1]?.id ?? null;
    reorderEmployeeAction(Number(active.id), prevId, nextId);
  }

  const rows = reorderable ? employees : initial;

  const table = (
    <table className="table">
      <thead>
        <tr>
          {reorderable && <th className="w-8" />}
          <th>Employee</th><th>Mobile</th><th>Designation</th><th>Access</th><th>Status</th><th />
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 && (
          <tr>
            <td colSpan={reorderable ? 7 : 6} className="py-10 text-center text-muted">
              {reorderable ? "No employees yet." : "No employees match your filters."}
            </td>
          </tr>
        )}
        {reorderable
          ? rows.map((e) => <SortableEmployeeRow key={e.id} employee={e} />)
          : rows.map((e) => <EmployeeRow key={e.id} employee={e} />)}
      </tbody>
    </table>
  );

  if (!reorderable) return table;

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={handleDragEnd}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
    >
      <SortableContext items={employees.map((e) => e.id)} strategy={verticalListSortingStrategy}>
        {table}
      </SortableContext>
    </DndContext>
  );
}

function SortableEmployeeRow({ employee: e }: { employee: Employee }) {
  const { attributes, listeners, transform, transition, setNodeRef, isDragging } = useSortable({ id: e.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? undefined : transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <tr ref={setNodeRef} style={style}>
      <td className="w-8 px-1">
        <button type="button" {...attributes} {...listeners} className="cursor-grab touch-none text-muted active:cursor-grabbing" aria-label="Drag to reorder">
          <GripIcon />
        </button>
      </td>
      <EmployeeCells employee={e} />
    </tr>
  );
}

function EmployeeRow({ employee: e }: { employee: Employee }) {
  return (
    <tr>
      <EmployeeCells employee={e} />
    </tr>
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
    </svg>
  );
}

function EmployeeCells({ employee: e }: { employee: Employee }) {
  return (
    <>
      <td>
        <Link href={`/employees/${e.id}`} className="flex items-center gap-3">
          <Avatar name={e.name} />
          <span>
            <span className="block font-medium hover:text-accent">{e.name}</span>
            <span className="block text-xs text-muted">{e.emp_code} · {e.email}</span>
          </span>
        </Link>
      </td>
      <td className="whitespace-nowrap">{e.phone}</td>
      <td>{e.designation || "—"}<span className="block text-xs text-muted">{e.department}</span></td>
      <td>{e.role === "ADMIN" ? <span className="badge bg-emerald-100 text-emerald-800">Admin</span> : "Employee"}</td>
      <td>
        <span className={`badge ${e.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
          {e.active ? "Active" : "Inactive"}
        </span>
      </td>
      <td className="text-right">
        <Link href={`/employees/${e.id}`} className="text-sm font-medium text-accent">Edit</Link>
      </td>
    </>
  );
}

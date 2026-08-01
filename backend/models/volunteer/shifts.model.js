import { sql } from '../../helpers/db.js';

export const getShifts = async (volunteer_id) => {
  const shifts = await sql`
    SELECT
      va.assignment_id,
      va.status,
      va.role,
      va.assigned_at,
      e.event_id,
      e.title,
      e.subheader,
      e.description,
      e.location,
      e.start_ts,
      e.end_ts,
      e.poster,
      o.name  AS operator_name,
      o.email AS operator_email
    FROM volunteer_assignments va
    JOIN events    e ON e.event_id    = va.event_id
    JOIN operators o ON o.operator_id = e.operator_id
    WHERE va.volunteer_id = ${volunteer_id}
      AND va.status IN ('pending', 'confirmed')
    ORDER BY e.start_ts ASC;
  `;

  if (shifts.length === 0) return shifts;

  // What a volunteer is actually doing on an event lives in the Kanban board,
  // not in volunteer_assignments.role (which is free text almost nobody fills
  // in). The operator side already reads it this way; this is the volunteer
  // side catching up. One query across every event they're on, grouped below,
  // rather than a query per shift.
  const eventIDs = shifts.map((s) => s.event_id);

  const relevant = await sql`
    SELECT task_id, event_id, title, description, role, status, needs_help,
           assigned_volunteer_id
    FROM event_tasks
    WHERE event_id = ANY(${eventIDs})
      AND (
        assigned_volunteer_id = ${volunteer_id}
        OR (needs_help = true AND assigned_volunteer_id IS NULL AND assigned_to_operator = false)
      )
    ORDER BY status, sort_order;
  `;

  const mine = {};
  const help = {};
  for (const t of relevant) {
    const row = {
      task_id: t.task_id,
      title: t.title,
      description: t.description,
      role: t.role,
      status: t.status,
      needs_help: t.needs_help,
    };
    // A task the volunteer already holds is theirs, even if it's also flagged
    // as needing help — it must not show up as claimable to its own owner.
    if (t.assigned_volunteer_id === volunteer_id) {
      (mine[t.event_id] ??= []).push(row);
    } else {
      (help[t.event_id] ??= []).push(row);
    }
  }

  return shifts.map((s) => {
    const tasks = mine[s.event_id] ?? [];
    // Prefer each task's short role tag; fall back to nothing rather than the
    // task title, which is a sentence and makes a poor label. Callers show a
    // task count when this comes back empty.
    const roles = [...new Set(tasks.map((t) => t.role).filter(Boolean))];
    return {
      ...s,
      tasks,
      help_tasks: help[s.event_id] ?? [],
      roles,
      tasks_done: tasks.filter((t) => t.status === 'done').length,
    };
  });
};

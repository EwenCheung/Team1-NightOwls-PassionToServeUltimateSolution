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
  //
  // The whole board is returned, not just the volunteer's slice. A Kanban
  // board is a list of work that needs doing, and volunteers are the people
  // who do it — hiding it from them makes a coordination tool that excludes
  // the coordinators. What differs between the two roles is what you can
  // *change* (see models/volunteer/tasks.model.js), not what you can see.
  // Anything genuinely sensitive is kept off the board by the operator, who
  // is told on their own board that volunteers can read it; see
  // docs/feature/volunteer-shift-details/PLAN.md for why there's no
  // per-task privacy flag.
  const eventIDs = shifts.map((s) => s.event_id);

  const relevant = await sql`
    SELECT et.task_id, et.event_id, et.title, et.description, et.role, et.status,
           et.needs_help, et.assigned_volunteer_id, et.assigned_to_operator,
           CASE WHEN et.assigned_to_operator THEN o.name ELSE v.name END AS assignee_name
    FROM event_tasks et
    LEFT JOIN volunteers v ON v.volunteer_id = et.assigned_volunteer_id
    LEFT JOIN events e     ON e.event_id     = et.event_id
    LEFT JOIN operators o  ON o.operator_id  = e.operator_id AND et.assigned_to_operator
    WHERE et.event_id = ANY(${eventIDs})
    ORDER BY et.status, et.sort_order;
  `;

  const mine = {};
  const help = {};
  const board = {};
  for (const t of relevant) {
    const row = {
      task_id: t.task_id,
      title: t.title,
      description: t.description,
      role: t.role,
      status: t.status,
      needs_help: t.needs_help,
      assignee_name: t.assignee_name,
    };
    // A task the volunteer already holds is theirs, even if it's also flagged
    // as needing help — it must not show up as claimable to its own owner.
    if (t.assigned_volunteer_id === volunteer_id) {
      (mine[t.event_id] ??= []).push(row);
    } else if (t.needs_help && !t.assigned_volunteer_id && !t.assigned_to_operator) {
      (help[t.event_id] ??= []).push(row);
    } else {
      // Everything else: visible, but read-only for this volunteer.
      (board[t.event_id] ??= []).push(row);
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
      board_tasks: board[s.event_id] ?? [],
      roles,
      tasks_done: tasks.filter((t) => t.status === 'done').length,
    };
  });
};

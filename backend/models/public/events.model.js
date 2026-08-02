import { sql } from '../../helpers/db.js';

// Public volunteer-opportunities list: same base filter as
// volunteer/opportunities.model.js's listOpportunities (max_volunteers > 0,
// not yet ended), but with no match-score personalization and no
// volunteer-identity join — this is for an anonymous visitor, not a
// logged-in volunteer.
export const getPublicVolunteerOpportunities = async () => {
  return sql`
    SELECT
      e.event_id,
      e.operator_id,
      e.title,
      e.subheader,
      e.description,
      e.location,
      e.start_ts,
      e.end_ts,
      e.poster,
      e.category,
      e.skills_needed,
      e.languages_needed,
      e.max_volunteers,
      e.num_volunteers,
      o.name AS operator_name
    FROM events e
    JOIN operators o ON o.operator_id = e.operator_id
    WHERE e.max_volunteers > 0
      AND e.end_ts > NOW()
      -- The publish gate is the whole reason this query exists separately.
      -- listOpportunities deliberately omits it: a signed-in volunteer is
      -- meant to see events that are still recruiting, because operators
      -- staff an event before publishing it to members. An anonymous
      -- visitor is not, and is_published defaults to false — so without
      -- this line every unpublished draft with volunteer slots is served
      -- to the open internet.
      AND e.is_published = true
    ORDER BY e.start_ts ASC;
  `;
};

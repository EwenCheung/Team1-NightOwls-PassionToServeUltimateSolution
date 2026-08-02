import * as beneficiaryEventsModel from "../../models/beneficiary/events.model.js";
import * as publicEventsModel from "../../models/public/events.model.js";

const validateQuery = (query) => {
  let { page, numPerPage, searchWord, startDate, endDate, interestTags } = query;
  page = parseInt(page, 10);
  numPerPage = parseInt(numPerPage, 10);
  if (isNaN(page) || page < 1) {
    page = 1;
  }
  if (isNaN(numPerPage) || numPerPage < 1 || numPerPage > 50) {
    numPerPage = 6;
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/;
  if (startDate && !validDate.test(startDate)) {
    startDate = undefined;
  }
  if (endDate && !validDate.test(endDate)) {
    endDate = undefined;
  }

  if (searchWord) {
    searchWord = searchWord.trim() || undefined;
  }

  const interestTagsList = Array.isArray(interestTags)
    ? interestTags
    : interestTags
    ? [interestTags]
    : [];

  return { page, numPerPage, searchWord, startDate, endDate, interestTags: interestTagsList.length ? interestTagsList : undefined };
};

// Public, unauthenticated beneficiary-facing event list — same
// is_published-gated query the logged-in beneficiary browse page uses, just
// called with no beneficiaryID so no personalized fields resolve.
export const getEvents = async (req, res) => {
  try {
    const { startDate, endDate, searchWord, page, numPerPage, interestTags } = validateQuery(req.query);
    // postgres.js rejects `undefined` interpolated into a query (it only
    // treats explicit `null` as SQL NULL), so the anonymous case must pass
    // null, not the missing-value undefined a logged-in beneficiaryID would
    // never actually be.
    const results = interestTags || searchWord || startDate || endDate
      ? await beneficiaryEventsModel.getEventsFiltered(
          startDate, endDate, null, undefined, searchWord, page, numPerPage, interestTags
        )
      : await beneficiaryEventsModel.getEvents(page, numPerPage, null);
    return res.status(200).json(results);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

// Public, unauthenticated volunteer-opportunities list — see
// models/public/events.model.js for why this doesn't reuse
// volunteer/opportunities.model.js's listOpportunities directly.
export const getVolunteerOpportunities = async (req, res) => {
  try {
    const results = await publicEventsModel.getPublicVolunteerOpportunities();
    return res.status(200).json(results);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

// Public single-event lookup — the QR deep-link target. Reuses
// beneficiary getEventByID as-is: already is_published-gated, SELECT *,
// purely event_id-keyed, no PII beyond the event's own public fields.
export const getEventByID = async (req, res) => {
  try {
    const event = await beneficiaryEventsModel.getEventByID(req.params.id);
    if (!event || event.length === 0) {
      return res.status(404).json({ message: "Event not found." });
    }
    return res.status(200).json(event);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

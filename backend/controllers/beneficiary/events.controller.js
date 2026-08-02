import * as eventsModel from "../../models/beneficiary/events.model.js";
import * as profPgModel from "../../models/beneficiary/profPg.model.js";
import { buildIcsFromEvents } from "../../helpers/exportIcs.js";

// Beneficiary interest/activity tags — same 7-value vocabulary as
// frontend/src/constants/interests.js. Distinct from events.category
// (the operator's 3-value AI-task-generation type).
const VALID_INTEREST_TAGS = [
  "computer_literacy",
  "language_literacy",
  "financial_literacy",
  "sports_fitness",
  "health_wellness",
  "social_activities",
  "arts_creativity",
];

const validateQuery = (query) => {
  let {
    startDate,
    endDate,
    searchWord,
    page,
    numPerPage,
    filterByFollows,
    interestTags,
  } = query;
  page = parseInt(page, 10);
  numPerPage = parseInt(numPerPage, 10);
  if (isNaN(page) || page < 1) {
    page = 1;
  }
  if (isNaN(numPerPage) || numPerPage < 1 || numPerPage > 50) {
    numPerPage = 6;
  }

  if (filterByFollows) {
    if (typeof filterByFollows !== "string") {
      filterByFollows = undefined;
    } else {
      filterByFollows = filterByFollows === "true";
    }
  }

  const validDate = /^\d{4}-\d{2}-\d{2}$/;
  if (startDate && !validDate.test(startDate)) {
    startDate = undefined;
  }
  if (endDate && !validDate.test(endDate)) {
    endDate = undefined;
  }

  if (searchWord) {
    if (searchWord.trim().length === 0) {
      searchWord = undefined;
    } else {
      searchWord = searchWord.trim();
    }
  }

  const interestTagsList = (Array.isArray(interestTags) ? interestTags : interestTags ? [interestTags] : [])
    .filter((t) => VALID_INTEREST_TAGS.includes(t));

  return {
    startDate,
    endDate,
    searchWord,
    page,
    numPerPage,
    filterByFollows,
    interestTags: interestTagsList.length ? interestTagsList : undefined,
  };
};

export const getEvents = async (req, res) => {
  try {
    const { page, numPerPage } = validateQuery(req.query);
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await eventsModel.getEvents(page, numPerPage, beneficiaryID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getEventsFiltered = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      searchWord,
      page,
      numPerPage,
      filterByFollows,
      interestTags,
    } = validateQuery(req.query);
    const beneficiaryID = req.session?.user?.beneficiary_id;
    let results = await eventsModel.getEventsFiltered(
      startDate,
      endDate,
      beneficiaryID,
      filterByFollows,
      searchWord,
      page,
      numPerPage,
      interestTags
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getRecentAttendedEvents = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const events = await eventsModel.getRecentAttendedEvents(beneficiaryID);
    return res.status(200).json({ events });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
};

export const signUpEvent = async (req, res) => {
  try {
    const { eventID, response_id, photoConsent } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    // Strict `=== true`: an absent field, "false", or 0 all mean no.
    const results = await eventsModel.signUpEvent(
      beneficiaryID,
      eventID,
      response_id,
      photoConsent === true
    );
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const unSignUpEvent = async (req, res) => {
  try {
    const { eventID } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await eventsModel.unSignUpEvent(beneficiaryID, eventID);
    return res
      .status(200)
      .json({ message: "Unregistered from event successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const favouriteEvent = async (req, res) => {
  try {
    const { eventID } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await eventsModel.favouriteEvent(beneficiaryID, eventID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const unfavouriteEvent = async (req, res) => {
  try {
    const { eventID } = req.body;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await eventsModel.unfavouriteEvent(beneficiaryID, eventID);
    return res.status(200).json({ message: "Event unfavourited successfully" });
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getEventByID = async (req, res) => {
  try {
    const eventID = req.params.id;
    const event = await eventsModel.getEventByID(eventID);
    if (!event || event.length === 0) {
      return res.status(404).json({ message: "Event not found." });
    }
    return res.status(200).json(event);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

export const getEventCalendarByMonth = async (req, res) => {
  try {
    const { year, month } = req.query;
    const beneficiaryID = req.session?.user?.beneficiary_id;
    const results = await eventsModel.getEventCalendarByMonth(year, month, beneficiaryID);
    return res.status(200).json(results);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

// Exports the events this member signed up for as a .ics file, so their
// commitments land in whatever calendar app they already use instead of only
// living inside this platform. Deliberately scoped to registrations rather than
// every published event: nobody wants the whole public listing in their phone.
//
// Reuses getRegistrationsByBeneficiary — it already joins events and returns
// every field the ICS normaliser reads (title, location, start/end, poster).
export const exportCalendar = async (req, res) => {
  try {
    const beneficiaryID = req.session?.user?.beneficiary_id;

    const registrations = await profPgModel.getRegistrationsByBeneficiary(beneficiaryID);

    const ics = buildIcsFromEvents(registrations, {
      calendarName: "My Events",
    });
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="my_events.ics"'
    );
    return res.status(200).send(ics);
  } catch (e) {
    if (e.status) {
      return res.status(e.status).json({ error: e.message });
    } else {
      return res.status(500).json({ error: e.message });
    }
  }
};

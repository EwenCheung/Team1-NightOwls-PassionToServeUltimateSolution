// Shared vocabulary for beneficiary interests, activity tags, and event
// categories — kept in one place since course tracks (interests) match
// courses.track exactly, and event categories (see migration_event_category.sql)
// reuse the same 7 values so beneficiary <-> event matching needs no
// translation layer.
export const COURSE_TRACKS = [
  { value: 'computer_literacy', label: 'Computer Literacy' },
  { value: 'language_literacy', label: 'Language Literacy' },
  { value: 'financial_literacy', label: 'Financial Literacy' },
];

export const ACTIVITY_TAGS = [
  { value: 'sports_fitness', label: 'Sports & Fitness' },
  { value: 'health_wellness', label: 'Health & Wellness' },
  { value: 'social_activities', label: 'Social Activities' },
  { value: 'arts_creativity', label: 'Arts & Creativity' },
];

export const ALL_INTEREST_TAGS = [...COURSE_TRACKS, ...ACTIVITY_TAGS];

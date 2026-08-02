// The two halves of AI configuration, shared so both pages render the same
// tab strip and neither can drift from the other.
//
// Split by what the AI is doing rather than by which role sees the output:
// "writes" covers the operator's own drafting tools (events, announcements,
// task boards), "teaches" covers the AI teacher sitting beside course videos.
export const AI_TABS = [
  { label: 'How the AI writes', href: '/operatoraisettings' },
  { label: 'How the AI teaches', href: '/operatoraiteaching' },
]

# First contribution tutorial

Home shows a four-step getting started guide after the user's profile and project data load. Each step is based on the real account and workspace. Participants can explore public projects or create their own industry scenario, select a professional role, complete team onboarding if required, and navigate directly to their next contribution.

Business analysts and planning-only participants are guided to Planning, developers to Work & feedback, and QA testers to Tests & defects. The guide recognises the first saved contribution entry, which includes planning and QA evidence, instead of treating a clicked tutorial button as completion. Existing contributors see the completed milestone.

Dismissing the guide stores a browser-only UI preference scoped to the developer. A Resume getting started guide action restores it at the current milestone. No session credentials are stored by the guide, and actual progress comes from the API across devices.

The existing BuildJourney GetHome response includes the earliest contribution timestamp. This supplies evidence for activation measurement without a new schema or another frontend API request. Tutorial exposure analytics and cohort retention measurement belong to the pilot work in #162.

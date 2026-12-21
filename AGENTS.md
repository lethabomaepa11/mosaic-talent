<!-- BEGIN:nextjs-agent-rules -->
# Always follow skills provided

Always follow the skills provided in the `.agents/skills` folder.

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `/frontend/node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# Authentication and Data Rules (Production Mode)

- Do not use mock data, demo login shortcuts, or simulated auth delays for application auth flows.
- Do not use `localStorage` to persist authenticated user/session state.
- Authentication must be wired to real backend endpoints through provider actions (for example, the auth provider), not component-level mock logic.
- UI pages/components should call provider actions/hooks; API calls must remain in providers.

# Frontend Responsiveness Rules

- Every frontend feature/page must be mobile responsive by default (target 360px+ small phones, 768px tablets, and desktop).
- In route pages, keep responsive behavior in `app/<route>/style.ts` (or route-group equivalent) using `createStyles`; do not rely on inline styles.
- Use breakpoint-aware spacing/typography/layout (stack on mobile, expand to multi-column on tablet/desktop).
- Ensure primary actions remain visible and usable on mobile without horizontal scrolling.
- Validate responsiveness before handoff (at minimum: narrow mobile width and desktop width).

# Documentation Rules

- Always document important implementation decisions and behavior changes for every feature/fix.
- Add feature documentation under `docs/feature/<filename>.md` (for example: `docs/feature/ai-matching.md`).
- Always add or update links in the root `README.md` so new documentation is discoverable.
- If multiple docs are added for one feature, keep them grouped under `docs/feature/`.

# Planning Approval Rules

- Before implementing any feature or fix, always present a concrete plan first.
- After presenting the plan, wait for explicit user approval before making code changes.
- If scope changes during implementation, pause and present an updated plan for approval.

# Migration Rules

- For approved schema changes, the agent generates Entity Framework migrations with the repository-pinned tool, reviews the generated operations and snapshot, and tests them before committing.
- Committed migrations are applied automatically before Oracle API deployment. Direct database updates outside that workflow require explicit authorization for the target database.
<!-- END:nextjs-agent-rules -->

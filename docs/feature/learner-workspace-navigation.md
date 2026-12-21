# Learner workspace navigation

The learner workspace uses four primary destinations on desktop and mobile: Home, Explore, Projects and Profile. Ideas remains available from Explore. Create project is visible from Explore and Projects, and peer reviews and role availability are linked from the profile.

Retired employer routes redirect to the main site, Explore, Profile or Preferences as appropriate. Company-specific frontend pages and providers are removed. Legacy tenant routing still prevents company accounts from entering the learner workspace.

Project, build, work evidence, review and notification providers mount within the authenticated workspace. The Ideas provider mounts within the Ideas route. The former fixed-duration opening animation is removed. The profile requests learning recommendations only when the Learning Path section is selected, and Projects loads contribution history when Contributions is selected.

The client-heavy workspace uses regular Next.js rendering and route prefetching. The public pages are prerendered with meaningful HTML for search engines and readers without JavaScript. Progress and support widgets mount independently, and the public SEO metadata uses the custom production domain by default.

No database migration is needed.

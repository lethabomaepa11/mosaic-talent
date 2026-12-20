Saved filter repair challenge

Download these two files into the same folder:
https://mosaictalent.co.za/project-starters/saved-filter/filter.mjs
https://mosaictalent.co.za/project-starters/saved-filter/acceptance.mjs

With Node.js 20 or later, run:
  node --test acceptance.mjs

The app saves the selected status, but reading it on a fresh page
always returns the default filter. Fix filter.mjs. Preserve the
fallback to "all" for unknown values and unavailable storage.
The acceptance tests should pass without editing the test file.

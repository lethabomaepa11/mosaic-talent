# AdSense on public pages

The landing page, public how-to guide, public job listings and details, and public developer profiles include the async Google AdSense script for publisher `ca-pub-8398532988276096`. React places the script in the document head and deduplicates it by source. The script uses anonymous cross-origin loading.

Direct visits to authentication and workspace pages do not include the script. After navigation within the same document, a script loaded by an earlier public page can remain in the browser document until it is reloaded.

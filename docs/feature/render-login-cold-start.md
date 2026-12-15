# Login during Render cold starts

The login form is available while tenant resolution and session restoration run. Submission still requires a resolved, usable tenant. Returning users with a valid session are redirected to the workspace.

Submitting credentials supersedes any pending session restoration. A late token lookup or session validation response cannot overwrite the result of the explicit sign-in. The auth route redirects once sign-in succeeds, so failed attempts stay on the form and preserve the entered credentials.

The form shows progress during sign-in. The authentication request allows up to 90 seconds for the Free Render service to respond. If it times out, the user can submit again. Render can still spin down after idle periods.

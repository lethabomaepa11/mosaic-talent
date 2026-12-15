# Oracle and Render API failover

The frontend uses `NEXT_PUBLIC_API_BASE_URL` as its primary API. Set `NEXT_PUBLIC_API_FALLBACK_URL` to enable a second HTTPS origin. Use Oracle as primary and Render Free as fallback. The hosts must use the same database schema and compatible JWT signing and tenant configuration.

The browser tests the default tenant lookup before its first request and periodically when a current primary is in use. Oracle has a 2.5-second probe deadline and Render can take up to 75 seconds to respond while waking. A successful probe must return the expected ABP tenant result. If both hosts fail, new API operations wait for the next availability check.

While a browser tab uses Render, it checks Oracle in the background. Two consecutive healthy checks return traffic to Oracle. An unavailable Render host lets a healthy Oracle host take traffic immediately. Network errors and gateway failures trigger a fresh decision for later requests. In-flight operations finish on their selected host, and the frontend never resubmits a failed application request to the other host.

The origin selected at the start of GitHub OAuth owns its callback. Register both callback URLs with GitHub and configure each API to use its own callback. The frontend bearer token can work on either origin. An explicit logout suppresses restoration from an old backend session cookie until the next sign-in. A session that only exists as a host-specific cookie can require signing in again after a switch.

Test on a Vercel preview with an explicit branch-level Oracle primary and Render fallback. The outage check intercepts only the browser's Oracle readiness probe, so both shared API services can stay up. Enable the fallback in Production after the preview tests pass and redeploy the frontend so the new environment variable is bundled.

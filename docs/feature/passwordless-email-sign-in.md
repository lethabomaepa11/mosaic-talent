# Passwordless email sign-in

On the login page select Email code, enter an existing account email and request a six-digit code. Enter the code from the email to sign in through the normal authentication provider and JWT session. Password and GitHub sign-in remain available.

The API returns the same request response for eligible, unknown, throttled or disabled accounts. It stores a tenant-bound HMAC verification hash and a random nonce, expires the code after ten minutes and consumes it atomically on success. Five failed attempts invalidate a code, requests have a one-minute cooldown and each account can request at most five codes per hour. Host accounts, disabled tenants, locked, inactive, unconfirmed and two-factor accounts are ineligible. Existing account email ownership is required.

Delivery uses the existing ABP background job queue and Brevo. A delivery job contains the tenant, user identifier and nonce; no plaintext code is queued or logged. Replaced, expired or consumed challenges are skipped. Codes are derived using the configured JWT signing secret with purpose-separated HMAC inputs. Both Oracle and Render must share the same signing secret and database, so resend and verification limits survive failover.

Required configuration is the existing Authentication__JwtBearer__SecurityKey, Brevo__ApiKey, Brevo__SenderEmail and optional Brevo__SenderName. The sender must be verified in Brevo.

The additive EmailSignInChallenges migration creates the challenge table. The migration-first Oracle workflow applies it before the new API is promoted. Browser verification uses controlled API responses, so production delivery still needs an actual mailbox check after deployment.

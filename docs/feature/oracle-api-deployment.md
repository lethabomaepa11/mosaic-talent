# Oracle API deployment

The **Deploy API to Oracle** workflow deploys after the **CI** workflow passes for a push to `main`. A manual run also targets `main`. The runner builds the Linux amd64 image, labels it with the commit SHA, and streams it over SSH. Set the repository variables `ORACLE_API_HOST` and `ORACLE_API_DEPLOY_ENABLED`, and the secrets `ORACLE_API_SSH_KEY` and `ORACLE_API_KNOWN_HOSTS`. Enable deployments after HTTPS and runtime configuration are ready.

The VM runs Docker and Nginx. Install `aspnet-core/docker/oracle/deploy-api.sh` as the root-owned executable `/usr/local/sbin/mosaic-oracle-deploy`. Give the dedicated SSH key a forced command for this script with forwarding and interactive login disabled. Configure the domain using `nginx-api.conf` and provision a TLS certificate. Initialize `/etc/mosaic-talent/nginx-upstream.conf` to `return 503;` before the first deployment.

Store rotated runtime values in the root-only `/etc/mosaic-talent/api.env` file using Docker's env-file format. Include the Oracle public server URL, production client URL, CORS origins, authentication settings, database connection, and integration settings. Escape PEM line breaks as literal `\n` for the API's PEM parser. Configure OAuth callback URLs for the Oracle hostname before testing OAuth. Runtime credentials stay on the VM.

The deploy script starts a candidate container on the inactive loopback port and bypasses the image's automatic migration entrypoint. The database must already have the schema expected by the release. The script checks the candidate before updating the Nginx upstream and keeps the previous container stopped for rollback. If the candidate fails, the current Nginx upstream stays in service.

To roll back after a promotion, identify the previous container with `sudo docker ps -a`, start that container, and point `/etc/mosaic-talent/nginx-upstream.conf` back to its loopback port. Run `sudo nginx -t` before reloading Nginx. Verify the public API endpoint, password login and OAuth before switching the Vercel API URL. Keep Render serving traffic through that verification.

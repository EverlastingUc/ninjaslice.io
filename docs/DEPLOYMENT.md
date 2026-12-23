# Bot deployment

Run a single bot worker with Node 22 or build the Docker image using `docker build -t ninjaslice-bot .`. Supply DATABASE_URL and DISCORD_BOT_TOKEN through the host's secret manager. DISCORD_APPLICATION_ID and DISCORD_GUILD_ID are needed for command registration. Never bake secrets into the image.

Before starting a new release, back up PostgreSQL and run `npm run db:migrate` against the target database. Run `npm run bot:register` with a test guild ID, then start the worker with `npm run bot`. Global registration requires an explicit `--global` argument and no guild ID. The container includes the bot and migrations and can run the same npm scripts with environment variables supplied at runtime.

Set PORT to enable the HTTP listener. GET /live reports whether the process is stopping. GET /ready requires a connected Discord gateway and matching checksums for every migration required by the running version. It checks the migration ledger, not arbitrary manual schema changes. Both endpoints return only an ok flag. Configure the host's readiness probe against /ready and liveness probe against /live. Restrict network access to the probes where practical.

For Docker, pass secrets using a private env file outside the build context and publish the chosen port. Run one worker per bot token. Verify a test guild command, a database-backed profile and reconnect behavior before release. For rollback, stop the new worker and deploy the previous image. Check migration compatibility and restore a tested database backup if necessary. Never edit an already applied migration.

Apply migrations before starting the worker. Slash-command limits use the shared ns_command_limits table and fail closed when PostgreSQL is unavailable. Expired entries are removed periodically. Run only one gateway worker per bot token unless a supported sharding deployment is configured.

# Database setup

SQL in [migrations](migrations/) runs in filename order. Add a new numbered file for each change. Applied files are checked against the hashes in public.moveon_migrations.

Install the backend dependencies with `npm --prefix backend ci` from the repository root. Local startup applies migrations automatically. To apply pending migrations separately, stop the local server first and run the following from the root.

```powershell
npm run db:migrate -- --local
```

The connection adapter and drivers live in backend. Local data stays in the existing ignored backend/.pglite folder. Uploaded files stay in backend/.storage. Do not commit either folder.

For Neon, follow the [backend verification guide](../backend/README.md#verify-migrations-on-neon) before applying changes. Omitting --local targets the configured direct NEON_DEV_DATABASE_URL in backend/.env.local.

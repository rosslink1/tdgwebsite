# Secure inventory, staff sign-in, and photo uploads

The inventory manager now uses Supabase Auth, a shared Postgres inventory table, and Supabase Storage for uploaded vehicle photos. The browser only contains the project's public URL and anon/publishable key; never put a `service_role` key in this website.

## One-time setup
1. Create a Supabase project and open its SQL Editor.
2. Run the SQL in `supabase/schema.sql`.
3. In Supabase Authentication settings, turn off public sign-ups. Create each dealership staff account through the Supabase dashboard (Authentication → Users → Add user). Staff sign in at `/inventory.html` with the email/password you assign; there is deliberately no public sign-up form.
4. Copy the Project URL and anon/publishable key from the project's API settings into `supabase-config.js` as the values for `TDG_SUPABASE_URL` and `TDG_SUPABASE_ANON_KEY`. These are public client values. Do not use the `service_role` key.
5. Commit and deploy the website over HTTPS. Sign in, add a vehicle, and upload a JPEG, PNG, or WebP photo up to 8 MB. The listing and image then appear on the public homepage for all visitors.

The SQL enables public read-only access to vehicle listings and restricts listing edits and photo uploads to authenticated users. Keep public sign-ups disabled and only create accounts for trusted staff. Supabase project credentials are required before sign-in or shared inventory can work; without them the inventory manager reports that setup is incomplete rather than treating browser storage as a secure database.

## Notes
- The public home page loads the shared inventory on startup and subscribes to database changes. If a browser has older local demo inventory, the first successful cloud fetch replaces that local copy.
- Uploads are public-read because vehicle photos are displayed on the public website. Do not upload private/customer photos or documents.
- For production, configure Supabase email delivery, password recovery, MFA, backups, and your desired staff invitation process in the Supabase dashboard.

# Secure inventory, staff sign-in, and photo uploads

The inventory manager uses Supabase Auth, a shared Postgres inventory table, and Supabase Storage for uploaded vehicle photos. The browser only contains the project's public URL and anon/publishable key; never put a `service_role` key here.

## One-time setup
1. Create a Supabase project and open its SQL Editor.
2. Run the SQL in `supabase/schema.sql`.
3. In Supabase Authentication settings, turn off public sign-ups. Create each dealership staff account through the Supabase dashboard (Authentication → Users → Add user).
4. Copy the Project URL and anon/publishable key from the project's API settings into `supabase-config.js` as the values for `TDG_SUPABASE_URL` and `TDG_SUPABASE_ANON_KEY`. These are public client values. Do not use the `service_role` key.
5. Commit and deploy the website over HTTPS. Sign in at `/inventory.html`; add a vehicle and upload a JPEG, PNG, or WebP photo up to 8 MB. Inventory and images then appear publicly.

The SQL enables public read-only access to vehicle listings and restricts listing edits and photo uploads to authenticated users. Keep public sign-ups disabled and only create accounts for trusted staff. Supabase project credentials are required before sign-in or shared inventory can work.

## Business contact details
The public website is configured to display Texas Dealer Group Inc., 2405 Koster Rd Bldg B, Alvin, TX 77511; phone (281) 541-1881; and email richard@texasdealergroup.com. Contact-form submissions, including financing inquiries, open the visitor's email application addressed to that inbox. Email delivery depends on the visitor having a configured email app.

## Notes
- The public home page loads shared inventory from Supabase on startup and refreshes when inventory changes. Older local demo inventory is replaced after a successful cloud fetch.
- Uploaded vehicle photos are public-read because they display on the public site. Do not upload private/customer photos or documents.
- For production, configure Supabase email delivery, password recovery, MFA, backups, and your desired staff invitation process in the Supabase dashboard.

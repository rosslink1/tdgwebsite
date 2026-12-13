# Secure inventory, staff sign-in, and photo uploads

The inventory manager uses Supabase Auth, a shared Postgres inventory table, and Supabase Storage for uploaded vehicle photos. The browser only contains the project's public URL and anon/publishable key; never put a `service_role` key here.

## One-time setup
1. Create a Supabase project and open its SQL Editor.
2. Run the SQL in `supabase/schema.sql`.
3. In Supabase Authentication settings, turn off public sign-ups. Create each dealership staff account through the Supabase dashboard (Authentication → Users → Add user).
4. Copy the Project URL and anon/publishable key from the project's API settings into `supabase-config.js` as the values for `TDG_SUPABASE_URL` and `TDG_SUPABASE_ANON_KEY`. These are public client values. Do not use the `service_role` key.
5. Commit and deploy the website over HTTPS. Sign in at `/inventory.html`; add a vehicle and upload a JPEG, PNG, or WebP photo up to 8 MB. Inventory and images then appear publicly.

The SQL enables public read-only access to vehicle listings and restricts listing edits and photo uploads to authenticated users. Keep public sign-ups disabled and only create accounts for trusted staff. Supabase project credentials are required before sign-in or shared inventory can work.

## Google Merchant Center inventory feed

The inventory manager's **Export Google Sheet CSV** button downloads a one-time CSV. To publish a stable, automatically refreshed CSV URL:

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and link it to the project:
   ```sh
   supabase login
   supabase link --project-ref nvkztncdwgkhotgmhias
   ```
2. Generate a webhook secret in your terminal, then set the function secrets. Use the generated value in the database webhook in the next step:
   ```sh
   openssl rand -hex 32
   supabase secrets set INVENTORY_FEED_WEBHOOK_SECRET='replace-with-generated-value' PUBLIC_SITE_URL=https://www.texasdealergroup.com
   ```
   Replace the quoted value with the output from `openssl`.
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the Edge Function by Supabase. Never put the service-role key in website code or the webhook header.
3. Deploy the function with JWT verification disabled; it authenticates requests using the webhook secret instead:
   ```sh
   supabase functions deploy sync-inventory-feed --no-verify-jwt
   ```
4. In Supabase Dashboard, open **Database → Webhooks** and create a webhook for table `public.vehicles`. Select **INSERT**, **UPDATE**, and **DELETE**, use method **POST**, and set the URL to:
   `https://nvkztncdwgkhotgmhias.supabase.co/functions/v1/sync-inventory-feed`
   Add headers `x-inventory-feed-secret: <generated-secret>` and `Content-Type: application/json`. Use the secret value only (no `Bearer` prefix). The function also accepts the legacy `Authorization: Bearer <generated-secret>` header.
5. In **Storage**, create a public bucket named `inventory-feed`. Do not store private files in this bucket.
6. Invoke the function once with a `vehicles` event (for example via the Edge Function's **Test** panel) to publish the current inventory immediately. Use a POST body with `{"type":"UPDATE","schema":"public","table":"vehicles","record":{},"old_record":{}}` and the header `x-inventory-feed-secret: <generated-secret>`.
7. Copy the stable public file URL into Merchant Center as the feed URL:
   `https://nvkztncdwgkhotgmhias.supabase.co/storage/v1/object/public/inventory-feed/tdg-merchant-center-inventory.csv`

The function reads the latest complete inventory after each database change, so adding, editing, marking sold/available, or deleting a vehicle refreshes the same CSV file. Sold vehicles remain in the feed with `availability` set to `out of stock`. The feed includes the same listing fields as the manual CSV export; its bucket is public because Merchant Center must fetch it without signing in.

## Business contact details
The public website is configured to display Texas Dealer Group Inc., 2405 Koster Rd Bldg B, Alvin, TX 77511; phone (281) 541-1881; and email richard@texasdealergroup.com. Contact-form submissions, including financing inquiries, open the visitor's email application addressed to that inbox. Email delivery depends on the visitor having a configured email app.

## Notes
- The public home page loads shared inventory from Supabase on startup and refreshes when inventory changes. Older local demo inventory is replaced after a successful cloud fetch.
- Uploaded vehicle photos are public-read because they display on the public site. Do not upload private/customer photos or documents.
- For production, configure Supabase email delivery, password recovery, MFA, backups, and your desired staff invitation process in the Supabase dashboard.

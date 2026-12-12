# Texas Dealer Group website

A responsive static dealership website with a vehicle catalog and a shared, authenticated inventory manager.

## Pages
- `index.html` — public homepage with vehicle search, details, financing information, and contact details.
- `inventory.html` — staff-only inventory tools; staff authentication uses Supabase Auth.
- `vehicle.html?id=<vehicle-id>` — public, shareable detail page for one vehicle.
- `Export Google Sheet CSV` — creates a Merchant Center-ready CSV with a unique `link` URL for every listing.
- `inventory.js`, `site.js`, `cloud-inventory.js` — browser-side inventory, listing display, authentication, and cloud sync.
- `supabase/schema.sql` — database, access policies, and photo storage bucket.
- `supabase/functions/sync-inventory-feed/` — publishes a stable CSV feed to Supabase Storage when inventory changes.

## Secure inventory setup
Follow [SUPABASE-SETUP.md](SUPABASE-SETUP.md). The Supabase project URL and public anon/publishable key must be configured in `supabase-config.js` before the sign-in or shared inventory works. Do not add a `service_role` key to client-side code. Public sign-ups should remain disabled; staff accounts are created by an administrator.

To publish the inventory feed for Google Merchant Center, follow the **Google Merchant Center inventory feed** setup in [SUPABASE-SETUP.md](SUPABASE-SETUP.md).

## Preview
Open `index.html` or serve this directory with a static web server. The secure inventory and uploaded photos require the configured Supabase project and HTTPS deployment.

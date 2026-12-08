# Texas Dealer Group website

A responsive static dealership website with a vehicle catalog and a browser-based inventory manager.

## Pages
- `index.html` — public homepage with inventory search/filter/sorting, vehicle detail dialogs, financing information, contact details, and responsive navigation.
- `inventory.html` — inventory editor for adding, editing, copying, deleting, marking sold, featuring, importing, and exporting vehicles.
- `styles.css`, `site.js`, `inventory.js` — shared design system and client-side behavior.

## Preview
Open `index.html` directly for a quick preview, or serve this directory with any static web server (for example `python3 -m http.server 8000`) and visit `http://localhost:8000`.

## Inventory editor and data storage
The starter inventory is sample/demo data. On first load, the manager initializes browser `localStorage` with those sample listings. Changes are saved to the current browser and appear on the public page when that page is viewed in the same browser and origin. Use **Export inventory** to back up the inventory as JSON and **Import JSON** to restore it. The **Reset demo data** button replaces the current browser's listings with the starter listings.

This is a static front-end demo, not a production multi-user inventory system. The editor has no authentication and browser local storage is not shared across browsers or devices. Before publishing real dealership data, connect the editor to a secure backend/database, add staff authentication and authorization, validate uploads and data server-side, and configure a real contact email, phone number, address, and business hours. Contact form submission currently opens the visitor's default email app; no inquiry is sent or stored by a server.

## Before launch
1. Replace demo vehicles and photo URLs with current, accurate dealership inventory and properly licensed photos.
2. Verify the phone/email/address/hours and update those details in `index.html` and the contact form mailto in `site.js`.
3. Set up a secure server-backed inventory service and admin authentication before using the editor for live listings.
4. Review pricing, financing, vehicle-history, and other legal/business claims for accuracy.

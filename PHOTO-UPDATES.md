# Vehicle photo updates
- Homepage inventory cards use a cropped 16:10 landscape thumbnail, preventing tall/narrow source images from stretching the card layout.
- The inventory editor accepts up to 50 JPEG, PNG, or WebP photos per vehicle (8 MB max each). The live counter warns if more than 50 are selected and disables Save until the selection is reduced, keeping all other entered vehicle details intact.
- A successful save closes the editor. If a save fails, the editor and entered details stay open so the issue can be fixed and retried.
- The public gallery reads `image_urls`; the existing `image_urls` database column is used. If the project does not have it yet, run `supabase/photo-gallery-migration.sql` once in Supabase SQL Editor.

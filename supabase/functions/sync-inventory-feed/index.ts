import { createClient } from 'npm:@supabase/supabase-js@2';

const BUCKET = 'inventory-feed';
const FILE_PATH = 'tdg-merchant-center-inventory.csv';
const HEADERS = [
  'id', 'link', 'title', 'description', 'image_link', 'additional_image_link',
  'availability', 'condition', 'price', 'brand', 'model', 'vin', 'color',
  'vehicle_type', 'mileage', 'transmission', 'drivetrain', 'fuel', 'stock',
  'year', 'trim', 'featured', 'sold',
];

const csvValue = (value: unknown) => {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

function createCsv(vehicles: Record<string, unknown>[], siteUrl: URL) {
  const rows = vehicles.map((vehicle) => {
    const imageUrls = Array.isArray(vehicle.image_urls)
      ? vehicle.image_urls
      : vehicle.image ? [vehicle.image] : [];
    const values: Record<string, unknown> = {
      id: vehicle.id,
      link: new URL(`vehicle.html?id=${encodeURIComponent(String(vehicle.id))}`, siteUrl).href,
      title: [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' '),
      description: vehicle.description ||
        `Used ${[vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')} at Texas Dealer Group.`,
      image_link: vehicle.image || imageUrls[0] || '',
      additional_image_link: imageUrls.slice(1).join('|'),
      availability: vehicle.sold ? 'out of stock' : 'in stock',
      condition: 'used',
      price: `${Number(vehicle.price || 0)} USD`,
      brand: vehicle.make || '',
      model: vehicle.model || '',
      vin: vehicle.vin || '',
      color: vehicle.color || '',
      vehicle_type: vehicle.type || '',
      mileage: `${Number(vehicle.mileage || 0)} mi`,
      transmission: vehicle.transmission || '',
      drivetrain: vehicle.drivetrain || '',
      fuel: vehicle.fuel || '',
      stock: vehicle.stock || '',
      year: vehicle.year,
      trim: vehicle.trim || '',
      featured: Boolean(vehicle.featured),
      sold: Boolean(vehicle.sold),
    };
    return HEADERS.map((header) => csvValue(values[header])).join(',');
  });

  return `\uFEFF${[HEADERS.join(','), ...rows].join('\r\n')}`;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const webhookSecret = Deno.env.get('INVENTORY_FEED_WEBHOOK_SECRET');
  const authorization = request.headers.get('Authorization');
  const customSecret = request.headers.get('x-inventory-feed-secret');
  const providedSecret = customSecret ||
    (authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : null);
  if (!webhookSecret) {
    console.error('INVENTORY_FEED_WEBHOOK_SECRET is not configured for this function.');
    return new Response('Function secret is not configured.', { status: 500 });
  }
  if (!providedSecret) {
    console.warn('Inventory feed request did not include a supported secret header.');
    return new Response('Missing inventory feed secret header.', { status: 401 });
  }
  if (providedSecret !== webhookSecret) {
    console.warn('Inventory feed request secret did not match the configured function secret.', {
      customHeaderPresent: Boolean(customSecret),
      bearerHeaderPresent: Boolean(authorization?.startsWith('Bearer ')),
    });
    return new Response('Unauthorized', { status: 401 });
  }

  const siteUrlValue = Deno.env.get('PUBLIC_SITE_URL');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!siteUrlValue || !supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: 'Required function secrets are not configured.' }, { status: 500 });
  }

  try {
    const event = await request.json();
    if (
      event?.schema !== 'public' ||
      event?.table !== 'vehicles' ||
      !['INSERT', 'UPDATE', 'DELETE'].includes(event?.type)
    ) {
      return Response.json({ error: 'Expected a vehicles INSERT, UPDATE, or DELETE event.' }, { status: 400 });
    }

    const siteUrl = new URL(siteUrlValue);
    if (!['http:', 'https:'].includes(siteUrl.protocol)) {
      return Response.json({ error: 'PUBLIC_SITE_URL must use HTTP or HTTPS.' }, { status: 500 });
    }
    if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/';

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: vehicles, error: queryError } = await supabase
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: false });
    if (queryError) throw queryError;

    const csv = createCsv(vehicles || [], siteUrl);
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(FILE_PATH, new Blob([csv], { type: 'text/csv;charset=utf-8' }), {
        contentType: 'text/csv; charset=utf-8',
        cacheControl: '60',
        upsert: true,
      });
    if (uploadError) throw uploadError;

    const { data: publicUrl } = supabase.storage.from(BUCKET).getPublicUrl(FILE_PATH);
    return Response.json({ url: publicUrl.publicUrl, vehicles: vehicles?.length || 0 });
  } catch (error) {
    console.error('Could not publish inventory feed:', error);
    return Response.json({ error: 'Could not publish inventory feed.' }, { status: 500 });
  }
});

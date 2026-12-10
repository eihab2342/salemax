# First-party site analytics

The public frontend sends anonymous page-view events for published pages. Preview
pages, local development, known bot user agents and DNT/GPC opt-outs are excluded.
The frontend keeps a random browser UUID in localStorage; with storage disabled,
it uses a volatile UUID. Counts therefore estimate browsers, not identified people.

Laravel accepts only configured frontend Origins and live CMS page paths. Event
UUIDs deduplicate retries. Visitor UUIDs are HMAC hashed before storage; IP addresses,
raw user agents, full referrer URLs and query strings are not stored. Only a
referrer hostname and a coarse device category are retained. Origin headers and
UUIDs can be spoofed: this is lightweight product analytics, not fraud measurement.

Only active admins can read `/admin/api/analytics`. Reports include page views,
distinct browser identifiers, comparisons over adjacent equal periods, daily data,
top paths, referring hosts, devices and browsers seen in the last five minutes.
Dates are grouped in Africa/Cairo. A zero baseline shows no comparison, not a
fabricated growth percentage. No historical visits are reconstructed.

Production needs the deployed frontend in `CORS_ALLOWED_ORIGINS`, migrations, and
the frontend tracker deployment. Run `php artisan cms:prune-analytics` daily via
cron if available. As a shared-hosting fallback, collection also prunes expired
rows at most once per 24 hours when a new accepted visit arrives. It retains 180
days to support 90-day period comparisons. Credentials and
the Laravel application key must never be sent to the frontend.

The dashboard's attention queue also highlights pages with draft changes, new
inquiries and a direct action to review contact forms. It does not automatically
publish content or activate forms.

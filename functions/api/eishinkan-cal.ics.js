const ICS_URL =
  'https://calendar.google.com/calendar/ical/12370ad6e281769d6fbc3297f89c226698c08c2b182b1394a2d67f97801638ac%40group.calendar.google.com/public/basic.ics';

export async function onRequestGet() {
  try {
    const upstream = await fetch(ICS_URL, {
      headers: { Accept: 'text/calendar, text/plain, */*' },
      cf: { cacheTtl: 300, cacheEverything: true }
    });
    if (!upstream.ok) {
      return new Response(`Upstream calendar error (${upstream.status})`, {
        status: upstream.status,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
    const body = await upstream.text();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (err) {
    return new Response('Calendar fetch failed', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

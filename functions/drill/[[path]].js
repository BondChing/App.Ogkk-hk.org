export function onRequestGet({ env, request }) {
  return env.ASSETS.fetch(new URL('/', request.url));
}

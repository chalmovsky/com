// POST email=… saves the address. Nothing else is stored, and nothing is sent from here.
// The form works without JavaScript too: then the answer is a small page instead of one word.
interface Env {
  DB: { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const SITE = 'https://chalmovsky.com';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') return Response.redirect(SITE, 302);
    if (request.headers.get('origin') !== SITE) return answer(request, 403, 'Please use the form on the site.');
    if (Number(request.headers.get('content-length') ?? 0) > 2000) return answer(request, 413, 'That is too long.');

    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
    if (!success) return answer(request, 429, 'Too many tries. Please wait a minute.');

    const form = await request.formData().catch(() => null);
    const email = String(form?.get('email') ?? '').trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@<>"(),:;]+@[^\s@<>"(),:;]+\.[^\s@<>"(),:;.]+$/.test(email)) {
      return answer(request, 400, 'That does not look like an email address.');
    }
    // "website" is hidden from people, so only bots fill it in. An address that is already
    // here gets the same answer as a new one, so nobody can check who is on the list.
    if (!form?.get('website')) {
      await env.DB.prepare('INSERT OR IGNORE INTO readers (email) VALUES (?)').bind(email).run();
    }
    return answer(request, 200, "Thank you. I'll write when there's something new.");
  },
};

function answer(request: Request, status: number, text: string): Response {
  const headers = { 'access-control-allow-origin': SITE, 'cache-control': 'no-store', vary: 'accept' };
  if (!request.headers.get('accept')?.includes('text/html')) return new Response(text, { status, headers });
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light dark"><title>Chalmovský</title>
<body style="max-width:40em;margin:auto;padding:1em;line-height:1.5;font-family:Charter,'Bitstream Charter','Sitka Text',Cambria,serif">
<p>${text}</p><p><a href="${SITE}">← home</a></p>`,
    { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } },
  );
}

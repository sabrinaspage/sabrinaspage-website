function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function unauthorized() {
  return new Response('Authentication required.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Sabrina Staging", charset="UTF-8"',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'private, no-store',
    },
  });
}

export async function onRequest(context) {
  const expectedPassword = context.env.STAGING_PASSWORD;
  const expectedUser = context.env.STAGING_USER || '';

  if (!expectedPassword) {
    return new Response('Staging password is not configured yet.', {
      status: 503,
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  const authHeader = context.request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Basic ')) {
    return unauthorized();
  }

  let decoded = '';
  try {
    decoded = atob(authHeader.slice(6).trim());
  } catch {
    return unauthorized();
  }

  const sep = decoded.indexOf(':');
  if (sep === -1) {
    return unauthorized();
  }

  const user = decoded.slice(0, sep);
  const pass = decoded.slice(sep + 1);

  const userOk = expectedUser ? constantTimeEqual(user, expectedUser) : true;
  const passOk = constantTimeEqual(pass, expectedPassword);

  if (!userOk || !passOk) {
    return unauthorized();
  }

  const response = await context.next();
  const nextResponse = new Response(response.body, response);
  nextResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return nextResponse;
}

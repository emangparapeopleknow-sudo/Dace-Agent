function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'X-Token-Limit': 'unlimited',
  };
}

function checkAuth(headers) {
  const expected = (process.env.API_KEY || '').trim();
  if (!expected) return true;
  const auth = headers.authorization || headers.Authorization || '';
  return auth === `Bearer ${expected}`;
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }
  if (!checkAuth(event.headers || {})) {
    return {
      statusCode: 401,
      headers: { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        error: { message: 'API key tidak valid', type: 'auth_error' },
      }),
    };
  }

  const modelName = process.env.MODEL_NAME || 'LYZ-DACE-0.1';
  return {
    statusCode: 200,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      object: 'list',
      data: [
        {
          id: modelName,
          object: 'model',
          created: Math.floor(Date.now() / 1000),
          owned_by: 'lyz-dace',
          token_limit: '∞',
        },
      ],
    }),
  };
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }
  const modelName = process.env.MODEL_NAME || 'LYZ-DACE-0.1';
  const hasKey = Boolean((process.env.API_KEY || '').trim());
  return {
    statusCode: 200,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      ok: true,
      model: modelName,
      api_key_required: hasKey,
      token_limit: '∞',
      unlimited: true,
    }),
  };
};

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'X-Token-Limit': 'unlimited',
  };
}

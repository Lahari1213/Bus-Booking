import {
  buildVerifyOrderResponse,
  parseBody,
  setJsonHeaders,
  type ApiReq,
  type ApiRes,
} from '../_lib/payments';

export default function handler(req: ApiReq, res: ApiRes) {
  setJsonHeaders(res);
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const body = parseBody<Record<string, unknown>>(req);
  const result = buildVerifyOrderResponse(body);
  return res.status(result.status).json(result.data);
}

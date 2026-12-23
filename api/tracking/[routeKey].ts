import {
  buildTrackingTelemetry,
  getQueryString,
  setJsonHeaders,
  type ApiReq,
  type ApiRes,
} from '../_lib/payments';

export default function handler(req: ApiReq, res: ApiRes) {
  setJsonHeaders(res);
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const routeKey = getQueryString(req, 'routeKey') || 'tirupati-bengaluru';
  return res.status(200).json(buildTrackingTelemetry(routeKey));
}

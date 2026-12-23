import {
  getQueryString,
  SERVER_OFFERS,
  setJsonHeaders,
  todayIST,
  type ApiReq,
  type ApiRes,
} from './_lib/payments';

export default function handler(req: ApiReq, res: ApiRes) {
  setJsonHeaders(res);
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const today = todayIST();
  const routeKey = getQueryString(req, 'routeKey').toLowerCase();
  const operator = getQueryString(req, 'operator').toLowerCase();
  const active = SERVER_OFFERS.filter((o) => {
    if (!o.active || today < o.startDate || today > o.endDate) return false;
    if (routeKey && o.scope === 'route' && !o.routes?.some((r) => r.toLowerCase() === routeKey)) return false;
    if (operator && o.scope === 'operator' && !o.operators?.some((n) => n.toLowerCase() === operator)) return false;
    return true;
  });
  return res.status(200).json({ todayIST: today, isDemo: true, offers: active });
}

import {
  isUsingConfiguredSecret,
  setJsonHeaders,
  todayIST,
  type ApiReq,
  type ApiRes,
} from './_lib/payments';

export default function handler(req: ApiReq, res: ApiRes) {
  setJsonHeaders(res);
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  return res.status(200).json({
    ok: true,
    gatewayMode:
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
        ? 'razorpay_sandbox'
        : 'builtin_sandbox',
    signingConfigured: isUsingConfiguredSecret(),
    googleMapsConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
    todayIST: todayIST(),
  });
}

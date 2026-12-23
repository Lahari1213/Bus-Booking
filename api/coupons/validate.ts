import {
  parseBody,
  setJsonHeaders,
  validateAndComputeCoupon,
  type ApiReq,
  type ApiRes,
} from '../_lib/payments';

export default function handler(req: ApiReq, res: ApiRes) {
  setJsonHeaders(res);
  if (req.method && req.method !== 'POST') {
    return res.status(405).json({ valid: false, error: 'Method not allowed.' });
  }
  const { code, amount, routeKey, operatorName } = parseBody<Record<string, unknown>>(req);
  const baseAmount = Number(amount);
  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ valid: false, error: 'Please enter a coupon code.' });
  }
  if (!Number.isFinite(baseAmount) || baseAmount <= 0 || baseAmount > 200000) {
    return res.status(400).json({ valid: false, error: 'Invalid fare amount.' });
  }
  const result = validateAndComputeCoupon({
    code,
    baseAmount,
    routeKey: typeof routeKey === 'string' ? routeKey : undefined,
    operatorName: typeof operatorName === 'string' ? operatorName : undefined,
  });
  if (!result.ok) {
    return res.status(400).json({ valid: false, error: result.error });
  }
  return res.status(200).json({
    valid: true,
    code: result.offer!.code,
    title: result.offer!.title,
    originalAmount: baseAmount,
    discountAmount: result.discountAmount,
    finalAmount: result.finalAmount,
    isDemoOffer: true,
  });
}

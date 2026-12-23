import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { BookingRecord, LanguageCode } from '../types';
import { getDict } from '../i18n';
import { cityLabel } from '../data/catalog';
import { getBusBrand, type OperatorBrand } from '../data/branding';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

/**
 * Loads an image URL (same-origin asset or CORS-enabled URL) onto an offscreen canvas
 * and returns a clean JPEG data URL + natural aspect ratio so jsPDF always embeds it reliably.
 */
async function loadPhotoDataUrl(url: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        const maxW = 900;
        const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.88),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Renders a crisp high-resolution coach illustration matching the exact operator colours,
 * name, and fleet model onto a canvas data URL — used when an operator uses custom livery
 * or if an external photo cannot be loaded into the PDF.
 */
function renderCoachIllustrationDataUrl(
  brand: OperatorBrand,
  busNumber: string
): { dataUrl: string; width: number; height: number } | null {
  try {
    const W = 720;
    const H = 260;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Soft studio background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f3ede0');
    grad.addColorStop(1, '#e2dac9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Shadow
    ctx.fillStyle = 'rgba(14,28,54,0.22)';
    ctx.beginPath();
    ctx.ellipse(360, 224, 290, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Roof AC pod
    ctx.fillStyle = brand.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(190, 32, 180, 16, 8);
    ctx.fill();

    // Main Coach Body
    ctx.fillStyle = brand.primaryColor;
    ctx.strokeStyle = '#0e1c36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(64, 46, 592, 158, 22);
    ctx.fill();
    ctx.stroke();

    // Secondary livery sweep
    ctx.fillStyle = brand.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(118, 204);
    ctx.quadraticCurveTo(260, 124, 460, 138);
    ctx.lineTo(656, 118);
    ctx.lineTo(656, 168);
    ctx.quadraticCurveTo(460, 174, 260, 204);
    ctx.closePath();
    ctx.fill();

    // Accent pinstripe
    ctx.strokeStyle = brand.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(148, 182);
    ctx.quadraticCurveTo(320, 122, 656, 108);
    ctx.stroke();

    // Panoramic windows
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(122, 62, 514, 48, 8);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    for (let wx = 192; wx <= 560; wx += 74) {
      ctx.beginPath();
      ctx.moveTo(wx, 62);
      ctx.lineTo(wx, 110);
      ctx.stroke();
    }

    // Operator Name & Bus Model
    ctx.fillStyle = brand.textOnSecondary;
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Helvetica, Arial, sans-serif';
    ctx.fillText(brand.name.toUpperCase(), 412, 162);
    ctx.font = 'bold 12px Helvetica, Arial, sans-serif';
    ctx.fillText(`${brand.fleetModel}  ·  ${busNumber}`, 412, 182);

    // Front Windshield
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(64, 58, 46, 76, 8);
    ctx.fill();

    // Headlight & taillight
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(64, 168, 16, 12);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(644, 160, 12, 26);

    // Wheels
    const drawWheel = (cx: number) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, 204, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx, 204, 13, 0, Math.PI * 2);
      ctx.fill();
    };
    drawWheel(168);
    drawWheel(530);
    if (brand.isMultiAxle) drawWheel(586);

    // Caption badge
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.font = '11px Helvetica, Arial, sans-serif';
    ctx.fillText(`Illustrative demo coach · ${brand.colorSchemeLabel}`, 14, 246);

    return { dataUrl: canvas.toDataURL('image/jpeg', 0.9), width: W, height: H };
  } catch {
    return null;
  }
}

export async function downloadTicketPdf(booking: BookingRecord, lang: LanguageCode): Promise<void> {
  const t = getDict(lang);
  const safeOperator = booking.operatorName || 'Royal Express';
  const safeFrom = booking.fromCity || 'Tirupati';
  const safeTo = booking.toCity || 'Bengaluru';
  const safeSeats = Array.isArray(booking.seatNumbers) ? booking.seatNumbers : [];
  const safePassengers = Array.isArray(booking.passengers) ? booking.passengers : [];
  const safePaymentMethod = (booking.paymentMethod || 'demo').toUpperCase();
  const safeQrPayload = booking.qrPayload || `BusGo:${booking.bookingId || 'DEMO'}`;
  const brand = getBusBrand(safeOperator);
  const [pr, pg, pb] = hexToRgb(brand.primaryColor);
  const [sr, sg, sb] = hexToRgb(brand.secondaryColor);
  const [tr, tg, tb] = hexToRgb(brand.textOnPrimary);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let qrDataUrl = '';
  try {
    qrDataUrl = await generateQrDataUrl(safeQrPayload);
  } catch {
    qrDataUrl = '';
  }

  // Load actual operator-matched exterior photo (or render matched coach illustration cleanly)
  const photoAsset = brand.exteriorPhoto ? await loadPhotoDataUrl(brand.exteriorPhoto) : null;
  const busVisual = photoAsset || renderCoachIllustrationDataUrl(brand, booking.busNumber || 'DEMO');

  // Branded Header band
  doc.setFillColor(pr, pg, pb);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setFillColor(sr, sg, sb);
  doc.rect(0, 36, 210, 2.8, 'F');

  // BusGo Logo Mark
  doc.setFillColor(27, 95, 245);
  doc.roundedRect(14, 9, 12, 12, 2.5, 2.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('B', 18.2, 17.5);

  doc.setTextColor(tr, tg, tb);
  doc.setFontSize(19);
  doc.text(`BusGo · ${brand.name}`, 30, 17);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${brand.fleetModel}  |  ${brand.colorSchemeLabel}`, 30, 24.5);

  doc.setFontSize(9);
  doc.text(`Booking ID / PNR: ${booking.bookingId}`, 124, 16);
  doc.text('DEMO PAYMENT - NO REAL MONEY DEDUCTED', 124, 24);

  // Route headline
  doc.setTextColor(14, 28, 54);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text(`${safeFrom}  ->  ${safeTo}`, 14, 51);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${cityLabel(safeFrom, lang)} to ${cityLabel(safeTo, lang)} · Journey Date: ${booking.journeyDate || '-'} · ${booking.busType || ''}`,
    14,
    57.5
  );

  // Embedded Bus Photo / Coach Illustration Block (proportional fit!)
  let contentTop = 64;
  if (busVisual) {
    const boxX = 14;
    const boxY = 63;
    const boxW = 182;
    const boxH = 44;

    doc.setFillColor(245, 240, 230);
    doc.setDrawColor(215, 205, 186);
    doc.roundedRect(boxX, boxY, boxW, boxH, 3, 3, 'FD');

    const imgRatio = busVisual.width / busVisual.height;
    const maxImgW = 104;
    const maxImgH = boxH - 6;
    let drawW = maxImgW;
    let drawH = drawW / imgRatio;
    if (drawH > maxImgH) {
      drawH = maxImgH;
      drawW = drawH * imgRatio;
    }
    const imgX = boxX + 4;
    const imgY = boxY + (boxH - drawH) / 2;
    doc.addImage(busVisual.dataUrl, 'JPEG', imgX, imgY, drawW, drawH);

    // Operator details beside the coach image
    const infoX = imgX + drawW + 6;
    doc.setTextColor(14, 28, 54);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(brand.name, infoX, boxY + 11);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Vehicle: ${booking.busNumber}`, infoX, boxY + 18);
    doc.text(`Livery: ${brand.colorSchemeLabel}`, infoX, boxY + 24);
    doc.text(`Type: ${booking.busType}`, infoX, boxY + 30);
    doc.setTextColor(120, 113, 108);
    doc.setFontSize(7.5);
    doc.text(photoAsset ? 'Illustrative operator exterior photo' : 'Illustrative coach livery artwork', infoX, boxY + 37);

    contentTop = boxY + boxH + 8;
  }

  // Trip Details Grid
  doc.setDrawColor(220, 210, 191);
  doc.line(14, contentTop, 196, contentTop);

  const fields: [string, string, number, number][] = [
    [t.ticket.departure, booking.departureTime || '--:--', 14, contentTop + 9],
    [t.ticket.arrival, booking.arrivalTime || '--:--', 62, contentTop + 9],
    [t.ticket.seats, safeSeats.join(', ') || '-', 112, contentTop + 9],
    [t.ticket.totalPaid, `INR ${Number(booking.totalAmount || 0).toFixed(2)}`, 158, contentTop + 9],
    [t.ticket.boarding, booking.boardingPoint || `${safeFrom} Main Stand`, 14, contentTop + 24],
    [t.ticket.dropping, booking.droppingPoint || `${safeTo} Main Stand`, 112, contentTop + 24],
    [t.ticket.paymentStatus, 'DEMO (NO REAL MONEY)', 14, contentTop + 39],
    ['Payment Ref', booking.paymentId || 'DEMO', 112, contentTop + 39],
  ];

  fields.forEach(([label, val, x, y]) => {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.text(label.toUpperCase(), x, y);
    doc.setFontSize(10);
    doc.setTextColor(14, 28, 54);
    doc.setFont('helvetica', 'bold');
    const safeVal = String(val).length > 36 ? String(val).slice(0, 35) + '…' : String(val);
    doc.text(safeVal, x, y + 5.5);
  });

  // Passenger list
  const paxTop = contentTop + 52;
  doc.setDrawColor(220, 210, 191);
  doc.line(14, paxTop, 196, paxTop);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(14, 28, 54);
  doc.text('Passenger Details', 14, paxTop + 9);

  let py = paxTop + 17;
  safePassengers.forEach((p, idx) => {
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(
      `${idx + 1}. ${p.name || 'Passenger'}   |   Seat ${p.seatNumber || '-'}   |   Age ${p.age || '-'}   |   ${p.gender || '-'}   |   ${p.phone || '-'}`,
      14,
      py
    );
    py += 6.5;
  });

  // QR Verification Box
  const qrTop = Math.max(py + 8, 212);
  doc.setFillColor(251, 247, 239);
  doc.setDrawColor(215, 205, 186);
  doc.roundedRect(14, qrTop, 182, 52, 3, 3, 'FD');
  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', 20, qrTop + 4, 44, 44);
  }
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(14, 28, 54);
  doc.text('Ticket Verification QR Code', 72, qrTop + 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Booking ID / PNR: ${booking.bookingId}`, 72, qrTop + 23);
  doc.text(`Payment Method: ${safePaymentMethod} (Demo - No Real Money)`, 72, qrTop + 30);
  doc.text('Please carry a valid government photo ID during boarding.', 72, qrTop + 37);
  doc.text('BusGo Support: support@busgo.example  |  1800-000-0000 (Demo)', 72, qrTop + 44);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 108);
  doc.text(
    `Generated by BusGo · ${brand.name} · Demo Payment - No Real Money Deducted`,
    14,
    284
  );

  doc.save(`BusGo-Ticket-${booking.bookingId}.pdf`);
}

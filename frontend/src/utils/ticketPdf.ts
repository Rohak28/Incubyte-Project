import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BookingItem, User } from '../types';

export function buildTicketQrPayload(booking: BookingItem): string {
  const ref = `SP-${String(booking.id).padStart(5, '0')}`;
  return JSON.stringify({
    ref,
    eventCode: booking.eventCode,
    event: booking.eventName,
    attendee: booking.attendeeName || 'Guest',
    phone: booking.attendeePhone || '',
    tickets: booking.tickets,
    status: booking.status,
  });
}

export async function downloadTicketPdf(booking: BookingItem, user?: User | null): Promise<void> {
  const bookingRef = `SP-${String(booking.id).padStart(5, '0')}`;
  const attendeeName = booking.attendeeName || user?.name || 'Guest';
  const attendeePhone = booking.attendeePhone || user?.phone || 'Not provided';
  const attendeeEmail = user?.email || '';

  const qrDataUrl = await QRCode.toDataURL(buildTicketQrPayload(booking), {
    width: 240,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Header Banner
  doc.setFillColor(49, 46, 129); // indigo-900
  doc.rect(0, 0, 210, 42, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('StagePass E-Ticket', 16, 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(199, 210, 254);
  doc.text('Official Venue Entry Pass • Present this PDF & QR Code at Gate', 16, 27);
  doc.text(`Booking Reference: ${bookingRef}`, 16, 35);

  // Status Pill
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.roundedRect(156, 14, 38, 10, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(booking.status.toUpperCase(), 175, 20.5, { align: 'center' });

  // Event Title & Performers
  let y = 56;
  doc.setTextColor(99, 102, 241);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`${booking.category.toUpperCase()}  •  ${booking.eventCode}`, 16, y);

  y += 8;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(booking.eventName, 178) as string[];
  doc.text(titleLines, 16, y);
  y += titleLines.length * 7.5;

  if (booking.performers) {
    doc.setTextColor(67, 56, 202);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const performerLines = doc.splitTextToSize(`Featuring: ${booking.performers}`, 178) as string[];
    doc.text(performerLines, 16, y + 2);
    y += performerLines.length * 6 + 2;
  }

  // Divider
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(16, y, 194, y);
  y += 10;

  // Event & Venue Details + QR Code
  const detailsStartY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('VENUE', 16, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(booking.venue, 16, y + 5.5);

  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('DATE & TIME', 16, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(new Date(booking.eventDateTime).toLocaleString(), 16, y + 5.5);

  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('ADMIT / SEATS', 16, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`${booking.tickets} ${booking.tickets === 1 ? 'Seat' : 'Seats'}`, 16, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL PAID', 72, y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229);
  doc.text(`Rs. ${booking.totalPrice.toFixed(2)}`, 72, y + 5.5);

  // QR Code Box on Right
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(142, detailsStartY - 2, 52, 58, 3, 3, 'FD');
  doc.addImage(qrDataUrl, 'PNG', 147, detailsStartY + 2, 42, 42);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(bookingRef, 168, detailsStartY + 51, { align: 'center' });

  // Attendee Box
  y = Math.max(y + 18, detailsStartY + 64);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(16, y, 178, 34, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229);
  doc.text('TICKET HOLDER DETAILS', 22, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`Name: ${attendeeName}`, 22, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.text(`Phone / WhatsApp: ${attendeePhone}`, 22, y + 23);
  if (attendeeEmail) {
    doc.text(`Email: ${attendeeEmail}`, 22, y + 29.5);
  }

  // Event Description if present
  y += 44;
  if (booking.description) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('EVENT INFORMATION', 16, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const descLines = doc.splitTextToSize(booking.description, 178) as string[];
    doc.text(descLines, 16, y + 5.5);
    y += descLines.length * 5 + 10;
  }

  // Footer Instructions
  doc.setDrawColor(226, 232, 240);
  doc.line(16, 272, 194, 272);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Please carry a valid photo ID along with this E-Ticket PDF. Gates open 45 minutes before the scheduled start time.',
    16,
    279
  );
  doc.text(`Booked on ${new Date(booking.bookedAt).toLocaleString()} • StagePass Ticketing`, 16, 285);

  doc.save(`StagePass-Ticket-${bookingRef}.pdf`);
}

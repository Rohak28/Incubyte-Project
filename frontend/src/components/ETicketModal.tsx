import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  MessageCircle,
  Mic2,
  Phone,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { BookingItem, User } from '../types';
import { getEventImage } from '../utils/eventImages';
import { buildTicketQrPayload, downloadTicketPdf } from '../utils/ticketPdf';

interface ETicketModalProps {
  booking: BookingItem;
  user?: User | null;
  onClose: () => void;
}

export const ETicketModal: React.FC<ETicketModalProps> = ({ booking, user, onClose }) => {
  const bookingRef = `SP-${String(booking.id).padStart(5, '0')}`;
  const [qrUrl, setQrUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  const attendeeName = booking.attendeeName || user?.name || 'Guest';
  const attendeePhone = booking.attendeePhone || user?.phone || '';

  useEffect(() => {
    QRCode.toDataURL(buildTicketQrPayload(booking), {
      width: 160,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrUrl)
      .catch(() => setQrUrl(''));
  }, [booking]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadTicketPdf(booking, user);
    } finally {
      setDownloading(false);
    }
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = attendeePhone.replace(/\D/g, '');
    const message = [
      `🎟️ *StagePass E-Ticket (${bookingRef})*`,
      `Event: ${booking.eventName} (${booking.eventCode})`,
      booking.performers ? `Featuring: ${booking.performers}` : '',
      `Venue: ${booking.venue}`,
      `Date: ${new Date(booking.eventDateTime).toLocaleString()}`,
      `Attendee: ${attendeeName}`,
      `Seats: ${booking.tickets} | Total Paid: $${booking.totalPrice.toFixed(2)}`,
      `Status: ${booking.status.toUpperCase()}`,
    ]
      .filter(Boolean)
      .join('\n');

    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 max-h-[92vh] flex flex-col">
        {/* Top Event Banner */}
        <div className="relative h-36 bg-slate-900 shrink-0">
          <img
            src={getEventImage(booking.category)}
            alt={booking.eventName}
            className="w-full h-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between text-white gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                {booking.eventCode}
              </span>
              <h3 className="text-lg font-bold leading-tight truncate">{booking.eventName}</h3>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-xs font-semibold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confirmed
            </span>
          </div>
        </div>

        {/* Ticket Body */}
        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="space-y-2 text-sm text-slate-600">
            {booking.performers && (
              <div className="flex items-center gap-2 text-indigo-700 font-medium">
                <Mic2 className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>{booking.performers}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="font-medium text-slate-800">{booking.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{new Date(booking.eventDateTime).toLocaleString()}</span>
            </div>
          </div>

          {/* Attendee Info */}
          <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <UserIcon className="w-3.5 h-3.5 text-indigo-600" />
              {attendeeName}
            </span>
            {attendeePhone && (
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                {attendeePhone}
              </span>
            )}
          </div>

          {/* Perforated Divider */}
          <div className="relative flex items-center py-1">
            <div className="w-5 h-5 rounded-full bg-slate-950/65 -ml-8" />
            <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-2" />
            <div className="w-5 h-5 rounded-full bg-slate-950/65 -mr-8" />
          </div>

          {/* Ticket Stub Details + QR */}
          <div className="flex items-center justify-between gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="space-y-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Booking Ref
                </p>
                <p className="text-sm font-mono font-bold text-slate-900">{bookingRef}</p>
              </div>
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Admit
                  </p>
                  <p className="text-sm font-bold text-slate-900 inline-flex items-center gap-1">
                    <Ticket className="w-3.5 h-3.5 text-indigo-600" />
                    {booking.tickets} {booking.tickets === 1 ? 'Seat' : 'Seats'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Total Paid
                  </p>
                  <p className="text-sm font-bold text-indigo-600">
                    ${booking.totalPrice.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center bg-white p-2 rounded-xl border border-slate-200 shadow-sm shrink-0">
              {qrUrl ? (
                <img src={qrUrl} alt={`QR for ${bookingRef}`} className="w-20 h-20" />
              ) : (
                <div className="w-20 h-20 bg-slate-100 rounded animate-pulse" />
              )}
              <span className="text-[10px] font-mono text-slate-400 mt-1">{bookingRef}</span>
            </div>
          </div>

          {/* Action Buttons: Download PDF & WhatsApp */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Generating...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={handleSendWhatsApp}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <MessageCircle className="w-4 h-4" />
              Send on WhatsApp
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

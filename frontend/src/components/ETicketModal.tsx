import React from 'react';
import { Calendar, CheckCircle2, MapPin, QrCode, Ticket, X } from 'lucide-react';
import { BookingItem } from '../types';
import { getEventImage } from '../utils/eventImages';

interface ETicketModalProps {
  booking: BookingItem;
  onClose: () => void;
}

export const ETicketModal: React.FC<ETicketModalProps> = ({ booking, onClose }) => {
  const bookingRef = `SP-${String(booking.id).padStart(5, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        {/* Top Event Banner */}
        <div className="relative h-36 bg-slate-900">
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
          <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between text-white">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                {booking.eventCode}
              </span>
              <h3 className="text-lg font-bold leading-tight">{booking.eventName}</h3>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Confirmed
            </span>
          </div>
        </div>

        {/* Ticket Body */}
        <div className="p-6 space-y-4">
          <div className="space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="font-medium text-slate-800">{booking.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{new Date(booking.eventDateTime).toLocaleString()}</span>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="relative flex items-center py-2">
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

            <div className="flex flex-col items-center justify-center bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm shrink-0">
              <QrCode className="w-16 h-16 text-slate-900" />
              <span className="text-[10px] font-mono text-slate-400 mt-1">{bookingRef}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { MessageCircle, Minus, Phone, Plus, Ticket, User as UserIcon, X } from 'lucide-react';
import { EventItem, User } from '../types';
import { getEventImage } from '../utils/eventImages';

interface BookModalProps {
  event: EventItem;
  user: User;
  onClose: () => void;
  onConfirm: (
    eventId: number,
    tickets: number,
    attendee: { attendeeName: string; attendeePhone: string }
  ) => Promise<void>;
}

export const BookModal: React.FC<BookModalProps> = ({ event, user, onClose, onConfirm }) => {
  const [tickets, setTickets] = useState(1);
  const [attendeeName, setAttendeeName] = useState(user.name);
  const [attendeePhone, setAttendeePhone] = useState(user.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = (tickets * event.ticketPrice).toFixed(2);
  const quickCounts = [1, 2, 3, 4, 6].filter((n) => n <= event.seatsAvailable);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = attendeePhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('A valid phone / WhatsApp number (7-15 digits) is compulsory to receive your ticket.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets, {
        attendeeName: attendeeName.trim(),
        attendeePhone: attendeePhone.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        <div className="relative h-32 bg-slate-900">
          <img
            src={getEventImage(event.category)}
            alt={event.name}
            className="w-full h-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 text-white bg-slate-900/70 hover:bg-slate-900 rounded-full"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-5 right-5 text-white">
            <span className="text-[11px] font-mono text-indigo-300">{event.eventCode}</span>
            <h3 className="text-lg font-bold leading-tight truncate">{event.name}</h3>
            <p className="text-xs text-slate-300 truncate">
              {event.venue} • {new Date(event.dateTime).toLocaleString()}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Quick-Pick Ticket Pills */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800">
                How many seats?
              </label>
              <span className="text-xs text-slate-500">
                {event.seatsAvailable} available
              </span>
            </div>

            {quickCounts.length > 0 && (
              <div className="flex items-center gap-2">
                {quickCounts.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTickets(count)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold border transition ${
                      tickets === count
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            )}

            {/* Stepper Control */}
            <div className="flex items-center justify-between bg-slate-50 rounded-xl p-2 border border-slate-200">
              <button
                type="button"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                disabled={tickets <= 1}
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="text-center">
                <span className="text-lg font-bold text-slate-900">{tickets}</span>
                <span className="text-xs text-slate-500 ml-1.5">
                  {tickets === 1 ? 'ticket' : 'tickets'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                disabled={tickets >= event.seatsAvailable}
                className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Attendee & WhatsApp Delivery Details */}
          <div className="space-y-3 pt-1 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Attendee &amp; Ticket Delivery
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <MessageCircle className="w-3 h-3" />
                WhatsApp + PDF
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  placeholder="Attendee Name"
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  value={attendeePhone}
                  onChange={(e) => setAttendeePhone(e.target.value)}
                  placeholder="WhatsApp No. *"
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Price Summary */}
          <div className="bg-indigo-50/70 rounded-2xl p-4 border border-indigo-100 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                {tickets} × ₹{event.ticketPrice.toFixed(2)}
              </span>
              <span>Instant E-Ticket</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Total Payable</span>
              <span className="text-2xl font-extrabold text-indigo-600">₹{total}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
            >
              <Ticket className="w-4 h-4" />
              {submitting ? 'Confirming...' : `Pay ₹${total} & Book`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

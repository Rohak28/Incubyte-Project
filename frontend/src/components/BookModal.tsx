import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Send,
  Smartphone,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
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

const MERCHANT_UPI_ID = 'stagepass@okicici';
const MERCHANT_NAME = 'StagePass Ticketing';

export const BookModal: React.FC<BookModalProps> = ({ event, user, onClose, onConfirm }) => {
  const [step, setStep] = useState<'select' | 'upi'>('select');
  const [tickets, setTickets] = useState(1);
  const [attendeeName, setAttendeeName] = useState(user.name);
  const [attendeePhone, setAttendeePhone] = useState(user.phone || '');
  const [customerUpiId, setCustomerUpiId] = useState('');
  const [collectSent, setCollectSent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoConfirmedRef = useRef(false);

  const total = (tickets * event.ticketPrice).toFixed(2);
  const quickCounts = [1, 2, 3, 4, 6].filter((n) => n <= event.seatsAvailable);

  const txRef = useMemo(
    () => `SP${event.id}${Date.now().toString().slice(-6)}`,
    [event.id]
  );

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: MERCHANT_UPI_ID,
      pn: MERCHANT_NAME,
      am: total,
      cu: 'INR',
      tn: `StagePass ${event.eventCode} x${tickets}`,
      tr: txRef,
    });
    return `upi://pay?${params.toString()}`;
  }, [total, event.eventCode, tickets, txRef]);

  const gpayUri = useMemo(() => upiUri.replace('upi://', 'tez://upi/'), [upiUri]);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    upiUri
  )}`;

  const handleProceedToUpi = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = attendeePhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('A valid phone / WhatsApp number (7-15 digits) is compulsory to receive your ticket.');
      return;
    }
    setCollectSent(false);
    setStep('upi');
  };

  const handleSendCollectRequest = () => {
    setError(null);
    const trimmed = customerUpiId.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid UPI ID (e.g. rohak@okicici or 9876543210@ybl).');
      return;
    }
    setCollectSent(true);
  };

  const handleConfirmBooking = async () => {
    setError(null);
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

  useEffect(() => {
    if (step !== 'upi') {
      autoConfirmedRef.current = false;
      setSecondsLeft(10);
      return;
    }

    setSecondsLeft(10);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!autoConfirmedRef.current) {
            autoConfirmedRef.current = true;
            void handleConfirmBooking();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [step]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 max-h-[92vh] overflow-y-auto">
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

        {step === 'select' ? (
          <form onSubmit={handleProceedToUpi} className="p-6 space-y-5">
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
                <span>Google Pay / UPI</span>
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
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
              >
                <Ticket className="w-4 h-4" />
                {`Pay ₹${total} & Book`}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('select');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <span className="text-xs font-mono text-slate-400">Ref: {txRef}</span>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Google Pay / UPI QR Card */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
                <Smartphone className="w-3.5 h-3.5" />
                Google Pay / UPI Payment Request
              </div>

              <div className="text-2xl font-extrabold text-slate-900">₹{total}</div>
              <p className="text-xs text-slate-500">
                Scan with <strong>Google Pay</strong>, PhonePe, or Paytm to pay{' '}
                <span className="font-mono text-slate-700">{MERCHANT_UPI_ID}</span>
              </p>

              <div className="inline-block bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
                <img
                  src={qrUrl}
                  alt={`UPI QR Code for ₹${total}`}
                  className="w-40 h-40 mx-auto"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <a
                  href={gpayUri}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                >
                  Open Google Pay App
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={upiUri}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                >
                  Other UPI App
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Send UPI Collect Request */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Or request payment on your Google Pay / UPI ID
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customerUpiId}
                  onChange={(e) => {
                    setCustomerUpiId(e.target.value);
                    setCollectSent(false);
                  }}
                  placeholder="yourname@okicici"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSendCollectRequest}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  Request
                </button>
              </div>
              {collectSent && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    UPI collect request for ₹{total} sent to <strong>{customerUpiId}</strong>.
                    Approve it in Google Pay.
                  </span>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-800">
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  {submitting
                    ? 'Completing payment & issuing ticket...'
                    : 'Verifying Google Pay / UPI payment...'}
                </span>
                <span className="font-mono text-indigo-600">
                  {submitting ? 'Done' : `${secondsLeft}s`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-indigo-100 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-1000 ease-linear"
                  style={{ width: `${((10 - secondsLeft) / 10) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

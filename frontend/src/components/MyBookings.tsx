import React, { useState } from 'react';
import { Calendar, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { BookingItem, User } from '../types';
import { getEventImage } from '../utils/eventImages';
import { ETicketModal } from './ETicketModal';

interface MyBookingsProps {
  bookings: BookingItem[];
  user?: User | null;
  onCancel: (bookingId: number) => Promise<void>;
}

export const MyBookings: React.FC<MyBookingsProps> = ({ bookings, user, onCancel }) => {
  const [selectedTicket, setSelectedTicket] = useState<BookingItem | null>(null);

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <Ticket className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-slate-900">No bookings yet</h3>
        <p className="text-sm text-slate-500 mt-1">
          Explore upcoming events and book your first ticket!
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {bookings.map((booking) => {
          const isCancelled = booking.status === 'cancelled';
          const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
          const canCancel = !isCancelled && !eventStarted;

          return (
            <div
              key={booking.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center justify-between"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-5 flex-1">
                <img
                  src={getEventImage(booking.category)}
                  alt={booking.eventName}
                  className={`w-full sm:w-36 h-28 object-cover rounded-xl shrink-0 ${
                    isCancelled ? 'grayscale opacity-65' : ''
                  }`}
                />

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {booking.eventCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        isCancelled
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{booking.eventName}</h3>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-indigo-500" />
                      {booking.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-500" />
                      {new Date(booking.eventDateTime).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 px-5 py-4 md:py-5 bg-slate-50 md:bg-transparent border-t md:border-t-0 border-slate-100 md:text-right">
                <div className="mr-2">
                  <p className="text-xs text-slate-500">
                    {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </p>
                  <p className="text-xl font-bold text-slate-900">
                    ${booking.totalPrice.toFixed(2)}
                  </p>
                </div>

                {!isCancelled && (
                  <button
                    type="button"
                    onClick={() => setSelectedTicket(booking)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                  >
                    <QrCode className="w-4 h-4" />
                    E-Ticket
                  </button>
                )}

                {canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(booking.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 transition"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedTicket && (
        <ETicketModal
          booking={selectedTicket}
          user={user}
          onClose={() => setSelectedTicket(null)}
        />
      )}
    </>
  );
};

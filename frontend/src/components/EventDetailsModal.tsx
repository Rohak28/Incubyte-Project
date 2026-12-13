import React from 'react';
import { Calendar, Info, MapPin, Mic2, Ticket, Users, X } from 'lucide-react';
import { EventItem } from '../types';
import { getEventImage } from '../utils/eventImages';

interface EventDetailsModalProps {
  event: EventItem;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({
  event,
  onClose,
  onBook,
}) => {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const cannotBook = isPast || isSoldOut;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
        <div className="relative h-48 bg-slate-900 shrink-0">
          <img
            src={getEventImage(event.category)}
            alt={event.name}
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-6 right-6 text-white">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-indigo-600/90">
                {event.category}
              </span>
              <span className="text-xs font-mono text-indigo-200">{event.eventCode}</span>
            </div>
            <h3 className="text-xl font-bold leading-snug">{event.name}</h3>
          </div>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {event.performers && (
            <div className="rounded-2xl bg-indigo-50/80 border border-indigo-100 p-4 flex items-start gap-3">
              <Mic2 className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {event.category.toLowerCase() === 'sports'
                    ? 'Matchup / Teams'
                    : event.category.toLowerCase() === 'conference'
                    ? 'Featured Speakers'
                    : 'Performing Artists / Cast'}
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{event.performers}</p>
              </div>
            </div>
          )}

          {event.description && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-500" />
                About This Event
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">{event.description}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-sm text-slate-700">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{new Date(event.dateTime).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>
                {isSoldOut ? (
                  <span className="text-red-600 font-semibold">Sold Out</span>
                ) : (
                  <>
                    <strong>{event.seatsAvailable}</strong> seats available
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Ticket className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>
                <strong>₹{event.ticketPrice.toFixed(2)}</strong> per ticket
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              disabled={cannotBook}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition ${
                cannotBook
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
              }`}
            >
              <Ticket className="w-4 h-4" />
              {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

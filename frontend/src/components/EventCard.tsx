import React from 'react';
import { Calendar, Info, MapPin, Mic2, Users, Pencil, Trash2, PlusCircle, Ticket } from 'lucide-react';
import { EventItem } from '../types';
import { getEventImage } from '../utils/eventImages';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onViewDetails: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

const categoryColors: Record<string, string> = {
  concert: 'bg-purple-600/90 text-white',
  conference: 'bg-blue-600/90 text-white',
  sports: 'bg-emerald-600/90 text-white',
  theatre: 'bg-amber-600/90 text-white',
};

export const EventCard: React.FC<EventCardProps> = ({
  event,
  isAdmin,
  onBook,
  onViewDetails,
  onEdit,
  onDelete,
  onAddSeats,
}) => {
  const eventTime = new Date(event.dateTime).getTime();
  const now = Date.now();
  const isPast = eventTime <= now;
  const isToday = !isPast && eventTime - now <= 24 * 60 * 60 * 1000;
  const isSoldOut = event.seatsAvailable <= 0;
  const isLowSeats = !isPast && !isSoldOut && event.seatsAvailable <= 20;
  const cannotBook = isPast || isSoldOut;

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const badgeStyle =
    categoryColors[event.category.toLowerCase()] || 'bg-slate-700/90 text-white';

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden">
      <div>
        {/* Cover Image */}
        <div className="relative h-44 w-full overflow-hidden bg-slate-900">
          <img
            src={getEventImage(event.category)}
            alt={`${event.name} (${event.category})`}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isSoldOut ? 'grayscale opacity-70' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

          {/* Top Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize backdrop-blur-sm shadow-sm ${badgeStyle}`}
            >
              {event.category}
            </span>
            <span className="text-xs font-mono text-white/95 bg-slate-900/70 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/15">
              {event.eventCode}
            </span>
          </div>

          {/* Bottom Price & Status */}
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <span className="inline-flex items-baseline gap-1 px-3 py-1 rounded-lg bg-white/95 backdrop-blur-sm text-slate-900 font-bold text-base shadow">
              ${event.ticketPrice.toFixed(2)}
              <span className="text-[11px] font-normal text-slate-500">/ ticket</span>
            </span>

            {isPast ? (
              <span className="px-2.5 py-1 rounded-md bg-slate-800/90 text-slate-100 text-xs font-bold uppercase tracking-wide shadow border border-white/15">
                Completed
              </span>
            ) : isSoldOut ? (
              <span className="px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-bold uppercase tracking-wide shadow">
                Sold Out
              </span>
            ) : isToday ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-bold shadow">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                Live Today
              </span>
            ) : isLowSeats ? (
              <span className="px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-bold shadow">
                Fast Filling
              </span>
            ) : null}
          </div>
        </div>

        {/* Details */}
        <div className="p-5">
          <h3
            onClick={() => onViewDetails(event)}
            className="text-lg font-bold text-slate-900 mb-1.5 line-clamp-1 group-hover:text-indigo-600 transition-colors cursor-pointer"
          >
            {event.name}
          </h3>

          {event.performers && (
            <p className="text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1 mb-2.5 flex items-center gap-1.5 line-clamp-1">
              <Mic2 className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
              <span className="truncate">{event.performers}</span>
            </p>
          )}

          {event.description && (
            <p className="text-xs text-slate-500 mb-3 line-clamp-2 leading-relaxed">
              {event.description}
            </p>
          )}

          <div className="space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>
                {isSoldOut ? (
                  <span className="text-red-600 font-semibold">No seats remaining</span>
                ) : (
                  <span>
                    <strong className="text-slate-900">{event.seatsAvailable}</strong> seats
                    available
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(event)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 transition"
            title="Event Details & Lineup"
          >
            <Info className="w-4 h-4" />
            Details
          </button>
          <button
            type="button"
            disabled={cannotBook}
            onClick={() => onBook(event)}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              cannotBook
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
            }`}
          >
            <Ticket className="w-4 h-4" />
            {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
              title="Add Seats"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Seats
            </button>
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
              title="Edit Event"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition"
              title="Delete Event"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

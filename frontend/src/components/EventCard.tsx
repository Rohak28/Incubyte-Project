import React from 'react';
import { Calendar, MapPin, Users, Pencil, Trash2, PlusCircle, Ticket } from 'lucide-react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  isAdmin: boolean;
  onBook: (event: EventItem) => void;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

const categoryColors: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-800',
  conference: 'bg-blue-100 text-blue-800',
  sports: 'bg-emerald-100 text-emerald-800',
  theatre: 'bg-amber-100 text-amber-800',
};

export const EventCard: React.FC<EventCardProps> = ({
  event,
  isAdmin,
  onBook,
  onEdit,
  onDelete,
  onAddSeats,
}) => {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const cannotBook = isPast || isSoldOut;

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const badgeStyle =
    categoryColors[event.category.toLowerCase()] || 'bg-slate-100 text-slate-700';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden">
      <div className="p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2">
          {event.name}
        </h3>

        <div className="space-y-2 text-sm text-slate-600 mb-4">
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
                <span className="text-red-600 font-semibold">Sold Out</span>
              ) : (
                <span>
                  <strong className="text-slate-900">{event.seatsAvailable}</strong> seats left
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 block">Price per ticket</span>
            <span className="text-xl font-bold text-slate-900">
              ${event.ticketPrice.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            disabled={cannotBook}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              cannotBook
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
            }`}
          >
            <Ticket className="w-4 h-4" />
            {isPast ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>

        {isAdmin && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/80">
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition"
              title="Add Seats"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Add Seats
            </button>
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md transition"
              title="Edit Event"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition"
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

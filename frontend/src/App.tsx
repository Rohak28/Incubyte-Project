import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  LogOut,
  Plus,
  Search,
  Sparkles,
  Ticket,
  RotateCcw,
  SlidersHorizontal,
  User as UserIcon,
} from 'lucide-react';
import { api } from './api/client';
import { AdminEventModal } from './components/AdminEventModal';
import { AuthForm } from './components/AuthForm';
import { BookModal } from './components/BookModal';
import { ETicketModal } from './components/ETicketModal';
import { EventCard } from './components/EventCard';
import { EventDetailsModal } from './components/EventDetailsModal';
import { MyBookings } from './components/MyBookings';
import { ProfileModal } from './components/ProfileModal';
import { BookingItem, EventFilters, EventItem, User } from './types';

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [filters, setFilters] = useState<EventFilters>({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<'upcoming' | 'all' | 'completed'>('upcoming');
  const [sortBy, setSortBy] = useState<'date' | 'price-asc' | 'price-desc' | 'seats'>('date');

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [detailsEvent, setDetailsEvent] = useState<EventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [justBookedTicket, setJustBookedTicket] = useState<BookingItem | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4500);
  };

  const handleAuthSuccess = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setEvents([]);
    setBookings([]);
  };

  const loadEvents = useCallback(
    async (activeFilters?: EventFilters, timeline: 'upcoming' | 'all' | 'completed' = timelineFilter) => {
      if (!token) return;
      setLoading(true);
      try {
        const effectiveFilters: EventFilters = { ...(activeFilters || {}) };
        if (timeline === 'completed') {
          effectiveFilters.endDate = new Date().toISOString();
        } else if (timeline === 'upcoming') {
          const hasExplicitFilter = Object.values(effectiveFilters).some(
            (v) => v !== undefined && v !== ''
          );
          if (!hasExplicitFilter) {
            const res = await api.getUpcomingEvents(token);
            setEvents(res.events);
            return;
          }
          effectiveFilters.startDate = effectiveFilters.startDate || new Date().toISOString();
        }

        const res = await api.searchEvents(token, effectiveFilters);
        setEvents(res.events);
      } catch (err) {
        showNotice('error', err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token, timelineFilter]
  );

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.getMyBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    if (activeTab === 'events') {
      loadEvents(filters);
    } else {
      loadBookings();
    }
  }, [token, activeTab]);

  if (!token || !user) {
    return <AuthForm onSuccess={handleAuthSuccess} />;
  }

  const isAdmin = user.role === 'admin';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadEvents(filters);
  };

  const handleResetFilters = () => {
    const empty: EventFilters = {
      name: '',
      venue: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      startDate: '',
      endDate: '',
    };
    setFilters(empty);
    setTimelineFilter('upcoming');
    loadEvents(empty, 'upcoming');
  };

  const handleBookConfirm = async (
    eventId: number,
    tickets: number,
    attendee: { attendeeName: string; attendeePhone: string }
  ) => {
    const res = await api.bookTickets(token, eventId, tickets, attendee);
    const bookedEvent = events.find((e) => e.id === eventId);
    if (bookedEvent) {
      setJustBookedTicket({
        ...res.booking,
        eventCode: bookedEvent.eventCode,
        eventName: bookedEvent.name,
        venue: bookedEvent.venue,
        category: bookedEvent.category,
        eventDateTime: bookedEvent.dateTime,
        ticketPrice: bookedEvent.ticketPrice,
        performers: bookedEvent.performers,
        description: bookedEvent.description,
      });
    }
    showNotice(
      'success',
      `Booked ${tickets} ticket(s)! Download your PDF or send it to WhatsApp (${attendee.attendeePhone}).`
    );
    await loadEvents(filters);
  };

  const handleSaveProfile = async (payload: {
    name: string;
    phone: string;
    city: string;
    interests: string[];
    whatsappOptIn: boolean;
    notifyUpcoming: boolean;
  }) => {
    const res = await api.updateProfile(token, payload);
    localStorage.setItem('user', JSON.stringify(res.user));
    setUser(res.user);
    showNotice('success', 'Profile & notification preferences updated.');
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await api.cancelBooking(token, bookingId);
      showNotice('success', 'Booking cancelled and seats restored.');
      await loadBookings();
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Cancellation failed');
    }
  };

  const handleSaveEvent = async (payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
    performers?: string;
    description?: string;
  }) => {
    if (editingEvent) {
      await api.updateEvent(token, editingEvent.id, payload);
      showNotice('success', 'Event updated successfully.');
    } else {
      await api.createEvent(token, payload);
      showNotice('success', 'New event created successfully.');
    }
    await loadEvents(filters);
  };

  const handleDeleteEvent = async (event: EventItem) => {
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) return;
    try {
      await api.deleteEvent(token, event.id);
      showNotice('success', 'Event deleted.');
      await loadEvents(filters);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeats = async (event: EventItem) => {
    const raw = window.prompt(`Add how many seats to "${event.name}"?`, '25');
    if (!raw) return;
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      showNotice('error', 'Please enter a whole number of at least 1.');
      return;
    }
    try {
      await api.addSeats(token, event.id, seats);
      showNotice('success', `Added ${seats} seats to ${event.name}.`);
      await loadEvents(filters);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-indigo-600 font-bold text-lg">
              <Ticket className="w-6 h-6" />
              <span>StagePass</span>
            </div>

            <nav className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('events')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  activeTab === 'events'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Upcoming Events
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  activeTab === 'bookings'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                My Bookings
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 relative">
            {user.notifyUpcoming && (
              <button
                type="button"
                onClick={() => setShowNotifications((v) => !v)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
                title="Upcoming Event Alerts"
              >
                <Bell className="w-4 h-4" />
                {events.some(
                  (e) =>
                    new Date(e.dateTime).getTime() > Date.now() &&
                    e.seatsAvailable > 0 &&
                    (user.interests?.length === 0 ||
                      user.interests?.includes(e.category.toLowerCase()))
                ) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="hidden sm:flex items-center gap-2 text-sm px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition"
              title="Edit Profile, WhatsApp No. & Interests"
            >
              <UserIcon className="w-4 h-4 text-indigo-600" />
              <span className="font-medium text-slate-800">{user.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                  isAdmin
                    ? 'bg-violet-100 text-violet-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {user.role}
              </span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Upcoming Alerts for You
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-indigo-600 font-semibold"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {events
                    .filter(
                      (e) =>
                        new Date(e.dateTime).getTime() > Date.now() &&
                        e.seatsAvailable > 0 &&
                        (user.interests?.length === 0 ||
                          user.interests?.includes(e.category.toLowerCase()))
                    )
                    .slice(0, 4)
                    .map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          setDetailsEvent(e);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-100 transition"
                      >
                        <p className="text-xs font-bold text-slate-900 truncate">{e.name}</p>
                        {e.performers && (
                          <p className="text-[11px] text-indigo-600 truncate">{e.performers}</p>
                        )}
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(e.dateTime).toLocaleDateString()} • {e.seatsAvailable} seats left
                        </p>
                      </button>
                    ))}
                  {events.filter(
                    (e) =>
                      new Date(e.dateTime).getTime() > Date.now() &&
                      e.seatsAvailable > 0 &&
                      (user.interests?.length === 0 ||
                        user.interests?.includes(e.category.toLowerCase()))
                  ).length === 0 && (
                    <p className="text-xs text-slate-500 py-2">
                      No upcoming events matching your interests right now.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {!user.phone && (
          <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-amber-900">
              <strong>Add your WhatsApp / Phone number</strong> to receive E-Tickets and upcoming event alerts.
            </p>
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
            >
              Complete Profile
            </button>
          </div>
        )}

        {banner && (
          <div
            className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium border ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {banner.text}
          </div>
        )}

        {activeTab === 'events' ? (
          <div className="space-y-6">
            {/* Hero Banner */}
            <div className="relative rounded-3xl overflow-hidden bg-slate-950 text-white shadow-lg">
              <img
                src="/images/concert.jpg"
                alt="StagePass Live Events"
                className="absolute inset-0 w-full h-full object-cover opacity-45"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-indigo-950/75 to-transparent" />

              <div className="relative z-10 px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-xl space-y-2">
                  <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 text-xs font-semibold uppercase tracking-wider">
                    Live Experiences
                  </span>
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    Discover Upcoming Events
                  </h1>
                  <p className="text-slate-200 text-sm sm:text-base">
                    Browse concerts, tech summits, championship sports, and theatre shows with instant seat confirmation.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 text-center min-w-[105px]">
                    <p className="text-2xl font-bold">{events.length}</p>
                    <p className="text-xs text-slate-300">Events Listed</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 text-center min-w-[105px]">
                    <p className="text-2xl font-bold">
                      {events.reduce((sum, e) => sum + e.seatsAvailable, 0)}
                    </p>
                    <p className="text-xs text-slate-300">Seats Open</p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg transition"
                    >
                      <Plus className="w-4 h-4" />
                      Create Event
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Category & Timeline Quick Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'All Categories', value: '' },
                  { label: 'Concerts', value: 'concert' },
                  { label: 'Conferences', value: 'conference' },
                  { label: 'Sports', value: 'sports' },
                  { label: 'Theatre', value: 'theatre' },
                ].map((cat) => {
                  const active = (filters.category || '') === cat.value;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => {
                        const next = { ...filters, category: cat.value };
                        setFilters(next);
                        loadEvents(next, timelineFilter);
                      }}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 self-start sm:self-auto">
                {(
                  [
                    { label: 'Upcoming & Live', value: 'upcoming' },
                    { label: 'Completed', value: 'completed' },
                    { label: 'All Events', value: 'all' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setTimelineFilter(item.value);
                      loadEvents(filters, item.value);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      timelineFilter === item.value
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Filter Panel */}
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search event, artist, or team..."
                    value={filters.name || ''}
                    onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Venue..."
                  value={filters.venue || ''}
                  onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />

                <select
                  value={filters.category || ''}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">All Categories</option>
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
                  >
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((v) => !v)}
                    className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                    title="Price & Date Filters"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="p-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                    title="Reset Filters"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showAdvancedFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Min Price ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={filters.minPrice || ''}
                      onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Max Price ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={filters.maxPrice || ''}
                      onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">From Date</label>
                    <input
                      type="date"
                      value={filters.startDate || ''}
                      onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">To Date</label>
                    <input
                      type="date"
                      value={filters.endDate || ''}
                      onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              )}
            </form>

            {/* Personalized Recommendations Strip */}
            {user.notifyUpcoming &&
              user.interests &&
              user.interests.length > 0 &&
              events.some(
                (e) =>
                  new Date(e.dateTime).getTime() > Date.now() &&
                  e.seatsAvailable > 0 &&
                  user.interests.includes(e.category.toLowerCase())
              ) && (
                <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-violet-50 to-emerald-50 border border-indigo-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm text-slate-800">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      <strong>Picked for your interests:</strong>{' '}
                      {events
                        .filter(
                          (e) =>
                            new Date(e.dateTime).getTime() > Date.now() &&
                            e.seatsAvailable > 0 &&
                            user.interests.includes(e.category.toLowerCase())
                        )
                        .slice(0, 2)
                        .map((e) => e.name)
                        .join(' • ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(true)}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Manage Interests
                  </button>
                </div>
              )}

            {/* Events Grid */}
            {loading ? (
              <div className="text-center py-12 text-slate-500 text-sm">
                Loading events...
              </div>
            ) : events.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-slate-900">No events found</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Try adjusting your search filters or check back soon.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm text-slate-600">
                  <span>
                    Showing <strong className="text-slate-900">{events.length}</strong>{' '}
                    {events.length === 1 ? 'event' : 'events'}
                  </span>
                  <div className="flex items-center gap-2">
                    <label htmlFor="sort-select" className="text-xs text-slate-500">
                      Sort by:
                    </label>
                    <select
                      id="sort-select"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'date' | 'price-asc' | 'price-desc' | 'seats')
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="date">Soonest First</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="seats">Most Seats Available</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...events]
                    .sort((a, b) => {
                      if (sortBy === 'price-asc') return a.ticketPrice - b.ticketPrice;
                      if (sortBy === 'price-desc') return b.ticketPrice - a.ticketPrice;
                      if (sortBy === 'seats') return b.seatsAvailable - a.seatsAvailable;
                      return (
                        new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime()
                      );
                    })
                    .map((evt) => (
                      <EventCard
                        key={evt.id}
                        event={evt}
                        isAdmin={isAdmin}
                        onBook={setBookingEvent}
                        onViewDetails={setDetailsEvent}
                        onEdit={setEditingEvent}
                        onDelete={handleDeleteEvent}
                        onAddSeats={handleAddSeats}
                      />
                    ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
              <p className="text-sm text-slate-500">
                View your confirmed reservations and cancel upcoming tickets.
              </p>
            </div>
            {loading ? (
              <div className="text-center py-12 text-slate-500 text-sm">
                Loading bookings...
              </div>
            ) : (
              <MyBookings bookings={bookings} user={user} onCancel={handleCancelBooking} />
            )}
          </div>
        )}
      </main>

      {bookingEvent && (
        <BookModal
          event={bookingEvent}
          user={user}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}

      {detailsEvent && (
        <EventDetailsModal
          event={detailsEvent}
          onClose={() => setDetailsEvent(null)}
          onBook={setBookingEvent}
        />
      )}

      {justBookedTicket && (
        <ETicketModal
          booking={justBookedTicket}
          user={user}
          onClose={() => setJustBookedTicket(null)}
        />
      )}

      {showProfileModal && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfileModal(false)}
          onSave={handleSaveProfile}
        />
      )}

      {(showCreateModal || editingEvent) && (
        <AdminEventModal
          initialEvent={editingEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}
    </div>
  );
}

export default App;

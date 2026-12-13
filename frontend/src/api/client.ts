import { BookingItem, EventFilters, EventItem, User, UserRole } from '../types';

const API_BASE = '/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const api = {
  register(payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    city?: string;
    interests?: string[];
    whatsappOptIn?: boolean;
    notifyUpcoming?: boolean;
    role?: UserRole;
  }) {
    return request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getProfile(token: string) {
    return request<{ user: User }>('/auth/me', {}, token);
  },

  updateProfile(
    token: string,
    payload: Partial<{
      name: string;
      phone: string;
      city: string;
      interests: string[];
      whatsappOptIn: boolean;
      notifyUpcoming: boolean;
    }>
  ) {
    return request<{ user: User }>(
      '/auth/profile',
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  getUpcomingEvents(token: string) {
    return request<{ events: EventItem[] }>('/events', {}, token);
  },

  searchEvents(token: string, filters: EventFilters) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        params.set(key, value);
      }
    });
    const query = params.toString();
    return request<{ events: EventItem[] }>(
      query ? `/events/search?${query}` : '/events',
      {},
      token
    );
  },

  createEvent(
    token: string,
    payload: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
      performers?: string;
      description?: string;
    }
  ) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    id: number,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
      performers: string;
      description: string;
    }>
  ) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: number) {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: number, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(
    token: string,
    eventId: number,
    tickets: number,
    attendee?: { attendeeName?: string; attendeePhone?: string }
  ) {
    return request<{ booking: BookingItem }>(
      `/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({
          tickets,
          ...(attendee?.attendeeName ? { attendeeName: attendee.attendeeName } : {}),
          ...(attendee?.attendeePhone ? { attendeePhone: attendee.attendeePhone } : {}),
        }),
      },
      token
    );
  },

  getMyBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: number) {
    return request<{ booking: BookingItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};

export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  city: string;
  interests: string[];
  whatsappOptIn: boolean;
  notifyUpcoming: boolean;
  createdAt: string;
}

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  performers: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  attendeeName: string;
  attendeePhone: string;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  eventDateTime: string;
  ticketPrice: number;
  performers: string;
  description: string;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

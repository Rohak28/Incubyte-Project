export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone: string;
  city: string;
  interests: string[];
  whatsappOptIn: boolean;
  notifyUpcoming: boolean;
  createdAt: string;
}

export interface PublicUser {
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

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | string;

export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  performers: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  attendeeName: string;
  attendeePhone: string;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEvent extends BookingRecord {
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  eventDateTime: string;
  ticketPrice: number;
  performers: string;
  description: string;
}

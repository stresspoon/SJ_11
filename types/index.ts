export interface TimeSlot {
  id: string;
  startTime: string; // ISO 8601 format
  endTime: string;
  isAvailable: boolean;
  bookedBy?: string; // user email
  bookedAt?: number; // timestamp
}

export interface MeetingProject {
  id: string;
  title: string;
  description: string;
  adminEmail: string;
  adminUid: string;
  createdAt: number;
  timeSlots: TimeSlot[];
  isActive: boolean;
}

export interface User {
  uid: string;
  email: string;
  displayName?: string;
}

export interface BookingResult {
  success: boolean;
  message: string;
  slot?: TimeSlot;
}


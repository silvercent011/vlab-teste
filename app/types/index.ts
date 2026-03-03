export interface User {
  sub: string;
  email: string;
  name: string;
}

export interface Event {
  id: string;
  name: string;
  date: string;
  location: string;
  status: "active" | "closed";
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  eventId: string;
  checkedIn: boolean;
}

export interface CheckinRule {
  id: string;
  eventId: string;
  name: string;
  openMinutesBefore: number;
  closeMinutesAfter: number;
  required: boolean;
  active: boolean;
}

export interface DashboardData {
  totalEvents: number;
  totalParticipants: number;
  upcomingEvents: Event[];
  recentCheckins: Participant[];
}

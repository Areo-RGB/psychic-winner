export type Theme = 'light' | 'dark'
export type AppTab = 'calendar' | 'football' | 'profile'
export type CalendarViewMode = 'week' | 'month'
export type EventType = 'training' | 'spiel'
export type RsvpStatus = 'yes' | 'no'

export interface Member {
  id: string
  name: string
  type: string
  avatarUrl?: string
}

export interface H03Event {
  id: string
  title: string
  start: string
  end?: string
  location?: string
  type: EventType
  allDay: boolean
}

export interface Rsvp {
  id?: string
  eventId: string
  memberId: string
  status: RsvpStatus
  updatedAt: number | string
}

export interface H03Data {
  members: Member[]
  events: H03Event[]
  rsvps: Rsvp[]
  preferredMemberId: string | null
  source: 'appwrite' | 'mock'
}

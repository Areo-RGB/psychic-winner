import { Account, Channel, Client, ID, Permission, Query, Realtime, Role, TablesDB, type Models } from 'appwrite'
import { addDays, dateKey, startOfWeek } from './date'
import type { H03Data, H03Event, Member, Rsvp } from './types'

const config = {
  endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1',
  projectId: import.meta.env.VITE_APPWRITE_PROJECT_ID || '6a633392001080d36020',
  databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID || 'h03',
  membersTableId: import.meta.env.VITE_APPWRITE_MEMBERS_TABLE_ID || 'members',
  eventsTableId: import.meta.env.VITE_APPWRITE_EVENTS_TABLE_ID || 'events',
  rsvpsTableId: import.meta.env.VITE_APPWRITE_RSVPS_TABLE_ID || 'rsvps',
}

const client = new Client().setEndpoint(config.endpoint).setProject(config.projectId)
const account = new Account(client)
const tables = new TablesDB(client)
const realtime = new Realtime(client)

interface MemberPrefs extends Models.Preferences {
  memberId?: string
}

type RowRecord = Models.Row & Record<string, unknown>

let currentPrefs: MemberPrefs = {}
let currentAccountId: string | null = null
let sessionReady = false

const fallbackMembers: Member[] = [
  'Silas', 'Finley', 'Arvid', 'Lion', 'Jakob', 'Paul', 'Lennox', 'Levi',
  'Lasse', 'Milan', 'Lionel', 'Arturo', 'Peter', 'Tommy', 'Alex', 'Tayo',
].map((name, index) => ({ id: `player_${String(index + 1).padStart(3, '0')}`, name, type: 'Spieler' }))

function mockDate(dayOffset: number, time: string): string {
  return `${dateKey(addDays(startOfWeek(new Date()), dayOffset))}T${time}:00+02:00`
}

function getMockData(preferredMemberId: string | null): H03Data {
  const events: H03Event[] = [
    {
      id: 'mock_training_tue',
      title: 'Training',
      start: mockDate(1, '17:30'),
      end: mockDate(1, '19:00'),
      location: 'Sportplatz am See, Platz 2',
      type: 'training',
      allDay: false,
    },
    {
      id: 'mock_training_thu',
      title: 'Mannschaftstraining',
      start: mockDate(3, '17:30'),
      end: mockDate(3, '19:00'),
      location: 'Sportplatz am See, Platz 2',
      type: 'training',
      allDay: false,
    },
    {
      id: 'mock_game_sat',
      title: 'H03 – SV Nord',
      start: mockDate(5, '11:00'),
      end: mockDate(5, '12:45'),
      location: 'Stadion Süd',
      type: 'spiel',
      allDay: false,
    },
    {
      id: 'mock_training_next',
      title: 'Training',
      start: mockDate(8, '17:30'),
      end: mockDate(8, '19:00'),
      location: 'Sportplatz am See, Platz 2',
      type: 'training',
      allDay: false,
    },
  ]
  const rsvps: Rsvp[] = [
    { eventId: events[0].id, memberId: 'player_001', status: 'yes', updatedAt: Date.now() },
    { eventId: events[0].id, memberId: 'player_002', status: 'no', updatedAt: Date.now() },
    { eventId: events[2].id, memberId: 'player_006', status: 'yes', updatedAt: Date.now() },
  ]
  return { members: fallbackMembers, events, rsvps, preferredMemberId, source: 'mock' }
}

function pickString(row: RowRecord, ...keys: string[]): string {
  for (const key of keys) {
    const value = row[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return ''
}

function mapMember(row: RowRecord): Member | null {
  const name = pickString(row, 'name', 'displayName', 'display_name')
  if (!name) return null
  return {
    id: pickString(row, 'id', 'memberId', 'member_id') || row.$id,
    name,
    type: pickString(row, 'type', 'role') || 'Spieler',
    avatarUrl: pickString(row, 'avatarUrl', 'avatar_url') || undefined,
  }
}

function mapEvent(row: RowRecord): H03Event | null {
  const title = pickString(row, 'title', 'name', 'summary')
  const start = pickString(row, 'start', 'startAt', 'start_at')
  if (!title || !start) return null
  const rawType = pickString(row, 'type', 'eventType', 'event_type').toLowerCase()
  return {
    id: pickString(row, 'id', 'eventId', 'event_id') || row.$id,
    title,
    start,
    end: pickString(row, 'end', 'endAt', 'end_at') || undefined,
    location: pickString(row, 'location', 'place') || undefined,
    type: rawType === 'spiel' || rawType === 'game' ? 'spiel' : 'training',
    allDay: Boolean(row.allDay ?? row.all_day ?? /^\d{4}-\d{2}-\d{2}$/.test(start)),
  }
}

function mapRsvp(row: RowRecord): Rsvp | null {
  const eventId = pickString(row, 'eventId', 'event_id')
  const memberId = pickString(row, 'memberId', 'member_id')
  const status = pickString(row, 'response', 'status').toLowerCase()
  if (!eventId || !memberId || (status !== 'yes' && status !== 'no')) return null
  return {
    id: row.$id,
    eventId,
    memberId,
    status,
    updatedAt: (row.updatedAt ?? row.updated_at ?? row.$updatedAt) as number | string,
  }
}

async function withTimeout<T>(promise: Promise<T>, milliseconds = 7000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error('Appwrite timeout')), milliseconds)),
  ])
}

export async function ensureAnonymousSession(): Promise<string | null> {
  try {
    let user: Models.User<MemberPrefs>
    try {
      user = await withTimeout(account.get<MemberPrefs>())
    } catch {
      await withTimeout(account.createAnonymousSession())
      user = await withTimeout(account.get<MemberPrefs>())
    }
    currentPrefs = user.prefs ?? {}
    currentAccountId = user.$id
    sessionReady = true
    return currentPrefs.memberId || null
  } catch {
    currentAccountId = null
    sessionReady = false
    return null
  }
}

export async function loadH03Data(): Promise<H03Data> {
  const preferredFromPrefs = await ensureAnonymousSession()
  const preferredMemberId = preferredFromPrefs || localStorage.getItem('h03_member_id')
  if (!sessionReady) return getMockData(preferredMemberId)

  try {
    const visibleFrom = new Date()
    visibleFrom.setDate(visibleFrom.getDate() - 14)
    const [memberRows, eventRows, rsvpRows] = await withTimeout(Promise.all([
      tables.listRows<RowRecord>({
        databaseId: config.databaseId,
        tableId: config.membersTableId,
        queries: [Query.equal('active', true), Query.limit(100)],
      }),
      tables.listRows<RowRecord>({
        databaseId: config.databaseId,
        tableId: config.eventsTableId,
        queries: [
          Query.equal('status', 'scheduled'),
          Query.greaterThanEqual('startAt', visibleFrom.toISOString()),
          Query.orderAsc('startAt'),
          Query.limit(100),
        ],
      }),
      tables.listRows<RowRecord>({
        databaseId: config.databaseId,
        tableId: config.rsvpsTableId,
        queries: currentAccountId ? [Query.equal('accountId', currentAccountId), Query.limit(100)] : [Query.limit(100)],
      }),
    ]))

    const members = memberRows.rows.map(mapMember).filter((value): value is Member => value !== null)
    const events = eventRows.rows.map(mapEvent).filter((value): value is H03Event => value !== null)
    const rsvps = rsvpRows.rows.map(mapRsvp).filter((value): value is Rsvp => value !== null)
    if (!members.length) return getMockData(preferredMemberId)
    return {
      members: members.sort((a, b) => a.name.localeCompare(b.name, 'de')),
      events: events.sort((a, b) => a.start.localeCompare(b.start)),
      rsvps,
      preferredMemberId,
      source: 'appwrite',
    }
  } catch {
    return getMockData(preferredMemberId)
  }
}

export async function savePreferredMember(memberId: string | null): Promise<void> {
  if (memberId) localStorage.setItem('h03_member_id', memberId)
  else localStorage.removeItem('h03_member_id')
  if (!sessionReady) return
  currentPrefs = { ...currentPrefs, memberId: memberId || '' }
  try {
    const user = await account.updatePrefs<MemberPrefs>({ prefs: currentPrefs })
    currentPrefs = user.prefs
  } catch {
    // Local preference remains available while Appwrite is unavailable.
  }
}

export async function saveRsvp(rsvp: Rsvp): Promise<Rsvp> {
  if (!sessionReady || !currentAccountId) return rsvp
  const data = {
    eventId: rsvp.eventId,
    memberId: rsvp.memberId,
    accountId: currentAccountId,
    response: rsvp.status,
    updatedAt: new Date().toISOString(),
  }
  const row = rsvp.id
    ? await tables.updateRow<RowRecord>({
        databaseId: config.databaseId,
        tableId: config.rsvpsTableId,
        rowId: rsvp.id,
        data,
      })
    : await tables.createRow<RowRecord>({
        databaseId: config.databaseId,
        tableId: config.rsvpsTableId,
        rowId: ID.unique(),
        data,
        permissions: [
          Permission.read(Role.user(currentAccountId)),
          Permission.update(Role.user(currentAccountId)),
          Permission.delete(Role.user(currentAccountId)),
        ],
      })
  return mapRsvp(row) ?? rsvp
}

export async function subscribeToH03Changes(onChange: () => void): Promise<() => void> {
  if (!sessionReady) return () => undefined
  try {
    const subscription = await realtime.subscribe([
      Channel.tablesdb(config.databaseId).table(config.membersTableId).row(),
      Channel.tablesdb(config.databaseId).table(config.eventsTableId).row(),
      Channel.tablesdb(config.databaseId).table(config.rsvpsTableId).row(),
    ], onChange)
    return () => { void subscription.close() }
  } catch {
    return () => undefined
  }
}

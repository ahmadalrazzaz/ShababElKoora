/**
 * Supabase sync service — fire-and-forget for writes, awaited for initial load.
 *
 * Required SQL (run once in Supabase SQL editor):
 *
 *   create table sessions (
 *     id text primary key,
 *     pin text not null,
 *     data jsonb not null,
 *     updated_at timestamptz default now()
 *   );
 *   create table history_entries (
 *     id text primary key,
 *     pin text not null,
 *     data jsonb not null,
 *     updated_at timestamptz default now()
 *   );
 *   create table player_profiles (
 *     id text primary key,
 *     pin text not null,
 *     data jsonb not null,
 *     updated_at timestamptz default now()
 *   );
 *   create index on sessions (pin);
 *   create index on history_entries (pin);
 *   create index on player_profiles (pin);
 *
 *   -- Enable Realtime (run once per table):
 *   alter publication supabase_realtime add table sessions;
 *   alter publication supabase_realtime add table history_entries;
 *   alter publication supabase_realtime add table player_profiles;
 */

import { supabase } from './supabaseClient'
import type { Session, HistoryEntry, PlayerProfile } from '../types'

let activePin: string | null = null

export function setSyncPin(pin: string | null) {
  activePin = pin
}

export function getSyncPin() {
  return activePin
}

// ── Session sync ─────────────────────────────────────────────────────────────

export function syncUpsertSession(session: Session) {
  if (!supabase || !activePin) return
  supabase
    .from('sessions')
    .upsert({ id: session.id, pin: activePin, data: session, updated_at: new Date().toISOString() })
    .then()
}

export function syncDeleteSession(id: string) {
  if (!supabase || !activePin) return
  supabase.from('sessions').delete().eq('id', id).eq('pin', activePin).then()
}

// ── History sync ─────────────────────────────────────────────────────────────

export function syncUpsertHistoryEntry(entry: HistoryEntry) {
  if (!supabase || !activePin) return
  supabase
    .from('history_entries')
    .upsert({ id: entry.id, pin: activePin, data: entry, updated_at: new Date().toISOString() })
    .then()
}

export function syncDeleteHistoryEntry(id: string) {
  if (!supabase || !activePin) return
  supabase.from('history_entries').delete().eq('id', id).eq('pin', activePin).then()
}

// ── Player sync ───────────────────────────────────────────────────────────────

export function syncUpsertPlayer(profile: PlayerProfile) {
  if (!supabase || !activePin) return
  supabase
    .from('player_profiles')
    .upsert({ id: profile.id, pin: activePin, data: profile, updated_at: new Date().toISOString() })
    .then()
}

export function syncDeletePlayer(id: string) {
  if (!supabase || !activePin) return
  supabase.from('player_profiles').delete().eq('id', id).eq('pin', activePin).then()
}

// ── Bulk operations (used on sign-in) ─────────────────────────────────────────

export interface PulledData {
  sessions: Session[]
  history: HistoryEntry[]
  players: PlayerProfile[]
}

export async function pullAll(pin: string): Promise<PulledData> {
  if (!supabase) throw new Error('Supabase not configured')
  const [sessionsRes, historyRes, playersRes] = await Promise.all([
    supabase.from('sessions').select('data').eq('pin', pin),
    supabase.from('history_entries').select('data').eq('pin', pin),
    supabase.from('player_profiles').select('data').eq('pin', pin),
  ])
  return {
    sessions: (sessionsRes.data ?? []).map((r) => r.data as Session),
    history: (historyRes.data ?? []).map((r) => r.data as HistoryEntry),
    players: (playersRes.data ?? []).map((r) => r.data as PlayerProfile),
  }
}

// ── Realtime subscriptions ────────────────────────────────────────────────────

export interface RealtimeCallbacks {
  onSessionUpdate: (session: Session) => void
  onSessionDelete: (id: string) => void
  onHistoryUpsert: (entry: HistoryEntry) => void
  onHistoryDelete: (id: string) => void
  onPlayerUpsert: (profile: PlayerProfile) => void
  onPlayerDelete: (id: string) => void
}

export function startRealtimeSync(pin: string, callbacks: RealtimeCallbacks): () => void {
  if (!supabase) return () => {}
  const channel = supabase
    .channel(`pin-${pin}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'sessions', filter: `pin=eq.${pin}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          callbacks.onSessionDelete((payload.old as { id: string }).id)
        } else {
          callbacks.onSessionUpdate((payload.new as { data: Session }).data)
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'history_entries', filter: `pin=eq.${pin}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          callbacks.onHistoryDelete((payload.old as { id: string }).id)
        } else {
          callbacks.onHistoryUpsert((payload.new as { data: HistoryEntry }).data)
        }
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'player_profiles', filter: `pin=eq.${pin}` },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          callbacks.onPlayerDelete((payload.old as { id: string }).id)
        } else {
          callbacks.onPlayerUpsert((payload.new as { data: PlayerProfile }).data)
        }
      }
    )
    .subscribe()

  return () => { supabase!.removeChannel(channel) }
}

export async function pushAll(pin: string, data: PulledData) {
  if (!supabase) throw new Error('Supabase not configured')
  const ops = []
  if (data.sessions.length > 0) {
    ops.push(
      supabase.from('sessions').upsert(
        data.sessions.map(s => ({ id: s.id, pin, data: s, updated_at: new Date().toISOString() }))
      ).then()
    )
  }
  if (data.history.length > 0) {
    ops.push(
      supabase.from('history_entries').upsert(
        data.history.map(e => ({ id: e.id, pin, data: e, updated_at: new Date().toISOString() }))
      ).then()
    )
  }
  if (data.players.length > 0) {
    ops.push(
      supabase.from('player_profiles').upsert(
        data.players.map(p => ({ id: p.id, pin, data: p, updated_at: new Date().toISOString() }))
      ).then()
    )
  }
  await Promise.all(ops)
}

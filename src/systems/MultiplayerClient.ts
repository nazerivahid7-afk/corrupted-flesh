import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import type { ClassId } from '../types/gameTypes';

const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';

export interface RemotePlayerState {
  id: string;
  name: string;
  playerClass: ClassId;
  level: number;
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  moving: boolean;
}

export interface ChatMessage {
  channel: 'World' | 'Trade' | 'Guild';
  sender: string;
  text: string;
  timestamp: number;
}

export class MultiplayerClient {
  private supabase: SupabaseClient | null = null;
  private channel: RealtimeChannel | null = null;
  public readonly localId: string;
  public localName: string;
  public isOnline: boolean = false;

  public remotePlayers: Map<string, RemotePlayerState> = new Map();
  public onChatMessage?: (msg: ChatMessage) => void;
  public onSkillCast?: (playerId: string, skillIdx: number, x: number, y: number) => void;

  constructor() {
    this.localId = `op_${Math.random().toString(36).substring(2, 9)}`;
    this.localName = `Operative-${Math.floor(100 + Math.random() * 900)}`;

    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      this.supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      this.connectChannel();
    }
  }

  private connectChannel(): void {
    if (!this.supabase) return;
    this.channel = this.supabase.channel('corrupted-flesh-sector-01', {
      config: { presence: { key: this.localId } }
    });

    this.channel
      .on('presence', { event: 'sync' }, () => {
        if (!this.channel) return;
        const state = this.channel.presenceState<RemotePlayerState>();
        const activeIds = new Set<string>();

        Object.entries(state).forEach(([key, presences]) => {
          if (key === this.localId || presences.length === 0) return;
          const latest = presences[presences.length - 1];
          activeIds.add(key);
          this.remotePlayers.set(key, latest);
        });

        for (const existingId of this.remotePlayers.keys()) {
          if (!activeIds.has(existingId)) {
            this.remotePlayers.delete(existingId);
          }
        }
      })
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        if (!payload || payload.id === this.localId) return;
        this.remotePlayers.set(payload.id, payload as RemotePlayerState);
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (payload && this.onChatMessage) {
          this.onChatMessage(payload as ChatMessage);
        }
      })
      .on('broadcast', { event: 'skill' }, ({ payload }) => {
        if (payload && payload.id !== this.localId && this.onSkillCast) {
          this.onSkillCast(payload.id, payload.skillIdx, payload.x, payload.y);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          this.isOnline = true;
          await this.channel?.track({
            id: this.localId,
            name: this.localName,
            playerClass: 'vanguard',
            level: 1,
            x: 360,
            y: 450,
            dir: 'down',
            moving: false
          });
        }
      });
  }

  public broadcastMove(state: Omit<RemotePlayerState, 'id' | 'name'>): void {
    if (!this.isOnline || !this.channel) return;
    this.channel.send({
      type: 'broadcast',
      event: 'move',
      payload: { id: this.localId, name: this.localName, ...state }
    });
  }

  public broadcastSkill(skillIdx: number, x: number, y: number): void {
    if (!this.isOnline || !this.channel) return;
    this.channel.send({
      type: 'broadcast',
      event: 'skill',
      payload: { id: this.localId, skillIdx, x, y }
    });
  }

  public sendChat(channel: 'World' | 'Trade' | 'Guild', text: string): void {
    const clean = text.trim();
    if (!clean) return;
    const msg: ChatMessage = {
      channel,
      sender: this.localName,
      text: clean,
      timestamp: Date.now()
    };

    if (this.onChatMessage) {
      this.onChatMessage(msg);
    }

    if (this.isOnline && this.channel) {
      this.channel.send({
        type: 'broadcast',
        event: 'chat',
        payload: msg
      });
    }
  }
}

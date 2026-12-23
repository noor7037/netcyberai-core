import { googleKeyLooksRight } from './gemini';
import { capabilities, type RealtimeAdapter, type RealtimeResult } from './types';
import { vertexModelLooksRight } from './vertex-ai';

// Vertex AI's live voice (C656, the founder's choice of 23 Dec). Google gives a browser no short-lived token for Vertex,
// so nothing is minted for a phone: the platform hands the key to our own relay (prepareRelayedCall, platform.ts), which
// opens the live socket (supabase/functions/live-relay). The key is the same one Vertex's text adapter keeps.
export const vertexRealtimeAdapter: RealtimeAdapter = {
  providerId: 'vertex_ai',
  capability: 'realtime',
  relayed: true,
  termsNote: 'adults_only',
  needsKey: true,
  capabilities: capabilities(['realtime']),
  keyLooksRight: googleKeyLooksRight,
  modelLooksRight: (model) => vertexModelLooksRight(model) && /live/.test(model),
  async mintToken(): Promise<RealtimeResult> {
    return { ok: false, failure: 'endpoint' };
  },
};

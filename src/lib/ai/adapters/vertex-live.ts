import { capabilities, type RealtimeAdapter, type RealtimeResult } from './types';
import { vertexKeyLooksRight, vertexModelLooksRight } from './vertex-ai';

// Vertex AI's live voice (C656, the founder's choice of 23 Dec). Google gives a browser no short-lived token for Vertex,
// so nothing is minted for a phone: the platform hands the credential to our own relay (prepareRelayedCall and
// relayAuth, platform.ts), which opens the live socket (supabase/functions/live-relay). The credential is the same one
// Vertex's text adapter keeps; a service account reaches the relay only as a short access token.
export const vertexRealtimeAdapter: RealtimeAdapter = {
  providerId: 'vertex_ai',
  capability: 'realtime',
  relayed: true,
  termsNote: 'adults_only',
  needsKey: true,
  capabilities: capabilities(['realtime']),
  keyLooksRight: vertexKeyLooksRight,
  modelLooksRight: (model) => vertexModelLooksRight(model) && /live/.test(model),
  async mintToken(): Promise<RealtimeResult> {
    return { ok: false, failure: 'endpoint' };
  },
};

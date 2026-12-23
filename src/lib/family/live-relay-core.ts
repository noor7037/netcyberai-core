// The live call's pure relay logic (C656). The one copy lives beside the Edge Function that runs it, so a deploy is that
// folder alone; the app and its tests read it from here.
export * from '../../../supabase/functions/live-relay/core';

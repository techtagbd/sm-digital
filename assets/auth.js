// SM DIGITAL auth guard logic (Phase 3.3 V4, local prototype).
// Role/status MUST come from server-set claims (Clerk publicMetadata or
// Supabase profiles row protected by RLS) — never from client-writable flags.
// FAIL-CLOSED (H1): unknown role/status, missing profile, and DB/query
// errors are distinct denied states. Nothing silently defaults to
// customer/active. Real enforcement remains server/RLS side.
(function (global) {
  'use strict';
  var ROLES = ['customer', 'provider', 'admin'];
  var STATUSES = ['pending', 'active', 'suspended'];

  // claims: { sub, role, status } as issued by the auth provider / profiles.
  // Returns null (no identity), {state:'invalid'} (unknown role/status),
  // or a valid session {state:'ok', userId, role, status}.
  function normalizeSession(claims) {
    if (!claims || !claims.sub) return null;
    if (ROLES.indexOf(claims.role) < 0 || STATUSES.indexOf(claims.status) < 0) {
      return { state: 'invalid', userId: String(claims.sub), role: null, status: null };
    }
    return { state: 'ok', userId: String(claims.sub), role: claims.role, status: claims.status };
  }

  // Build a session from a profiles lookup result.
  // input: { userId, profile: row|null, error: any|null }
  //  - error set        -> {state:'error'}    (DB/query failure, retry)
  //  - profile null     -> {state:'missing'}  (new user, creation flow only)
  //  - unknown values   -> {state:'invalid'}
  //  - otherwise        -> {state:'ok', role, status}
  function sessionFromProfile(input) {
    if (!input || !input.userId) return null;
    if (input.error) return { state: 'error', userId: String(input.userId), role: null, status: null };
    if (!input.profile) return { state: 'missing', userId: String(input.userId), role: null, status: null };
    return normalizeSession({
      sub: input.userId,
      role: input.profile.role,
      status: input.profile.status
    });
  }

  // route: 'customer' | 'provider' | 'admin' | 'public'
  // returns {decision:'allow'|'login'|'denied'|'pending'|'suspended'|
  //          'profile-missing'|'error', reason}
  function guard(route, session) {
    if (route === 'public') return { decision: 'allow' };
    if (!session) return { decision: 'login', reason: 'no-session' };
    if (session.state === 'error') return { decision: 'error', reason: 'profile-lookup-failed' };
    if (session.state === 'missing') return { decision: 'profile-missing', reason: 'create-profile-first' };
    if (session.state !== 'ok') return { decision: 'denied', reason: 'invalid-role-or-status' };
    if (session.status === 'suspended') return { decision: 'suspended', reason: 'account-suspended' };
    if (session.status === 'pending' && route !== 'customer') {
      return { decision: 'pending', reason: 'awaiting-approval' };
    }
    if (route === 'admin' && session.role !== 'admin') {
      return { decision: 'denied', reason: 'admin-only' };
    }
    if (route === 'provider' && session.role !== 'provider' && session.role !== 'admin') {
      return { decision: 'denied', reason: 'provider-only' };
    }
    return { decision: 'allow' };
  }

  var api = {
    normalizeSession: normalizeSession,
    sessionFromProfile: sessionFromProfile,
    guard: guard,
    ROLES: ROLES,
    STATUSES: STATUSES
  };
  global.SM_AUTH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

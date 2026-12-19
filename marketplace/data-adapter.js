// SM DIGITAL Marketplace data adapter (Phase 3.5, LOCAL ONLY — not production).
//
// Source separation (never mixed without a label):
//  - Own services are REAL canonical data from ../assets/services.js
//    (window.SM_SERVICES) and always carry source:'real-catalog'.
//  - Third-party listings/providers are DEMO only and always carry
//    source:'demo'. Stored/local data can never claim 'real-catalog':
//    the adapter forces source/own for demo listings on every read.
//  - Legacy packages stay a separate group (window.SM_LEGACY_PACKAGES)
//    and are not marketplace listings here.
//
// Async interface: fetchServices / fetchService / createOrder / trackOrder
// (+ fetchOrders / fetchProviders / fetchProvider convenience reads).
// LocalDemoAdapter is the only working adapter: demo orders in
// localStorage, no network, no money, no payment. SupabaseAdapter is a
// disabled STUB: no URL/key, every method throws LIVE_BLOCKED, and it
// never silently falls back to demo for a real order.
(function (global) {
  'use strict';

  var LIVE_BLOCKED = 'LIVE BLOCKED - owner approval + config needed';
  // Same keys app.js already used, so dashboards/tracking see the same data.
  var ORDERS_KEY = 'sm-mp-orders';
  var LISTINGS_KEY = 'sm-mp-listings';
  var LISTING_STATUS_KEY = 'sm-mp-listingStatus';

  function clone(o) { return Object.assign({}, o); }

  function memoryStorage() {
    var m = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function (k, v) { m[k] = String(v); },
      removeItem: function (k) { delete m[k]; }
    };
  }

  function readJSON(storage, key, fallback) {
    try {
      var raw = storage.getItem(key);
      var v = raw == null ? null : JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }

  // Canonical own service. id/name/price/category/orderable/free come ONLY
  // from assets/services.js; marketplace meta may add desc/days, never price.
  function normalizeOwn(s, meta) {
    meta = meta || {};
    return {
      id: s.id,
      name: s.name,
      price: s.price,
      category: s.category,
      cat: s.category,
      desc: meta.desc || '',
      days: typeof meta.days === 'number' ? meta.days : null,
      provider: 'sm-digital',
      own: true,
      source: 'real-catalog',
      sourceLabel: 'নিজস্ব · Real catalog',
      status: 'approved',
      orderable: !!s.orderable,
      free: !!s.free,
      href: s.href || null,
      demo: false
    };
  }

  // Third-party listing: DEMO by construction. Any stored own/source flags
  // are discarded so local data cannot impersonate the real catalog.
  function normalizeDemo(s, statusOverride) {
    return {
      id: s.id,
      name: s.name,
      price: Number(s.price) || 0,
      category: s.cat || s.category || '',
      cat: s.cat || s.category || '',
      desc: s.desc || '',
      days: typeof s.days === 'number' ? s.days : null,
      provider: s.provider || 'demo-unknown',
      own: false,
      source: 'demo',
      sourceLabel: 'DEMO · ডেমো প্রোভাইডার',
      status: statusOverride || s.status || 'pending',
      orderable: true,
      free: false,
      href: null,
      demo: true
    };
  }

  function normalizeProvider(p) {
    return {
      id: p.id, name: p.name, area: p.area || '', joined: p.joined || '',
      bio: p.bio || '', status: p.status || 'pending',
      own: false, source: 'demo', sourceLabel: 'DEMO · ডেমো প্রোভাইডার', demo: true
    };
  }

  // deps (all optional, lazy defaults from the page globals):
  // { catalog, meta, providerServices, providers, storage, resolveId }
  function LocalDemoAdapter(deps) {
    this.kind = 'local-demo';
    this.enabled = true;
    this._deps = deps || {};
    this._memory = null;
  }

  LocalDemoAdapter.prototype._storage = function () {
    if (this._deps.storage) return this._deps.storage;
    try { if (global.localStorage) return global.localStorage; } catch (e) { /* fall through */ }
    if (!this._memory) this._memory = memoryStorage();
    return this._memory;
  };
  LocalDemoAdapter.prototype._catalog = function () {
    return this._deps.catalog || global.SM_SERVICES || [];
  };
  LocalDemoAdapter.prototype._meta = function () {
    return this._deps.meta || global.SM_SERVICE_META || {};
  };
  LocalDemoAdapter.prototype._demoListings = function () {
    var base = this._deps.providerServices || global.SM_PROVIDER_SERVICES || [];
    var extra = readJSON(this._storage(), LISTINGS_KEY, []);
    var overrides = readJSON(this._storage(), LISTING_STATUS_KEY, {});
    return base.concat(Array.isArray(extra) ? extra : []).map(function (s) {
      return normalizeDemo(s, overrides[s.id]);
    });
  };
  LocalDemoAdapter.prototype._allListings = function () {
    var meta = this._meta();
    var own = this._catalog().map(function (s) { return normalizeOwn(s, meta[s.id]); });
    return own.concat(this._demoListings());
  };
  LocalDemoAdapter.prototype._resolveId = function (id) {
    if (!id || typeof id !== 'string') return null;
    var resolve = this._deps.resolveId || global.smResolveServiceId;
    var rid = resolve ? resolve(id) : id.trim().toLowerCase();
    return rid || null;
  };
  LocalDemoAdapter.prototype._orders = function () {
    var orders = readJSON(this._storage(), ORDERS_KEY, []);
    if (!Array.isArray(orders)) return [];
    // Every locally stored order is a demo order, whatever it claims.
    return orders.map(function (o) {
      var c = clone(o); c.demo = true; c.source = c.source || 'demo'; return c;
    });
  };

  // opts: { q, cat, type:'own'|'third'|'real-catalog'|'demo', sort:'low'|'high',
  //         includePending, includeNonOrderable }
  // Defaults match the marketplace listing: approved + orderable only, so
  // free/non-orderable tools never appear as orderable services.
  LocalDemoAdapter.prototype.fetchServices = async function (opts) {
    opts = opts || {};
    var list = this._allListings();
    if (!opts.includePending) list = list.filter(function (s) { return s.status === 'approved'; });
    if (!opts.includeNonOrderable) list = list.filter(function (s) { return s.orderable; });
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (s) {
        return (s.name + ' ' + (s.desc || '')).toLowerCase().indexOf(q) !== -1;
      });
    }
    if (opts.cat) list = list.filter(function (s) { return s.cat === opts.cat; });
    if (opts.type === 'own' || opts.type === 'real-catalog') {
      list = list.filter(function (s) { return s.source === 'real-catalog'; });
    } else if (opts.type === 'third' || opts.type === 'demo') {
      list = list.filter(function (s) { return s.source === 'demo'; });
    } else if (opts.type) {
      return []; // unknown type filter fails closed, never mixes sources
    }
    if (opts.sort === 'low') list = list.slice().sort(function (a, b) { return a.price - b.price; });
    if (opts.sort === 'high') list = list.slice().sort(function (a, b) { return b.price - a.price; });
    return list.map(clone);
  };

  // Any status / free tool is lookable-up (details + tools pages);
  // ordering rules are enforced in createOrder. Invalid id -> null.
  LocalDemoAdapter.prototype.fetchService = async function (id) {
    var rid = this._resolveId(id);
    if (!rid) return null;
    var found = this._allListings().filter(function (s) { return s.id === rid; })[0];
    return found ? clone(found) : null;
  };

  LocalDemoAdapter.prototype.fetchProviders = async function () {
    var providers = this._deps.providers || global.SM_PROVIDERS || [];
    return providers.map(normalizeProvider);
  };

  LocalDemoAdapter.prototype.fetchProvider = async function (id) {
    if (!id || typeof id !== 'string') return null;
    var found = (await this.fetchProviders()).filter(function (p) { return p.id === id; })[0];
    return found || null;
  };

  LocalDemoAdapter.prototype.fetchOrders = async function () {
    return this._orders().map(clone);
  };

  // Demo order only: no payment is taken or recorded as paid. The price is
  // always taken from the catalog/listing, never from the caller.
  LocalDemoAdapter.prototype.createOrder = async function (input) {
    var serviceId = typeof input === 'string' ? input : (input && (input.serviceId || input.id));
    var service = await this.fetchService(serviceId);
    if (!service) throw new Error('Service not found: ' + String(serviceId || ''));
    if (!service.orderable || service.free) {
      throw new Error('Service is not orderable (free tool): ' + service.id);
    }
    if (service.status !== 'approved') {
      throw new Error('Service is not approved for demo order: ' + service.id);
    }
    var orders = this._orders();
    var next = 1001;
    orders.forEach(function (o) {
      var n = parseInt(String(o.id || '').replace(/^DEMO-/i, ''), 10);
      if (!isNaN(n) && n >= next) next = n + 1;
    });
    var now = new Date();
    var order = {
      id: 'DEMO-' + next,
      serviceId: service.id,
      service: service.name,
      price: service.price,
      source: service.source,
      demo: true,
      payment: 'none (demo)',
      status: 'pending',
      date: now.toISOString().slice(0, 10),
      createdAt: now.toISOString()
    };
    orders.unshift(order);
    this._storage().setItem(ORDERS_KEY, JSON.stringify(orders));
    return clone(order);
  };

  LocalDemoAdapter.prototype.trackOrder = async function (id) {
    if (!id || typeof id !== 'string' || !id.trim()) return null;
    var wanted = id.trim().toLowerCase();
    var found = this._orders().filter(function (o) {
      return String(o.id || '').toLowerCase() === wanted;
    })[0];
    return found ? clone(found) : null;
  };

  // Disabled stub. Holds no URL/key (config is deliberately not retained),
  // performs no network or storage writes, and never falls back to demo.
  function SupabaseAdapter() {
    this.kind = 'supabase-stub';
    this.enabled = false;
    this.config = null;
  }
  function blocked() { throw new Error(LIVE_BLOCKED); }
  SupabaseAdapter.prototype.fetchServices = async function () { blocked(); };
  SupabaseAdapter.prototype.fetchService = async function () { blocked(); };
  SupabaseAdapter.prototype.fetchProviders = async function () { blocked(); };
  SupabaseAdapter.prototype.fetchProvider = async function () { blocked(); };
  SupabaseAdapter.prototype.fetchOrders = async function () { blocked(); };
  SupabaseAdapter.prototype.createOrder = async function () { blocked(); };
  SupabaseAdapter.prototype.trackOrder = async function () { blocked(); };

  // Unknown kinds fail closed instead of silently using demo data.
  function createAdapter(kind, deps) {
    if (kind == null || kind === 'local' || kind === 'local-demo' || kind === 'demo') {
      return new LocalDemoAdapter(deps);
    }
    if (kind === 'supabase' || kind === 'live') return new SupabaseAdapter();
    throw new Error('Unknown data adapter: ' + String(kind));
  }

  var api = {
    LocalDemoAdapter: LocalDemoAdapter,
    SupabaseAdapter: SupabaseAdapter,
    createAdapter: createAdapter,
    LIVE_BLOCKED_MESSAGE: LIVE_BLOCKED
  };
  global.SM_DataAdapter = api;
  global.SM_DATA_ADAPTER = new LocalDemoAdapter();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

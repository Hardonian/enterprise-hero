import { timingSafeEqualHex, timingSafeEqualB64 } from '../lib/ct';
import { requireRole } from '../middleware/rbac';
import { requireAdminKey } from '../middleware/adminKey';
import { registry, busCounter } from '../lib/metrics';

function createMockRes() {
  const res: { statusCode: number; body: unknown; status: (code: number) => typeof res; json: (data: unknown) => typeof res } = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(data: unknown) {
      this.body = data;
      return this;
    },
  };
  return res;
}

describe('constant-time comparison helpers', () => {
  it('validates matching and mismatching hex strings', () => {
    expect(timingSafeEqualHex('deadbeef', 'deadbeef')).toBe(true);
    expect(timingSafeEqualHex('deadbeef', 'deadbeee')).toBe(false);
    expect(timingSafeEqualHex('dead', 'deadbeef')).toBe(false);
  });

  it('validates matching and mismatching base64 strings', () => {
    const a = Buffer.from('hello-shopify').toString('base64');
    const b = Buffer.from('hello-shopify').toString('base64');
    const c = Buffer.from('hello-other!!').toString('base64');
    expect(timingSafeEqualB64(a, b)).toBe(true);
    expect(timingSafeEqualB64(a, c)).toBe(false);
  });
});

describe('RBAC middleware', () => {
  it('returns 401 when user is missing', () => {
    const mw = requireRole('USER');
    const res = createMockRes();
    const next = jest.fn();
    mw({} as never, res as never, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 when role is insufficient and calls next when sufficient', () => {
    const mw = requireRole('ADMIN');
    const resLow = createMockRes();
    const nextLow = jest.fn();
    mw({ user: { id: 'u1', role: 'MANAGER', enterpriseId: 'e1' } } as never, resLow as never, nextLow);
    expect(resLow.statusCode).toBe(403);
    expect(nextLow).not.toHaveBeenCalled();

    const resOk = createMockRes();
    const nextOk = jest.fn();
    mw({ user: { id: 'u2', role: 'SUPER_ADMIN', enterpriseId: 'e1' } } as never, resOk as never, nextOk);
    expect(nextOk).toHaveBeenCalledTimes(1);
  });
});

describe('adminKey middleware', () => {
  const originalKey = process.env.ADMIN_API_KEY;
  afterEach(() => {
    if (originalKey === undefined) delete process.env.ADMIN_API_KEY;
    else process.env.ADMIN_API_KEY = originalKey;
  });

  it('enforces ADMIN_API_KEY', () => {
    delete process.env.ADMIN_API_KEY;
    const resNoKey = createMockRes();
    requireAdminKey({ header: () => 'abc' } as never, resNoKey as never, jest.fn());
    expect(resNoKey.statusCode).toBe(403);

    process.env.ADMIN_API_KEY = 'secret-123';
    const resBad = createMockRes();
    requireAdminKey({ header: () => 'wrong' } as never, resBad as never, jest.fn());
    expect(resBad.statusCode).toBe(401);

    const next = jest.fn();
    requireAdminKey({ header: () => 'secret-123' } as never, createMockRes() as never, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('metrics and shopify config', () => {
  it('registers busCounter on prometheus registry', async () => {
    busCounter.inc({ provider: 'shopify', type: 'test' });
    const text = await registry.metrics();
    expect(text).toContain('eh_bus_events_total');
  });

  it('initializes shopifyApi v15 with node adapter', () => {
    process.env.SHOPIFY_API_KEY = 'test-key';
    process.env.SHOPIFY_API_SECRET = 'test-secret';
    process.env.SHOPIFY_APP_URL = 'https://example.myshopify.com';
    process.env.SHOPIFY_SCOPES = 'read_products,write_orders';
    process.env.WEBHOOK_SECRET = 'wh-secret-123';
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { shopify } = require('../shopify/config');
    expect(shopify.config.apiKey).toBe('test-key');
    expect(shopify.config.hostName).toBe('example.myshopify.com');
  });
});

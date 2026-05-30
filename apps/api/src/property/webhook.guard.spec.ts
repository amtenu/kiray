// tests for WebhookGuard
// prove the guard blocks bad requests  before we write the guard itself

import { WebhookGuard } from './webhook.guard';
import { UnauthorizedException, ExecutionContext } from '@nestjs/common';

describe('WebhookGuard', () => {
  let guard: WebhookGuard;

  // fake ExecutionContext with given headers
  //guard receives an ExecutionContext, not a plain request. We fake just the part the guard reads.
  const mockContext = (headers: Record<string, string>): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ headers }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    guard = new WebhookGuard();
    process.env.WEBHOOK_SECRET = 'test-secret-123';
  });

  afterEach(() => {
    delete process.env.WEBHOOK_SECRET;
  });

  // ✅ correct secret
  it('should allow request with correct secret', () => {
    const ctx = mockContext({ 'x-webhook-secret': 'test-secret-123' });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  // ❌ wrong secret
  it('should block request with wrong secret', () => {
    const ctx = mockContext({ 'x-webhook-secret': 'wrong-secret' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  // ❌ missing header
  it('should block request with missing header', () => {
    const ctx = mockContext({});
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  // ❌ fail closed — server secret not set
  it('should block when server secret is not configured', () => {
    delete process.env.WEBHOOK_SECRET;
    const ctx = mockContext({ 'x-webhook-secret': 'anything' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });
});

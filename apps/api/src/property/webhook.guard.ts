// Guard that protects the Lambda webhook endpoint
// Confirms the caller is really our Lambda by checking a shared secret header. Blocks anyone else.
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class WebhookGuard implements CanActivate {
  // canActivate returns true to allow, throws to block
  canActivate(context: ExecutionContext): boolean {
    // pull the raw HTTP request out of the context

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();

    const providedSecret = request.headers['x-webhook-secret'];
    const expectedSecret = process.env.WEBHOOK_SECRET;

    // fail closed if the server has no secret configured

    if (!expectedSecret) {
      throw new UnauthorizedException('Webhook secret not configured');
    }

    // block if header is missing or doesn't match

    if (!providedSecret || providedSecret !== expectedSecret) {
      throw new UnauthorizedException('Invalid webhook secret');
    }

    return true;
  }
}

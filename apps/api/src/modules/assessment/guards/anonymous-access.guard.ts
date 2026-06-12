import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';

const forbiddenIdentityKeys = ['studentId', 'name', 'section', 'grade', 'gender', 'homeroom'];

@Injectable()
export class AnonymousAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const headers = request.headers as Record<string, string | string[] | undefined>;
    const query = (request.query ?? {}) as Record<string, unknown>;
    const body = (request.body ?? {}) as Record<string, unknown>;

    const markerId = this.extractIdentifier(headers['x-marker-id']) ?? this.extractIdentifier(query.markerId) ?? this.extractIdentifier(body.markerId);

    if (!markerId) {
      throw new UnauthorizedException('Anonymous marking requires a marker identifier.');
    }

    const requestedKeys = new Set([...Object.keys(query), ...Object.keys(body)]);
    for (const key of forbiddenIdentityKeys) {
      if (requestedKeys.has(key)) {
        throw new ForbiddenException(`Anonymous access cannot request protected field: ${key}.`);
      }
    }

    request.anonymousMarkerId = markerId;
    return true;
  }

  private extractIdentifier(value: unknown) {
    if (Array.isArray(value)) {
      return typeof value[0] === 'string' ? value[0] : undefined;
    }

    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
  }
}

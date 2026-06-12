import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { hasPermission } from '@gp/shared/rbac/permission-matrix';
import type { RoleName } from '@gp/shared/types/common.types';
import { PERMISSION_METADATA_KEY, type RequiredPermission } from '../decorators/require-permission.decorator';

interface AuthenticatedUser {
  sub?: string;
  role?: string;
  permissions?: Array<{ resource: string; action: string }>;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requirement = this.reflector.getAllAndOverride<RequiredPermission | undefined>(PERMISSION_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requirement) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user?.role) {
      throw new ForbiddenException('Missing authenticated role.');
    }

    const explicitPermission = user.permissions?.some(
      (permission) => permission.resource === requirement.resource && permission.action === requirement.action,
    );

    const rolePermission = hasPermission(user.role as RoleName, requirement.resource, requirement.action);
    if (!explicitPermission && !rolePermission) {
      throw new ForbiddenException(`Missing permission ${requirement.resource}:${requirement.action}.`);
    }

    return true;
  }
}

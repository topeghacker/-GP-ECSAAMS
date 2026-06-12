import { SetMetadata } from '@nestjs/common';
import type { PermissionAction, PermissionResource } from '@gp/shared/rbac/permissions';

export const PERMISSION_METADATA_KEY = 'requiredPermission';

export interface RequiredPermission {
  resource: PermissionResource;
  action: PermissionAction;
}

export const RequirePermission = (resource: PermissionResource, action: PermissionAction) =>
  SetMetadata(PERMISSION_METADATA_KEY, { resource, action } satisfies RequiredPermission);

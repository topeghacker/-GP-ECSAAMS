import { z } from 'zod';
import { permissionActions, permissionResources } from '../rbac/permissions';
import { roleNames } from '../types/common.types';

export const userPermissionSchema = z.object({
  resource: z.enum(permissionResources),
  action: z.enum(permissionActions),
});

export const userSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(12).max(128),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: z.enum(roleNames),
  permissions: z.array(userPermissionSchema).default([]),
  status: z.enum(['active', 'inactive', 'suspended']).default('active'),
  mfaSecret: z.string().max(255).optional(),
  mfaEnabled: z.boolean().default(false),
});

export type UserInput = z.infer<typeof userSchema>;

import {
  hasPermission,
  getPermissions,
  requirePermission,
  PermissionDeniedError,
} from './index.js';

describe('RBAC System', () => {
  describe('hasPermission', () => {
    it('analyst should have claims:view permission', () => {
      expect(hasPermission('analyst', 'claims:view')).toBe(true);
    });

    it('analyst should not have rules:delete permission', () => {
      expect(hasPermission('analyst', 'rules:delete')).toBe(false);
    });

    it('manager should have claims:submit permission', () => {
      expect(hasPermission('manager', 'claims:submit')).toBe(true);
    });

    it('admin should have all permissions', () => {
      expect(hasPermission('admin', 'claims:view')).toBe(true);
      expect(hasPermission('admin', 'rules:delete')).toBe(true);
      expect(hasPermission('admin', 'users:create')).toBe(true);
    });
  });

  describe('getPermissions', () => {
    it('should return analyst permissions', () => {
      const perms = getPermissions('analyst');
      expect(perms).toContain('claims:view');
      expect(perms).not.toContain('users:create');
    });

    it('should return manager permissions', () => {
      const perms = getPermissions('manager');
      expect(perms).toContain('claims:submit');
      expect(perms).toContain('rules:create');
    });

    it('should return admin permissions', () => {
      const perms = getPermissions('admin');
      expect(perms.length).toBeGreaterThan(getPermissions('analyst').length);
    });
  });

  describe('requirePermission', () => {
    it('should not throw for allowed permission', () => {
      expect(() => requirePermission('analyst', 'claims:view')).not.toThrow();
    });

    it('should throw for denied permission', () => {
      expect(() => requirePermission('analyst', 'rules:delete')).toThrow(
        PermissionDeniedError
      );
    });
  });
});

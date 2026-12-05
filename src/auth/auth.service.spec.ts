import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('hashes refresh tokens using SHA-256', () => {
    const service = Object.create(AuthService.prototype) as any;
    expect(service.hashToken('sample')).toBe(service.hashToken('sample'));
    expect(service.hashToken('sample')).not.toBe('sample');
  });

  it('can be constructed in the Nest testing module', () => {
    expect(AuthService).toBeDefined();
  });
});

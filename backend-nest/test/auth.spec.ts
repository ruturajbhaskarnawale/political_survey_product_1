import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';

describe('Auth Parity: Golden Vector & Security Verification', () => {
  const vectorPath = path.resolve(__dirname, '../../migration/golden_vectors/auth_golden_vector.json');
  const vector = JSON.parse(fs.readFileSync(vectorPath, 'utf-8'));

  const jwtService = new JwtService({
    secret: 'test-secret-key-change-in-production-min-32-chars-long!',
    signOptions: { algorithm: 'HS256' },
  });

  it('must verify golden vector Argon2id hash from Python passlib', async () => {
    const isValid = await argon2.verify(vector.argon2_hash, vector.password_input);
    expect(isValid).toBe(true);

    const isInvalid = await argon2.verify(vector.argon2_hash, 'WrongPassword123!');
    expect(isInvalid).toBe(false);
  });

  it('must produce and decode JWT tokens with identical claims format', () => {
    const payload = {
      sub: vector.claims_input.sub,
      tenant_id: vector.claims_input.tenant_id,
      role: vector.claims_input.role,
      email: vector.claims_input.email,
      type: 'access',
    };

    const token = jwtService.sign(payload);
    const decoded: any = jwtService.verify(token);

    expect(decoded.sub).toBe(vector.decoded_token_sub);
    expect(decoded.tenant_id).toBe(vector.decoded_token_tenant);
    expect(decoded.role).toBe(vector.decoded_token_role);
    expect(decoded.type).toBe('access');
  });
});


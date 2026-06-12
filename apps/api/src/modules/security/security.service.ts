import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

export interface JwtIdentity {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class SecurityService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  hashPassword(password: string) {
    return argon2.hash(this.withPepper(password), {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 3,
      parallelism: 1,
    });
  }

  verifyPassword(password: string, hash: string) {
    return argon2.verify(hash, this.withPepper(password));
  }

  encryptString(value: string) {
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-gcm', this.normalizedKey, iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, authTag, encrypted]).toString('base64');
  }

  decryptString(payload: string) {
    const buffer = Buffer.from(payload, 'base64');
    const iv = buffer.subarray(0, 16);
    const authTag = buffer.subarray(16, 32);
    const encrypted = buffer.subarray(32);
    const decipher = createDecipheriv('aes-256-gcm', this.normalizedKey, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  signAccessToken(identity: JwtIdentity) {
    return this.jwtService.signAsync(identity, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET', ''),
      expiresIn: this.configService.get<string>('JWT_ACCESS_TTL', '15m'),
      issuer: this.configService.get<string>('JWT_ISSUER', 'gp-ecsaams'),
      audience: this.configService.get<string>('JWT_AUDIENCE', 'gp-ecsaams-users'),
    });
  }

  signRefreshToken(identity: JwtIdentity) {
    return this.jwtService.signAsync(identity, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET', ''),
      expiresIn: this.configService.get<string>('JWT_REFRESH_TTL', '30d'),
      issuer: this.configService.get<string>('JWT_ISSUER', 'gp-ecsaams'),
      audience: this.configService.get<string>('JWT_AUDIENCE', 'gp-ecsaams-users'),
    });
  }

  private withPepper(password: string) {
    return `${password}${this.configService.get<string>('BCRYPT_PEPPER', '')}`;
  }

  private get encryptionKey() {
    return this.configService.getOrThrow<string>('ENCRYPTION_KEY');
  }

  private get normalizedKey() {
    return createHash('sha256').update(this.encryptionKey).digest();
  }
}

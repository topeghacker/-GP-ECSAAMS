import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import QRCode from 'qrcode';

@Injectable()
export class QrGenerator {
  constructor(private readonly configService: ConfigService) {}

  async generate(payload: Record<string, string>) {
    const encrypted = this.encryptPayload(JSON.stringify(payload));
    return QRCode.toDataURL(encrypted, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      type: 'image/png',
    });
  }

  decrypt(encodedPayload: string) {
    const [ivHex, encryptedHex] = encodedPayload.split(':');
    const decipher = createDecipheriv('aes-256-cbc', this.key, Buffer.from(ivHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
    return JSON.parse(decrypted) as Record<string, string>;
  }

  private encryptPayload(payload: string) {
    const iv = randomBytes(16);
    const cipher = createCipheriv('aes-256-cbc', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  private get key() {
    const secret = this.configService.get<string>('QR_SECRET_KEY') ?? this.configService.get<string>('ENCRYPTION_KEY', 'gp-ecsaams-qr-secret');
    return createHash('sha256').update(secret).digest();
  }
}

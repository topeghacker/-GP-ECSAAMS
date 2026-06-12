import { Injectable } from '@nestjs/common';
import { QrGenerator } from '../qr-barcode/qr-generator';

@Injectable()
export class QrScanner {
  constructor(private readonly qrGenerator: QrGenerator) {}

  decode(payload: string) {
    return this.qrGenerator.decrypt(payload);
  }
}

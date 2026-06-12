import { Injectable } from '@nestjs/common';

@Injectable()
export class BarcodeScanner {
  decode(value: string) {
    return value.trim();
  }
}

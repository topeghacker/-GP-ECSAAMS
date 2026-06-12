import { Injectable } from '@nestjs/common';
import JsBarcode from 'jsbarcode';
import { createCanvas } from 'canvas';

@Injectable()
export class BarcodeGenerator {
  generateCode128(data: string, label?: string) {
    const canvas = createCanvas(420, 160);
    JsBarcode(canvas, data, {
      format: 'CODE128',
      displayValue: true,
      text: label ?? data,
      margin: 12,
      fontSize: 18,
      height: 72,
      background: '#ffffff',
      lineColor: '#111827',
    });

    return canvas.toDataURL('image/png');
  }
}

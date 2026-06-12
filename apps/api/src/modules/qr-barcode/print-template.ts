import PDFDocument from 'pdfkit';
import { Injectable } from '@nestjs/common';

export interface StudentCardData {
  name: string;
  examNumber: string;
  reference: string;
  qrDataUrl: string;
  barcodeDataUrl: string;
}

@Injectable()
export class PrintTemplateService {
  async generateStudentCards(students: StudentCardData[]) {
    const document = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    document.on('data', (chunk) => chunks.push(chunk as Buffer));

    const completion = new Promise<Buffer>((resolve) => {
      document.on('end', () => resolve(Buffer.concat(chunks)));
    });

    students.forEach((student, index) => {
      if (index > 0 && index % 4 === 0) {
        document.addPage();
      }

      const cardIndex = index % 4;
      const x = 40 + (cardIndex % 2) * 260;
      const y = 50 + Math.floor(cardIndex / 2) * 350;
      document.roundedRect(x, y, 230, 320, 16).lineWidth(1).stroke('#CBD5E1');
      document.fontSize(16).text('GP-ECSAAMS Student Card', x + 16, y + 18, { width: 180 });
      document.fontSize(12).fillColor('#475569').text(student.name, x + 16, y + 48, { width: 180 });
      document.text(`Exam No: ${student.examNumber}`, x + 16, y + 68);
      document.text(`Reference: ${student.reference}`, x + 16, y + 84);
      document.image(Buffer.from(student.qrDataUrl.split(',')[1], 'base64'), x + 48, y + 108, { width: 136, height: 136 });
      document.image(Buffer.from(student.barcodeDataUrl.split(',')[1], 'base64'), x + 20, y + 254, { width: 190, height: 42 });
      document.fillColor('#0F172A');
    });

    document.end();
    return completion;
  }
}

import { createHmac } from 'node:crypto';

const base32Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const toBase32 = (buffer: Buffer) => {
  let bits = '';
  for (const byte of buffer) {
    bits += byte.toString(2).padStart(8, '0');
  }

  const output: string[] = [];
  for (let index = 0; index < bits.length; index += 5) {
    const chunk = bits.slice(index, index + 5).padEnd(5, '0');
    output.push(base32Alphabet[Number.parseInt(chunk, 2)]);
  }

  return output.join('');
};

export const generateSecretCode = (
  studentId: string,
  academicYear: string,
  internalSecretKey: string,
) => {
  if (!studentId || !academicYear || !internalSecretKey) {
    throw new Error('Student ID, academic year, and internal secret key are required.');
  }

  const hash = createHmac('sha256', internalSecretKey)
    .update(`${studentId}:${academicYear}`)
    .digest();

  const rawCode = toBase32(hash).slice(0, 12).toUpperCase();
  return rawCode.match(/.{1,4}/g)?.join('-') ?? rawCode;
};

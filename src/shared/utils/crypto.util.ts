import * as crypto from 'crypto';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, 10000, 64, 'sha512')
    .toString('hex');
  return `${salt}:${hash}`;
}

export function validatePassword(
  plainPassword: string,
  hashedPassword: string,
): boolean {
  const [salt, hash] = hashedPassword.split(':');
  const derivedHash = crypto
    .pbkdf2Sync(plainPassword, salt, 10000, 64, 'sha512')
    .toString('hex');
  return hash === derivedHash;
}

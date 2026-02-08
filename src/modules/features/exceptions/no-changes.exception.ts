import { HttpException, HttpStatus } from '@nestjs/common';

export class NoChangesException extends HttpException {
  constructor() {
    super({ message: 'No changes detected' }, HttpStatus.OK);
  }
}

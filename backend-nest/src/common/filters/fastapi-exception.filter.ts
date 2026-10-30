import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class FastApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let detail: any = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res: any = exception.getResponse();

      if (typeof res === 'string') {
        detail = res;
      } else if (typeof res === 'object' && res !== null) {
        if (res.detail) {
          detail = res.detail;
        } else if (Array.isArray(res.message)) {
          // Validation pipe error - translate to FastAPI 422 shape
          status = HttpStatus.UNPROCESSABLE_ENTITY;
          detail = res.message.map((msg: string) => {
            const parts = msg.split(' ');
            const field = parts[0] || 'field';
            return {
              loc: ['body', field],
              msg: msg,
              type: 'value_error',
            };
          });
        } else if (res.message) {
          detail = res.message;
        }
      }
    } else if (exception instanceof Error) {
      detail = exception.message;
    }

    response.status(status).json({ detail });
  }
}


import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';
import rateLimit from 'express-rate-limit';

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  private limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return new Promise((resolve, reject) => {
      this.limiter(request, response, (err) => {
        if (err) {
          reject(new BadRequestException('Rate limit exceeded'));
        } else {
          resolve(next.handle());
        }
      });
    }) as any;
  }
}
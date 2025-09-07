import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';

import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({
      usernameField: 'username_or_email',
      passwordField: 'password',
    });
  }

  async validate(username_or_email: string, password: string): Promise<any> {
    const result = await this.authService.login({ username_or_email, password });
    if (!result) {
      throw new UnauthorizedException();
    }
    return result.user;
  }
}
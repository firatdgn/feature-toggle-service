import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/signIn.dto';
import { Public } from 'src/shared/decorators/public.decorator';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @HttpCode(HttpStatus.OK)
  @Post('/admin/login')
  signInAdminUser(@Body() signInDto: SignInDto) {
    return this.authService.signInAdminUser(signInDto.email, signInDto.password);
  }

  @HttpCode(HttpStatus.OK)
  @Post('/login')
  signInTenantUser(@Body() signInDto: SignInDto) {
    return this.authService.signInTenantUser(signInDto.email, signInDto.password);
  }
}

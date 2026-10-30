import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../../common/enums/user-role.enum';

export class LoginRequestDto {
  @ApiProperty({ example: 'supervisor@test.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'SecurePassword123!' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class RefreshTokenRequestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refresh_token!: string;
}

export class TokenResponseDto {
  @ApiProperty()
  access_token!: string;

  @ApiProperty()
  refresh_token!: string;

  @ApiProperty({ default: 'bearer' })
  token_type: string = 'bearer';

  @ApiProperty({ default: 60 })
  expires_in_minutes!: number;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty()
  tenant_id!: string;

  @ApiProperty()
  user_id!: string;
}


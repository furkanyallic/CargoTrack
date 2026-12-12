import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AuthRepository } from './auth.repository';
import { ROLES } from '../common/constants';

export interface RegisterBody {
  email?: string;
  password?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export interface LoginBody {
  email?: string;
  password?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(body: RegisterBody) {
    const email = body.email?.trim().toLowerCase();
    const password = body.password;
    const fullName = body.fullName?.trim();
    const phone = body.phone?.trim();
    const address = body.address?.trim();
    const city = body.city?.trim();

    if (!email || !password || !fullName || !phone || !address || !city) {
      throw new BadRequestException(
        'email, password, fullName, phone, address and city are required',
      );
    }

    if (password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    if (!/^[0-9]{10,11}$/.test(phone)) {
      throw new BadRequestException('Phone must be 10 or 11 digits (e.g. 05321234567)');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const { userId } = await this.authRepo.createCustomerAccount({
        email,
        passwordHash,
        fullName,
        phone,
        address,
        city,
      });

      const user = {
        id: userId,
        email,
        role: ROLES.CUSTOMER,
        branchId: null,
      };

      const accessToken = await this.jwtService.signAsync({
        sub: user.id,
        role: user.role,
        branchId: user.branchId,
      });

      return { accessToken, user };
    } catch (err: any) {
      if (err?.errorNum === 1) {
        // ORA-00001: unique constraint violated
        throw new ConflictException('An account with this email already exists');
      }
      if (err?.errorNum === 2290) {
        // ORA-02290: check constraint violated
        throw new BadRequestException('Invalid field format (check phone number)');
      }
      throw err;
    }
  }

  async login(body: LoginBody) {
    const email = body.email?.trim();
    const password = body.password;

    if (!email || !password) {
      throw new BadRequestException('email and password are required');
    }

    const user = await this.authRepo.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
      branchId: user.branchId,
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
      },
    };
  }
}

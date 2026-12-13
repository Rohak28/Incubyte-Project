import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRepository } from '../repositories/user.repository';
import { AuthTokenPayload, PublicUser, User, UserRole } from '../types';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/**
 * Business logic for user registration, login, and JWT issuance.
 */
export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      city: user.city,
      interests: user.interests,
      whatsappOptIn: user.whatsappOptIn,
      notifyUpcoming: user.notifyUpcoming,
      createdAt: user.createdAt,
    };
  }

  private signToken(user: User): string {
    const payload: AuthTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  async register(input: {
    name: string;
    email: string;
    password: string;
    phone: string;
    city?: string;
    interests?: string[];
    whatsappOptIn?: boolean;
    notifyUpcoming?: boolean;
    role?: UserRole;
  }): Promise<AuthResult> {
    const normalizedEmail = input.email.toLowerCase().trim();
    const existing = this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = this.userRepo.create({
      name: input.name,
      email: normalizedEmail,
      passwordHash,
      role: input.role ?? 'user',
      phone: input.phone,
      city: input.city,
      interests: input.interests,
      whatsappOptIn: input.whatsappOptIn,
      notifyUpcoming: input.notifyUpcoming,
    });

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }

  getProfile(userId: number): PublicUser {
    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return this.toPublicUser(user);
  }

  updateProfile(
    userId: number,
    input: Partial<{
      name: string;
      phone: string;
      city: string;
      interests: string[];
      whatsappOptIn: boolean;
      notifyUpcoming: boolean;
    }>
  ): PublicUser {
    const updated = this.userRepo.updateProfile(userId, input);
    if (!updated) {
      throw new NotFoundError('User not found');
    }
    return this.toPublicUser(updated);
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const normalizedEmail = input.email.toLowerCase().trim();
    const user = this.userRepo.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }
}

import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { AuthService } from '../services/auth.service';
import { UnauthorizedError } from '../utils/errors';

const phoneSchema = z
  .string()
  .trim()
  .refine((val) => {
    const digits = val.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }, 'A valid phone / WhatsApp number (7-15 digits) is required');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: phoneSchema,
  city: z.string().trim().max(80).optional(),
  interests: z.array(z.string().trim().min(1)).max(12).optional(),
  whatsappOptIn: z.boolean().optional(),
  notifyUpcoming: z.boolean().optional(),
  role: z.enum(['user', 'admin']).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').optional(),
  phone: phoneSchema.optional(),
  city: z.string().trim().max(80).optional(),
  interests: z.array(z.string().trim().min(1)).max(12).optional(),
  whatsappOptIn: z.boolean().optional(),
  notifyUpcoming: z.boolean().optional(),
});

/**
 * HTTP handlers for authentication and customer profile endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await this.authService.register(parsed);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await this.authService.login(parsed);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getProfile = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const user = this.authService.getProfile(req.user.userId);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  updateProfile = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const parsed = updateProfileSchema.parse(req.body);
      const user = this.authService.updateProfile(req.user.userId, parsed);
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };
}

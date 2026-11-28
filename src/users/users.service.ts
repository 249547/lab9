import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { User } from './user.entity.js';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  /**
   * Creates the store admin account if it does not exist yet.
   * Set ADMIN_EMAIL and ADMIN_PASSWORD to choose the login. Outside production, a
   * development login is used when they are not set. In production nothing is created
   * unless both are set.
   */
  async onModuleInit() {
    const isProduction = process.env.NODE_ENV === 'production';
    const email = (process.env.ADMIN_EMAIL ?? (isProduction ? '' : 'admin@nook.local')).trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD ?? (isProduction ? '' : 'admin12345');
    if (!email || !password) return;
    if (await this.findByEmail(email)) return;

    await this.repo.save(
      this.repo.create({ name: 'Store Admin', email, passwordHash: await bcrypt.hash(password, 10), role: 'admin' }),
    );
    this.logger.log(`Admin account created: ${email}`);
  }

  findById(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email: email.trim().toLowerCase() } });
  }

  create(data: { name: string; email: string; passwordHash: string }) {
    return this.repo.save(
      this.repo.create({
        ...data,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        role: 'customer',
      }),
    );
  }
}

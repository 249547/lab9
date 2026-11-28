import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  /** "customer" for everyone who signs up, "admin" for store staff. */
  @Column({ default: 'customer' })
  role: string;

  @CreateDateColumn()
  createdAt: Date;
}

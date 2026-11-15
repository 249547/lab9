import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Review } from '../reviews/review.entity.js';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column('text')
  description: string;

  /** Price in cents, so totals never suffer floating point drift. */
  @Column('integer')
  priceCents: number;

  @Column()
  category: string;

  @Column('integer')
  stock: number;

  /** Placeholder visual: an emoji on a coloured tile (no image files needed). */
  @Column()
  emoji: string;

  @Column()
  color: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Review, (review) => review.product)
  reviews: Relation<Review[]>;
}

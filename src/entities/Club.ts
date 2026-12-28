import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('clubs')
export class Club {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 64, unique: true })
  name!: string;

  @Column('varchar', { length: 32 })
  category!: string;

  @Column('text')
  description!: string;

  @Column('varchar', { length: 256 })
  coverImage!: string;

  @Column('varchar', { length: 64 })
  presidentName!: string;

  @Column('varchar', { length: 128 })
  location!: string;

  @Column('integer', { default: 0 })
  memberCount!: number;

  @Column('integer', { default: 80 })
  maxCapacity!: number;

  @Column('varchar', { length: 16, default: 'active' })
  status!: 'active' | 'inactive';

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}

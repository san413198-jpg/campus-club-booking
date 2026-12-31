import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type ActivityStatus = 'published' | 'cancelled' | 'completed';

@Entity('activities')
export class Activity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  clubId!: number;

  @Column('varchar', { length: 128 })
  title!: string;

  @Column('text')
  description!: string;

  @Column('varchar', { length: 32 })
  category!: string;

  @Column('varchar', { length: 128 })
  location!: string;

  @Column('varchar', { length: 32 })
  startTime!: string;

  @Column('varchar', { length: 32 })
  endTime!: string;

  @Column('integer')
  capacity!: number;

  @Column('integer', { default: 0 })
  bookedCount!: number;

  @Column('varchar', { length: 256 })
  coverImage!: string;

  @Column('varchar', { length: 500, default: '' })
  requiredItems!: string;

  @Column('integer', { default: 0 })
  budgetAmount!: number;

  @Column('varchar', { length: 500, default: '' })
  budgetDetail!: string;

  @Column('varchar', { length: 64, default: '社团负责人' })
  organizerName!: string;

  @Column('boolean', { default: false })
  enableRoleScreening!: boolean;

  @Column('text', { default: '[]' })
  screeningQuestionsJson!: string;

  @Column('varchar', { length: 16, default: 'published' })
  status!: ActivityStatus;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}

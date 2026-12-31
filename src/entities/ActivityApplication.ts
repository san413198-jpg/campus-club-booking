import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type ActivityApplicationStatus = 'pending' | 'approved' | 'rejected';

@Entity('activity_applications')
export class ActivityApplication {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  clubId!: number;

  @Column('integer')
  applicantId!: number;

  @Column('varchar', { length: 24, default: 'club_leader' })
  applicantRole!: string;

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

  @Column('varchar', { length: 256, default: '/images/hero-campus.jpg' })
  coverImage!: string;

  @Column('varchar', { length: 500, default: '' })
  requiredItems!: string;

  @Column('integer', { default: 0 })
  budgetAmount!: number;

  @Column('varchar', { length: 500, default: '' })
  budgetDetail!: string;

  @Column('boolean', { default: false })
  enableRoleScreening!: boolean;

  @Column('text', { default: '[]' })
  screeningQuestionsJson!: string;

  @Column('varchar', { length: 24, default: 'pending' })
  status!: ActivityApplicationStatus;

  @Column('integer', { nullable: true })
  reviewerId!: number | null;

  @Column('varchar', { length: 256, default: '' })
  reviewNote!: string;

  @Column('integer', { nullable: true })
  publishedActivityId!: number | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}

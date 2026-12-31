import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique } from 'typeorm';

export type BookingStatus = 'confirmed' | 'cancelled' | 'checked_in';
export type BookingApprovalStatus = 'pending' | 'approved' | 'rejected';

@Entity('bookings')
@Unique(['activityId', 'userId'])
export class Booking {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  activityId!: number;

  @Column('integer')
  userId!: number;

  @Column('integer')
  clubId!: number;

  @Column('varchar', { length: 16, default: 'confirmed' })
  status!: BookingStatus;

  @Column('varchar', { length: 16, default: 'pending' })
  approvalStatus!: BookingApprovalStatus;

  @Column('integer', { nullable: true })
  reviewerId!: number | null;

  @Column('varchar', { length: 256, default: '' })
  reviewNote!: string;

  @Column('varchar', { length: 256, default: '' })
  note!: string;

  @Column('varchar', { length: 24, default: 'general' })
  participantRole!: string;

  @Column('text', { default: '[]' })
  screeningAnswersJson!: string;

  @Column('varchar', { length: 24, default: 'none' })
  recommendationLevel!: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}

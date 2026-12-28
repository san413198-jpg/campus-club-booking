import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type VenueRequestStatus = 'pending' | 'approved' | 'rejected';

@Entity('venue_requests')
export class VenueRequest {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('integer')
  clubId!: number;

  @Column('integer')
  applicantId!: number;

  @Column('varchar', { length: 128 })
  venueName!: string;

  @Column('varchar', { length: 256 })
  purpose!: string;

  @Column('varchar', { length: 16 })
  bookingDate!: string;

  @Column('varchar', { length: 8 })
  startTime!: string;

  @Column('varchar', { length: 8 })
  endTime!: string;

  @Column('integer')
  expectedCount!: number;

  @Column('varchar', { length: 16, default: 'pending' })
  status!: VenueRequestStatus;

  @Column('integer', { nullable: true })
  reviewerId!: number | null;

  @Column('varchar', { length: 256, default: '' })
  reviewNote!: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}

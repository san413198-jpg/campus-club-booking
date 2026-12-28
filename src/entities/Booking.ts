import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique } from 'typeorm';

export type BookingStatus = 'confirmed' | 'cancelled' | 'checked_in';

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

  @Column('varchar', { length: 256, default: '' })
  note!: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;
}

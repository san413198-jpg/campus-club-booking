import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type UserRole = 'student' | 'club_leader' | 'admin';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 32, unique: true })
  studentId!: string;

  @Column('varchar', { length: 64 })
  name!: string;

  @Column('varchar', { length: 256 })
  passwordHash!: string;

  @Column('varchar', { length: 16, default: 'student' })
  role!: UserRole;

  @Column('varchar', { length: 64, default: '计算机学院' })
  department!: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}

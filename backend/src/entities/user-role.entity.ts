import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn } from 'typeorm';
import { User } from './user.entity';
import { Role } from './role.entity';

@Entity('user_roles')
export class UserRole {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.userRoles, { nullable: false, onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Role, (role) => role.userRoles, { nullable: false, onDelete: 'CASCADE' })
  role: Role;

  @CreateDateColumn()
  date_from: Date;

  @Column({ nullable: true })
  date_to?: Date;

  @CreateDateColumn()
  created_at: Date;
}

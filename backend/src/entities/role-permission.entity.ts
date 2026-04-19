import { Entity, ManyToOne, CreateDateColumn, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from './role.entity';
import { Permission } from './permission.entity';

@Entity('role_permissions')
export class RolePermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Role, (role) => role.rolePermissions, { nullable: false, onDelete: 'CASCADE' })
  role: Role;

  @ManyToOne(() => Permission, (permission) => permission.rolePermissions, { nullable: false, onDelete: 'CASCADE' })
  permission: Permission;

  @CreateDateColumn()
  created_at: Date;
}

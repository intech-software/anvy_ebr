import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ItemType } from '@prisma/client';

export class LoginRequest {
  @ApiProperty({ minLength: 2, maxLength: 50 })
  username!: string;

  @ApiProperty({
    format: 'password',
    minLength: 6,
    maxLength: 50,
    writeOnly: true,
  })
  password!: string;
}

export class AccessTokenResponse {
  @ApiProperty({ description: 'JWT dùng để xác thực các yêu cầu tiếp theo.' })
  accessToken!: string;
}

export class LoginResponse extends AccessTokenResponse {
  @ApiProperty({
    description: 'JWT dùng để làm mới và thu hồi phiên đăng nhập.',
  })
  refreshToken!: string;
}

export class RefreshTokenRequest {
  @ApiProperty()
  refreshToken!: string;
}

export class SessionUserResponse {
  @ApiProperty()
  username!: string;

  @ApiProperty({ type: String, nullable: true })
  name!: string | null;

  @ApiProperty({ type: String, format: 'email', nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  position!: string | null;

  @ApiProperty()
  department!: string;

  @ApiProperty({ type: String, format: 'uri', nullable: true })
  avatar!: string | null;
}

export class ChangePasswordRequest {
  @ApiProperty({
    format: 'password',
    minLength: 6,
    maxLength: 50,
    writeOnly: true,
  })
  currentPassword!: string;

  @ApiProperty({
    format: 'password',
    minLength: 8,
    maxLength: 50,
    writeOnly: true,
    description:
      'Tối đa 72 byte. Phải khác mật khẩu hiện tại và có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.',
  })
  newPassword!: string;
}

export class ItemRequest {
  @ApiProperty({
    minLength: 1,
    maxLength: 191,
    description: 'Mã hàng duy nhất trong từng loại hàng hoá.',
  })
  item_code!: string;

  @ApiProperty({ minLength: 1, maxLength: 1000 })
  item_name!: string;

  @ApiPropertyOptional({ enum: [ItemType.BTP, ItemType.TP], nullable: true })
  item_type?: Exclude<ItemType, 'UNCLASSIFIED'> | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 191 })
  unit?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 191 })
  packaging_spec?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 191 })
  carton_size?: string | null;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, nullable: true })
  shelf_life_months?: number | null;
}

export class ItemResponse extends ItemRequest {
  @ApiProperty({ minimum: 1, type: 'integer' })
  id!: number;

  @ApiProperty({ enum: [ItemType.BTP, ItemType.TP], nullable: true })
  declare item_type: Exclude<ItemType, 'UNCLASSIFIED'> | null;

  @ApiProperty({ type: String, nullable: true, maxLength: 191, required: true })
  declare unit: string | null;

  @ApiProperty({ type: String, nullable: true, maxLength: 191 })
  declare packaging_spec: string | null;

  @ApiProperty({ type: String, nullable: true, maxLength: 191 })
  declare carton_size: string | null;

  @ApiProperty({ type: 'integer', minimum: 1, nullable: true })
  declare shelf_life_months: number | null;
}

class ItemActionsResponse {
  @ApiProperty()
  canCreate!: boolean;

  @ApiProperty()
  canUpdate!: boolean;

  @ApiProperty()
  canDelete!: boolean;
}

export class ItemListResponse {
  @ApiProperty({ type: [ItemResponse] })
  items!: ItemResponse[];

  @ApiProperty()
  hasMore!: boolean;

  @ApiProperty({ type: ItemActionsResponse })
  actions!: ItemActionsResponse;
}

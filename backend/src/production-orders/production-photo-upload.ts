import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import sharp from 'sharp';
import { AuthService } from '../auth/auth.service';

export const maxProductionPhotos = 20;
const maxPhotoBytes = 20 * 1024 * 1024;

export function productionPhotoUpload(fields: number) {
  return {
    dest: tmpdir(),
    limits: {
      files: maxProductionPhotos,
      fileSize: maxPhotoBytes + 1,
      fields,
      fieldSize: 1024,
    },
  };
}

@Injectable()
export class ProductionPhotoUploadGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    await this.auth.getSessionUser(request.headers.authorization);
    return true;
  }
}

export type ProductionPhoto = {
  path: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  thumbnail: Buffer;
};

function productionPhotoThumbnail(image: sharp.Sharp) {
  return image
    .rotate()
    .resize({
      width: 320,
      height: 320,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 76 })
    .toBuffer();
}

export async function prepareProductionPhotos(files: Express.Multer.File[]) {
  if (
    files.length > maxProductionPhotos ||
    files.some((file) => !file.size || file.size > maxPhotoBytes)
  ) {
    throw new BadRequestException(
      'Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB.',
    );
  }

  const photos: ProductionPhoto[] = [];
  for (const file of files) {
    try {
      const image = sharp(await readFile(file.path), {
        limitInputPixels: 50_000_000,
      });
      const { format } = await image.metadata();
      if (format !== 'jpeg' && format !== 'png' && format !== 'webp')
        throw new Error('Unsupported photo format');
      photos.push({
        path: file.path,
        contentType: `image/${format}`,
        thumbnail: await productionPhotoThumbnail(image),
      });
    } catch {
      throw new BadRequestException(
        'Ảnh phải là tệp JPG, PNG hoặc WebP hợp lệ.',
      );
    }
  }
  return photos;
}

export async function removeProductionPhotoUploads(
  files: Express.Multer.File[],
) {
  await Promise.allSettled(files.map(({ path }) => rm(path, { force: true })));
}

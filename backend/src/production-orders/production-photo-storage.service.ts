import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { prepareProductionPhotos } from './production-photo-upload';

const extensions: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class ProductionPhotoStorageService {
  private readonly logger = new Logger(ProductionPhotoStorageService.name);
  private r2?: { client: S3Client; bucket: string };

  constructor(private readonly config: ConfigService) {}

  private storage() {
    if (this.r2) return this.r2;
    const endpoint = this.config.get<string>('R2_ENDPOINT');
    const bucket = this.config.get<string>('R2_BUCKET');
    const accessKeyId = this.config.get<string>('R2_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('R2_SECRET_ACCESS_KEY');
    if (!endpoint || !bucket || !accessKeyId || !secretAccessKey)
      throw new ServiceUnavailableException(
        'Chưa cấu hình đầy đủ Cloudflare R2 để lưu ảnh.',
      );

    const client = new S3Client({
      endpoint,
      region: 'auto',
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
    return (this.r2 = { client, bucket });
  }

  async save<T>(
    orderId: number,
    category: 'weighing' | 'hygiene' | 'appearance' | 'equipment' | 'mixing',
    files: Express.Multer.File[],
    persist: (keys: string[]) => Promise<{ result: T; usedUploads: boolean }>,
  ) {
    const photos = await prepareProductionPhotos(files);
    const keys: string[] = [];
    let usedUploads = false;
    try {
      if (photos.length) {
        const { client, bucket } = this.storage();
        const batch = `anvy-ebr/orders/${orderId}/${category}/${randomUUID()}`;
        for (const [index, photo] of photos.entries()) {
          const key = `${batch}/${index + 1}`;
          keys.push(key);
          try {
            await client.send(
              new PutObjectCommand({
                Bucket: bucket,
                Key: `${key}/original`,
                Body: await readFile(photo.path),
                ContentType: photo.contentType,
              }),
            );
            await client.send(
              new PutObjectCommand({
                Bucket: bucket,
                Key: `${key}/thumbnail.webp`,
                Body: photo.thumbnail,
                ContentType: 'image/webp',
              }),
            );
          } catch {
            throw new ServiceUnavailableException(
              'Không thể lưu ảnh lên Cloudflare R2. Vui lòng thử lại.',
            );
          }
        }
      }
      const saved = await persist(keys);
      usedUploads = saved.usedUploads;
      return saved.result;
    } finally {
      if (!usedUploads) await this.remove(keys);
    }
  }

  async read(storageKey: string, thumbnail = false) {
    const { client, bucket } = this.storage();
    const key = `${storageKey}/${thumbnail ? 'thumbnail.webp' : 'original'}`;
    try {
      const object = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
      );
      const contentType = object.ContentType;
      if (
        object.Body &&
        contentType &&
        Object.hasOwn(extensions, contentType)
      ) {
        return {
          data: await object.Body.transformToByteArray(),
          contentType,
          extension: extensions[contentType],
        };
      }
    } catch (error) {
      if (!(error instanceof Error) || error.name !== 'NoSuchKey')
        throw new ServiceUnavailableException(
          'Không thể tải ảnh từ Cloudflare R2. Vui lòng thử lại.',
        );
    }
    throw new NotFoundException('Không tìm thấy dữ liệu ảnh.');
  }

  async remove(keys: string[]) {
    if (!keys.length) return;
    try {
      const { client, bucket } = this.storage();
      // DeleteObjects accepts up to 1,000 object keys per request.
      for (let start = 0; start < keys.length; start += 500) {
        const batch = keys.slice(start, start + 500);
        const { Errors } = await client.send(
          new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: {
              Quiet: true,
              Objects: batch.flatMap((key) => [
                { Key: `${key}/original` },
                { Key: `${key}/thumbnail.webp` },
              ]),
            },
          }),
        );
        if (Errors?.length)
          this.logger.warn(
            `R2 could not remove these production photos: ${Errors.map(({ Key }) => Key).join(', ')}`,
          );
      }
    } catch {
      this.logger.warn(
        `R2 cleanup failed for production photo keys: ${keys.join(', ')}`,
      );
    }
  }
}

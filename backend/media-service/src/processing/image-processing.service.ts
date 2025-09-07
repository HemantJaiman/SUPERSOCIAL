import { Injectable } from '@nestjs/common';
import * as sharp from 'sharp';

export interface ImageProcessingOptions {
  resize?: { width?: number; height?: number; fit?: keyof sharp.FitEnum };
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  thumbnail?: boolean;
}

@Injectable()
export class ImageProcessingService {
  async processImage(
    buffer: Buffer,
    options: ImageProcessingOptions = {},
  ): Promise<{ buffer: Buffer; metadata: sharp.Metadata }> {
    let sharpInstance = sharp(buffer);

    // Get original metadata
    const metadata = await sharpInstance.metadata();

    // Apply resize if specified
    if (options.resize) {
      sharpInstance = sharpInstance.resize(options.resize);
    }

    // Generate thumbnail if requested
    if (options.thumbnail) {
      sharpInstance = sharpInstance.resize(300, 300, {
        fit: 'cover',
        position: 'center',
      });
    }

    // Set format and quality
    const format = options.format || 'jpeg';
    const quality = options.quality || 85;

    switch (format) {
      case 'jpeg':
        sharpInstance = sharpInstance.jpeg({ quality });
        break;
      case 'png':
        sharpInstance = sharpInstance.png({ quality });
        break;
      case 'webp':
        sharpInstance = sharpInstance.webp({ quality });
        break;
    }

    const processedBuffer = await sharpInstance.toBuffer();

    return {
      buffer: processedBuffer,
      metadata,
    };
  }

  async generateThumbnail(
    buffer: Buffer,
    width: number = 300,
    height: number = 300,
  ): Promise<Buffer> {
    return sharp(buffer)
      .resize(width, height, {
        fit: 'cover',
        position: 'center',
      })
      .jpeg({ quality: 80 })
      .toBuffer();
  }

  async optimizeForWeb(buffer: Buffer): Promise<Buffer> {
    const metadata = await sharp(buffer).metadata();
    
    // Resize if too large
    let sharpInstance = sharp(buffer);
    
    if (metadata.width && metadata.width > 1920) {
      sharpInstance = sharpInstance.resize(1920, null, {
        withoutEnlargement: true,
      });
    }

    return sharpInstance
      .jpeg({ quality: 85, progressive: true })
      .toBuffer();
  }

  isImageFile(mimetype: string): boolean {
    return mimetype.startsWith('image/');
  }

  getSupportedImageFormats(): string[] {
    return ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  }
}
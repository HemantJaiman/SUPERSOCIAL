import { Injectable } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

export interface VideoProcessingOptions {
  thumbnail?: boolean;
  compress?: boolean;
  quality?: 'low' | 'medium' | 'high';
  maxDuration?: number; // in seconds
}

@Injectable()
export class VideoProcessingService {
  async processVideo(
    inputPath: string,
    options: VideoProcessingOptions = {},
  ): Promise<{
    processedPath?: string;
    thumbnailPath?: string;
    metadata: any;
  }> {
    const metadata = await this.getVideoMetadata(inputPath);
    let processedPath: string | undefined;
    let thumbnailPath: string | undefined;

    // Generate thumbnail if requested
    if (options.thumbnail) {
      thumbnailPath = await this.generateThumbnail(inputPath);
    }

    // Process video if compression or other options are specified
    if (options.compress || options.quality || options.maxDuration) {
      processedPath = await this.compressVideo(inputPath, options);
    }

    return {
      processedPath,
      thumbnailPath,
      metadata,
    };
  }

  async generateThumbnail(videoPath: string, timeSeek: string = '00:00:01'): Promise<string> {
    return new Promise((resolve, reject) => {
      const outputPath = path.join(
        path.dirname(videoPath),
        `thumbnail_${uuidv4()}.jpg`,
      );

      ffmpeg(videoPath)
        .screenshots({
          timestamps: [timeSeek],
          filename: path.basename(outputPath),
          folder: path.dirname(outputPath),
          size: '320x240',
        })
        .on('end', () => resolve(outputPath))
        .on('error', reject);
    });
  }

  async compressVideo(
    inputPath: string,
    options: VideoProcessingOptions,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const outputPath = path.join(
        path.dirname(inputPath),
        `compressed_${uuidv4()}.mp4`,
      );

      let command = ffmpeg(inputPath);

      // Set quality preset
      switch (options.quality) {
        case 'low':
          command = command
            .videoBitrate('500k')
            .audioBitrate('64k')
            .size('640x360');
          break;
        case 'medium':
          command = command
            .videoBitrate('1000k')
            .audioBitrate('128k')
            .size('1280x720');
          break;
        case 'high':
          command = command
            .videoBitrate('2000k')
            .audioBitrate('192k')
            .size('1920x1080');
          break;
        default:
          command = command
            .videoBitrate('1000k')
            .audioBitrate('128k');
      }

      // Set maximum duration if specified
      if (options.maxDuration) {
        command = command.duration(options.maxDuration);
      }

      command
        .format('mp4')
        .videoCodec('libx264')
        .audioCodec('aac')
        .output(outputPath)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async getVideoMetadata(videoPath: string): Promise<any> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(err);
        } else {
          resolve(metadata);
        }
      });
    });
  }

  isVideoFile(mimetype: string): boolean {
    return mimetype.startsWith('video/');
  }

  getSupportedVideoFormats(): string[] {
    return [
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'video/webm',
      'video/x-msvideo', // AVI
    ];
  }

  async validateVideo(buffer: Buffer): Promise<boolean> {
    // Basic validation - check if buffer starts with known video file signatures
    const mp4Signature = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]);
    const aviSignature = Buffer.from([0x52, 0x49, 0x46, 0x46]);
    
    return buffer.includes(mp4Signature) || buffer.includes(aviSignature);
  }
}
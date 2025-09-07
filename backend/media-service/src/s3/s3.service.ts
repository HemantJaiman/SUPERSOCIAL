import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3 } from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

@Injectable()
export class S3Service {
  private readonly s3: S3;
  private readonly bucketName: string;

  constructor(private configService: ConfigService) {
    this.s3 = new S3({
      endpoint: configService.get('MINIO_ENDPOINT', 'http://localhost:9000'),
      accessKeyId: configService.get('MINIO_ACCESS_KEY', 'supersocial'),
      secretAccessKey: configService.get('MINIO_SECRET_KEY', 'supersocial123'),
      s3ForcePathStyle: true, // Required for MinIO
      signatureVersion: 'v4',
    });

    this.bucketName = configService.get('MINIO_BUCKET', 'supersocial-media');
    this.ensureBucketExists();
  }

  private async ensureBucketExists(): Promise<void> {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
    } catch (error) {
      if (error.statusCode === 404) {
        await this.s3.createBucket({ Bucket: this.bucketName }).promise();
        
        // Set bucket policy for public read access to certain paths
        const bucketPolicy = {
          Version: '2012-10-17',
          Statement: [
            {
              Sid: 'PublicReadGetObject',
              Effect: 'Allow',
              Principal: '*',
              Action: 's3:GetObject',
              Resource: `arn:aws:s3:::${this.bucketName}/public/*`,
            },
          ],
        };

        await this.s3.putBucketPolicy({
          Bucket: this.bucketName,
          Policy: JSON.stringify(bucketPolicy),
        }).promise();
      }
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    folder: string = 'uploads',
    isPublic: boolean = false,
  ): Promise<{ url: string; key: string }> {
    const fileExtension = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExtension}`;
    const key = `${isPublic ? 'public/' : 'private/'}${folder}/${fileName}`;

    const uploadParams = {
      Bucket: this.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: isPublic ? 'public-read' : 'private',
    };

    const result = await this.s3.upload(uploadParams).promise();

    return {
      url: result.Location,
      key: result.Key,
    };
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    return this.s3.getSignedUrl('getObject', {
      Bucket: this.bucketName,
      Key: key,
      Expires: expiresIn,
    });
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3.deleteObject({
      Bucket: this.bucketName,
      Key: key,
    }).promise();
  }

  async getFileInfo(key: string): Promise<any> {
    return this.s3.headObject({
      Bucket: this.bucketName,
      Key: key,
    }).promise();
  }

  generateUploadPresignedUrl(
    key: string,
    contentType: string,
    expiresIn: number = 3600,
  ): string {
    return this.s3.getSignedUrl('putObject', {
      Bucket: this.bucketName,
      Key: key,
      ContentType: contentType,
      Expires: expiresIn,
    });
  }
}
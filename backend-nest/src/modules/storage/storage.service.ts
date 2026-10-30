import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import * as path from 'node:path';

@Injectable()
export class StorageService {
  private readonly baseDir: string;

  constructor(private readonly configService: ConfigService) {
    this.baseDir = this.configService.get<string>('LOCAL_STORAGE_DIR') || './storage_data';
  }

  validateAudioContent(fileBytes: Buffer): string {
    if (fileBytes.length < 4) {
      throw new BadRequestException('Corrupted audio payload: file too small');
    }

    // Check RIFF for WAV
    if (
      fileBytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
      fileBytes.length >= 12 &&
      fileBytes.subarray(8, 12).toString('ascii') === 'WAVE'
    ) {
      return 'audio/wav';
    }

    // Check Ogg
    if (fileBytes.subarray(0, 4).toString('ascii') === 'OggS') {
      return 'audio/ogg';
    }

    // Check MP3 ID3
    if (fileBytes.subarray(0, 3).toString('ascii') === 'ID3') {
      return 'audio/mp3';
    }

    // Check MP3 sync words
    if (
      (fileBytes[0] === 0xff && (fileBytes[1] === 0xfb || fileBytes[1] === 0xf3 || fileBytes[1] === 0xf2))
    ) {
      return 'audio/mp3';
    }

    // Check AAC/M4A ftyp
    if (fileBytes.length >= 8 && fileBytes.subarray(4, 8).toString('ascii') === 'ftyp') {
      return 'audio/m4a';
    }

    throw new BadRequestException('Invalid audio format. Allowed formats: WAV, OGG/Opus, MP3, AAC');
  }

  private getTenantPath(tenantId: string, surveyId: string, filename: string): string {
    const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeSurvey = surveyId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeFilename = filename.replace(/[^a-zA-Z0-9_.-]/g, '');
    return path.join(this.baseDir, safeTenant, safeSurvey, safeFilename);
  }

  async saveAudio(tenantId: string, surveyId: string, fileBytes: Buffer, filename: string): Promise<string> {
    const targetPath = this.getTenantPath(tenantId, surveyId, filename);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, fileBytes);
    return targetPath;
  }

  async getAudio(storagePath: string): Promise<Buffer> {
    if (!fsSync.existsSync(storagePath)) {
      throw new BadRequestException(`Audio file not found at ${storagePath}`);
    }
    return fs.readFile(storagePath);
  }

  async deleteAudio(storagePath: string): Promise<boolean> {
    if (fsSync.existsSync(storagePath)) {
      await fs.unlink(storagePath);
      return true;
    }
    return false;
  }

  async generateSignedUrl(storagePath: string, expirySeconds: number = 300): Promise<string> {
    return `/api/v1/surveys/playback-clip?path=${path.basename(storagePath)}&expires=${expirySeconds}`;
  }
}

import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await (this as PrismaClient).$connect();
    console.log('📦 Connected to database');
  }
  async onModuleDestroy() {
    await (this as PrismaClient).$disconnect();
  }
}

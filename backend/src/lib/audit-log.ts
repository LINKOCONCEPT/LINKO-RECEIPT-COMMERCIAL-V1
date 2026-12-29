import { randomUUID } from 'crypto';
import type { Request } from 'express';
import { AuditResult, Prisma } from '@prisma/client';
import { prisma } from './prisma.js';

export type AuditActor = { id?: string | null; email?: string | null };

export type WriteAuditInput = {
  req?: Request;
  actor?: AuditActor;
  businessId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  before?: any;
  after?: any;
  metadata?: any;
  result?: AuditResult;
  businessCategory?: string | null;
};

export async function writeAudit(input: WriteAuditInput) {
  const req = input.req;
  const actor = input.actor ?? {};

  let actorEmail = actor.email ?? null;
  if (!actorEmail && actor.id) {
    const u = await prisma.user.findUnique({
      where: { id: actor.id },
      select: { email: true },
    });
    actorEmail = u?.email ?? null;
  }

  const headerRequestId = req?.headers?.['x-request-id'];
  const requestId =
    (Array.isArray(headerRequestId) ? headerRequestId[0] : headerRequestId) ||
    randomUUID();

  const ua = req?.headers?.['user-agent'];
  const userAgent = (Array.isArray(ua) ? ua[0] : ua) || null;

  const xff = req?.headers?.['x-forwarded-for'];
  const forwarded = Array.isArray(xff) ? xff[0] : xff;
  const ipAddress = (forwarded?.split(',')[0]?.trim() || req?.ip || null) as string | null;

  return prisma.auditLog.create({
    data: {
      businessId: input.businessId ?? null,
      actorId: actor.id ?? null,
      actorEmailSnapshot: actorEmail,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      ipAddress,
      userAgent,
      requestId,
      businessCategory: input.businessCategory ?? null,
      reason: input.reason ?? null,
      before: input.before === undefined ? undefined : (input.before as Prisma.InputJsonValue),
      after: input.after === undefined ? undefined : (input.after as Prisma.InputJsonValue),
      metadata: input.metadata === undefined ? undefined : (input.metadata as Prisma.InputJsonValue),
      result: input.result ?? AuditResult.SUCCESS,
    },
  });
}
// TEMPORARY FIX: Disable Redis-based queue to fix connection issues
// import { Queue, Worker, Job } from 'bullmq';
// import { Redis } from 'ioredis';
import { storage } from './storage';
import { randomUUID } from 'crypto';

// Activity event interface for the queue
export interface ActivityEvent {
  id: string;
  userId: string;
  digitalFingerprint: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  deviceFingerprint?: string;
  deviceInfo?: Record<string, any>;
  createdAt: Date;
}

// DIRECT STORAGE: Add activity event directly to database (no Redis required)
export async function queueActivityEvent(event: Omit<ActivityEvent, 'id' | 'createdAt'>): Promise<void> {
  try {
    const fullEvent: ActivityEvent = {
      ...event,
      id: randomUUID(),
      createdAt: new Date()
    };

    // Store directly in database instead of queueing
    await storage.logEmployeeActivity({
      id: fullEvent.id,
      employeeId: fullEvent.digitalFingerprint || fullEvent.userId,
      companyId: fullEvent.entityType === 'company' ? fullEvent.entityId : null,
      activityType: fullEvent.action,
      activityDescription: fullEvent.description, // Changed from 'description' to 'activityDescription'
      metadata: fullEvent.metadata,
      createdAt: fullEvent.createdAt,
      
      // ✅ DEVICE & SECURITY TRACKING - Now Actually Stored!
      ipAddress: fullEvent.ipAddress,
      userAgent: fullEvent.userAgent,
      deviceFingerprint: fullEvent.deviceFingerprint,
      deviceInfo: fullEvent.deviceInfo,
    });
  } catch (error) {
    console.error('Failed to log activity event:', error);
    // Silent fail - NEVER impact user experience
  }
}

// DISABLED: Queue monitoring and health checks (Redis-dependent)
export async function getQueueHealth() {
  return {
    status: 'direct_storage',
    message: 'Using direct database storage instead of Redis queue',
    lastUpdate: new Date()
  };
}

// Export empty functions for compatibility
export const activityQueue = null;
export const activityWorker = null;
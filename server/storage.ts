import {
  users,
  resources,
  resourceAccess,
  type User,
  type UpsertUser,
  type Resource,
  type InsertResource,
  type ResourceAccess,
  type InsertResourceAccess,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, count, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getAdminUsers(): Promise<User[]>;
  
  // Resource operations
  createResource(resource: InsertResource): Promise<Resource>;
  getResources(filters?: {
    category?: string;
    type?: string;
    authorId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ resources: Resource[]; total: number }>;
  getResourceById(id: string): Promise<Resource | undefined>;
  updateResource(id: string, updates: Partial<InsertResource>): Promise<Resource | undefined>;
  deleteResource(id: string): Promise<boolean>;
  incrementResourceView(id: string): Promise<void>;
  incrementResourceDownload(id: string): Promise<void>;
  
  // Resource access operations
  logResourceAccess(access: InsertResourceAccess): Promise<void>;
  getUserResourceHistory(userId: string, limit?: number): Promise<Array<ResourceAccess & { resource: Resource }>>;
  
  // Statistics
  getUserStats(userId: string): Promise<{
    totalResources: number;
    totalViews: number;
    totalDownloads: number;
    totalAccessed: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Resource operations
  async createResource(resource: InsertResource): Promise<Resource> {
    const [newResource] = await db
      .insert(resources)
      .values(resource)
      .returning();
    return newResource;
  }

  async getResources(filters?: {
    category?: string;
    type?: string;
    authorId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ resources: Resource[]; total: number }> {
    const { category, type, authorId, search, limit = 10, offset = 0 } = filters || {};
    
    const conditions = [];
    
    if (category) {
      conditions.push(eq(resources.category, category as any));
    }
    
    if (type) {
      conditions.push(eq(resources.type, type as any));
    }
    
    if (authorId) {
      conditions.push(eq(resources.authorId, authorId));
    }
    
    if (search) {
      conditions.push(
        or(
          like(resources.title, `%${search}%`),
          like(resources.description, `%${search}%`)
        )
      );
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const [resourceResults, countResults] = await Promise.all([
      db.select()
        .from(resources)
        .where(whereClause)
        .orderBy(desc(resources.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() })
        .from(resources)
        .where(whereClause)
    ]);
    
    return {
      resources: resourceResults,
      total: countResults[0].count
    };
  }

  async getResourceById(id: string): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource;
  }

  async updateResource(id: string, updates: Partial<InsertResource>): Promise<Resource | undefined> {
    const [updated] = await db
      .update(resources)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(resources.id, id))
      .returning();
    return updated;
  }

  async deleteResource(id: string): Promise<boolean> {
    const result = await db.delete(resources).where(eq(resources.id, id));
    return (result.rowCount || 0) > 0;
  }

  async incrementResourceView(id: string): Promise<void> {
    await db
      .update(resources)
      .set({ viewCount: sql`${resources.viewCount} + 1` })
      .where(eq(resources.id, id));
  }

  async incrementResourceDownload(id: string): Promise<void> {
    await db
      .update(resources)
      .set({ downloadCount: sql`${resources.downloadCount} + 1` })
      .where(eq(resources.id, id));
  }

  // Resource access operations
  async logResourceAccess(access: InsertResourceAccess): Promise<void> {
    await db.insert(resourceAccess).values(access);
  }

  async getUserResourceHistory(userId: string, limit: number = 10): Promise<Array<ResourceAccess & { resource: Resource }>> {
    const history = await db
      .select()
      .from(resourceAccess)
      .innerJoin(resources, eq(resourceAccess.resourceId, resources.id))
      .where(eq(resourceAccess.userId, userId))
      .orderBy(desc(resourceAccess.accessedAt))
      .limit(limit);
    
    return history.map(item => ({
      ...item.resource_access,
      resource: item.resources
    }));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async getAdminUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, 'admin'));
  }

  // Statistics
  async getUserStats(userId: string): Promise<{
    totalResources: number;
    totalViews: number;
    totalDownloads: number;
    totalAccessed: number;
  }> {
    const [resourceStats] = await db
      .select({
        totalResources: count(resources.id),
        totalViews: sql<number>`COALESCE(SUM(${resources.viewCount}), 0)`,
        totalDownloads: sql<number>`COALESCE(SUM(${resources.downloadCount}), 0)`,
      })
      .from(resources)
      .where(eq(resources.authorId, userId));

    const [accessStats] = await db
      .select({
        totalAccessed: count(resourceAccess.id),
      })
      .from(resourceAccess)
      .where(eq(resourceAccess.userId, userId));

    return {
      totalResources: resourceStats.totalResources,
      totalViews: resourceStats.totalViews,
      totalDownloads: resourceStats.totalDownloads,
      totalAccessed: accessStats.totalAccessed,
    };
  }
}

export const storage = new DatabaseStorage();

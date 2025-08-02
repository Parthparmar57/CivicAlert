import { 
  users, 
  issues, 
  issueStatusHistory,
  issueSupports,
  issueFlags,
  type User, 
  type InsertUser,
  type Issue,
  type IssueWithReporter,
  type InsertIssue,
  type InsertIssueStatusHistory,
  type InsertIssueSupport,
  type InsertIssueFlag
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, desc, asc } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Issue methods
  getIssue(id: string): Promise<IssueWithReporter | undefined>;
  getIssuesNearLocation(latitude: number, longitude: number, radiusKm: number, filters?: {
    status?: string[];
    category?: string[];
    limit?: number;
    offset?: number;
  }): Promise<IssueWithReporter[]>;
  createIssue(issue: InsertIssue, reporterId?: string): Promise<Issue>;
  updateIssueStatus(issueId: string, status: string, note?: string): Promise<void>;
  getIssuesByUser(userId: string): Promise<IssueWithReporter[]>;
  
  // Support methods
  supportIssue(issueId: string, userId: string): Promise<void>;
  unsupportIssue(issueId: string, userId: string): Promise<void>;
  getUserSupportedIssues(userId: string): Promise<string[]>;
  
  // Flag methods
  flagIssue(issueId: string, userId: string, reason?: string): Promise<void>;
  getFlaggedIssues(): Promise<IssueWithReporter[]>;
  hideIssue(issueId: string): Promise<void>;
  
  // Analytics
  getIssueStats(): Promise<{
    total: number;
    flagged: number;
    resolvedToday: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getIssue(id: string): Promise<IssueWithReporter | undefined> {
    const result = await db
      .select({
        id: issues.id,
        title: issues.title,
        description: issues.description,
        category: issues.category,
        status: issues.status,
        latitude: issues.latitude,
        longitude: issues.longitude,
        address: issues.address,
        photos: issues.photos,
        reporterId: issues.reporterId,
        isAnonymous: issues.isAnonymous,
        supporters: issues.supporters,
        flagCount: issues.flagCount,
        isHidden: issues.isHidden,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        reporter: {
          id: users.id,
          username: users.username,
          email: users.email,
          isAdmin: users.isAdmin,
          createdAt: users.createdAt,
        }
      })
      .from(issues)
      .leftJoin(users, eq(issues.reporterId, users.id))
      .where(and(eq(issues.id, id), eq(issues.isHidden, false)));

    if (result.length === 0) return undefined;

    const issue = result[0];
    return {
      ...issue,
      reporter: issue.reporter?.id ? issue.reporter : null
    };
  }

  async getIssuesNearLocation(
    latitude: number, 
    longitude: number, 
    radiusKm: number, 
    filters?: {
      status?: string[];
      category?: string[];
      limit?: number;
      offset?: number;
    }
  ): Promise<IssueWithReporter[]> {
    // Using Haversine formula to calculate distance
    const query = db
      .select({
        id: issues.id,
        title: issues.title,
        description: issues.description,
        category: issues.category,
        status: issues.status,
        latitude: issues.latitude,
        longitude: issues.longitude,
        address: issues.address,
        photos: issues.photos,
        reporterId: issues.reporterId,
        isAnonymous: issues.isAnonymous,
        supporters: issues.supporters,
        flagCount: issues.flagCount,
        isHidden: issues.isHidden,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        reporter: {
          id: users.id,
          username: users.username,
          email: users.email,
          isAdmin: users.isAdmin,
          createdAt: users.createdAt,
        },
        distance: sql<number>`
          6371 * acos(
            cos(radians(${latitude})) * 
            cos(radians(${issues.latitude})) * 
            cos(radians(${issues.longitude}) - radians(${longitude})) + 
            sin(radians(${latitude})) * 
            sin(radians(${issues.latitude}))
          )
        `
      })
      .from(issues)
      .leftJoin(users, eq(issues.reporterId, users.id))
      .where(
        and(
          eq(issues.isHidden, false),
          sql`6371 * acos(
            cos(radians(${latitude})) * 
            cos(radians(${issues.latitude})) * 
            cos(radians(${issues.longitude}) - radians(${longitude})) + 
            sin(radians(${latitude})) * 
            sin(radians(${issues.latitude}))
          ) <= ${radiusKm}`,
          filters?.status ? sql`${issues.status} = ANY(${filters.status})` : undefined,
          filters?.category ? sql`${issues.category} = ANY(${filters.category})` : undefined
        )
      )
      .orderBy(desc(issues.createdAt))
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    const result = await query;
    
    return result.map(issue => ({
      ...issue,
      reporter: issue.reporter?.id ? issue.reporter : null
    }));
  }

  async createIssue(insertIssue: InsertIssue, reporterId?: string): Promise<Issue> {
    const [issue] = await db
      .insert(issues)
      .values({
        ...insertIssue,
        reporterId: insertIssue.isAnonymous ? null : reporterId
      })
      .returning();

    // Create initial status history
    await db.insert(issueStatusHistory).values({
      issueId: issue.id,
      status: "reported",
      note: "Initial report submitted"
    });

    return issue;
  }

  async updateIssueStatus(issueId: string, status: string, note?: string): Promise<void> {
    await db
      .update(issues)
      .set({ 
        status, 
        updatedAt: new Date() 
      })
      .where(eq(issues.id, issueId));

    await db.insert(issueStatusHistory).values({
      issueId,
      status,
      note
    });
  }

  async getIssuesByUser(userId: string): Promise<IssueWithReporter[]> {
    const result = await db
      .select({
        id: issues.id,
        title: issues.title,
        description: issues.description,
        category: issues.category,
        status: issues.status,
        latitude: issues.latitude,
        longitude: issues.longitude,
        address: issues.address,
        photos: issues.photos,
        reporterId: issues.reporterId,
        isAnonymous: issues.isAnonymous,
        supporters: issues.supporters,
        flagCount: issues.flagCount,
        isHidden: issues.isHidden,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        reporter: {
          id: users.id,
          username: users.username,
          email: users.email,
          isAdmin: users.isAdmin,
          createdAt: users.createdAt,
        }
      })
      .from(issues)
      .leftJoin(users, eq(issues.reporterId, users.id))
      .where(and(eq(issues.reporterId, userId), eq(issues.isHidden, false)))
      .orderBy(desc(issues.createdAt));

    return result.map(issue => ({
      ...issue,
      reporter: issue.reporter.id ? issue.reporter : null
    }));
  }

  async supportIssue(issueId: string, userId: string): Promise<void> {
    // Check if already supported
    const existing = await db
      .select()
      .from(issueSupports)
      .where(and(eq(issueSupports.issueId, issueId), eq(issueSupports.userId, userId)));

    if (existing.length === 0) {
      await db.insert(issueSupports).values({ issueId, userId });
      
      // Update supporter count
      await db
        .update(issues)
        .set({ supporters: sql`${issues.supporters} + 1` })
        .where(eq(issues.id, issueId));
    }
  }

  async unsupportIssue(issueId: string, userId: string): Promise<void> {
    const deleted = await db
      .delete(issueSupports)
      .where(and(eq(issueSupports.issueId, issueId), eq(issueSupports.userId, userId)))
      .returning();

    if (deleted.length > 0) {
      await db
        .update(issues)
        .set({ supporters: sql`${issues.supporters} - 1` })
        .where(eq(issues.id, issueId));
    }
  }

  async getUserSupportedIssues(userId: string): Promise<string[]> {
    const supports = await db
      .select({ issueId: issueSupports.issueId })
      .from(issueSupports)
      .where(eq(issueSupports.userId, userId));

    return supports.map(s => s.issueId);
  }

  async flagIssue(issueId: string, userId: string, reason?: string): Promise<void> {
    // Check if already flagged by this user
    const existing = await db
      .select()
      .from(issueFlags)
      .where(and(eq(issueFlags.issueId, issueId), eq(issueFlags.userId, userId)));

    if (existing.length === 0) {
      await db.insert(issueFlags).values({ issueId, userId, reason });
      
      // Update flag count
      await db
        .update(issues)
        .set({ flagCount: sql`${issues.flagCount} + 1` })
        .where(eq(issues.id, issueId));

      // Auto-hide if flagged by 3+ users
      const [issue] = await db
        .select({ flagCount: issues.flagCount })
        .from(issues)
        .where(eq(issues.id, issueId));

      if (issue && issue.flagCount >= 3) {
        await db
          .update(issues)
          .set({ isHidden: true })
          .where(eq(issues.id, issueId));
      }
    }
  }

  async getFlaggedIssues(): Promise<IssueWithReporter[]> {
    const result = await db
      .select({
        id: issues.id,
        title: issues.title,
        description: issues.description,
        category: issues.category,
        status: issues.status,
        latitude: issues.latitude,
        longitude: issues.longitude,
        address: issues.address,
        photos: issues.photos,
        reporterId: issues.reporterId,
        isAnonymous: issues.isAnonymous,
        supporters: issues.supporters,
        flagCount: issues.flagCount,
        isHidden: issues.isHidden,
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        reporter: {
          id: users.id,
          username: users.username,
          email: users.email,
          isAdmin: users.isAdmin,
          createdAt: users.createdAt,
        }
      })
      .from(issues)
      .leftJoin(users, eq(issues.reporterId, users.id))
      .where(sql`${issues.flagCount} > 0`)
      .orderBy(desc(issues.flagCount), desc(issues.createdAt));

    return result.map(issue => ({
      ...issue,
      reporter: issue.reporter.id ? issue.reporter : null
    }));
  }

  async hideIssue(issueId: string): Promise<void> {
    await db
      .update(issues)
      .set({ isHidden: true })
      .where(eq(issues.id, issueId));
  }

  async getIssueStats(): Promise<{
    total: number;
    flagged: number;
    resolvedToday: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(issues)
      .where(eq(issues.isHidden, false));

    const [flaggedResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(issues)
      .where(and(eq(issues.isHidden, false), sql`${issues.flagCount} > 0`));

    const [resolvedTodayResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(issues)
      .where(and(
        eq(issues.isHidden, false),
        eq(issues.status, "resolved"),
        sql`${issues.updatedAt} >= ${today}`
      ));

    const categoryStats = await db
      .select({
        category: issues.category,
        count: sql<number>`count(*)`
      })
      .from(issues)
      .where(eq(issues.isHidden, false))
      .groupBy(issues.category);

    const statusStats = await db
      .select({
        status: issues.status,
        count: sql<number>`count(*)`
      })
      .from(issues)
      .where(eq(issues.isHidden, false))
      .groupBy(issues.status);

    const byCategory: Record<string, number> = {};
    categoryStats.forEach(stat => {
      byCategory[stat.category] = stat.count;
    });

    const byStatus: Record<string, number> = {};
    statusStats.forEach(stat => {
      byStatus[stat.status] = stat.count;
    });

    return {
      total: totalResult.count,
      flagged: flaggedResult.count,
      resolvedToday: resolvedTodayResult.count,
      byCategory,
      byStatus
    };
  }
}

export const storage = new DatabaseStorage();

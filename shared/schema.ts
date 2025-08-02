import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, real, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issues = pgTable("issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull(),
  status: varchar("status", { length: 20 }).default("reported").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  address: text("address").notNull(),
  photos: jsonb("photos").$type<string[]>().default([]).notNull(),
  reporterId: varchar("reporter_id").references(() => users.id),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  supporters: integer("supporters").default(0).notNull(),
  flagCount: integer("flag_count").default(0).notNull(),
  isHidden: boolean("is_hidden").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const issueStatusHistory = pgTable("issue_status_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  issueId: varchar("issue_id").references(() => issues.id, { onDelete: "cascade" }).notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issueSupports = pgTable("issue_supports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  issueId: varchar("issue_id").references(() => issues.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issueFlags = pgTable("issue_flags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  issueId: varchar("issue_id").references(() => issues.id, { onDelete: "cascade" }).notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  issues: many(issues),
  supports: many(issueSupports),
  flags: many(issueFlags),
}));

export const issuesRelations = relations(issues, ({ one, many }) => ({
  reporter: one(users, { fields: [issues.reporterId], references: [users.id] }),
  statusHistory: many(issueStatusHistory),
  supports: many(issueSupports),
  flags: many(issueFlags),
}));

export const issueStatusHistoryRelations = relations(issueStatusHistory, ({ one }) => ({
  issue: one(issues, { fields: [issueStatusHistory.issueId], references: [issues.id] }),
}));

export const issueSupportsRelations = relations(issueSupports, ({ one }) => ({
  issue: one(issues, { fields: [issueSupports.issueId], references: [issues.id] }),
  user: one(users, { fields: [issueSupports.userId], references: [users.id] }),
}));

export const issueFlagsRelations = relations(issueFlags, ({ one }) => ({
  issue: one(issues, { fields: [issueFlags.issueId], references: [issues.id] }),
  user: one(users, { fields: [issueFlags.userId], references: [users.id] }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
});

export const insertIssueSchema = createInsertSchema(issues).pick({
  title: true,
  description: true,
  category: true,
  latitude: true,
  longitude: true,
  address: true,
  photos: true,
  isAnonymous: true,
}).extend({
  category: z.enum(["roads", "lighting", "water", "cleanliness", "safety", "obstructions"]),
});

export const updateIssueStatusSchema = z.object({
  status: z.enum(["reported", "in_progress", "resolved"]),
  note: z.string().optional(),
});

export const supportIssueSchema = z.object({
  issueId: z.string(),
});

export const flagIssueSchema = z.object({
  issueId: z.string(),
  reason: z.string().optional(),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertIssue = z.infer<typeof insertIssueSchema>;
export type Issue = typeof issues.$inferSelect;
export type IssueWithReporter = Issue & { reporter: User | null };
export type InsertIssueStatusHistory = typeof issueStatusHistory.$inferInsert;
export type IssueStatusHistory = typeof issueStatusHistory.$inferSelect;
export type InsertIssueSupport = typeof issueSupports.$inferInsert;
export type IssueSupport = typeof issueSupports.$inferSelect;
export type InsertIssueFlag = typeof issueFlags.$inferInsert;
export type IssueFlag = typeof issueFlags.$inferSelect;

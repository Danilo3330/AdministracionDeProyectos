import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default("student"), // student, teacher, or admin
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const resourceTypeEnum = pgEnum('resource_type', ['pdf', 'video', 'presentation', 'article']);
export const categoryEnum = pgEnum('category', ['mathematics', 'history', 'programming', 'sciences', 'literature']);

export const resources = pgTable("resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  type: resourceTypeEnum("type").notNull(),
  category: categoryEnum("category").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size"),
  filePath: text("file_path").notNull(),
  authorId: varchar("author_id").notNull().references(() => users.id),
  isPublic: text("is_public").notNull().default("true"),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const resourceAccess = pgTable("resource_access", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  resourceId: varchar("resource_id").notNull().references(() => resources.id),
  accessType: varchar("access_type").notNull(), // view, download
  accessedAt: timestamp("accessed_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  resources: many(resources),
  resourceAccess: many(resourceAccess),
}));

export const resourcesRelations = relations(resources, ({ one, many }) => ({
  author: one(users, {
    fields: [resources.authorId],
    references: [users.id],
  }),
  resourceAccess: many(resourceAccess),
}));

export const resourceAccessRelations = relations(resourceAccess, ({ one }) => ({
  user: one(users, {
    fields: [resourceAccess.userId],
    references: [users.id],
  }),
  resource: one(resources, {
    fields: [resourceAccess.resourceId],
    references: [resources.id],
  }),
}));

// Insert schemas
export const insertResourceSchema = createInsertSchema(resources).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
  downloadCount: true,
});

export const insertResourceAccessSchema = createInsertSchema(resourceAccess).omit({
  id: true,
  accessedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Role types for better type safety
export type UserRole = 'student' | 'teacher' | 'admin';
export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;
export type ResourceAccess = typeof resourceAccess.$inferSelect;
export type InsertResourceAccess = z.infer<typeof insertResourceAccessSchema>;

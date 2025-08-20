import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertResourceSchema, insertResourceAccessSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'video/mp4',
      'video/avi',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Set user as admin (only for initial setup)
  app.patch('/api/auth/user/make-admin', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if there are any existing admins
      const existingAdmins = await storage.getAdminUsers();
      
      if (existingAdmins.length === 0) {
        // No admins exist, make this user the first admin
        const user = await storage.upsertUser({
          id: userId,
          email: req.user.claims.email,
          firstName: req.user.claims.first_name,
          lastName: req.user.claims.last_name,
          profileImageUrl: req.user.claims.profile_image_url,
          role: 'admin',
        });
        res.json(user);
      } else {
        res.status(403).json({ message: "Admin already exists" });
      }
    } catch (error) {
      console.error("Error setting admin:", error);
      res.status(500).json({ message: "Failed to set admin" });
    }
  });

  // Update user role (only admins can do this)
  app.patch('/api/auth/user/:targetUserId/role', isAuthenticated, async (req: any, res) => {
    try {
      const adminUserId = req.user.claims.sub;
      const { targetUserId } = req.params;
      const { role } = req.body;
      
      // Check if the requester is an admin
      const adminUser = await storage.getUser(adminUserId);
      if (adminUser?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can change user roles" });
      }
      
      if (!role || !['student', 'teacher'].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      // Get target user and update their role
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const updatedUser = await storage.upsertUser({
        ...targetUser,
        role,
      });

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // Get all users (only for admins)
  app.get('/api/users', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Only admins can view users" });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Resource routes
  app.get('/api/resources', isAuthenticated, async (req: any, res) => {
    try {
      const { category, type, search, page = 1, limit = 12 } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      
      const { resources, total } = await storage.getResources({
        category,
        type,
        search,
        limit: parseInt(limit),
        offset,
      });

      res.json({
        resources,
        total,
        page: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
      });
    } catch (error) {
      console.error("Error fetching resources:", error);
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  app.get('/api/resources/my', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { page = 1, limit = 12 } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      
      const { resources, total } = await storage.getResources({
        authorId: userId,
        limit: parseInt(limit),
        offset,
      });

      res.json({
        resources,
        total,
        page: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
      });
    } catch (error) {
      console.error("Error fetching user resources:", error);
      res.status(500).json({ message: "Failed to fetch user resources" });
    }
  });

  app.post('/api/resources', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (user?.role !== 'teacher') {
        return res.status(403).json({ message: "Only teachers can upload resources" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "File is required" });
      }

      const resourceData = insertResourceSchema.parse({
        ...req.body,
        authorId: userId,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        filePath: req.file.path,
      });

      const resource = await storage.createResource(resourceData);
      res.json(resource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid resource data", errors: error.errors });
      }
      console.error("Error creating resource:", error);
      res.status(500).json({ message: "Failed to create resource" });
    }
  });

  app.get('/api/resources/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const resource = await storage.getResourceById(id);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }

      // Log access
      await storage.logResourceAccess({
        userId,
        resourceId: id,
        accessType: 'view',
      });

      // Increment view count
      await storage.incrementResourceView(id);

      res.json(resource);
    } catch (error) {
      console.error("Error fetching resource:", error);
      res.status(500).json({ message: "Failed to fetch resource" });
    }
  });

  app.get('/api/resources/:id/download', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const resource = await storage.getResourceById(id);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }

      // Log download
      await storage.logResourceAccess({
        userId,
        resourceId: id,
        accessType: 'download',
      });

      // Increment download count
      await storage.incrementResourceDownload(id);

      // Send file
      res.download(resource.filePath, resource.fileName);
    } catch (error) {
      console.error("Error downloading resource:", error);
      res.status(500).json({ message: "Failed to download resource" });
    }
  });

  app.put('/api/resources/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const resource = await storage.getResourceById(id);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }

      if (resource.authorId !== userId) {
        return res.status(403).json({ message: "You can only edit your own resources" });
      }

      const updates = insertResourceSchema.partial().parse(req.body);
      const updatedResource = await storage.updateResource(id, updates);
      
      res.json(updatedResource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid resource data", errors: error.errors });
      }
      console.error("Error updating resource:", error);
      res.status(500).json({ message: "Failed to update resource" });
    }
  });

  app.delete('/api/resources/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const resource = await storage.getResourceById(id);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }

      if (resource.authorId !== userId) {
        return res.status(403).json({ message: "You can only delete your own resources" });
      }

      // Delete file from filesystem
      if (fs.existsSync(resource.filePath)) {
        fs.unlinkSync(resource.filePath);
      }

      await storage.deleteResource(id);
      res.json({ message: "Resource deleted successfully" });
    } catch (error) {
      console.error("Error deleting resource:", error);
      res.status(500).json({ message: "Failed to delete resource" });
    }
  });

  // User history and stats
  app.get('/api/user/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { limit = 10 } = req.query;
      
      const history = await storage.getUserResourceHistory(userId, parseInt(limit));
      res.json(history);
    } catch (error) {
      console.error("Error fetching user history:", error);
      res.status(500).json({ message: "Failed to fetch user history" });
    }
  });

  app.get('/api/user/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

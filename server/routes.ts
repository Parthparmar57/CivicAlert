import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertIssueSchema, 
  updateIssueStatusSchema, 
  supportIssueSchema, 
  flagIssueSchema,
  insertUserSchema 
} from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for photo uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 3
  },
  fileFilter: (req: any, file: Express.Multer.File, cb: any) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG and WebP are allowed.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // Get current user (mock authentication for demo)
  app.get('/api/user', async (req, res) => {
    // In a real app, this would come from session/JWT
    const mockUser = {
      id: 'user_1',
      username: 'demo_user',
      email: 'demo@civictrack.com',
      isAdmin: false,
      createdAt: new Date()
    };
    
    res.json(mockUser);
  });

  // Get issues near location
  app.get('/api/issues', async (req, res) => {
    try {
      const { lat, lng, radius = 3, status, category, limit = 50, offset = 0 } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ message: 'Latitude and longitude are required' });
      }

      const latitude = parseFloat(lat as string);
      const longitude = parseFloat(lng as string);
      const radiusKm = parseFloat(radius as string);

      const filters: any = {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };

      if (status) {
        filters.status = Array.isArray(status) ? status : [status];
      }
      
      if (category) {
        filters.category = Array.isArray(category) ? category : [category];
      }

      const issues = await storage.getIssuesNearLocation(latitude, longitude, radiusKm, filters);
      res.json(issues);
    } catch (error) {
      console.error('Error fetching issues:', error);
      res.status(500).json({ message: 'Failed to fetch issues' });
    }
  });

  // Get single issue
  app.get('/api/issues/:id', async (req, res) => {
    try {
      const issue = await storage.getIssue(req.params.id);
      if (!issue) {
        return res.status(404).json({ message: 'Issue not found' });
      }
      res.json(issue);
    } catch (error) {
      console.error('Error fetching issue:', error);
      res.status(500).json({ message: 'Failed to fetch issue' });
    }
  });

  // Create new issue
  app.post('/api/issues', upload.array('photos', 3), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      const photoUrls = files ? files.map(file => `/uploads/${file.filename}`) : [];

      const issueData = {
        ...req.body,
        photos: photoUrls,
        latitude: parseFloat(req.body.latitude),
        longitude: parseFloat(req.body.longitude)
      };

      const validatedData = insertIssueSchema.parse(issueData);
      
      // In a real app, get userId from session/JWT
      const userId = req.body.isAnonymous ? undefined : 'user_1';
      
      const issue = await storage.createIssue(validatedData, userId);
      res.status(201).json(issue);
    } catch (error) {
      console.error('Error creating issue:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Validation error', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to create issue' });
    }
  });

  // Update issue status (admin only)
  app.patch('/api/issues/:id/status', async (req, res) => {
    try {
      // In a real app, check if user is admin
      const validatedData = updateIssueStatusSchema.parse(req.body);
      
      await storage.updateIssueStatus(req.params.id, validatedData.status, validatedData.note);
      res.json({ message: 'Issue status updated successfully' });
    } catch (error) {
      console.error('Error updating issue status:', error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: 'Validation error', errors: error.errors });
      }
      res.status(500).json({ message: 'Failed to update issue status' });
    }
  });

  // Support an issue
  app.post('/api/issues/:id/support', async (req, res) => {
    try {
      const issueId = req.params.id;
      const userId = 'user_1'; // In a real app, get from session/JWT
      
      await storage.supportIssue(issueId, userId);
      res.json({ message: 'Issue supported successfully' });
    } catch (error) {
      console.error('Error supporting issue:', error);
      res.status(500).json({ message: 'Failed to support issue' });
    }
  });

  // Unsupport an issue
  app.delete('/api/issues/:id/support', async (req, res) => {
    try {
      const issueId = req.params.id;
      const userId = 'user_1'; // In a real app, get from session/JWT
      
      await storage.unsupportIssue(issueId, userId);
      res.json({ message: 'Support removed successfully' });
    } catch (error) {
      console.error('Error removing support:', error);
      res.status(500).json({ message: 'Failed to remove support' });
    }
  });

  // Get user's supported issues
  app.get('/api/user/supported-issues', async (req, res) => {
    try {
      const userId = 'user_1'; // In a real app, get from session/JWT
      const supportedIssues = await storage.getUserSupportedIssues(userId);
      res.json(supportedIssues);
    } catch (error) {
      console.error('Error fetching supported issues:', error);
      res.status(500).json({ message: 'Failed to fetch supported issues' });
    }
  });

  // Flag an issue
  app.post('/api/issues/:id/flag', async (req, res) => {
    try {
      const issueId = req.params.id;
      const userId = 'user_1'; // In a real app, get from session/JWT
      const { reason } = req.body;
      
      await storage.flagIssue(issueId, userId, reason);
      res.json({ message: 'Issue flagged successfully' });
    } catch (error) {
      console.error('Error flagging issue:', error);
      res.status(500).json({ message: 'Failed to flag issue' });
    }
  });

  // Get user's reported issues
  app.get('/api/user/issues', async (req, res) => {
    try {
      const userId = 'user_1'; // In a real app, get from session/JWT
      const issues = await storage.getIssuesByUser(userId);
      res.json(issues);
    } catch (error) {
      console.error('Error fetching user issues:', error);
      res.status(500).json({ message: 'Failed to fetch user issues' });
    }
  });

  // Admin routes
  app.get('/api/admin/issues/flagged', async (req, res) => {
    try {
      // In a real app, check if user is admin
      const flaggedIssues = await storage.getFlaggedIssues();
      res.json(flaggedIssues);
    } catch (error) {
      console.error('Error fetching flagged issues:', error);
      res.status(500).json({ message: 'Failed to fetch flagged issues' });
    }
  });

  app.get('/api/admin/stats', async (req, res) => {
    try {
      // In a real app, check if user is admin
      const stats = await storage.getIssueStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ message: 'Failed to fetch stats' });
    }
  });

  app.patch('/api/admin/issues/:id/hide', async (req, res) => {
    try {
      // In a real app, check if user is admin
      await storage.hideIssue(req.params.id);
      res.json({ message: 'Issue hidden successfully' });
    } catch (error) {
      console.error('Error hiding issue:', error);
      res.status(500).json({ message: 'Failed to hide issue' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

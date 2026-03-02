import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { claudeApi } from '../utils/claudeApi';
import { z } from 'zod';

const prisma = new PrismaClient();

const budgetItemSchema = z.object({
  category: z.string(),
  supportPurpose: z.string().optional(),
  totalFunded: z.number(),
  used: z.number(),
  remaining: z.number(),
  whatItCanBeUsedFor: z.string().optional(),
  recommendedSupports: z.string().optional(),
  sourceDocId: z.string().optional()
});

const taskSchema = z.object({
  task: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  source: z.string(),
  reason: z.string().optional(),
  status: z.enum(['pending', 'done']).default('pending'),
  addedDate: z.string().optional(),
  sourceDocId: z.string().optional()
});

export const profileController = {
  // Budget methods
  async getBudget(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        },
        include: {
          budget: true
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      return res.json({ success: true, data: profile.budget });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch budget' });
    }
  },

  async updateBudget(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;
      const budgetItems = z.array(budgetItemSchema).parse(req.body);

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      // Delete existing budget items
      await prisma.budgetItem.deleteMany({
        where: { profileId: profile.id }
      });

      // Create new budget items
      const created = await prisma.budgetItem.createMany({
        data: budgetItems.map(item => ({
          ...item,
          profileId: profile.id
        }))
      });

      const updated = await prisma.budgetItem.findMany({
        where: { profileId: profile.id }
      });

      return res.json({ success: true, data: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to update budget' });
    }
  },

  // This is the missing method that was causing the error
  async updateBudgetItem(req: AuthRequest, res: Response) {
    try {
      const { clientId, itemId } = req.params;
      const updates = budgetItemSchema.partial().parse(req.body);

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      const item = await prisma.budgetItem.updateMany({
        where: {
          id: itemId,
          profileId: profile.id
        },
        data: updates
      });

      if (item.count === 0) {
        return res.status(404).json({ success: false, error: 'Budget item not found' });
      }

      const updated = await prisma.budgetItem.findUnique({
        where: { id: itemId }
      });

      return res.json({ success: true, data: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to update budget item' });
    }
  },

  // Task methods
  async getTasks(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        },
        include: {
          tasks: true
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      return res.json({ success: true, data: profile.tasks });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch tasks' });
    }
  },

  async updateTasks(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;
      const tasks = z.array(taskSchema).parse(req.body);

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      // Delete existing tasks
      await prisma.task.deleteMany({
        where: { profileId: profile.id }
      });

      // Create new tasks
      const created = await prisma.task.createMany({
        data: tasks.map(task => ({
          ...task,
          profileId: profile.id
        }))
      });

      const updated = await prisma.task.findMany({
        where: { profileId: profile.id }
      });

      return res.json({ success: true, data: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to update tasks' });
    }
  },

  async updateTaskStatus(req: AuthRequest, res: Response) {
    try {
      const { clientId, taskId } = req.params;
      const { status } = req.body;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      const task = await prisma.task.updateMany({
        where: {
          id: taskId,
          profileId: profile.id
        },
        data: { status }
      });

      if (task.count === 0) {
        return res.status(404).json({ success: false, error: 'Task not found' });
      }

      const updated = await prisma.task.findUnique({
        where: { id: taskId }
      });

      return res.json({ success: true, data: updated });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to update task' });
    }
  },

  async scanNotesForTasks(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const sessions = await prisma.session.findMany({
        where: {
          clientId,
          userId: req.user!.id
        },
        orderBy: { date: 'desc' },
        take: 10
      });

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        },
        include: {
          tasks: true
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      const existingTasks = profile.tasks.map(t => t.task);
      
      // Use Claude API to scan notes
      let suggested: any[] = [];
      try {
        suggested = await claudeApi.scanNotesForTasks(sessions, existingTasks);
      } catch (error) {
        // If Claude fails, return empty array
        suggested = [];
      }

      return res.json({ success: true, data: suggested });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to scan notes' });
    }
  }
};
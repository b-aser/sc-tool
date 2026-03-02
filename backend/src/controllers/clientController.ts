import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { z } from 'zod';

const prisma = new PrismaClient();

const clientSchema = z.object({
  name: z.string().min(1),
  ndisNumber: z.string().optional(),
  dob: z.string().optional(),
  planGoals: z.string().optional()
});

export const clientController = {
  async getAll(req: AuthRequest, res: Response) {
    try {
      const clients = await prisma.client.findMany({
        where: { userId: req.user!.id },
        include: {
          sessions: true,
          alerts: {
            where: { dismissed: false }
          }
        },
        orderBy: { name: 'asc' }
      });

      const clientsWithStats = clients.map(client => ({
        ...client,
        sessionCount: client.sessions.length,
        totalDuration: client.sessions.reduce((sum, s) => sum + (s.duration || 0), 0),
        alertCount: client.alerts.length
      }));

      return res.json({ success: true, data: clientsWithStats });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch clients' });
    }
  },

  async getOne(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      
      const client = await prisma.client.findFirst({
        where: { 
          id,
          userId: req.user!.id
        },
        include: {
          sessions: {
            orderBy: { date: 'desc' }
          },
          profile: {
            include: {
              budget: true,
              tasks: true,
              documents: true
            }
          },
          alerts: {
            where: { dismissed: false },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      return res.json({ success: true, data: client });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch client' });
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      const validated = clientSchema.parse(req.body);
      
      const client = await prisma.client.create({
        data: {
          ...validated,
          userId: req.user!.id
        }
      });

      // Create empty profile for the client
      await prisma.profile.create({
        data: {
          clientId: client.id,
          userId: req.user!.id
        }
      });

      return res.status(201).json({ success: true, data: client });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to create client' });
    }
  },

  async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const validated = clientSchema.partial().parse(req.body);

      const client = await prisma.client.updateMany({
        where: { 
          id,
          userId: req.user!.id
        },
        data: validated
      });

      if (client.count === 0) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      const updated = await prisma.client.findUnique({ where: { id } });
      return res.json({ success: true, data: updated });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to update client' });
    }
  },

  async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const result = await prisma.client.deleteMany({
        where: { 
          id,
          userId: req.user!.id
        }
      });

      if (result.count === 0) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      return res.json({ success: true, message: 'Client deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to delete client' });
    }
  }
};
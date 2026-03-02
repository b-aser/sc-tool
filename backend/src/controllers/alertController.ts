import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { z } from 'zod';

const prisma = new PrismaClient();

const alertSchema = z.object({
  text: z.string().min(1)
});

export const alertController = {
  async getByClient(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const alerts = await prisma.alert.findMany({
        where: {
          clientId,
          userId: req.user!.id,
          dismissed: false
        },
        orderBy: { createdAt: 'desc' }
      });

      return res.json({ success: true, data: alerts });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch alerts' });
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;
      const validated = alertSchema.parse(req.body);

      const client = await prisma.client.findFirst({
        where: {
          id: clientId,
          userId: req.user!.id
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      const alert = await prisma.alert.create({
        data: {
          clientId,
          userId: req.user!.id,
          text: validated.text
        }
      });

      return res.status(201).json({ success: true, data: alert });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to create alert' });
    }
  },

  async dismiss(req: AuthRequest, res: Response) {
    try {
      const { clientId, alertId } = req.params;

      const result = await prisma.alert.updateMany({
        where: {
          id: alertId,
          clientId,
          userId: req.user!.id
        },
        data: { dismissed: true }
      });

      if (result.count === 0) {
        return res.status(404).json({ success: false, error: 'Alert not found' });
      }

      return res.json({ success: true, message: 'Alert dismissed' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to dismiss alert' });
    }
  },

  async dismissAll(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      await prisma.alert.updateMany({
        where: {
          clientId,
          userId: req.user!.id,
          dismissed: false
        },
        data: { dismissed: true }
      });

      return res.json({ success: true, message: 'All alerts dismissed' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to dismiss alerts' });
    }
  }
};
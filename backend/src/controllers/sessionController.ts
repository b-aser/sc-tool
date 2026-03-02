import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { claudeApi } from '../utils/claudeApi';
import { z } from 'zod';

const prisma = new PrismaClient();

const generateNoteSchema = z.object({
  clientId: z.string(),
  date: z.string(),
  duration: z.number().min(0),
  description: z.string().min(1)
});

const sessionSchema = z.object({
  date: z.string(),
  duration: z.number().min(0),
  description: z.string().optional(),
  title: z.string().optional(),
  summary: z.string().optional(),
  goalsIdentified: z.string().optional(),
  actionsIdentified: z.string().optional(),
  dapText: z.string().optional(),
  narrative: z.string().optional(),
  imported: z.boolean().optional(),
  bulkImported: z.boolean().optional()
});

export const sessionController = {
  async getByClient(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const sessions = await prisma.session.findMany({
        where: {
          clientId,
          userId: req.user!.id
        },
        include: {
          repeats: true
        },
        orderBy: { date: 'desc' }
      });

      return res.json({ success: true, data: sessions });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch sessions' });
    }
  },

  async generateNote(req: AuthRequest, res: Response) {
    try {
      const validated = generateNoteSchema.parse(req.body);

      // Get client and history
      const client = await prisma.client.findFirst({
        where: {
          id: validated.clientId,
          userId: req.user!.id
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      const history = await prisma.session.findMany({
        where: {
          clientId: validated.clientId,
          userId: req.user!.id
        },
        orderBy: { date: 'desc' },
        take: 5
      });

      // Generate note with Claude
      const generated = await claudeApi.generateProgressNote(validated, client, history);

      // Check for repeats
      let repeats: any[] = [];
      if (history.length > 0) {
        repeats = await claudeApi.checkForRepeats(generated.narrative, history);
      }

      return res.json({
        success: true,
        data: {
          ...generated,
          repeats
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ success: false, error: error.errors });
      }
      return res.status(500).json({ success: false, error: 'Failed to generate note' });
    }
  },

  async saveNote(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;
      const noteData = req.body;

      // Validate client access
      const client = await prisma.client.findFirst({
        where: {
          id: clientId,
          userId: req.user!.id
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      // Create session
      const session = await prisma.session.create({
        data: {
          clientId,
          userId: req.user!.id,
          date: new Date(noteData.date),
          duration: noteData.duration,
          description: noteData.description,
          title: noteData.title,
          summary: noteData.summary,
          goalsIdentified: noteData.goalsIdentified,
          actionsIdentified: noteData.actionsIdentified,
          dapText: noteData.dapText,
          narrative: noteData.narrative,
          imported: noteData.imported || false,
          bulkImported: noteData.bulkImported || false,
          repeats: noteData.repeats ? {
            create: noteData.repeats.map((r: any) => ({
              text: r.text,
              previousDate: new Date(r.previousDate)
            }))
          } : undefined
        }
      });

      return res.status(201).json({ success: true, data: session });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to save note' });
    }
  },

  async bulkParse(req: AuthRequest, res: Response) {
    try {
      const { clientId, text } = req.body;

      const client = await prisma.client.findFirst({
        where: {
          id: clientId,
          userId: req.user!.id
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      const parsed = await claudeApi.bulkParseNotes(text, client.name);
      
      return res.json({ success: true, data: parsed });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to parse notes' });
    }
  },

  async bulkSave(req: AuthRequest, res: Response) {
    try {
      const { clientId, notes } = req.body;

      const client = await prisma.client.findFirst({
        where: {
          id: clientId,
          userId: req.user!.id
        }
      });

      if (!client) {
        return res.status(404).json({ success: false, error: 'Client not found' });
      }

      const created = await prisma.session.createMany({
        data: notes.map((note: any) => ({
          clientId,
          userId: req.user!.id,
          date: new Date(note.date || '1900-01-01'),
          duration: note.duration || 0,
          description: note.description || '',
          title: note.title || 'Imported note',
          summary: note.summary || '',
          narrative: note.narrative || note.description || '',
          bulkImported: true,
          imported: true
        }))
      });

      return res.json({ success: true, data: { count: created.count } });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to save bulk notes' });
    }
  },

  async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const result = await prisma.session.deleteMany({
        where: {
          id,
          userId: req.user!.id
        }
      });

      if (result.count === 0) {
        return res.status(404).json({ success: false, error: 'Session not found' });
      }

      return res.json({ success: true, message: 'Session deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to delete session' });
    }
  }
};
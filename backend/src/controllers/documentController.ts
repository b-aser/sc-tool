import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { claudeApi } from '../utils/claudeApi';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

const prisma = new PrismaClient();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueId}${ext}`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and images are allowed.'));
    }
  }
});

const toBase64 = (file: Express.Multer.File): Promise<string> => {
  return new Promise((resolve, reject) => {
    fs.readFile(file.path, (err, data) => {
      if (err) reject(err);
      else resolve(data.toString('base64'));
    });
  });
};

export const documentController = {
  async getDocuments(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        },
        include: {
          documents: true
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      return res.json({ success: true, data: profile.documents });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to fetch documents' });
    }
  },

  async uploadDocument(req: AuthRequest, res: Response) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No file uploaded' });
      }

      const { clientId } = req.params;
      const { type, extract } = req.body;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      // Process with Claude if extraction requested
      let documentData: any = {
        name: req.file.originalname,
        type: type || 'Other',
        date: new Date().toISOString().split('T')[0],
        fileUrl: req.file.path
      };

      if (extract === 'true') {
        const base64 = await toBase64(req.file);
        const mimeType = req.file.mimetype;
        const prompt = `You are an NDIS Support Coordinator's assistant. Extract structured info from this ${type} document.
Return ONLY valid JSON: {
  "summary":"2-3 sentences",
  "keyInfo":["point"],
  "budgetItems":[{"category":"name","supportPurpose":"brief","totalFunded":0,"used":0,"remaining":0,"whatItCanBeUsedFor":"brief","recommendedSupports":"brief"}],
  "recommendedTasks":[{"task":"action","priority":"high","source":"${type}","reason":"brief"}]
}`;

        const raw = await claudeApi.processFile(base64, mimeType, prompt);
        const extracted = JSON.parse(raw.replace(/```json|```/g, '').trim());

        documentData = {
          ...documentData,
          summary: extracted.summary || '',
          keyInfo: JSON.stringify(extracted.keyInfo || []),
          budgetItems: JSON.stringify(extracted.budgetItems || []),
          recommendedTasks: JSON.stringify(extracted.recommendedTasks || [])
        };
      }

      // Create document
      const document = await prisma.document.create({
        data: {
          ...documentData,
          profileId: profile.id
        }
      });

      // If budget items were extracted, merge them
      if (documentData.budgetItems && documentData.budgetItems !== '[]') {
        const budgetItems = JSON.parse(documentData.budgetItems);
        for (const item of budgetItems) {
          const existing = await prisma.budgetItem.findFirst({
            where: {
              profileId: profile.id,
              category: { equals: item.category, mode: 'insensitive' }
            }
          });

          if (existing) {
            await prisma.budgetItem.update({
              where: { id: existing.id },
              data: {
                totalFunded: item.totalFunded || existing.totalFunded,
                used: item.used || existing.used,
                remaining: (item.totalFunded || existing.totalFunded) - (item.used || existing.used),
                whatItCanBeUsedFor: item.whatItCanBeUsedFor || existing.whatItCanBeUsedFor,
                recommendedSupports: item.recommendedSupports || existing.recommendedSupports,
                sourceDocId: document.id
              }
            });
          } else {
            await prisma.budgetItem.create({
              data: {
                profileId: profile.id,
                category: item.category,
                supportPurpose: item.supportPurpose,
                totalFunded: item.totalFunded || 0,
                used: item.used || 0,
                remaining: (item.totalFunded || 0) - (item.used || 0),
                whatItCanBeUsedFor: item.whatItCanBeUsedFor,
                recommendedSupports: item.recommendedSupports,
                sourceDocId: document.id
              }
            });
          }
        }
      }

      // If tasks were extracted, add them
      if (documentData.recommendedTasks && documentData.recommendedTasks !== '[]') {
        const tasks = JSON.parse(documentData.recommendedTasks);
        for (const task of tasks) {
          await prisma.task.create({
            data: {
              profileId: profile.id,
              task: task.task,
              priority: task.priority || 'medium',
              source: task.source || type,
              reason: task.reason,
              status: 'pending',
              addedDate: new Date().toISOString().split('T')[0],
              sourceDocId: document.id
            }
          });
        }
      }

      return res.status(201).json({ success: true, data: document });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to upload document' });
    }
  },

  async processText(req: AuthRequest, res: Response) {
    try {
      const { clientId } = req.params;
      const { text, type, fileName } = req.body;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      const extracted = await claudeApi.processDocument(text, type);
      const docId = Date.now().toString();

      // Create document
      const document = await prisma.document.create({
        data: {
          profileId: profile.id,
          name: fileName || `${type} — pasted`,
          type,
          date: new Date().toISOString().split('T')[0],
          summary: extracted.summary || '',
          keyInfo: JSON.stringify(extracted.keyInfo || []),
          budgetItems: JSON.stringify(extracted.budgetItems || []),
          recommendedTasks: JSON.stringify(extracted.recommendedTasks || [])
        }
      });

      // Merge budget items
      if (extracted.budgetItems?.length) {
        for (const item of extracted.budgetItems) {
          const existing = await prisma.budgetItem.findFirst({
            where: {
              profileId: profile.id,
              category: { equals: item.category, mode: 'insensitive' }
            }
          });

          if (existing) {
            await prisma.budgetItem.update({
              where: { id: existing.id },
              data: {
                totalFunded: item.totalFunded || existing.totalFunded,
                used: item.used || existing.used,
                remaining: (item.totalFunded || existing.totalFunded) - (item.used || existing.used),
                whatItCanBeUsedFor: item.whatItCanBeUsedFor || existing.whatItCanBeUsedFor,
                recommendedSupports: item.recommendedSupports || existing.recommendedSupports,
                sourceDocId: document.id
              }
            });
          } else {
            await prisma.budgetItem.create({
              data: {
                profileId: profile.id,
                category: item.category,
                supportPurpose: item.supportPurpose,
                totalFunded: item.totalFunded || 0,
                used: item.used || 0,
                remaining: (item.totalFunded || 0) - (item.used || 0),
                whatItCanBeUsedFor: item.whatItCanBeUsedFor,
                recommendedSupports: item.recommendedSupports,
                sourceDocId: document.id
              }
            });
          }
        }
      }

      // Add tasks
      if (extracted.recommendedTasks?.length) {
        for (const task of extracted.recommendedTasks) {
          await prisma.task.create({
            data: {
              profileId: profile.id,
              task: task.task,
              priority: task.priority || 'medium',
              source: task.source || type,
              reason: task.reason,
              status: 'pending',
              addedDate: new Date().toISOString().split('T')[0],
              sourceDocId: document.id
            }
          });
        }
      }

      return res.json({ 
        success: true, 
        data: {
          document,
          budgetItems: extracted.budgetItems || [],
          recommendedTasks: extracted.recommendedTasks || []
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to process document' });
    }
  },

  async deleteDocument(req: AuthRequest, res: Response) {
    try {
      const { clientId, documentId } = req.params;

      const profile = await prisma.profile.findFirst({
        where: {
          clientId,
          userId: req.user!.id
        }
      });

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Profile not found' });
      }

      const document = await prisma.document.findFirst({
        where: {
          id: documentId,
          profileId: profile.id
        }
      });

      if (!document) {
        return res.status(404).json({ success: false, error: 'Document not found' });
      }

      // Delete associated budget items
      await prisma.budgetItem.deleteMany({
        where: { sourceDocId: documentId }
      });

      // Delete associated tasks
      await prisma.task.deleteMany({
        where: { sourceDocId: documentId }
      });

      // Delete document
      await prisma.document.delete({
        where: { id: documentId }
      });

      // Delete file if exists
      if (document.fileUrl && fs.existsSync(document.fileUrl)) {
        fs.unlinkSync(document.fileUrl);
      }

      return res.json({ success: true, message: 'Document deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, error: 'Failed to delete document' });
    }
  }
};
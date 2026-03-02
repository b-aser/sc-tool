import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { clientController } from '../controllers/clientController';
import { sessionController } from '../controllers/sessionController';
import { profileController } from '../controllers/profileController';
import { documentController, upload } from '../controllers/documentController';
import { alertController } from '../controllers/alertController';
import { claudeController } from '../controllers/claudeController';
import { authController } from '../controllers/authController';

const router = Router();

// Auth routes
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// Protected routes
router.use(authenticate);

// Client routes
router.get('/clients', clientController.getAll);
router.get('/clients/:id', clientController.getOne);
router.post('/clients', clientController.create);
router.put('/clients/:id', clientController.update);
router.delete('/clients/:id', clientController.delete);

// Session routes
router.get('/clients/:clientId/sessions', sessionController.getByClient);
router.post('/sessions/generate', sessionController.generateNote);
router.post('/clients/:clientId/sessions', sessionController.saveNote);
router.post('/sessions/bulk-parse', sessionController.bulkParse);
router.post('/sessions/bulk-save', sessionController.bulkSave);
router.delete('/sessions/:id', sessionController.delete);

// Profile routes - Budget
router.get('/clients/:clientId/budget', profileController.getBudget);
router.put('/clients/:clientId/budget', profileController.updateBudget);
router.put('/clients/:clientId/budget/:itemId', profileController.updateBudgetItem);

// Profile routes - Tasks
router.get('/clients/:clientId/tasks', profileController.getTasks);
router.put('/clients/:clientId/tasks', profileController.updateTasks);
router.patch('/clients/:clientId/tasks/:taskId', profileController.updateTaskStatus);
router.post('/clients/:clientId/tasks/scan', profileController.scanNotesForTasks);

// Document routes
router.get('/clients/:clientId/documents', documentController.getDocuments);
router.post('/clients/:clientId/documents/upload', upload.single('file'), documentController.uploadDocument);
router.post('/clients/:clientId/documents/process', documentController.processText);
router.delete('/clients/:clientId/documents/:documentId', documentController.deleteDocument);

// Alert routes
router.get('/clients/:clientId/alerts', alertController.getByClient);
router.post('/clients/:clientId/alerts', alertController.create);
router.patch('/clients/:clientId/alerts/:alertId/dismiss', alertController.dismiss);
router.post('/clients/:clientId/alerts/dismiss-all', alertController.dismissAll);

// Claude AI routes
router.post('/claude/ask', claudeController.askQuestion);

export default router;
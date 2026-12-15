import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  createIssue,
  getIssueById,
  getIssues,
  updateIssueStatus,
} from '../controllers/issueController.js';
import { authenticateJWT } from '../middleware/auth.js';
import { authorizeRoles } from '../middleware/authorize.js';

const router = Router();

// Protect all issue APIs with JWT
router.use(authenticateJWT);

router.post('/', authorizeRoles(ROLES.EMPLOYEE), createIssue);
router.get('/', authorizeRoles(ROLES.EMPLOYEE, ROLES.ADMIN), getIssues);
router.get('/:id', authorizeRoles(ROLES.EMPLOYEE, ROLES.ADMIN), getIssueById);
router.patch('/:id/status', authorizeRoles(ROLES.ADMIN), updateIssueStatus);

export default router;

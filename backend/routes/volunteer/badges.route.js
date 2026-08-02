import { Router } from 'express';
import * as badgesController from '../../controllers/volunteer/badges.controller.js';

export const router = Router();

router.get('/', badgesController.getBadges);

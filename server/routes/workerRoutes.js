import express from 'express';
import { getWorkers, getWorkerById, updateAvailability } from '../controllers/workerController.js';
import multer from 'multer';
import {submitVerification,verificationStatus,requestProfileReview} from '../controllers/verificationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getWorkers);
const upload=multer({storage:multer.memoryStorage(),limits:{files:2,fileSize:2*1024*1024,fields:0,parts:3}});
router.get('/verification',protect,authorize('worker'),verificationStatus);
router.post('/verification/profile',protect,authorize('worker'),requestProfileReview);
router.post('/verification',protect,authorize('worker'),upload.fields([{name:'identity',maxCount:1},{name:'certificate',maxCount:1}]),submitVerification);
router.get('/:id', getWorkerById);
router.patch('/availability', protect, authorize('worker'), updateAvailability);

export default router;

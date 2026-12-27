import {Router} from 'express';
import { signIn, signOut, signUp } from '../controllers/auth.controller.js';

// a mini-app that just handles routes (must be only one app for the whole system but there can be several routers)
const authRouter = Router();

// Path: /api/v1/auth/sign-up (POST)
authRouter.post('/sign-up', signUp);
authRouter.post('/sign-in', signIn);
authRouter.post('/sign-out', signOut);

export default authRouter;
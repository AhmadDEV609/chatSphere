
import express from "express";

import { auth } from "../middlewares/auth.middleware.js";

import {
    getConversations,
    getConversationMessages,
} from "../controller/conversation.controller.js";

const router = express.Router();

router.get("/", auth, getConversations);


router.get("/:conversationId/messages", auth, getConversationMessages);

export default router;

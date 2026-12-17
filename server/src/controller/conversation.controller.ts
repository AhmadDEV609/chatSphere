
import type { Request, Response } from "express";
import mongoose from "mongoose";

import Message from "../models/message.model.js";
import Conversation from "../models/conversations.model.js";

import { decryptText } from "../helper/encryption.js";

import asyncHandler from "../helper/asynHandler.js";


// Get all conversations of logged-in user
const getConversations = asyncHandler(
    async (req: Request, res: Response) => {

        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized user",
            });
        }

        const conversations = await Conversation.find({
            participants: userId,
        })
            .populate(
                "participants",
                "name email ProfileImage Bio isOnline lastDate"
            )
            .populate(
                "grpAdmin",
                "name email ProfileImage"
            )
            .sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            conversations,
        });
    }
);


// Get messages of a particular conversation
const getConversationMessages = asyncHandler(
    async (req: Request, res: Response) => {

        const userId = req.user?.userId;
        const conversationId = req.params.conversationId as string;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized user",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID",
            });
        }

        // Check whether this user belongs to conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found",
            });
        }

        // Fetch messages in chronological order
        const messages = await Message.find({
            conversationId: conversationId,
        })
            .sort({ createdAt: 1 })
            .lean();

        // Decrypt messages before sending to frontend
        const decryptedMessages = messages.map((message) => {

            let decryptedMessage = message.msg;

            if (
                message.msg &&
                !message.isDeleted
            ) {
                try {
                    decryptedMessage = decryptText(message.msg);
                } catch (error) {
                    console.error(
                        "Message decryption error:",
                        message._id,
                        error
                    );

                    decryptedMessage = "[Unable to decrypt message]";
                }
            }

            if (message.isDeleted) {
                decryptedMessage = "This message was deleted";
            }

            return {
                ...message,
                msg: decryptedMessage,
            };
        });

        return res.status(200).json({
            success: true,
            messages: decryptedMessages,
        });
    }
);


export {
    getConversations,
    getConversationMessages,
};

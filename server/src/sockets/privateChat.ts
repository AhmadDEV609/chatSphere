import type { Server, Socket } from "socket.io";
import mongoose from "mongoose";

import Conversation from "../models/conversations.model.js";
import Message from "../models/message.model.js";

import {
    encryptText,
    decryptText,
} from "../helper/encryption.js";

type SendMessagePayload = {
    receiverId: string;
    msg: string;
    messageType?: "text" | "image" | "video" | "audio" | "file";
    clientTempId?: string; // ✅ ADD
};

const privateChat = (io: Server, socket: Socket) => {

    socket.on(
        "sendMessage",
        async (data: SendMessagePayload) => {

            try {
                const senderId = socket.data.userId;

                if (!senderId) {
                    socket.emit("messageError", {
                        message: "User authentication failed",
                    });
                    return;
                }

                const { receiverId, msg, messageType, clientTempId } = data;

                if (!mongoose.isValidObjectId(receiverId)) {
                    socket.emit("messageError", {
                        message: "Invalid receiver ID",
                    });
                    return;
                }

                if (senderId.toString() === receiverId.toString()) {
                    socket.emit("messageError", {
                        message: "You cannot message yourself",
                    });
                    return;
                }

                if (typeof msg !== "string" || !msg.trim()) {
                    socket.emit("messageError", {
                        message: "Message cannot be empty",
                    });
                    return;
                }

                const allowedTypes = [
                    "text",
                    "image",
                    "video",
                    "audio",
                    "file",
                ];

                const type = messageType || "text";

                if (!allowedTypes.includes(type)) {
                    socket.emit("messageError", {
                        message: "Invalid message type",
                    });
                    return;
                }

                const encryptedMsg = encryptText(msg.trim());

                let conversation = await Conversation.findOne({
                    participants: {
                        $all: [senderId, receiverId],
                        $size: 2,
                    },
                    isGrp: false,
                });

                if (!conversation) {
                    conversation = await Conversation.create({
                        participants: [senderId, receiverId],
                        isGrp: false,
                    });
                }

                const savedMessage = await Message.create({
                    conversationId: conversation._id,
                    senderId,
                    msg: encryptedMsg,
                    messageType: type,
                });

                const outgoingMessage = {
                    ...savedMessage.toObject(),
                    msg: decryptText(savedMessage.msg),
                    // ✅ clientTempId echo
                    ...(clientTempId ? { clientTempId } : {}),
                };

                // Receiver ko bhejo
                io.to(receiverId.toString()).emit(
                    "receiveMessage",
                    outgoingMessage
                );

                // Sender ko ack (clientTempId ke saath)
                socket.emit(
                    "messageSent",
                    outgoingMessage
                );

            } catch (error) {
                console.error("Private Message Error:", error);

                socket.emit("messageError", {
                    message: "Message sending failed",
                });
            }
        }
    );
};

export default privateChat;
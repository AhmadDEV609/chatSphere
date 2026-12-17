import type { Server, Socket } from "socket.io";
import mongoose from "mongoose";
import Conversation from "../models/conversations.model.js";
import Message from "../models/message.model.js";
import { encryptText, decryptText } from "../helper/encryption.js";

type JoinGroupPayload = {
    conversationId: string;
};

type SendMessagePayload = {
    conversationId: string;
    msg: string;
    messageType?: "text" | "image" | "video" | "audio" | "file";
    clientTempId?: string; // ✅ ADD
};

const ALLOWED_MESSAGE_TYPES = new Set([
    "text",
    "image",
    "video",
    "audio",
    "file",
]);

const joinGroupRoom = (io: Server, socket: Socket) => {
    socket.on("joinGroup", async (data: JoinGroupPayload) => {
        try {
            const userId = socket.data.userId;
            const { conversationId } = data || {};

            if (!userId) {
                socket.emit("groupJoinError", {
                    message: "Unauthorized user",
                });
                return;
            }

            if (!mongoose.isValidObjectId(conversationId)) {
                socket.emit("groupJoinError", {
                    message: "Invalid conversation ID",
                });
                return;
            }

            const group = await Conversation.findOne({
                _id: conversationId,
                isGrp: true,
                participants: userId,
            });

            if (!group) {
                socket.emit("groupJoinError", {
                    message: "Group not found or you are not a member",
                });
                return;
            }

            socket.join(conversationId);

            socket.emit("groupJoined", {
                message: "You joined the group successfully",
                conversationId,
            });
        } catch (error) {
            console.error("Join group socket error:", error);

            socket.emit("groupJoinError", {
                message: "Unable to join group",
            });
        }
    });
};

const grpMessage = (io: Server, socket: Socket) => {
    socket.on("grpMessage", async (data: SendMessagePayload) => {
        try {
            const senderId = socket.data.userId;
            const { conversationId, msg, messageType, clientTempId } = data || {};

            if (!senderId) {
                socket.emit("messageError", {
                    message: "Unauthorized user",
                });
                return;
            }

            if (!mongoose.isValidObjectId(conversationId)) {
                socket.emit("messageError", {
                    message: "Invalid conversation ID",
                });
                return;
            }

            if (typeof msg !== "string" || !msg.trim()) {
                socket.emit("messageError", {
                    message: "Message cannot be empty",
                });
                return;
            }

            const type = messageType || "text";

            if (!ALLOWED_MESSAGE_TYPES.has(type)) {
                socket.emit("messageError", {
                    message: "Invalid message type",
                });
                return;
            }

            const conversation = await Conversation.findOne({
                _id: conversationId,
                isGrp: true,
                participants: senderId,
            });

            if (!conversation) {
                socket.emit("messageError", {
                    message: "Group not found or you are not a member",
                });
                return;
            }

            const encryptedMsg = encryptText(msg.trim());

            const savedMessage = await Message.create({
                conversationId: conversation._id,
                senderId,
                msg: encryptedMsg,
                messageType: type,
            });

            const outgoingMessage = {
                ...savedMessage.toObject(),
                msg: decryptText(savedMessage.msg),
                // ✅ clientTempId echo — sender ka optimistic message replace hoga
                ...(clientTempId ? { clientTempId } : {}),
            };

            // ✅ Sirf ek baar emit — room mein sender bhi hai
            io.to(conversationId).emit("receiveGrpMessage", outgoingMessage);
        } catch (error) {
            console.error("Group message error:", error);

            socket.emit("messageError", {
                message: "Group message sending failed",
            });
        }
    });
};

export { joinGroupRoom, grpMessage };
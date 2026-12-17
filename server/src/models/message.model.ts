
import mongoose, { Schema, InferSchemaType, HydratedDocument } from "mongoose";

const messageSchema = new Schema(
    {
        conversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
        },

        senderId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        msg: {
            type: String,
            trim: true,
            default: "",
        },

        messageType: {
            type: String,
            enum: ["text", "image", "video", "audio", "file"],
            default: "text",
        },

        mediaUrl: {
            type: String,
        },

        replyTo: {
            type: Schema.Types.ObjectId,
            ref: "Message",
        },

        isEdited: {
            type: Boolean,
            default: false,
        },

        isDeleted: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

export type MessageType = InferSchemaType<typeof messageSchema>;

export type MessageDocument = HydratedDocument<MessageType>;

messageSchema.index({ conversationId: 1, createdAt: -1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;

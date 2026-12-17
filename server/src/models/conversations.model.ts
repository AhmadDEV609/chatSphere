import mongoose, { Schema, InferSchemaType, HydratedDocument, } from "mongoose";

const conversationSchema = new Schema(
    {
        participants: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
        ],

        grpName: {
            type: String,
            trim: true,
        },

        grpAdminName: {
            type: String,
            trim: true,
        },
        grpAdmin: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: function (this: { isGrp?: boolean }) {
                return Boolean(this.isGrp);
            },
        },

        isGrp: {
            type: Boolean,
            default: false,
        },

        grpImage_url: {
            type: String,
            default: '',
        },
        grpImage_url_publicId: {
            type: String,
            default: '',
        }
    },
    {
        timestamps: true,
    }
);

export type ConversationType = InferSchemaType<typeof conversationSchema>;

export type ConversationDocument = HydratedDocument<ConversationType>;

const Conversation = mongoose.model(
    "Conversation",
    conversationSchema
);

export default Conversation;

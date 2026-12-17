import mongoose, {
    Schema,
    InferSchemaType,
    HydratedDocument,
} from "mongoose";

const friendShipSchema = new Schema(
    {
        user1: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        user2: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);


friendShipSchema.index(
    { user1: 1, user2: 1 },
    { unique: true }
);

friendShipSchema.pre("validate", function () {
    if (this.user1.equals(this.user2)) {
        this.invalidate(
            "user2",
            "You cannot add yourself as a friend."
        );
    }
});

export type friendShipSchemaType = InferSchemaType<typeof friendShipSchema>;

export type friendShipSchemaDocument = HydratedDocument<friendShipSchemaType>;

const friendShip = mongoose.model("Friendship", friendShipSchema);

export default friendShip;

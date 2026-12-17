import mongoose, { Schema, InferSchemaType, HydratedDocument, } from "mongoose";


const userSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
    },
    refreshToken: {
        type: String,
        default: null
    },
    country: {
        type: String,
        required: true
    },
    isOnline: {
        type: Boolean,
        default: false
    },
    lastDate: {
        type: Date,
        default: null
    },
    Bio: {
        type: String,
        required: true
    },
    ProfileImage: {
        type: String,
        default: '',
        required: true
    },
    public_id: {
        type: String,
    }
}, { timestamps: true })

export type userType = InferSchemaType<typeof userSchema>
export type userDocument = HydratedDocument<userType>


const user = mongoose.model("User", userSchema)

export default user

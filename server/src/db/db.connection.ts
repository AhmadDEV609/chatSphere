import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
    try {
        const MONGODB_URL = process.env.MONGODB_URL;


        if (!MONGODB_URL) {
            throw new Error("MONGODB_URL is not defined in environment variables");
        }


        const connection = await mongoose.connect(MONGODB_URL, {
            maxPoolSize: 50,
            minPoolSize: 5,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });

        console.log(
            `MongoDB connected successfully: ${connection.connection.host}`
        );

    } catch (error) {
        console.error("MongoDB connection failed:", error);
        throw error;
    }
};


mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
});

mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error);
});

export default connectDB;

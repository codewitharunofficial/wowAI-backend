import mongoose from "mongoose";

const MessageModel = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    role: {
        type: String,
        default: "user",
        enum: ["user", "assistant"],
        required: true,
    },
    isUser: {
        type: Boolean,
        default: true,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    type: {
        type: String,
        default: 'text',
        enum: ["text", "image", "audio", "video"]
    },
    chatId: {
        type: mongoose.Schema.ObjectId,
        ref: "Chat",
        required: true
    }
}, { timestamps: true });

export default mongoose.model('Message', MessageModel);
import mongoose from "mongoose";

const ChatSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        unique: true,
        required: true
    }
}, { timestamps: true });

export default mongoose.model('Chat', ChatSchema);
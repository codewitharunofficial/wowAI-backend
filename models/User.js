import mongoose from "mongoose";


const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    profile: {
        data: Buffer,
        contentType: String
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    hasProfilePic: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

export default mongoose.model('User', UserSchema);
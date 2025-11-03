import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';
import { OutputFormat, user } from '@elevenlabs/elevenlabs-js/api/index.js';
import 'dotenv/config';
import { elevenLabs } from './lib/ElevenLabsClient.js';
import multer from 'multer';
import connectToDB from './lib/MongoDb.js';
import Otp from './models/Otp.js';
import { sendOtpMail } from './lib/Mailer.js';
import User from './models/User.js';
import Chat from './models/Chat.js';
import Message from './models/Message.js';

const server = express();
const port = 3000;

server.use(cors());
server.use(express.json());

connectToDB();
const upload = multer({ dest: 'uploads/' });


function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

const OTP_EXPIRY = 1 * 60 * 1000;


server.post("/api/send-otp", async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email required" });

    console.log(email);

    try {
        const otp = generateOtp();
        const expiresAt = new Date(Date.now() + OTP_EXPIRY);

        await Otp.deleteMany({ email }); // remove old OTPs
        await Otp.create({ email, otp, expiresAt });

        await sendOtpMail(email, otp);

        res.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Failed to send OTP" });
    }
});

server.post("/api/verify-otp", async (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp)
        return res.status(400).json({ message: "Email and OTP required" });

    try {
        const record = await Otp.findOne({ email, otp });

        if (!record)
            return res.status(400).json({ success: false, message: "Invalid OTP" });

        if (record.expiresAt < new Date()) {
            await Otp.deleteMany({ email });
            return res.status(400).json({ success: false, message: "OTP expired" });
        }

        await Otp.deleteMany({ email });

        const user = await User.findOne({ email: email });

        if (!user) {
            const newUser = new User({ email: email, name: email.split('@')[0] });
            await newUser.save();
            res.json({ success: true, message: "OTP verified successfully", user: newUser });
        } else {

            res.json({ success: true, message: "OTP verified successfully", user: user });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Verification failed" });
    }
});


server.post('/api/tts', async (req, res) => {
    const { text, language } = req.body;
    const voiceId = 'JBFqnCBsd6RMkjVDRZzb'; // Default voice

    if (!text) {
        return res.status(400).json({ error: 'Text is required', success: false });
    }

    try {
        // Get the audio stream
        const audioStream = await elevenLabs.textToSpeech.convert(voiceId, {
            text,
            model: 'eleven_multilingual_v1',
            OutputFormat: OutputFormat.MP3,
            stability: 0.75,
            similarityBoost: 0.75,
            languageCode: language,
        });

        // Set proper headers for MP3 streaming
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', 'inline; filename="tts.mp3"');

        // Pipe the stream directly to the response
        const pipe = promisify(pipeline);
        await pipe(audioStream, res);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message || 'An error occurred', success: false });
    }
});


server.post('/api/create-chat', async (req, res) => {
    try {
        const { userId } = req.params;

        const ifChatExists = await Chat.findById(userId);

        if (ifChatExists) {
            res.status(200).send({ success: true, message: "Chat found in DB", chat: ifChatExists });
        } else {
            const newChat = new Chat({ userId: userId });
            res.status(201).send({ success: true, message: "Chat found is created", chat: newChat });
        }
    } catch (error) {
        console.log(error);
        res.status(500).send({ success: false, message: "Something went wriong while creating chat", error: error })
    }
});

server.fetch('/api/fetch-chat', async (req, res) => {
    try {
        const { chatId } = req.params;
        if (!chatId) {
            return res.status(400).send({ success: false, message: "Chat ID is required" });
        }

        const chat = await Message.find({ chatId: chatId });

        if (chat.length > 0) {
            res.status(200).send({ success: true, message: "Chat Fecthed Successfuly", chat: chat });
        } else {
            res.status(500).send({ success: false, message: "Something ", error: error });
        }

    } catch (error) {
        console.log(error);
        res.status(500).send({ success: false, message: "Something went wriong while creating chat", error: error });
    }
});


server.get('/api/voices', async (req, res) => {
    try {
        const page = req.query.page || 1;
        const voices = await elevenLabs.voices.getShared({ pageSize: 20, pageNumber: page });

        if (voices && voices.voices.length > 0) {
            res.status(200).json({ voices: voices.voices, success: true });
        } else {
            res.status(404).json({ error: 'No voices found', success: false });
        }

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to retrieve voices', success: false });
    }
});

server.get('/api/models', async (req, res) => {
    try {
        const models = await elevenLabs.models.list();

        if (models) {
            res.status(200).json({ models: models, success: true });
        } else {
            res.status(404).json({ error: 'No voices found', success: false });
        }

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to retrieve Models', success: false });
    }
});


server.post('/api/stt', upload.single('audio'), async (req, res) => {
    try {
        const { audioFilePath } = req.file;
        if (!audioFilePath) {
            return res.status(400).json({ error: 'audioFilePath is required', success: false });
        }

        const transcription = await elevenLabs.speechToText.convert({ file: audioFilePath, languageCode: 'hi' });

        console.log(transcription.text);
        res.status(200).json({ transcription: transcription.text, success: true });
    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to transcribe audio', success: false });
    }
})

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});

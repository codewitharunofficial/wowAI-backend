import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';
import { OutputFormat } from '@elevenlabs/elevenlabs-js/api/index.js';
import 'dotenv/config';
import { elevenLabs } from './lib/ElevenLabsClient.js'

const server = express();
const port = 3000;

server.use(cors());
server.use(express.json());

server.post('/api/tts', async (req, res) => {
    const { text } = req.body;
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
            languageCode: 'en',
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


server.get('/api/voices', async (req, res) => {
    try {
        const voices = await elevenLabs.voices.getShared({ pageSize: 20, pageNumber: 1 });

        if (voices && voices.voices.length > 0) {
            res.status(200).json({ voices: voices.voices, success: true });
        } else {
            res.status(404).json({ error: 'No voices found', success: false });
        }

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: 'Failed to retrieve voices', success: false });
    }
})

server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// Environment variables
const GROUP_ID = (process.env.GROUP_ID || '').trim();
const MESSAGE = process.env.MESSAGE || '';
const SEND_ENABLED = process.env.SEND_ENABLED === 'true';

// Validate configuration
if (!GROUP_ID.endsWith('@g.us')) {
    console.error('Invalid GROUP_ID');
    process.exit(1);
}

if (!MESSAGE.trim()) {
    console.error('MESSAGE is missing');
    process.exit(1);
}

console.log('Starting WhatsApp automation...');
console.log('GROUP_ID configured:', true);
console.log('SEND_ENABLED:', SEND_ENABLED);

// WhatsApp client
const client = new Client({
    authStrategy: new LocalAuth(),

    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage'
        ]
    }
});

let finished = false;

// QR code
client.on('qr', (qr) => {
    console.log('QR CODE READY');
    console.log('Scan using WhatsApp Linked Devices');

    qrcode.generate(qr, { small: true });
});

// Authentication
client.on('authenticated', () => {
    console.log('WhatsApp authenticated!');
});

// Loading
client.on('loading_screen', (percent, message) => {
    console.log(`Loading WhatsApp: ${percent}% - ${message}`);
});

// Authentication failure
client.on('auth_failure', (error) => {
    console.error('Authentication failed:', error);
    process.exit(1);
});

// Disconnection
client.on('disconnected', (reason) => {
    console.error('WhatsApp disconnected:', reason);

    if (!finished) {
        process.exit(1);
    }
});

// Ready
client.once('ready', async () => {
    console.log('WhatsApp connected!');

    try {
        console.log('Checking WhatsApp group...');

        const group = await client.getChatById(GROUP_ID);

        if (!group || !group.isGroup) {
            throw new Error('Group not found or invalid');
        }

        console.log('Group found:', group.name);

        if (!SEND_ENABLED) {
            console.log('TEST MODE: Message not sent');
            return;
        }

        console.log('Sending message...');

        const result = await client.sendMessage(
            GROUP_ID,
            MESSAGE
        );

        console.log('Message submitted successfully!');
        console.log('Message ID:', result.id._serialized);

    } catch (error) {
        console.error('Error:', error.message);
        process.exitCode = 1;

    } finally {
        finished = true;
        await client.destroy();
    }
});

// Initialize
client.initialize().catch((error) => {
    console.error('Initialization failed:', error);
    process.exitCode = 1;
});

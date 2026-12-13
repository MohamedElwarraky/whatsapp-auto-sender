const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const GROUP_ID = process.env.GROUP_ID;
const MESSAGE = process.env.MESSAGE;

if (!GROUP_ID || !GROUP_ID.endsWith('@g.us')) {
    console.error('Invalid GROUP_ID');
    process.exit(1);
}

if (!MESSAGE) {
    console.error('MESSAGE is missing');
    process.exit(1);
}

const client = new Client({
    authStrategy: new LocalAuth({
        clientId: 'my-whatsapp'
    }),

    webVersionCache: {
        type: 'remote',
        remotePath:
            'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1056350660-alpha.html'
    },

    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage'
        ]
    }
});

client.on('qr', qr => {
    console.log('Scan QR Code:');
    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('WhatsApp authenticated!');
});

client.on('auth_failure', error => {
    console.error('Authentication failed:', error);
    process.exitCode = 1;
});

client.once('ready', async () => {
    console.log('WhatsApp connected!');

    try {
        console.log('Checking target group...');

        const chat = await client.getChatById(GROUP_ID);

        if (!chat || !chat.isGroup) {
            throw new Error('Target is not a WhatsApp group');
        }

        console.log('Target group:', chat.name);

        console.log('Sending message...');

        const result = await client.sendMessage(
            GROUP_ID,
            MESSAGE
        );

        console.log('Message submitted successfully!');
        console.log('Message ID:', result.id._serialized);

    } catch (error) {
        console.error('Sending failed:', error);
        process.exitCode = 1;

    } finally {
        await client.destroy();
    }
});

client.initialize().catch(error => {
    console.error('Initialization failed:', error);
    process.exitCode = 1;
});

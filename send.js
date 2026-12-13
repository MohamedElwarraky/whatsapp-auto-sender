const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),

    authTimeoutMs: 120000,

    puppeteer: {
        headless: true,

        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage'
        ],

        timeout: 120000
    }
});

client.on('qr', (qr) => {
    console.log('Scan this QR code with WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log('WhatsApp connected!');

    try {
        const chats = await client.getChats();

        const group = chats.find(
            chat => chat.isGroup &&
            chat.name === process.env.GROUP_NAME
        );

        if (!group) {
            throw new Error('Group not found');
        }

        await client.sendMessage(
            group.id._serialized,
            process.env.MESSAGE
        );

        console.log('Message sent successfully!');
        await client.destroy();
        process.exit(0);

    } catch (error) {
        console.error(error);
        await client.destroy();
        process.exit(1);
    }
});

client.on('auth_failure', (message) => {
    console.error('Authentication failed:', message);
    process.exit(1);
});

client.initialize();

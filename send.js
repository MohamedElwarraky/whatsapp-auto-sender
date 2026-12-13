const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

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

client.on('qr', (qr) => {
    console.log('Scan QR Code:');
    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('WhatsApp authenticated!');
});

client.on('ready', async () => {
    console.log('WhatsApp connected!');

    try {
        console.log('Fetching WhatsApp chats...');

        const chats = await client.getChats();

        console.log(`Total chats found: ${chats.length}`);

        const groups = chats.filter(chat => chat.isGroup);

        console.log(`Total groups found: ${groups.length}`);

        console.log('========== GROUP IDs ==========');

        for (const group of groups) {
            console.log(`Name: ${group.name}`);
            console.log(`ID: ${group.id._serialized}`);
            console.log('-----------------------------');
        }

        console.log('========== FINISHED ==========');

    } catch (error) {
        console.error('Error fetching groups:', error);
        process.exitCode = 1;
    } finally {
        await client.destroy();
    }
});

client.on('auth_failure', (error) => {
    console.error('Authentication failed:', error);
    process.exitCode = 1;
});

client.initialize().catch(error => {
    console.error('Initialization error:', error);
    process.exitCode = 1;
});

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

client.on('qr', qr => {
    console.log('Scan QR Code:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log('WhatsApp connected!');

    try {
        const chats = await client.getChats();

        console.log('Total chats:', chats.length);

        const groups = chats.filter(chat => chat.isGroup);

        console.log('Total groups:', groups.length);

        for (const group of groups) {
            console.log('GROUP NAME:', group.name);
            console.log('GROUP ID:', group.id._serialized);
            console.log('-------------------');
        }

        console.log('FINISHED LISTING GROUPS');

    } catch (error) {
        console.error('ERROR:', error);

    } finally {
        await client.destroy();
    }
});

client.initialize().catch(console.error);

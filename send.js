const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const GROUP_NAME = process.env.GROUP_NAME;
const MESSAGE = process.env.MESSAGE;

if (!GROUP_NAME || !MESSAGE) {
    console.error('Missing GROUP_NAME or MESSAGE');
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

client.on('qr', (qr) => {
    console.log('QR CODE READY');
    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('WhatsApp authenticated');
});

client.on('auth_failure', (error) => {
    console.error('Authentication failed:', error);
    process.exitCode = 1;
});

client.on('disconnected', (reason) => {
    console.log('Disconnected:', reason);
});

client.once('ready', async () => {
    console.log('WhatsApp connected successfully');
    const chats = await client.getChats();

    console.log('===== MY WHATSAPP GROUPS =====');

    for (const chat of chats) {
        if (chat.isGroup) {
            console.log(`Name: ${chat.name}`);
            console.log(`Group ID: ${chat.id._serialized}`);
            console.log('-------------------------');
        }
    }
    
    await client.destroy();
    return;
    try {
        const chats = await client.getChats();

        const groups = chats.filter(chat => chat.isGroup);

        console.log('Available groups:');

        groups.forEach(group => {
            console.log(
                JSON.stringify({
                    name: group.name,
                    id: group.id._serialized
                })
            );
        });

        const group = groups.find(
            chat => chat.name === GROUP_NAME
        );

        if (!group) {
            throw new Error('WhatsApp group not found');
        }

        console.log('Target group found');

        if (process.env.SEND_ENABLED !== 'true') {
            console.log('Test mode: message not sent');
            return;
        }

        await client.sendMessage(
            group.id._serialized,
            MESSAGE
        );

        console.log('Message sent successfully');

    } catch (error) {
        console.error('Error:', error.message);
        process.exitCode = 1;

    } finally {
        await client.destroy();
    }
});

client.initialize().catch(error => {
    console.error('Initialization failed:', error);
    process.exitCode = 1;
});

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const GROUP_ID = (process.env.GROUP_ID || '').trim();
const MESSAGE = process.env.MESSAGE || '';
const SEND_ENABLED = process.env.SEND_ENABLED === 'true';

if (!GROUP_ID.endsWith('@g.us')) {
    console.error('Invalid GROUP_ID');
    process.exit(1);
}

if (!MESSAGE.trim()) {
    console.error('MESSAGE is missing');
    process.exit(1);
}

const client = new Client({
    authStrategy: new LocalAuth({
        clientId: 'my-whatsapp',
        dataPath: './.wwebjs_auth'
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

let completed = false;

client.on('qr', qr => {
    console.log('QR CODE REQUIRED');
    console.log('Scan using WhatsApp Linked Devices');

    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('WhatsApp authenticated!');
});

client.on('auth_failure', error => {
    console.error('Authentication failed:', error);
    process.exit(1);
});

client.on('disconnected', reason => {
    console.error('Disconnected:', reason);

    if (!completed) {
        process.exitCode = 1;
    }
});

client.once('ready', async () => {
    console.log('WhatsApp connected!');
    let failed = false;

    try {
        const group = await client.getChatById(GROUP_ID);

        if (!group || !group.isGroup) {
            throw new Error('Group not found');
        }

        console.log('Group found:', group.name);

        if (SEND_ENABLED) {
            console.log('Sending message...');

            const result = await client.sendMessage(
                GROUP_ID,
                MESSAGE
            );

            console.log('Message ID:', result.id._serialized);

            // Allow WhatsApp time to process the message
            await new Promise(resolve =>
                setTimeout(resolve, 15000)
            );

            const chat = await client.getChatById(GROUP_ID);

            const messages = await chat.fetchMessages({
                limit: 20
            });

            const sent = messages.find(
                msg =>
                    msg.id._serialized ===
                    result.id._serialized
            );

            if (!sent || sent.ack < 1) {
                throw new Error(
                    'Message delivery not confirmed'
                );
            }

            console.log('Message ACK:', sent.ack);
            console.log('Message accepted by WhatsApp');

        } else {
            console.log('SETUP MODE: No message sent');
        }

        // Give the session time to finish writing
        await new Promise(resolve =>
            setTimeout(resolve, 10000)
        );

    } catch (error) {
        console.error('Error:', error);
        failed = true;

    } finally {
        completed = true;

        try {
            await client.destroy();
        } catch (error) {
            console.error('Cleanup error:', error);
            failed = true;
        }

        if (failed) {
            process.exitCode = 1;
        }
    }
});

client.initialize().catch(async error => {
    console.error('Initialization failed:', error.message);

    try {
        const page = client.pupPage;

        if (page) {
            console.log('Current URL:', page.url());

            console.log(
                'Page title:',
                await page.title()
            );

            const buttons = await page.evaluate(() => {
                return Array.from(
                    document.querySelectorAll('button')
                ).map(button => button.innerText);
            });

            console.log('Page buttons:', buttons);

            console.log(
                'WhatsApp Web loaded:',
                page.url().includes('web.whatsapp.com')
            );
        } else {
            console.log('Puppeteer page not initialized');
        }

    } catch (debugError) {
        console.error('Debug failed:', debugError.message);
    }

    process.exitCode = 1;

    try {
        await client.destroy();
    } catch (_) {}
});

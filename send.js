const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');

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

console.log('Starting WhatsApp automation...');
console.log('Send enabled:', SEND_ENABLED);

const client = new Client({
    authStrategy: new LocalAuth({
        clientId: 'my-whatsapp',
        dataPath: './.wwebjs_auth'
    }),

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
    console.log('QR CODE REQUIRED');
    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('WhatsApp authenticated!');
});

client.on('loading_screen', (percent, message) => {
    console.log(`Loading: ${percent}% - ${message}`);
});

client.on('auth_failure', error => {
    console.error('Authentication failed:', error);
    process.exitCode = 1;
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

            // زيادة وقت الانتظار قليلاً لضمان عمل الـ Sync مع سيرفر واتساب
            await new Promise(resolve =>
                setTimeout(resolve, 20000)
            );

            let ackValue = 0;
            try {
                const chat = await client.getChatById(GROUP_ID);
                const messages = await chat.fetchMessages({ limit: 10 });
                const sent = messages.find(
                    msg => msg.id._serialized === result.id._serialized
                );
                if (sent) {
                    ackValue = sent.ack;
                }
            } catch (ackError) {
                console.log('Could not verify ACK explicitly, but message ID exists:', ackError.message);
            }

            console.log('Message sent successfully. ACK status:', ackValue);

        } else {
            console.log('SETUP MODE: No message sent');
        }

        await new Promise(resolve =>
            setTimeout(resolve, 10000)
        );

        fs.writeFileSync('session-ready.flag', 'ready');

        console.log('SESSION_READY');

    } catch (error) {
        console.error('Automation failed:', error.message);
        failed = true;

    } finally {
        try {
            await client.destroy();
        } catch (error) {
            console.error('Cleanup failed:', error.message);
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
            console.log('Page title:', await page.title());

            const diagnostics = await page.evaluate(() => ({
                readyState: document.readyState,
                scriptsCount: document.scripts.length,
                hasApp: Boolean(document.querySelector('#app')),
                hasQRCode: Boolean(document.querySelector('canvas')),
                buttonCount: document.querySelectorAll('button').length
            }));

            console.log(
                'Page diagnostics:',
                JSON.stringify(diagnostics)
            );
        }
    } catch (debugError) {
        console.error('Diagnostics failed:', debugError.message);
    }

    process.exitCode = 1;

    try {
        await client.destroy();
    } catch (_) {}
});

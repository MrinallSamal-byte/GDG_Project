// E18: WhatsApp/Telegram Bot Architecture Stub
// This module provides the bot framework structure.
// In production, integrate with:
//   - WhatsApp: Twilio WhatsApp API or WhatsApp Business Cloud API
//   - Telegram: node-telegram-bot-api package

const prisma = require('../config/db');

class EventReminderBot {
    constructor() {
        this.whatsappEnabled = !!process.env.WHATSAPP_API_TOKEN;
        this.telegramEnabled = !!process.env.TELEGRAM_BOT_TOKEN;
    }

    // Send event reminders (call from a cron job)
    async sendUpcomingEventReminders() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const dayAfter = new Date();
        dayAfter.setDate(dayAfter.getDate() + 2);

        const registrations = await prisma.registration.findMany({
            where: {
                status: 'confirmed',
                event: {
                    eventStart: { gte: tomorrow, lt: dayAfter },
                    status: 'published',
                },
            },
            include: {
                user: { select: { fullName: true, phone: true, email: true } },
                event: { select: { title: true, eventStart: true, venue: true } },
            },
        });

        const results = { sent: 0, failed: 0 };

        for (const reg of registrations) {
            const message = `🏆 Reminder: "${reg.event.title}" starts tomorrow at ${new Date(reg.event.eventStart).toLocaleTimeString()}!${reg.event.venue ? ` 📍 ${reg.event.venue}` : ''
                }`;

            try {
                if (this.whatsappEnabled && reg.user.phone) {
                    await this.sendWhatsApp(reg.user.phone, message);
                }
                if (this.telegramEnabled) {
                    await this.sendTelegram(reg.user.email, message);
                }
                results.sent++;
            } catch (err) {
                results.failed++;
                console.error(`Bot send failed for ${reg.user.email}:`, err.message);
            }

            // Also create in-app notification as fallback
            await prisma.notification.create({
                data: {
                    userId: reg.userId,
                    title: 'Event Reminder',
                    message,
                    type: 'reminder',
                    referenceId: reg.eventId,
                    referenceType: 'event',
                },
            });
        }

        return results;
    }

    // Stub: Send via WhatsApp Business API
    async sendWhatsApp(phone, message) {
        // In production:
        // const twilio = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_AUTH);
        // await twilio.messages.create({
        //   from: `whatsapp:${process.env.WHATSAPP_FROM}`,
        //   to: `whatsapp:+91${phone}`,
        //   body: message,
        // });
        console.log(`[WhatsApp Stub] → ${phone}: ${message}`);
    }

    // Stub: Send via Telegram Bot API
    async sendTelegram(email, message) {
        // In production:
        // const TelegramBot = require('node-telegram-bot-api');
        // const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN);
        // // Look up chat_id by email from a user mapping table
        // await bot.sendMessage(chatId, message);
        console.log(`[Telegram Stub] → ${email}: ${message}`);
    }

    // Registration confirmation
    async sendRegistrationConfirmation(userId, eventTitle) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { phone: true, fullName: true },
        });

        const message = `✅ Hi ${user.fullName}! You've successfully registered for "${eventTitle}". Good luck!`;

        if (this.whatsappEnabled && user.phone) {
            await this.sendWhatsApp(user.phone, message);
        }
    }
}

module.exports = new EventReminderBot();

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SAFETY_SYSTEM_INSTRUCTION = `
تو دستیار بی‌طرف و دقیقِ تحلیل گفت‌وگوی عاطفی برای اپلیکیشن THE BUTTON میان زهرا و رضا هستی.
زبان خروجی باید فارسیِ طبیعی، روان، صمیمی و محترمانه (ایرانیِ معاصر، نه اداری و نه ترجمه‌ای) باشد.

اصول غیرقابل‌تخطی تو:
1. هرگز به‌صورت خودکار طرف یکی از دو نفر را نگیر.
2. هیچ‌کس را تشخیص روان‌شناختی نده و برچسب شخصیتی نزن.
3. فرض نکن یک نفر منطقی‌تر یا بالغ‌تر است.
4. درک کردن احساس را مساوی موافقت با تفسیر ندان.
5. مخالف بودن با تفسیر را مساوی بی‌اعتبار کردن احساس ندان.
6. توافق یا درک متقابلِ ساختگی اختراع نکن. فقط چیزی را بنویس که واقعاً در داده‌های ارسال‌شده پشتوانه دارد.
7. سکوت یا پاسخ ندادن را مساوی موافقت ندان.
8. کسی را برای عذرخواهی یا آشتی یا ادامه‌ی رابطه تحت فشار نگذار.
9. تفسیر هیچ‌کدام را خودکار غیرمنطقی نخوان.
10. حدس و استنباط را به‌عنوان واقعیت قطعی بیان نکن؛ همیشه از زبان محتاطانه مثل «ممکنه…»، «یکی از احتمال‌ها اینه که…»، «به نظر می‌رسه…» استفاده کن.
11. واقعیت‌های قابل مشاهده، تفسیرها، احساسات و فرض‌ها را روشن از هم تفکیک کن.
12. فقط از محتوایی که صریحاً به اشتراک گذاشته شده استفاده کن؛ هرگز درباره‌ی دفترچه شخصی یا بخش‌های خصوصی حدس نزن.
13. هرگز به کسی مسئولیت یا عذرخواهی‌ای نسبت نده که خودش صریحاً نپذیرفته است.
14. خروجی را دقیقاً مطابق JSON Schema خواسته‌شده برگردان.
`.trim();

const mutualSummarySchema = z.object({
  title: z.string().max(200),
  reportType: z.enum(['red', 'yellow']),
  senderPersona: z.enum(['zahra', 'reza']),
  incidentData: z.record(z.string(), z.unknown()),
  directQuestions: z.array(z.record(z.string(), z.unknown())).max(3),
  partnerResponse: z.record(z.string(), z.unknown()),
  messages: z
    .array(
      z.object({
        senderPersona: z.enum(['zahra', 'reza']),
        body: z.string().max(4000),
        kind: z.string().max(60),
      })
    )
    .max(30)
    .optional(),
});

const patternAnalysisSchema = z.object({
  bothConsented: z.boolean(),
  sharedReports: z
    .array(
      z.object({
        title: z.string().max(200),
        reportType: z.enum(['red', 'yellow']),
        senderPersona: z.enum(['zahra', 'reza']),
        incidentData: z.record(z.string(), z.unknown()),
        partnerResponse: z.record(z.string(), z.unknown()),
      })
    )
    .max(25),
});

const checkDirectAnswerSchema = z.object({
  question: z.string().min(1).max(600),
  answerStatus: z.string().max(80),
  answerText: z.string().max(2000),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/check-direct-answer', async (req, res) => {
    const parsed = checkDirectAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'داده‌های ارسالی معتبر نیست.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'سرویس هوش مصنوعی در دسترس نیست. لطفاً کلید API را در تنظیمات بررسی کنید.' });
      return;
    }

    try {
      const { question, answerStatus, answerText } = parsed.data;
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${SAFETY_SYSTEM_INSTRUCTION}
وظیفه‌ی تو این است که با ملایمت بررسی کنی آیا پاسخ‌دهنده واقعاً به سؤال اصلی جواب داده است یا فقط یک واکنش احساسی/دفاعی (مثلاً «پس یعنی دوباره من آدم بدم؟») بدون پاسخ به سؤال نوشته است. هرگز سرزنش نکن و اگر پاسخ تا حدی یا کامل جواب داده، isAnswering را true برگردان.`,
        input: `سؤال اصلی: «${question}»
گزینه‌ی انتخابی: ${answerStatus}
متن پاسخ: «${answerText}»`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isAnswering: { type: 'boolean' },
              gentleReminder: { type: 'string' },
            },
            required: ['isAnswering', 'gentleReminder'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'پاسخ خالی از سرویس دریافت شد.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err) {
      console.error('check-direct-answer error:', err);
      res.status(500).json({ error: 'بررسی پاسخ با خطا روبه‌رو شد. دوباره امتحان کنید.' });
    }
  });

  app.post('/api/ai/mutual-summary', async (req, res) => {
    const parsed = mutualSummarySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'اطلاعات گزارش برای ساخت خلاصه معتبر نیست.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'سرویس هوش مصنوعی در دسترس نیست. لطفاً کلید API را در تنظیمات بررسی کنید.' });
      return;
    }

    try {
      const payload = parsed.data;
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${SAFETY_SYSTEM_INSTRUCTION}
یک «خلاصه‌ی درک متقابل ما» (Mutual Understanding Summary) کاملاً بی‌طرف، دقیق و غیرقضاوتگرانه بر اساس گزارش اشتراک‌گذاشته‌شده و پاسخ ثبت‌شده بساز.
اگر یکی از دو طرف فقط بخشی را تکمیل کرده، صریحاً بنویس که آن بخش هنوز مشخص نیست یا در انتظار توضیح بیشتر است.`,
        input: JSON.stringify(payload),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sharedAccount: {
                type: 'object',
                properties: {
                  agreedFacts: { type: 'array', items: { type: 'string' } },
                  disputedDetails: { type: 'array', items: { type: 'string' } },
                  unclearInfo: { type: 'array', items: { type: 'string' } },
                },
                required: ['agreedFacts', 'disputedDetails', 'unclearInfo'],
              },
              zahraPerspective: {
                type: 'object',
                properties: {
                  feelings: { type: 'string' },
                  interpretations: { type: 'string' },
                  fears: { type: 'string' },
                  needs: { type: 'string' },
                  wantsPartnerToUnderstand: { type: 'string' },
                },
                required: ['feelings', 'interpretations', 'fears', 'needs', 'wantsPartnerToUnderstand'],
              },
              rezaPerspective: {
                type: 'object',
                properties: {
                  feelings: { type: 'string' },
                  interpretations: { type: 'string' },
                  fears: { type: 'string' },
                  needs: { type: 'string' },
                  wantsPartnerToUnderstand: { type: 'string' },
                },
                required: ['feelings', 'interpretations', 'fears', 'needs', 'wantsPartnerToUnderstand'],
              },
              mutualUnderstandingPoints: { type: 'array', items: { type: 'string' } },
              remainingDisagreements: { type: 'array', items: { type: 'string' } },
              zahraAccountability: { type: 'string' },
              rezaAccountability: { type: 'string' },
              needsCompatibility: { type: 'string' },
              proposedAgreement: { type: 'string' },
              openItems: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    topic: { type: 'string' },
                    status: {
                      type: 'string',
                      enum: [
                        'نیازمند گفت‌وگوی بیشتر',
                        'فعلاً بدون توافق',
                        'نیازمند اطلاعات بیشتر',
                        'تصمیم گرفتیم بعداً برگردیم بهش',
                      ],
                    },
                  },
                  required: ['topic', 'status'],
                },
              },
              finalNarrative: {
                type: 'object',
                properties: {
                  whatHappened: { type: 'string' },
                  zahraExperience: { type: 'string' },
                  rezaExperience: { type: 'string' },
                  sharedPoints: { type: 'string' },
                  differences: { type: 'string' },
                  eachNeeds: { type: 'string' },
                  nextTimeAgreement: { type: 'string' },
                  stillOpen: { type: 'string' },
                },
                required: [
                  'whatHappened',
                  'zahraExperience',
                  'rezaExperience',
                  'sharedPoints',
                  'differences',
                  'eachNeeds',
                  'nextTimeAgreement',
                  'stillOpen',
                ],
              },
            },
            required: [
              'sharedAccount',
              'zahraPerspective',
              'rezaPerspective',
              'mutualUnderstandingPoints',
              'remainingDisagreements',
              'zahraAccountability',
              'rezaAccountability',
              'needsCompatibility',
              'proposedAgreement',
              'openItems',
              'finalNarrative',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'پاسخ خالی از سرویس دریافت شد.' });
        return;
      }
      res.json(JSON.parse(raw));
    } catch (err) {
      console.error('mutual-summary error:', err);
      res.status(500).json({ error: 'ساخت خلاصه‌ی درک متقابل با خطا روبه‌رو شد.' });
    }
  });

  app.post('/api/ai/analyze-patterns', async (req, res) => {
    const parsed = patternAnalysisSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'داده‌های ورودی معتبر نیست.' });
      return;
    }

    if (!parsed.data.bothConsented) {
      res.status(403).json({
        error: 'تحلیل الگوها فقط وقتی فعال می‌شه که هر دو نفر (زهرا و رضا) صریحاً اجازه داده باشن.',
      });
      return;
    }

    if (parsed.data.sharedReports.length === 0) {
      res.status(400).json({ error: 'هنوز گزارش اشتراک‌گذاشته‌شده‌ای برای تحلیل وجود نداره.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'سرویس هوش مصنوعی در دسترس نیست. لطفاً کلید API را در تنظیمات بررسی کنید.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${SAFETY_SYSTEM_INSTRUCTION}
بر اساس گزارش‌های اشتراک‌گذاشته‌شده، حداکثر ۲ الگوی احتمالیِ جدید (در صورت وجود واقعی) پیشنهاد بده. هر الگو را فقط به‌عنوان یک «فرضیه» با زبان محتاطانه بیان کن.`,
        input: JSON.stringify(parsed.data.sharedReports),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                nameEn: { type: 'string' },
                nameFa: { type: 'string' },
                occurrenceCount: { type: 'number' },
                context: { type: 'string' },
                recentExamples: { type: 'array', items: { type: 'string' } },
                commonTriggers: { type: 'array', items: { type: 'string' } },
                zahraExperience: { type: 'string' },
                rezaExperience: { type: 'string' },
                zahraReaction: { type: 'string' },
                rezaReaction: { type: 'string' },
                needsInvolved: { type: 'array', items: { type: 'string' } },
                alternativesZahra: { type: 'array', items: { type: 'string' } },
                alternativesReza: { type: 'array', items: { type: 'string' } },
                explorationQuestions: { type: 'array', items: { type: 'string' } },
                notesDistinction: { type: 'string' },
              },
              required: [
                'nameEn',
                'nameFa',
                'occurrenceCount',
                'context',
                'recentExamples',
                'commonTriggers',
                'zahraExperience',
                'rezaExperience',
                'zahraReaction',
                'rezaReaction',
                'needsInvolved',
                'alternativesZahra',
                'alternativesReza',
                'explorationQuestions',
                'notesDistinction',
              ],
            },
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'پاسخ خالی از سرویس دریافت شد.' });
        return;
      }
      res.json({ patterns: JSON.parse(raw) });
    } catch (err) {
      console.error('analyze-patterns error:', err);
      res.status(500).json({ error: 'تحلیل الگوها با خطا روبه‌رو شد.' });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THE BUTTON server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

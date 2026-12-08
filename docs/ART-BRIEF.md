# دليل الرسومات: تسليم مهمة الرسم كاملة لـ ChatGPT

## من يفعل ماذا

| الطرف | المهمة |
|---|---|
| **ChatGPT** | المصمّم: يرسم كل صور التطبيق بأسلوب واحد ثابت. |
| **أنتِ** | المديرة الفنية: تنسخين الطلبات، وتختارين أفضل صورة، وترفعينها على GitHub في `www/img`. |
| **Claude** | المبرمج: يفحص الصور (الاسم، المقاس، الشفافية)، ويربطها بالتطبيق، ويختبره، وينشره. |

أي صورة لم تُرسم بعد يبقى مكانها الرسم الحالي، فلا يتعطّل التطبيق أبداً.

## الخطوة ١: الأمر الأساسي (انسخيه كاملاً في محادثة جديدة مع ChatGPT)

استعملي **محادثة واحدة** لكل الرسومات، حتى يتذكّر ChatGPT الأسلوب.

```text
You are now the lead illustrator and art director for an educational app for
children aged 2 to 10. The app teaches Arabic reading and maths. It is used on
iPad, offline, in many countries, so the art must feel welcoming to children
everywhere. I will ask you for images in batches. Your job is to keep ONE
consistent visual style across every image, for the whole project.

STYLE GUIDE (follow it in every image, without being reminded):
1. Look: warm, friendly picture-book illustration. Soft rounded shapes, gentle
   shading, no harsh lines. Simple and clear: a 2-year-old must recognise the
   object instantly.
2. Colour palette: cream background colour of the app is #FFF7EA. Main colours:
   sunny yellow #FFC93C, friendly blue #3B6FE0, warm orange #FF9F43,
   leaf green #4CAF50, coral red #FF6B6B, soft sky #A9DCF5.
   Outlines are a thin, darker tone of each shape's own colour, never pure black.
3. Composition: one subject, centred, front or slight 3/4 view, filling about
   80% of a square canvas, with a small even margin.
4. Background: fully TRANSPARENT (PNG with alpha). No floor, no cast shadow,
   no frame, no border, no scenery unless I ask for a scene.
5. NO text of any kind: no letters, no numbers, no words, no signs, in any
   language. The app adds all text itself.
6. Animals: cute but true to their real shape and colours, so children learn
   what the real animal looks like.
7. People: diverse, modest, everyday clothing suitable for Arab families
   (girls may wear a headscarf, boys a simple thobe or t-shirt). Friendly faces,
   no brand logos.
8. Originality: never imitate an existing cartoon, character, brand, or another
   app's style.
9. Output: square PNG, 1024 x 1024, transparent background.

WORKFLOW:
- Before you draw, confirm the file name I give you.
- Draw one image per message unless I ask for a sheet.
- If I say "again", redraw keeping the same style and fixing what I point out.
- If an image comes out with a white background, redo it with transparency.

Reply "Ready" and repeat the style guide in 5 short lines so I know you have it.
```

## الخطوة ٢: الدفعة الأولى، صور الأشياء (تُستخدم فوراً في التطبيق)

هذه الصور تظهر في العدّ، والمطابقة، والظلال، وتركيب الصورة، والتهجئة، والملصقات. ارفعيها في `www/img` بنفس الاسم بالضبط، وستظهر في التطبيق تلقائياً.

اطلبي كل صورة هكذا: `Draw: duck.png - a yellow duckling`

| اسم الملف | الصورة | الوصف لـ ChatGPT |
|---|---|---|
| `duck.png` | بطة | a yellow duckling |
| `apple.png` | تفاحة | a red apple with one green leaf |
| `camel.png` | جمل | a friendly young camel, standing, side view |
| `fish.png` | سمكة | an orange fish, side view |
| `sun.png` | شمس | a smiling sun with soft rays |
| `moon.png` | قمر | a crescent moon |
| `ball.png` | كرة | a colourful beach ball |
| `house.png` | بيت | a small simple house with a door and two windows |
| `tree.png` | شجرة | a palm tree with dates |
| `car.png` | سيارة | a small blue family car, side view |
| `cat.png` | قطة | a sitting cat |
| `book.png` | كتاب | a closed book with a plain cover |
| `flower.png` | وردة | a single flower with a stem and two leaves |
| `rabbit.png` | أرنب | a sitting white rabbit |
| `boat.png` | قارب | a small traditional wooden sailing boat (dhow) |
| `bird.png` | عصفور | a small sparrow, side view |

**مهم للظلال وتركيب الصورة:** الشكل الخارجي للصورة يجب أن يكون واضحاً ومميّزاً، لأن التطبيق يحوّله إلى ظلّ أسود يطابقه الطفل، ويقطّعه إلى قطع.

## الخطوة ٣: الدفعات القادمة (Claude يربطها بالتطبيق بعد رفعها)

### أ) الشخصية المرافقة (أهم دفعة بعد الأشياء)

شخصية واحدة ترافق الطفل، تشجّعه وتحتفل معه. اطلبي أولاً **ورقة الشخصية** ثم الحالات:

```text
Design the app's mascot: a small, friendly star character with a round soft
body, big kind eyes, short arms and legs, warm yellow #FFC93C with a soft orange
outline. It must work for boys and girls, and for ages 2 to 10.
First draw a CHARACTER SHEET: front, side, back, and 3 facial expressions, on a
plain light background. After I approve it, draw each pose below as its own
transparent PNG, always matching the sheet exactly.
```

| اسم الملف | الحالة |
|---|---|
| `mascot-hello.png` | يلوّح مرحباً |
| `mascot-happy.png` | يقفز فرحاً (للإجابة الصحيحة) |
| `mascot-think.png` | يفكّر ويده على ذقنه (عند الخطأ: «لنحاول معاً») |
| `mascot-point.png` | يشير إلى الجانب (لتقديم السؤال) |
| `mascot-sleep.png` | نائم (استراحة) |
| `mascot-trophy.png` | يحمل كأساً (إتقان المهارة) |

> اقتراح «نجمة» على شكل نجمة يناسب الاسم المؤجَّل، ولا يضرّ لو تغيّر الاسم لاحقاً. إن أردتِ شخصية أخرى (طفل وطفلة، أو حيوان)، غيّري وصف الشخصية فقط.

### ب) الملصقات (تستبدل ملصقات الألبوم)

ملصق كل ١٠ إجابات صحيحة. اطلبيها بنفس أسلوب الأشياء، مع إطار أبيض سميك حول الشكل كأنه ملصق حقيقي:

```text
Draw a sticker version: the same object, with a thick white die-cut border
around its outline and a tiny soft shadow, transparent background.
```

الأسماء: `sticker-duck.png`، `sticker-apple.png`… (نفس أسماء الأشياء مع `sticker-` في البداية).

### ج) أيقونات المواد

أيقونة صغيرة بسيطة لكل مادة في القائمة، بخطوط أقل وتفاصيل أقل لأنها تُعرض صغيرة:

| اسم الملف | المادة | الوصف |
|---|---|---|
| `subj-senses.png` | الحواس والملاحظة | a magnifying glass over a colourful leaf |
| `subj-math.png` | رياضيات | stacked counting blocks |
| `subj-times.png` | جدول الضرب | a grid of coloured dots in rows |
| `subj-arabic.png` | لغة عربية | an open notebook with a pencil (no letters) |
| `subj-special.png` | مهارات خاصة | a puzzle piece |

### د) مشاهد القصص (للمسائل والفيديو)

هذه مشاهد كاملة، فهي **ليست** شفافة. مقاس 1536 × 1024 (عرضي):

```text
Draw a full scene, landscape 1536 x 1024, same style, soft and uncluttered,
with an empty calm area in the middle-left for the app to place a question.
No text or numbers anywhere in the scene.
```

| اسم الملف | المشهد |
|---|---|
| `scene-market.png` | سوق خضار وفواكه |
| `scene-garden.png` | حديقة فيها أشجار وأزهار وطيور |
| `scene-beach.png` | شاطئ بحر وقوارب |
| `scene-class.png` | فصل دراسي مشرق |
| `scene-farm.png` | مزرعة فيها حيوانات |
| `scene-night.png` | سماء ليل ونجوم وقمر |

هذه المشاهد هي أيضاً **الصور الأساسية لفيديوهات Kling** (انظري `docs/VIDEO-BRIEF.md`).

### هـ) أيقونة التطبيق وشاشة البداية (بعد قرار الاسم فقط)

مؤجّلة حتى نحدد الاسم النهائي. المطلوب لاحقاً: أيقونة 1024 × 1024 **بلا شفافية وبلا نص**، وشاشة بداية 2732 × 2732 بلون الخلفية والشخصية في الوسط.

## الخطوة ٤: المراجعة قبل الرفع

اسألي نفسك عن كل صورة:

- [ ] هل يعرفها طفل عمره سنتان من أول نظرة؟
- [ ] هل الخلفية شفافة؟ (في GitHub تظهر خلفية مربعات أو بيضاء مع ظل خفيف حول الشكل)
- [ ] لا يوجد أي نص أو رقم أو حرف في الصورة؟
- [ ] هل الأسلوب والألوان مثل باقي الصور؟
- [ ] هل الاسم إنجليزي بأحرف صغيرة كما في الجدول، والامتداد `.png`؟

جمل مفيدة للتصحيح في ChatGPT:

- `Again, but make the background transparent.`
- `Again, simpler, fewer details, it is for a 2-year-old.`
- `Again, the style drifted. Match the duck.png style exactly.`
- `Remove the text in the image.`

## الخطوة ٥: الرفع

1. GitHub ← المستودع ← المجلد `www/img` ← **Add file ← Upload files**.
2. اكتبي لي: «رفعت الصور». أنا أشغّل `npm run art`، وأفحص الصور، وأربطها، وأختبر، وأنشر.

## ملكية الصور

شروط OpenAI تعطيك ملكية الصور التي تنتجينها. تجنّبي طلب شخصيات أو علامات تجارية معروفة أو أسلوب تطبيقات أخرى.

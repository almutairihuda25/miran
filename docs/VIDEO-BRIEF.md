# دليل الفيديو: تصميم مقاطع الدروس بـ Kling

## الفكرة باختصار

1. **ChatGPT يرسم الصورة الأولى** للمقطع (الشخصية أو المشهد) بأسلوب التطبيق. انظري `docs/ART-BRIEF.md`.
2. **Kling يحرّكها** بطريقة **Image to Video**: ترفعين الصورة، وتلصقين الأمر المكتوب هنا.
3. **الصوت يُضاف بعد ذلك:** تسجيل بصوت إنسان (أنتِ أو معلمة) بدل صوت آلي.
4. **Claude يربط الفيديو** بالمهارة، فيظهر في زر «تعلّم بمثال».

## قواعد مهمة قبل البدء

| القاعدة | السبب |
|---|---|
| **ابدئي دائماً من صورة (Image to Video)** وليس من نص فقط | حتى تبقى الشخصية والأسلوب ثابتين في كل المقاطع. |
| **لا نص ولا حروف ولا أرقام داخل الفيديو** | أدوات الفيديو بالذكاء الاصطناعي تشوّه الحروف العربية. الحرف أو الرقم يُضاف في التطبيق أو في المونتاج. |
| **المقطع قصير: ٥ ثوانٍ** (أو ١٠ كحد أقصى) | الطفل الصغير يركّز وقتاً قصيراً، والملف أصغر فيبقى التطبيق خفيفاً. |
| **حركة هادئة، بدون وميض أو تغيّر سريع** | مناسب للأطفال الصغار، ومريح للعين. |
| **بدون صوت من Kling** | الصوت البشري الواضح أهم لتعليم الأصوات والمدود. |

## الإعدادات في Kling

| الإعداد | القيمة |
|---|---|
| الطريقة | **Image to Video** |
| المدة | **5s** |
| المقاس | **16:9** للدروس، **1:1** لاحتفالات الشخصية |
| الوضع | **Professional / High Quality** إن توفّر |
| Creativity / Relevance | قريب من الصورة (Relevance عالية) حتى لا يغيّر الشخصية |
| Negative prompt | انسخي النص أدناه في كل مقطع |

### Negative prompt (ثابت لكل المقاطع)

```text
text, letters, numbers, words, subtitles, watermark, logo, signature, extra limbs,
extra fingers, distorted face, morphing, flicker, fast camera moves, scary,
dark lighting, realistic human skin, blood, violence
```

## الأمر الأساسي (يُلصق في بداية كل أمر)

```text
Gentle children's picture-book animation, soft rounded shapes, warm light,
smooth slow motion, static camera or very slow push-in, keep the character and
style exactly as in the image, no text, no letters, no numbers.
```

## المقاطع المطلوبة

### ١) احتفالات الشخصية (1:1، ٥ ثوانٍ)

الصورة: `mascot-happy.png` أو `mascot-trophy.png` من ChatGPT.

| اسم الملف | الأمر |
|---|---|
| `cheer-1.mp4` | `The star mascot jumps happily twice and waves both arms, small sparkles appear around it, then it smiles at the viewer.` |
| `cheer-2.mp4` | `The star mascot spins once with joy and gives a thumbs up, soft confetti falls slowly.` |
| `mastery.mp4` | `The star mascot lifts a golden trophy above its head, gentle stars twinkle in the background, it bows with a big smile.` |
| `try-again.mp4` | `The star mascot tilts its head kindly, taps its chin thinking, then nods encouragingly as if saying let's try together.` |

### ٢) مقدمات الدروس (16:9، ٥ ثوانٍ، اسم الملف = رمز المهارة)

هذه تظهر في «تعلّم بمثال» للمهارة نفسها. اسم الملف يجب أن يطابق رمز المهارة بالضبط.

| اسم الملف | المهارة | الصورة من ChatGPT | الأمر لـ Kling |
|---|---|---|---|
| `madd.mp4` | المدود الثلاثة | الشخصية أمام لوح فارغ | `The star mascot stands beside an empty board and slowly stretches its arms wide apart, as if making a long sound, then brings them back, three times, calm rhythm.` |
| `mlen.mp4` | قصير أم طويل | الشخصية | `The star mascot claps once quickly, then slowly stretches a long ribbon between its hands, showing short then long.` |
| `msyl.mp4` | ركّب الكلمة من المقاطع | ثلاث مكعبات خشبية ملونة فارغة | `Three blank colourful wooden blocks slide in one by one from the right and click together into a row, gentle bounce.` |
| `count.mp4` | العدّ | `scene-garden.png` | `In the garden scene, birds land on a branch one at a time, slowly, with a pause between each bird.` |
| `mskip.mp4` | العدّ بالقفز | أرنب على خط أرضي | `A cute rabbit hops forward in equal jumps along a path, landing on stepping stones, each jump the same length.` |
| `marr.mp4` | الضرب بالمصفوفات | `scene-farm.png` | `In the farm scene, apples appear in neat rows on a wooden tray, row by row, filling an even grid.` |
| `shadow.mp4` | طابق الظل | `camel.png` وظلّه | `A camel walks slowly in front of a warm sunset, its dark shadow stretches on the sand behind it, then it stops and the shadow matches its shape.` |
| `jigsaw.mp4` | ركّب الصورة | `duck.png` | `Three puzzle pieces of a duck picture float in and gently join together to complete the duck, which then quacks happily.` |
| `trace.mp4` | الكتابة بالإصبع | يد طفل فوق صينية رمل | `A child's finger slowly traces a smooth curved line in a tray of fine sand, the line appearing behind the finger, top view, calm.` |

> **ملاحظة:** فيديو الكتابة بالإصبع يرسم خطاً منحنياً فقط، وليس حرفاً، لأن Kling يشوّه الحروف. الحرف الحقيقي يظهر في التطبيق نفسه.

### ٣) مشاهد القصص (16:9، ٥–١٠ ثوانٍ)

للمسائل الكلامية لاحقاً. الصورة: مشاهد `scene-*.png` من ChatGPT.

| اسم الملف | الأمر |
|---|---|
| `story-market.mp4` | `In the market scene, a fruit seller places oranges into a basket one by one, slowly, friendly atmosphere.` |
| `story-beach.mp4` | `On the beach scene, small waves roll gently, two boats rock slowly, a seagull flies across.` |
| `story-night.mp4` | `In the night sky scene, stars appear one by one and the crescent moon glows softly.` |

## الصوت (بعد Kling)

الصوت البشري هو الأهم في المدود والحروف:

1. سجّلي الصوت بالجوال في غرفة هادئة، قريبة من الفم بمسافة شبر.
2. نطق واضح وبطيء، مع مدّ واضح: «بَـــا، بُـــو، بِـــي».
3. ادمجي الصوت مع الفيديو بأي برنامج مونتاج بسيط (مثل iMovie أو CapCut).
4. **الحرف أو الكلمة المكتوبة** أضيفيها في المونتاج إن احتجتِ، بخط عربي واضح، وليس من Kling.

## التسليم

| الشرط | القيمة |
|---|---|
| الصيغة | **MP4 (H.264)** |
| الحجم | أقل من **٣ ميغابايت** للمقطع (التطبيق يعمل بدون إنترنت، فكل الملفات داخله) |
| الدقة | **720p** تكفي |
| الاسم | إنجليزي بأحرف صغيرة، مثل `madd.mp4` |

**الرفع:** GitHub ← المستودع ← المجلد `www/video` ← **Add file ← Upload files**، ثم اكتبي لي «رفعت الفيديوهات». أنا أشغّل `npm run art` فيظهر الفيديو في «تعلّم بمثال» للمهارة نفسها، وأختبره، وأنشره.

## ملكية وحقوق

- اقرئي شروط اشتراكك في Kling: الاستخدام التجاري يحتاج عادة اشتراكاً مدفوعاً.
- لا تطلبي شخصيات معروفة أو أسلوب أفلام أو تطبيقات أخرى.

# الأمان في التطبيق

## كيف يحمي التطبيق الأطفال وبياناتهم

| الحماية | التفاصيل |
|---|---|
| **لا خوادم ولا جمع بيانات** | التطبيق يعمل بالكامل على الجهاز. لا حسابات، ولا إرسال لأي بيانات. هذا يغلق أكبر باب للاختراق: لا توجد قاعدة بيانات على الإنترنت يمكن سرقتها. |
| **لا يتصل بالإنترنت** | كل الملفات (الخطوط، الصور، الصوت) داخل التطبيق. سياسة أمان المحتوى (CSP) تمنع تحميل أي شيء من خارج التطبيق. |
| **سياسة أمان المحتوى (CSP)** | تمنع تشغيل أي كود غير ملفات التطبيق نفسها: لا كود مضمَّن، ولا `eval`، ولا إضافات. حتى لو دخل نص ضار، يرفض المتصفح تشغيله. |
| **مناهج المؤسسات** | كل ملف منهج يُفحص قبل قبوله: الصيغة، والحقول المسموحة فقط، وأطوال النصوص، وعدد الأسئلة، وحجم الملف (حتى ١ ميغابايت). كل نص من المنهج يُعرض كنص فقط ولا يُنفَّذ كرمز. |
| **الرمز السري للمؤسسة** | لا يُحفظ الرمز نفسه، بل بصمة مشفّرة (SHA-256 مع ملح عشوائي، مكررة ألف مرة). بعد ٥ محاولات خاطئة تُقفل الإدارة دقيقة. |
| **بوابة الكبار** | الإعدادات لا تُفتح إلا بحل سؤال ضرب لا يعرفه الأطفال الصغار (متطلب Apple لتطبيقات الأطفال). |
| **تطبيق الآيباد** | التنقّل محصور في التطبيق نفسه (`limitsNavigationsToAppBoundDomains`)، ولا روابط خارجية. |

## الفحص الدوري (تلقائي)

| الفحص | متى | ماذا يفعل |
|---|---|---|
| **Checks** (`.github/workflows/checks.yml`) | عند كل تعديل، و**كل يوم إثنين** حتى بدون تعديل | يفحص المكتبات ضد قاعدة الثغرات المعروفة (`npm audit`)، ويفحص كود التطبيق بحثاً عن أنماط خطرة (`npm run security`)، ويشغّل الاختبارات الكاملة بما فيها اختبار حقن نص ضار. |
| **Dependabot** (`.github/dependabot.yml`) | أسبوعياً | يقترح تلقائياً تحديث أي مكتبة أو أداة صدر لها إصلاح أمني. |
| **بناء الآيباد** (`.github/workflows/ios-build.yml`) | عند تعديل التطبيق | يتأكد أن التطبيق ما زال يُبنى بعد كل تحديث. |

**ما المطلوب من صاحبة المشروع:** عندما يرسل GitHub تنبيهاً بفشل فحص أو باقتراح من Dependabot، اطلبي من Claude مراجعته ودمجه. ويُنصح بتفعيل **Dependabot alerts** من إعدادات المستودع: Settings ← Security ← Code security.

## الإبلاغ عن ثغرة

إذا وجدت مشكلة أمنية، لا تنشرها علناً. أرسلها بشكل خاص عبر GitHub: تبويب **Security** ثم **Report a vulnerability**.

---

## Security (English summary)

- **No server, no accounts, no data collection.** Everything runs on the device.
- **Strict CSP:** scripts only from the app itself (`script-src 'self'`); no inline code, eval, plugins or remote loads.
- **Institution curricula** are validated against a whitelist schema with size limits, and their text is always HTML-escaped.
- **Institution PIN** is stored only as a salted, iterated SHA-256 hash; 5 wrong tries lock management for 60 s.
- **Automated checks** run on every push and weekly: `npm audit`, a static scan (`scripts/security-check.js`) and end-to-end tests, including an injection test. Dependabot proposes updates weekly.
- Report vulnerabilities privately via GitHub → Security → Report a vulnerability.

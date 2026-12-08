# Asset Requirements: Technical Specification for the Art Director

**Audience:** ChatGPT, Art Director and Illustration Designer (sole owner of all visual and artistic decisions).
**Prepared by:** Claude Code, lead software engineer (programming and integration only).
**Source of truth:** the code on branch `global-curriculum` (www/index.html, www/app.js, scripts/, ios/), audited December 2026.

> **Scope of this document.** It states what the application *needs*, where each image appears, and the technical constraints the code imposes. It makes **no** artistic decisions: style, palette, line work, character design and mood are the Art Director's to decide.
>
> **Superseded notes:** `docs/ART-BRIEF.md` and `docs/VIDEO-BRIEF.md` were written earlier by Claude. They contain artistic suggestions: a colour palette, a "star mascot" and prompt wording. Those suggestions are **not requirements**. Where they differ from the Art Director's decisions, the Art Director's decisions win. This document replaces them as the technical specification.

---

## 1. App overview

### Purpose and educational goals

The app is an adaptive practice app for **Arabic reading** and **mathematics**. It runs offline on iPad (Capacitor iOS app) and as a web app. Each activity ("skill") generates unlimited questions:

- **Adaptive difficulty:** the difficulty adapts to a 0–100 mastery score.
- **Wrong answers:** the child gets a specific explanation: why the answer is wrong, a reminder of the rule, and a worked solution.
- **Language and layout:** the app is fully Arabic and right-to-left (RTL), with Eastern Arabic digits by default (Western digits are optional).
- **Teaching approach:** the foundations follow Montessori and concrete → pictorial → abstract principles. See `docs/RESEARCH-FOUNDATIONS.md`.
- **Global use:** the app is global, with no country lock. Institutions can add their own curriculum text questions, which use no images.

### Target age groups (11 levels in 3 stages)

| Stage (Arabic label) | Level id | Label in app | Approx. age |
|---|---|---|---|
| Foundation, Montessori (تأسيس) | `a2` | عمر سنتين | 2 |
| | `a3` | عمر ٣ سنوات | 3 |
| | `a4` | عمر ٤ سنوات | 4 |
| Kindergarten (الروضة) | `k1` | الروضة الأولى | 4–5 |
| | `k2` | الروضة الثانية | 5–6 |
| Primary (الابتدائي) | `1`–`6` | الصف الأول … السادس | 6–12 |

At the foundation stage and in KG1, the app runs in a gentle mode: no points are deducted and the child gets retries. **The youngest users (age 2) cannot read.** Every picture they meet must be recognisable without any text.

### Main learning categories (5 subjects, 55 activities)

| Subject (Arabic, as shown in app) | English | Activities |
|---|---|---|
| الحواس والملاحظة | Senses & observation | 11 |
| رياضيات | Mathematics | 19 |
| جدول الضرب | Times tables | 7 |
| لغة عربية | Arabic language & reading | 18 |
| مهارات خاصة | Institution-added custom skills (text only) | 0 built-in |

### Navigation and user experience

The app is a **single main screen** with modal windows. There are no separate pages, no game map and no menu screens.

1. **Header:**
   - app name;
   - "Parent report" button;
   - stars/stickers counter button;
   - "Settings" button;
   - stage tabs (Foundation / KG / Primary) and level chips.
2. **Left/right panels:**
   - **Skills list:** skills grouped by subject, each with a code, a title and a mini score bar.
   - **Practice card:** the current question.
   - **Progress panel:** mastery dial, zone label, counts of questions, streak and minutes, and a zone legend.
3. **The child's flow:** picks a level, then a skill, answers questions, sees feedback, and the next question appears automatically.
4. **Stickers:** every 10 correct answers earn a star sticker. Stickers are collected in an album.
5. **Adult sections:** Settings and curriculum management sit behind an adult gate (a multiplication question). Institution management also needs a PIN.

---

## 2. Complete screen inventory

**Total: 17 screens/views.** 10 are full screens or modals; 7 are states inside the practice card.

| # | Screen / view | Where in code | Images it shows today |
|---|---|---|---|
| S1 | **Main screen** (header, stage tabs, level chips, skills list, progress panel) | `index.html`, `grades()`, `skills()`, `dial()` | Star icon (counter), gear icon (settings), progress dial (code-drawn) |
| S2 | **Question view** (practice card), one layout per activity | `next()`, `controls()` | Depends on the activity: see §3–4 |
| S3 | **Correct-answer feedback** | `answer()` | Star icon with praise text; a sticker message every 10th correct answer |
| S4 | **Wrong-answer explanation** (why, remember, solution) | `answer()` | Re-uses the activity's pictures; "easier practice" suggestions with a gem icon |
| S5 | **"Learn by example" panel** | `example()` | Bulb icon on the button; worked example re-uses activity pictures; optional lesson video (`www/video/<skill>.mp4`) |
| S6 | **Skill mastered** (score 100) | `doneView` | Code-drawn star badge (yellow circle, white star) |
| S7 | **Empty level** (an institution curriculum has no skills here) | `next()` | Text only |
| S8 | **Parent report** (modal) | `report()` | Text, tables and bars only |
| S9 | **Sticker album "ملصقاتي"** (modal) | `album()` | The 16 object pictures as stickers; locked ones as black silhouettes |
| S10 | **Adult gate** (modal) | `gate()` | Text only |
| S11 | **Settings** (digits style, curriculum choice) | `settingsView()` | Text only |
| S12 | **Institution PIN** | `pinView()` | Text only |
| S13 | **Curriculum manager** (list, import, export) | `manageView()` | Text only |
| S14 | **Curriculum level editor** | `editView()` | Text only |
| S15 | **Custom skill editor** (teacher questions) | `csView()` | Text only |
| S16 | **Privacy policy page** | `www/privacy.html` | Text only |
| S17 | **iPad launch splash** + **app icon** (system level) | `assets/`, `ios/App/App/Assets.xcassets` | Generated placeholder brand images (see §8) |

**Screens that do not exist** in the app, though the request template mentions them:
- separate home/menu screen;
- category screens;
- per-letter alphabet lesson screens;
- memory-card game;
- achievements screen beyond the sticker album;
- character screens.

These are **not** required unless the product owner decides to build them. See §11.

### Activity inventory (inside S2)

The `picture` column says whether the activity uses illustrations. **Code** means everything is drawn by code (see §8.3); **Text** means letters, words or numbers only.

| id | Arabic title | Subject | Levels | Interaction | Picture use |
|---|---|---|---|---|---|
| name | أين الصورة؟ | Arabic | a2–a3 | tap the named picture | **Objects** (2–4 random) |
| color | الألوان | Senses | a2–a3 | tap colour | Code (colour dots) |
| size | كبير وصغير | Senses | a2–a3 | tap bigger/smaller | **Objects**: ball, apple, duck, fish, car at 3 sizes |
| twin | طابق الصور | Senses | a2–a3 | drag picture onto its twin | **Objects** (2–3 random) |
| odd | أيّها مختلف؟ | Senses | a2–a3 | tap the odd one | **Objects** (2 kinds, repeated) |
| more | كثير وقليل | Math | a2–a3 | tap "more"/"fewer" group | **Objects** repeated, 34 px |
| sortcol | التصنيف حسب اللون | Senses | a3–a4 | drag balls into colour baskets | Code (colour dots) |
| puzzle | لغز الأشكال | Senses | a3–a4 | drag shapes into outlines | Code (8 shapes) |
| order | رتّب من الأصغر إلى الأكبر | Senses | a4–k1 | build a tower of cubes | Code (cubes) |
| qty | الرقم والكمية | Math | a4–k1 | drag numeral to dot group | Code (dots) |
| trace | الكتابة بالإصبع | Arabic | a3–k2 | finger tracing | Code (lines, letters, digits) |
| count | العدّ بالصور | Math | a2–1 | tap each picture and count | **Objects** (12 of 16) repeated in a grid |
| cmpw | مقارنة الأعداد بالكلمات | Math | k2–2 | choose relation | Code/Text |
| tenf | إكمال العشرة | Math | k2–1 | type number | Code (ten-frame) |
| story | قصص الجمع والطرح | Math | k2–2 | type number | **Scene**: camel/desert or duck/pond (built-in SVG only, see §8.4) |
| add, sub, mul, div | الجمع/الطرح/الضرب/القسمة | Math | 1–6 | type number | Text |
| place | القيمة المنزلية | Math | 2–5 | choose | Text |
| frac | مقارنة الكسور | Math | 3–6 | choose | Code (fraction bars) |
| word | مسائل من الحياة | Math | 2–6 | type number | **Coin icon** as currency unit |
| units | وحدات القياس | Math | 3–5 | type number | Text |
| dec | الكسور العشرية | Math | 4–6 | type number | Text |
| nextn | العدّ التالي والتنازلي | Math | k1–2 | type number | Text |
| patt | الأنماط | Math | a3–2 | choose next picture | **Objects**: apple, ball, fish, sun, flower, car, duck |
| shape | الأشكال الهندسية | Math | a4–2 | name the shape | Code (6 shapes) |
| clock | قراءة الساعة | Math | k2–3 | choose time | Code (clock face) |
| picsort | تصنيف الصور | Senses | a4–1 | drag into "animals / not animals" | **Objects** (all 16) |
| build | تكوين الكلمة من حروفها | Arabic | k2–2 | drag letters to spell the picture's name | **Objects** (all 16) at 120 px |
| dots | تصنيف الحروف | Arabic | k2–1 | sort letters by dots | Text |
| haraka | الحركات القصيرة | Arabic | k2–1 | choose vowel mark | Text |
| first | الصوت الأول في الكلمة | Arabic | a4–1 | tap the picture starting with a letter | **Objects** (all 16) |
| picword | الكلمة المناسبة للصورة | Arabic | k2–2 | choose the word for the picture | **Objects** (all 16) at 150 px |
| sent, wtype, gender, plural, lam, opp | sentence & grammar skills | Arabic | 1–6 | choose | Text |
| shadow | طابق الظل | Senses | a2–a4 | drag picture onto its shadow | **Objects** + auto-generated silhouettes |
| jigsaw | ركّب الصورة | Senses | a3–k1 | rebuild picture from 2–4 vertical strips | **Objects** cut into strips |
| find2 | ابحث عن الشكل الملوّن | Senses | a3–k1 | find shape + colour | Code (shapes × colours) |
| cmpg | قارن المجموعتين | Math | k1–k2 | which group has more | **Objects** repeated, 30 px |
| mskip | العدّ بالقفز | Times | k2–3 | type number | Code (number-line hops) |
| marr | الضرب بالمصفوفات | Times | 2–3 | count an array | **Objects** repeated in rows, **26 px** |
| mtab, mmiss, mfam, mgrid, mflu | times-table skills | Times | 2–5 | type number | Code (finger diagram, grids) / Text |
| madd, mlen, msyl, mfind | long-vowel (madd) reading skills | Arabic | k1–2 | choose / drag syllables | Text (Arabic syllables are font text) |

**17 of 55 activities use illustrations, plus the sticker album:**
- 15 use the object pictures directly;
- 1 uses story scenes with camels or ducks (story);
- 1 uses the coin (word).

---

## 3. Complete illustration inventory

**Categories used below:** Object, Animal, Background/Scene, Icon (UI), Reward, Brand. The app has **no** characters (see §5).

### 3.1 Object and animal pictures: the core set (16)

These 16 are the only illustrations the app loads as image files today. Every one is used in many activities (see the reuse matrix in §4.1). The **Arabic word is fixed by the code**: the picture must clearly be that word, because children spell it, hear its first sound, and match it to the written word.

| Filename | Arabic word (fixed) | Must depict | Type | Letter / length role | Priority |
|---|---|---|---|---|---|
| `duck.png` | بطة | a duck | Animal | starts with ب; 3 letters | Essential |
| `apple.png` | تفاحة | an apple | Object (fruit) | starts with ت; 5 letters | Essential |
| `camel.png` | جمل | a camel | Animal | starts with ج; 3 letters | Essential |
| `fish.png` | سمكة | a fish | Animal | starts with س; 4 letters | Essential |
| `sun.png` | شمس | the sun | Object (nature) | starts with ش; 3 letters | Essential |
| `moon.png` | قمر | the moon (current icon: crescent) | Object (nature) | starts with ق; 3 letters | Essential |
| `ball.png` | كرة | a ball | Object (toy) | starts with ك; 3 letters | Essential |
| `house.png` | بيت | a house | Object (building) | starts with ب; 3 letters | Essential |
| `tree.png` | شجرة | a tree (generic "tree"; current icon is a round leafy tree) | Object (nature) | starts with ش; 4 letters | Essential |
| `car.png` | سيارة | a car | Object (vehicle) | starts with س; 5 letters | Essential |
| `cat.png` | قطة | a cat | Animal | starts with ق; 3 letters | Essential |
| `book.png` | كتاب | a book | Object | starts with ك; 4 letters | Essential |
| `flower.png` | وردة | a flower / rose | Object (nature) | starts with و; 4 letters | Essential |
| `rabbit.png` | أرنب | a rabbit | Animal | starts with أ; 4 letters | Essential |
| `boat.png` | قارب | a boat | Object (vehicle) | starts with ق; 4 letters | Essential |
| `bird.png` | عصفور | a small bird (sparrow) | Animal | starts with ع; 5 letters | Essential |

**Variations needed:** none drawn separately. The code produces every variation itself from the one picture:
- 3 sizes (size skill);
- black silhouette (shadow skill, locked stickers);
- 2–4 vertical strips (jigsaw);
- many repeated copies (count, more, cmpg, marr);
- 85% opacity reference image (jigsaw).

**Animal classification is fixed in code.** `picsort` puts duck, camel, fish, cat, rabbit and bird in "animals"; all other pictures are "not animals". The pictures must not blur this: for example, the ball must not have a face, and the sun or moon must not be drawn as a creature.

### 3.2 Story-scene backgrounds (2)

Used by `story` (addition and subtraction stories, KG2 to grade 2). Today these are drawn in code (`scene()` in app.js) at a 320 × 150 view.

| Filename | Must depict | Animals placed on it by code | Type | Priority |
|---|---|---|---|---|
| `scene-desert.png` | sky, sun, sand dunes | 3–10 camels drawn on top, in rows on the left two-thirds; arriving or leaving camels at the right | Background | Important |
| `scene-pond.png` | sky, sun, grass, a pond | 3–10 ducks drawn on top | Background | Important |

**Constraints:**
- The code places animals on top of the background at fixed positions: two rows of five across the left two-thirds, and a column at the right third.
- The background must stay **calm and uncluttered**, with no other animals or countable objects. Children count the camels or ducks, so any extra countable thing causes wrong answers.
- The code also draws an arrow for "leaving" and dashed circles for "arriving".

**Integration status:** using these files needs a small code change (§8.4).

### 3.3 Interface icons (6)

Today all are inline SVG drawn in code. Replacing them is optional for function, but it unifies the look.

| Filename | Current element | Where it appears | Type | States | Priority |
|---|---|---|---|---|---|
| `icon-star.png` | yellow five-point star | Header stars counter (22 px); correct-answer feedback (54 px) | Icon / Reward | one | Important |
| `icon-speaker.png` | blue loudspeaker (`#spk`) | Every "listen" button, on almost every question (≈ 28–36 px) | Icon (UI) | one (pressed state is done by CSS) | Important |
| `icon-bulb.png` | light bulb in a blue circle (`#bulb`) | "تعلّم بمثال" (learn by example) button | Icon (UI) | one | Important |
| `icon-gem.png` | blue diamond (`#gem`) | "Need easier practice?" skill suggestions after errors (28 px) | Icon (UI) | one | Optional |
| `icon-settings.png` | gear | Header "Settings" button (22 px) | Icon (UI) | one | Optional |
| `coin.png` | generic gold coin (no currency, by design: the app is global) | Word problems: shown after each amount as the money unit, inline with text (≈ 1 em) | Icon / Object | one; **must show no currency symbol, number or country** | Important |

### 3.4 Rewards (1 required, 16 optional)

| Filename | Current element | Where | Type | Priority |
|---|---|---|---|---|
| `badge-mastery.png` | yellow circle with white star, 120 px | Skill mastered view (S6) | Reward | Important |
| `sticker-<object>.png` × 16 (`sticker-duck.png` … `sticker-bird.png`) | Today the album re-uses the 16 object pictures directly | Sticker album (S9), feedback message every 10th correct answer | Reward | Optional (needs owner decision; see §11) |

The **locked sticker** state is generated by code as a black silhouette, so no separate locked image is needed.

### 3.5 Brand images (3, blocked by the name decision)

| Filename | Where | Type | Priority |
|---|---|---|---|
| `app-icon.png` | iPad home screen, App Store, web icons (180/192/512 are generated from it) | Brand | Essential before release, **blocked**: app name not decided |
| `splash.png` | iPad launch screen, light mode | Brand | Essential before release, **blocked** |
| `splash-dark.png` | iPad launch screen, dark mode | Brand | Optional (the app itself has no dark theme) |

The current icon and splash are code-generated placeholders, drawn from the letter «مِ» of the working name «مِران». The product owner has postponed the final name, possibly «نجمة». Do not design these until the name is confirmed.

---

## 4. Interactive learning assets

### 4.1 Reuse matrix: one picture, many activities

✔ = the picture can appear. "All" = random choice from the 16.

| Activity (id) | duck | apple | camel | fish | sun | moon | ball | house | tree | car | cat | book | flower | rabbit | boat | bird |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| name, twin, odd, more, picsort, build, first, picword, shadow, jigsaw, cmpg, marr, sticker album | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| count (counting grid) | ✔ | ✔ | | ✔ | | | ✔ | | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| size (3 sizes) | ✔ | ✔ | | ✔ | | | ✔ | | | ✔ | | | | | | |
| patt (patterns) | ✔ | ✔ | | ✔ | ✔ | | ✔ | | | ✔ | | | ✔ | | | |
| story (on scene) | ✔ | | ✔ | | | | | | | | | | | | | |

**Reuse is total:** 16 pictures serve 15 activities, the story scenes and the album. **No activity needs its own copy** of an object.

### 4.2 Requirements by activity type

| Activity type | Activities | What the picture must survive | Variations needed |
|---|---|---|---|
| **Matching** | twin, name, first, picword | Two copies side by side must look identical. Must be recognisable at 58–150 px. | none |
| **Shadow matching** | shadow | The code turns the picture **completely black** (`filter: brightness(0)`) at 72% opacity. Every non-transparent pixel becomes part of the shadow. The outline alone must identify the object, and the 16 outlines must be clearly **different from each other**. Risky pairs today: ball / apple / sun / moon / flower, which are all roundish. | none (silhouette is automatic) |
| **Drag and drop** | twin, shadow, picsort, build, jigsaw | Shown on 84 × 84 px white tiles with a blue border; dragged by finger. | none |
| **Picture puzzle (jigsaw)** | jigsaw | The square image is cut into **2, 3 or 4 equal vertical strips**, placed left to right. Each strip must contain a recognisable part. The subject should span the **full width**, with different left and right halves. A perfectly symmetric object (ball, sun) gives strips that look alike, which makes the puzzle unsolvable by sight. | none |
| **Sorting** | picsort (animals / not animals) | Animal vs non-animal must be obvious (§3.1). | none |
| **Counting** | count, more, cmpg, marr | Many identical copies in a grid: 52–64 px in count, 34 px in more, 30 px in cmpg, **26 px** in marr. The picture must stay readable and countable at 26 px: a compact, solid shape with no thin parts that vanish, and no extra small items (no second apple, no puddle, no grass tufts) that could be counted. In count, a numbered blue badge overlaps the **top corner** on the reading-start side. | none |
| **Size comparison** | size | Same picture at 44, 80 and 120 px. | none |
| **Patterns** | patt | 6–10 pictures in a row at 58 px. Each object must be distinguishable from the others at a glance. | none |
| **Vocabulary / spelling** | build, picword, first, name | The picture must unambiguously be the Arabic word in §3.1. Example: `flower.png` must read as «وردة», not as a bouquet (باقة); `bird.png` as «عصفور», not a parrot. | none |
| **Shape recognition** | shape, puzzle, find2 | **Code-drawn, no illustrations.** Exact geometry and exact colours are part of the lesson. | n/a |
| **Memory card game** | not in the app | none | none |
| **Reward animations / celebrations** | feedback, sticker message, mastered view | Today these are static: star icon, text, mastery badge. **No animation is required by the code.** Optional lesson videos (MP4) can be attached per skill (§6). | none |

**Total distinct interactive game assets: 16** (the object set). Everything else in the games is code-drawn.

---

## 5. Characters and mascots

**The current application has no characters or mascots.** No screen shows a person, mascot or guide figure.

People appear only as **text**:
- word problems use random first names (عمر، يوسف، سارة، مريم …);
- story problems describe camels and ducks, which are animals from §3.1, not characters.

**Total characters required by the existing app: 0.**

A mascot was suggested in the earlier `docs/ART-BRIEF.md`. That was a proposal, not a requirement, and no screen is built for it. Adding one is a product decision for the owner (see §11). If approved, Claude will add the screens or slots for it, and this document will be updated with the exact poses the code needs.

---

## 6. Technical asset specifications

| Category | Format | Canvas size | Background | Aspect | Static / animated | Special requirements |
|---|---|---|---|---|---|---|
| **Objects/animals** (§3.1) | PNG-24 with alpha | **512 × 512** (1024 accepted; Claude will downscale) | **Transparent, mandatory** | 1:1 exactly | Static | Subject centred, filling ~80–90% of the width (jigsaw). No ground shadow, glow, white outline or halo, because these become part of the black silhouette. No text, letters or numbers. Must stay readable at 26 px. Target ≤ 150 KB per file after compression. |
| **Scenes** (§3.2) | PNG-24 (or JPEG if no transparency is needed) | **1280 × 600** | Opaque | 32:15 (≈ 2.13:1, same as the 320 × 150 layout) | Static | Large calm areas where the code places animals; nothing countable. No text. ≤ 300 KB. |
| **UI icons** (§3.3) | PNG-24 with alpha (SVG also accepted; see note) | **256 × 256** | Transparent | 1:1 | Static | Must read at 22 px. Simple, single shape, no text. |
| **Coin** | PNG-24 with alpha | 256 × 256 | Transparent | 1:1 | Static | Shown at text height (~20–28 px). No currency sign, digits or national symbol. |
| **Mastery badge** | PNG-24 with alpha | 512 × 512 | Transparent | 1:1 | Static | Shown at 120 px. No text. |
| **Stickers** (optional) | PNG-24 with alpha | 512 × 512 | Transparent | 1:1 | Static | Shown at 70 px; locked state is an automatic black silhouette, so the outline must work as a silhouette. |
| **App icon** | PNG-24, **no alpha** | **1024 × 1024** | **Opaque** (Apple rejects transparency) | 1:1 | Static | No text is advised. Apple applies rounded corners itself, so do not draw them. Keep important content inside the central ~80%. |
| **Splash** | PNG-24 | **2732 × 2732** | Opaque | 1:1 | Static | Central content within ~1200 × 1200, because the image is cropped to any iPad shape. Background colour should equal the app background. |
| **Lesson videos** (optional) | MP4, H.264 | 1280 × 720 | n/a | 16:9 | Animated | ≤ 3 MB, ≤ 10 s. No burned-in Arabic text. Named after the skill id, e.g. `madd.mp4`. |

**Note on SVG:** the app is built for SVG and can show vector art sharply at every size. Clean SVG files are welcome for icons and objects. PNG is the default, because image generators output PNG.

**App background colour:** `#fff7ea` (cream), set in code. If the Art Director wants a different background, tell Claude: it is a single code value.

---

## 7. Asset folder structure

The code reads finished object pictures from **one flat folder**. The file pattern is `^[a-z0-9-]+\.png$`: lowercase letters, digits and hyphens only, no subfolders. The script `npm run art` registers only files directly inside `www/img/`. To keep the app working unchanged, use this structure:

```
www/
  img/                       ← shipped with the app; FLAT, read by the code
    duck.png … bird.png      ← §3.1 objects (wired today, appear automatically)
    scene-desert.png         ← §3.2 (needs small code change, §8.4)
    scene-pond.png
    icon-star.png            ← §3.3 / §3.4 (need small code change)
    icon-speaker.png
    icon-bulb.png
    icon-gem.png
    icon-settings.png
    coin.png
    badge-mastery.png
    sticker-duck.png …       ← optional
    art.js                   ← GENERATED by `npm run art`, never edit by hand
  video/                     ← optional lesson videos, `<skill-id>.mp4`
assets/                      ← source images for iOS icon/splash generation
  icon-only.png              ← replaced by the final app icon (1024, opaque)
  splash.png                 ← final splash (2732)
  splash-dark.png
art-source/                  ← RECOMMENDED, not shipped: master files (layered/PSD/SVG/1024 px)
```

The flat-prefix convention (`scene-`, `icon-`, `sticker-`, `badge-`) gives the same organisation as category subfolders without changing the loader. The folders `assets/images/...` suggested in the request do not exist in this project. Introducing them would require code changes and offers no benefit here.

---

## 8. Existing assets audit

### 8.1 Image files in the repository

| File(s) | What it is | Status |
|---|---|---|
| `www/img/` (only `art.js`, listing `ART=[]`) | No illustrations delivered yet | **Missing:** all 16 objects |
| `www/video/` | Empty | Optional |
| `www/icons/icon-180/192/512.png` | Web app icons, code-generated placeholder (letter «مِ» on blue, yellow stars) | **Replace** after the name decision |
| `assets/icon-only.png` (1024) | iOS icon source, same placeholder | **Replace** after the name decision |
| `assets/splash.png`, `assets/splash-dark.png` (2732) | Splash placeholder: «مِ» tile and the word «مِران» on cream | **Replace** after the name decision |
| `ios/App/App/Assets.xcassets/AppIcon…`, `Splash.imageset/*` (10 files) | Copies generated from `assets/` | **Do not edit.** Regenerated automatically. |
| `ios/App/App/public/**` | Build copy of `www/` | **Do not edit.** Regenerated automatically. |
| `backups/v3–v5-backup.html` | Old prototype versions | Not used by the app; ignore |

### 8.2 Built-in vector pictures (inside `www/index.html`)

| Element | Description of current drawing | Status |
|---|---|---|
| `#i-apple` … `#i-bird` (16 symbols) | Simple flat icons. Notable choices: crescent moon; red/white beach ball; small house with a red roof; round green tree; red car; open blue book; pink flower; lilac rabbit face; sailing boat on water; blue bird. | **Reusable as fallback only.** Each is replaced automatically when the matching PNG is delivered, and stays as the fallback if a file is missing. |
| `#spk` speaker, `#bulb` bulb, `#gem` diamond | UI icons | Reusable; optional replacement (§3.3) |
| Header star, feedback star, gear, coin, mastery badge | Inline SVG in `index.html` and `app.js` | Reusable; optional replacement (§3.3–3.4) |
| Story scenes (desert, pond) | Inline SVG in `scene()` | Reusable; replacement is Important (§3.2) |

### 8.3 Visuals that must stay code-drawn (do **not** illustrate)

Their exact geometry, colour or count is the content of the lesson, or they are generated with random values.

| Visual | Why it stays in code |
|---|---|
| Colour dots, 5 named colours: الأحمر `#e5533d`, الأزرق `#3b6fe0`, الأصفر `#ffc93c`, الأخضر `#1f9d66`, البرتقالي `#ff8a3d` | The colour *is* the answer. If the palette changes, Claude changes these values in code. |
| Geometric shapes: circle, square, triangle, rectangle, oval, pentagon, star, heart | Exact geometry is taught, and shapes are shown in random colours. |
| Size cubes, quantity dots, ten-frame | Random counts |
| Clock face | Random times |
| Fraction diagrams, number-line hops, nine-times finger diagram, multiplication grids, mastery grid | Random values |
| Tracing paths (straight, vertical, circle, zigzag, wave, triangle, square) | Touch-tracking needs exact paths |
| **All Arabic letters, syllables, words, numbers and digits** | Always font text: needed for RTL, vowel marks, Eastern/Western digit switching and speech. **Never put text in images.** |
| Progress dial, zone colours, score bars | Data-driven |

### 8.4 Integration gaps found in the code (Claude's work, not the Art Director's)

These do not change what is drawn; they are recorded so nothing is missed during integration. Per the instructions for this audit, **no code was changed**.

1. **PNG sizing gap (must fix before objects ship).**
   - When a PNG exists, the code shows an `<img>` instead of the SVG. In four places the CSS sizes only `svg`, not `img`:
     - the counting grid (`.pics .p`);
     - the pattern row (`.patt`);
     - picture answer buttons (`.opt.ptile`);
     - drag tiles (`.lt.pt`).
   - In those places a 512 px PNG would display too large.
   - Fix: one CSS rule, applied by Claude when the first images arrive.
2. **Story scenes** draw camels and ducks by referencing the SVG symbols directly. They do not yet use `camel.png` / `duck.png` or scene images. This needs a small code change by Claude.
3. **Icons, coin, badge and stickers** are inline SVG today. Each needs a small code change to load its PNG.
4. **App icon and splash** are produced by `scripts/make-icons.js` from HTML. Once final art exists, Claude places the delivered 1024 icon and 2732 splash in `assets/` and regenerates the iOS sets with `npx @capacitor/assets`.

### 8.5 Summary

| | Count |
|---|---|
| Delivered illustrations in use | **0** |
| Built-in vector pictures reusable as fallback | **16 objects + 3 UI symbols + 5 inline SVG elements + 2 code scenes** |
| Placeholders to replace (brand) | **3** source images (icon, splash, splash-dark), which regenerate 13 derived files |
| Missing (required) | **16** objects (Essential) + **9** Important + **3** brand (blocked) |

---

## 9. Master asset checklist

**Required total: 28** (Essential 16, Important 9, brand 3 blocked by the name). **Optional: 18** (2 icons + 16 stickers, at the owner's discretion). No duplicates: every picture is drawn once and reused by the code.

### Essential: wired today, appear in the app as soon as they are uploaded (16)

- [ ] `duck.png`: بطة (appears in 15 activities + story + album)
- [ ] `apple.png`: تفاحة
- [ ] `camel.png`: جمل (also the story scene animal)
- [ ] `fish.png`: سمكة
- [ ] `sun.png`: شمس
- [ ] `moon.png`: قمر
- [ ] `ball.png`: كرة
- [ ] `house.png`: بيت
- [ ] `tree.png`: شجرة
- [ ] `car.png`: سيارة
- [ ] `cat.png`: قطة
- [ ] `book.png`: كتاب
- [ ] `flower.png`: وردة
- [ ] `rabbit.png`: أرنب
- [ ] `boat.png`: قارب
- [ ] `bird.png`: عصفور

### Important: used today as code drawings; each needs a small code change to switch to the image (9)

- [ ] `scene-desert.png`: story background for camels
- [ ] `scene-pond.png`: story background for ducks
- [ ] `icon-star.png`: stars counter and correct-answer star
- [ ] `icon-speaker.png`: listen button
- [ ] `icon-bulb.png`: learn-by-example button
- [ ] `coin.png`: money unit in word problems
- [ ] `badge-mastery.png`: skill-mastered badge
- [ ] `icon-gem.png`: easier-practice suggestion (low visibility; may be moved to Optional)
- [ ] `icon-settings.png`: settings button (low visibility; may be moved to Optional)

> To keep the counts exact: the required total of 28 counts `icon-gem.png` and `icon-settings.png` among these 9 Important items. If the owner moves them to Optional, the required total becomes 26.

### Brand: Essential before App Store release, **blocked until the app name is decided** (3)

- [ ] `app-icon.png`: 1024 × 1024, opaque
- [ ] `splash.png`: 2732 × 2732
- [ ] `splash-dark.png`: 2732 × 2732

### Optional (16)

- [ ] `sticker-duck.png` … `sticker-bird.png`: 16 sticker versions, only if the owner wants album art different from the object pictures

---

## 10. Implementation guidelines

### How images load today

1. **Registration:** after files are added, Claude runs `npm run art`. This writes `www/img/art.js`:
   ```js
   window.ART = ["apple", "duck", ...];
   window.VIDS = [...];
   ```
2. **Display:** in `app.js`, the function `IC(id, size)` does the following:
   - if `id` is in `window.ART`, it outputs `<img class="art" src="img/<id>.png">`;
   - otherwise it outputs the built-in SVG `<use href="#i-<id>">`.

   A missing image never breaks the app.
3. **Jigsaw:** `strip(id, i, n)` puts the same PNG into an SVG viewport and shows the *i*-th of *n* vertical strips. This is why the image must be exactly square.
4. **Silhouettes:** the CSS `filter: brightness(0)` turns the image black. This is why the background must be truly transparent.
5. **Offline:** every image is bundled inside the iPad app. Nothing loads from the internet, and the security policy (`img-src 'self' data: blob:`) forbids external images. **Image links are useless; only files work.**

### Naming rules Claude expects

- **Exactly** the filenames in §9: lowercase English, hyphens only, `.png`. Examples: `duck.png` ✔; `Duck.png`, `duck_v2.png` and `بطة.png` ✘.
- One file per asset. Revisions replace the file under the same name.
- The file id for objects must match the code id: duck, apple, camel, fish, sun, moon, ball, house, tree, car, cat, book, flower, rabbit, boat, bird.

### How ChatGPT should deliver

1. Deliver final PNGs at the sizes in §6. Name each one with its exact filename **before** downloading.
2. The product owner uploads them to GitHub: repository → `www/img` → *Add file → Upload files*. Brand files go to `assets/`, videos to `www/video`.
3. The owner tells Claude «رفعت الصور» ("images uploaded"). Claude then:
   - checks each file: name, square size, alpha channel, file size, silhouette distinctness, and readability at 26 px;
   - fixes the CSS sizing gap (§8.4.1) once;
   - runs `npm run art`, the end-to-end tests, the security check and `npx cap sync ios`;
   - reports any file that fails, with the reason, and asks the Art Director for a corrected file. Claude does **not** edit or redraw it.
4. Deliveries can be partial. Each delivered file replaces its fallback, and the rest keep the built-in drawings.

### What will not change

Delivering art changes no question logic, scoring, levels, speech or layout. Images are swapped in place, at the sizes the code already uses.

---

## 11. Open questions and decisions needed

| # | Question | Who decides | Effect |
|---|---|---|---|
| 1 | **Final app name** («مِران», «نجمة» or another) | Product owner | Blocks app icon and splash |
| 2 | **Mascot or characters?** None exist in the app. Adding one requires new screen space and code. | Product owner, then the Art Director designs | If yes, Claude defines the slots and poses; this document will be updated |
| 3 | **Separate sticker art** or keep re-using the 16 objects? | Product owner / Art Director | 16 optional files |
| 4 | **Vocabulary coverage.** The 16 pictures start with only 10 of the 28 Arabic letters: أ ب ت ج س ش ع ق ك و. The first-sound and spelling activities cannot teach the other 18 letters with pictures. Expanding needs new words chosen by the owner, code changes by Claude, then new pictures. | Product owner | Possibly 18+ new object pictures later |
| 5 | **Interface colours.** The art palette may differ from the code colours: background `#fff7ea`, blue `#3b6fe0`, yellow `#ffc93c`. The 5 teaching colours in §8.3 must remain clearly the named colours. | Art Director, then Claude applies | Code values only |
| 6 | **Animated celebrations.** The app shows static rewards. Animated rewards (Lottie, video, GIF) need code support and a size budget. | Product owner | Optional |
| 7 | **Moon and tree depiction.** The code word is «قمر» (moon) and «شجرة» (tree); the current icons show a crescent and a leafy tree. Any recognisable moon or tree is valid. | Art Director | none |
| 8 | **Dark-mode splash.** The app has no dark theme; iPad shows `splash-dark` only when the device is in dark mode. | Art Director | 1 optional file |
| 9 | **Superseded briefs.** `docs/ART-BRIEF.md` and `docs/VIDEO-BRIEF.md` contain Claude's earlier artistic suggestions (palette, star mascot). | Product owner | Recommend updating or retiring them so they do not conflict with the Art Director |

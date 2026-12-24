// منطق خاتم الأذكار والرسم، بلا أي اعتماد على العتاد.
// نفس هذا الملف يعمل على الخاتم وفي الاختبارات وفي المحاكي.
#pragma once
#include <stdint.h>
#include "bitmaps.h"

static const int SCREEN_W = 72, SCREEN_H = 40;
static const int FB_SIZE = SCREEN_W * SCREEN_H / 8;  // ترتيب SSD1306: كل بايت 8 بكسل عمودية
static const int DHIKR_N = sizeof(ADHKAR) / sizeof(ADHKAR[0]);
static const uint32_t MAX_COUNT = 999999;

static const uint32_t DEBOUNCE_MS = 25;
static const uint32_t HOLD_TOTAL_MS = 600;   // ضغط مطوّل على التبديل: عرض الإجمالي
static const uint32_t HOLD_RESET_MS = 3000;  // استمرار الضغط: تصفير العدّاد الحالي
static const uint32_t IDLE_MS = 15000;       // بعدها تنطفئ الشاشة وينام الخاتم

enum Event : uint8_t {
  EV_DRAW = 1,    // أعد رسم الشاشة
  EV_COUNT = 2,   // تغيّر العدد: احفظه
  EV_SELECT = 4,  // تغيّر الذكر المختار: احفظه
  EV_GOAL = 8,    // اكتمل الهدف: اهتزاز
};

struct Button {
  bool down = false;
  uint32_t changed = 0;
  // تُقبل الضغطة فورًا ثم يُتجاهل ارتداد الزر لفترة قصيرة
  bool update(bool raw, uint32_t now) {
    if (raw == down || now - changed < DEBOUNCE_MS) return false;
    down = raw;
    changed = now;
    return true;
  }
};

struct DhikrRing {
  uint32_t count[DHIKR_N] = {};
  uint32_t total[DHIKR_N] = {};
  int current = 0;

  // aHeld/bHeld: حالة الزرين لحظة الإقلاع. wokeByA: الضغطة التي أيقظت الخاتم هي ضغطة عدّ، فلا نضيّعها.
  uint8_t begin(uint32_t now, bool aHeld, bool bHeld, bool wokeByA) {
    a.down = aHeld;
    b.down = bHeld;
    a.changed = b.changed = lastActivity = now;
    bUsed = true;  // ضغطة التبديل التي أيقظت الخاتم تُظهر الشاشة فقط
    return EV_DRAW | (wokeByA ? add() : 0);
  }

  uint8_t update(uint32_t now, bool aRaw, bool bRaw) {
    uint8_t ev = 0;
    if (b.update(bRaw, now)) {
      lastActivity = now;
      if (b.down) {
        bUsed = didReset = false;
        bSince = now;
      } else {
        if (!bUsed && !showTotal) {
          current = (current + 1) % DHIKR_N;
          ev |= EV_SELECT;
        }
        showTotal = false;
        ev |= EV_DRAW;
      }
    }
    if (a.update(aRaw, now)) {
      lastActivity = now;
      if (a.down) {
        if (b.down) {  // التبديل + العدّ معًا: تراجع عن ضغطة
          bUsed = true;
          showTotal = false;
          ev |= undo();
        } else {
          ev |= add();
        }
      }
    }
    if (b.down && !bUsed && !didReset) {
      held = now - bSince;
      if (held >= HOLD_TOTAL_MS) {
        showTotal = true;
        ev |= EV_DRAW;
      }
      if (held >= HOLD_RESET_MS) {
        count[current] = 0;
        didReset = true;
        showTotal = false;
        bUsed = true;
        ev |= EV_COUNT | EV_DRAW;
      }
    }
    return ev;
  }

  bool anyDown() const { return a.down || b.down; }
  uint32_t idleFor(uint32_t now) const { return now - lastActivity; }

  // نوع الذكر في الأعلى والعدد تحته، ولا شيء غيرهما
  void render(uint8_t* fb) const {
    for (int i = 0; i < FB_SIZE; i++) fb[i] = 0;
    const Bitmap& label = showTotal ? TOTAL_LABEL : ADHKAR[current].name;
    draw(fb, label, (SCREEN_W - label.w) / 2, (16 - label.h) / 2);
    number(fb, showTotal ? total[current] : count[current]);
    if (showTotal) {  // خط يمتلئ تنبيهًا قبل التصفير
      int w = (held - HOLD_TOTAL_MS) * SCREEN_W / (HOLD_RESET_MS - HOLD_TOTAL_MS);
      for (int x = 0; x < w && x < SCREEN_W; x++) pixel(fb, SCREEN_W - 1 - x, SCREEN_H - 1);
    }
  }

 private:
  Button a, b;
  uint32_t bSince = 0, held = 0, lastActivity = 0;
  bool bUsed = false, didReset = false, showTotal = false;

  uint8_t add() {
    if (count[current] >= MAX_COUNT) return 0;
    count[current]++;
    if (total[current] < MAX_COUNT) total[current]++;
    uint16_t t = ADHKAR[current].target;
    return EV_DRAW | EV_COUNT | (t && count[current] % t == 0 ? EV_GOAL : 0);
  }
  uint8_t undo() {
    if (!count[current]) return EV_DRAW;
    count[current]--;
    if (total[current]) total[current]--;
    return EV_DRAW | EV_COUNT;
  }

  static void pixel(uint8_t* fb, int x, int y) {
    if (x >= 0 && x < SCREEN_W && y >= 0 && y < SCREEN_H) fb[x + (y >> 3) * SCREEN_W] |= 1 << (y & 7);
  }
  static void draw(uint8_t* fb, const Bitmap& m, int x0, int y0) {
    for (int y = 0; y < m.h; y++)
      for (int x = 0; x < m.w; x++)
        if (m.bits[y * ((m.w + 7) / 8) + x / 8] >> (7 - x % 8) & 1) pixel(fb, x0 + x, y0 + y);
  }
  static void number(uint8_t* fb, uint32_t n) {
    uint8_t d[6];
    int len = 0;
    do { d[len++] = n % 10; n /= 10; } while (n && len < 6);
    if (!line(fb, BIG, 2, d, len)) line(fb, SMALL, 1, d, len);
  }
  static bool line(uint8_t* fb, const Bitmap* set, int gap, const uint8_t* d, int len) {
    int w = -gap, base = set[1].h;
    for (int i = 0; i < len; i++) w += set[d[i]].w + gap;
    if (w > SCREEN_W) return false;
    int x = (SCREEN_W - w) / 2, y = 17 + (22 - base) / 2;
    for (int i = len - 1; i >= 0; i--) {
      const Bitmap& g = set[d[i]];
      draw(fb, g, x, y + (set[1].base - g.base));
      x += g.w + gap;
    }
    return true;
  }
};

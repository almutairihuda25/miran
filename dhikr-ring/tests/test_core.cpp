// g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined dhikr-ring/tests/test_core.cpp -o /tmp/t && /tmp/t
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <initializer_list>
#include "../firmware/dhikr_core.h"
#define CHECK(c) do { if (!(c)) { printf("FAIL line %d: %s\n", __LINE__, #c); exit(1); } } while (0)

struct Rig {
  DhikrRing r;
  uint32_t t;
  bool a = false, b = false;
  int goals = 0;
  uint8_t seen = 0;
  explicit Rig(uint32_t start = 1000) : t(start) { r.begin(t, false, false, false); run(50); }
  void run(uint32_t ms) { while (ms--) { uint8_t e = r.update(++t, a, b); seen |= e; if (e & EV_GOAL) goals++; } }
  void tapA() { a = true; run(60); a = false; run(60); }
  void tapB() { b = true; run(60); b = false; run(60); }
};

int main() {
  { Rig g; for (int i = 0; i < 66; i++) g.tapA(); CHECK(g.r.count[0] == 66 && g.r.total[0] == 66 && g.goals == 2); }
  { Rig g; g.a = true; g.run(5000); CHECK(g.r.count[0] == 1); }  // الضغط المطوّل يعدّ مرة واحدة
  { Rig g;  // ارتداد الزر عند الضغط والإفلات
    for (int i = 0; i < 8; i++) { g.a = !g.a; g.run(2); }
    g.a = true; g.run(80); CHECK(g.r.count[0] == 1);
    for (int i = 0; i < 9; i++) { g.a = !g.a; g.run(2); }
    g.a = false; g.run(80); CHECK(g.r.count[0] == 1); }
  { Rig g; g.tapA(); g.tapB(); CHECK(g.r.current == 1); g.tapA(); g.tapA();
    CHECK(g.r.count[0] == 1 && g.r.count[1] == 2);  // لكل ذكر عدّاده
    for (int i = 0; i < DHIKR_N - 1; i++) g.tapB();
    CHECK(g.r.current == 0 && g.r.count[0] == 1); }
  { Rig g; g.tapA(); g.tapA(); g.b = true; g.run(1500); g.b = false; g.run(60);
    CHECK(g.r.count[0] == 2 && g.r.current == 0); }  // عرض الإجمالي لا يغيّر شيئًا
  { Rig g; g.tapA(); g.tapA(); g.b = true; g.run(3200); g.b = false; g.run(60);
    CHECK(g.r.count[0] == 0 && g.r.total[0] == 2 && g.r.current == 0); }  // التصفير يُبقي الإجمالي
  { Rig g; g.tapA(); g.tapA(); g.b = true; g.run(100); g.tapA(); g.run(4000); g.b = false; g.run(60);
    CHECK(g.r.count[0] == 1 && g.r.total[0] == 1 && g.r.current == 0); }  // تراجع، بلا تصفير ولا تبديل
  { Rig g; g.b = true; g.run(50); g.tapA(); CHECK(g.r.count[0] == 0 && g.r.total[0] == 0); }
  { DhikrRing r; uint8_t e = r.begin(5, true, false, true);  // الاستيقاظ بزر العدّ يُحسب مرة واحدة
    CHECK(r.count[0] == 1 && (e & EV_COUNT));
    for (uint32_t t = 6; t < 300; t++) r.update(t, t < 150, false);
    CHECK(r.count[0] == 1); }
  { DhikrRing r; r.begin(5, false, true, false);  // الاستيقاظ بزر التبديل لا يبدّل
    for (uint32_t t = 6; t < 300; t++) r.update(t, false, t < 150);
    CHECK(r.current == 0); }
  { Rig g(0xFFFFFF00u); for (int i = 0; i < 10; i++) g.tapA(); CHECK(g.r.count[0] == 10); }  // التفاف millis
  { Rig g; g.r.count[0] = g.r.total[0] = MAX_COUNT; g.tapA(); CHECK(g.r.count[0] == MAX_COUNT); }
  { Rig g; g.tapA(); g.run(100); CHECK(g.r.idleFor(g.t) < 200); g.run(IDLE_MS); CHECK(g.r.idleFor(g.t) >= IDLE_MS); }
  { // كل الأعداد والأنواع تُرسم داخل الشاشة، والأعداد المختلفة تبدو مختلفة
    DhikrRing r; uint8_t f1[FB_SIZE + 1], f2[FB_SIZE + 1]; f1[FB_SIZE] = f2[FB_SIZE] = 0xA5;
    for (int i = 0; i < DHIKR_N; i++) { r.current = i;
      for (uint32_t n : {0u, 9u, 10u, 99u, 444u, 9999u, 44444u, 444444u, 999998u}) {
        r.count[i] = n; r.render(f1); r.count[i] = n + 1; r.render(f2); CHECK(memcmp(f1, f2, FB_SIZE)); } }
    CHECK(f1[FB_SIZE] == 0xA5 && f2[FB_SIZE] == 0xA5); }
  puts("all core tests passed");
}

// يصرّف نواة الخاتم نفسها إلى WebAssembly ليشغّلها المحاكي
#include "../firmware/dhikr_core.h"
#define API extern "C" __attribute__((visibility("default")))
static DhikrRing ring;
static uint8_t fb[FB_SIZE];
API uint8_t* frame() { ring.render(fb); return fb; }
API int begin(uint32_t now, int a, int b, int wokeByA) { return ring.begin(now, a, b, wokeByA); }
API int update(uint32_t now, int a, int b) { return ring.update(now, a, b); }
API int size() { return DHIKR_N; }
API int current() { return ring.current; }
API void select(int i) { if (i >= 0 && i < DHIKR_N) ring.current = i; }
API int id(int i) { return ADHKAR[i].id; }
API uint32_t count(int i) { return ring.count[i]; }
API uint32_t total(int i) { return ring.total[i]; }
API void restore(int i, uint32_t c, uint32_t t) { ring.count[i] = c; ring.total[i] = t; }
API uint32_t idle(uint32_t now) { return ring.idleFor(now); }
API uint32_t idleLimit() { return IDLE_MS; }

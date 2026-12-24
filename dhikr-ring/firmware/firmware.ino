// خاتم الأذكار: ESP32-C3 مع شاشة OLED ‏0.42 بوصة (72x40)
// المطلوب: نواة esp32 الإصدار 4.0.0 أو أحدث، ومكتبة U8g2. التوصيل وطريقة الرفع في README.md
#include <Arduino.h>
#include <Preferences.h>
#include <U8g2lib.h>
#include <Wire.h>
#include <driver/gpio.h>
#include <driver/usb_serial_jtag.h>
#include <esp_sleep.h>
#include "dhikr_core.h"

// زرا العدّ والتبديل يجب أن يكونا على GPIO0..GPIO5: هي وحدها توقظ C3 من النوم العميق
static const int PIN_COUNT = 0, PIN_MODE = 1;  // كل زر بين الطرف وGND
static const int PIN_SDA = 5, PIN_SCL = 6;
static const int PIN_MOTOR = 10;  // محرك الاهتزاز عبر ترانزستور، وليس مباشرة
static const bool FLIP_SCREEN = false;  // true لقلب الشاشة 180 درجة عند لبس الخاتم على اليد الأخرى

U8G2_SSD1306_72X40_ER_F_HW_I2C screen(U8G2_R0, U8X8_PIN_NONE, PIN_SCL, PIN_SDA);
Preferences store;
DhikrRing ring;
bool screenOn = true;
uint32_t motorOffAt = 0;
bool motorOn = false;

static bool pressed(int pin) { return digitalRead(pin) == LOW; }

static const char* key(char kind, int i) {
  static char k[8];
  snprintf(k, sizeof k, "%c%u", kind, ADHKAR[i].id);
  return k;
}

static void buzz(uint32_t ms) {
  digitalWrite(PIN_MOTOR, HIGH);
  motorOn = true;
  motorOffAt = millis() + ms;
}

static void handle(uint8_t ev) {
  int i = ring.current;
  // الحفظ عند كل ضغطة: NVS توزّع الكتابة على الذاكرة، فلا يضيع العدد لو فرغت البطارية فجأة
  if (ev & EV_COUNT) {
    store.putUInt(key('c', i), ring.count[i]);
    store.putUInt(key('t', i), ring.total[i]);
  }
  if (ev & EV_SELECT) store.putUInt("cur", ADHKAR[i].id);
  if (ev & EV_GOAL) buzz(350);
  else if (ev & EV_SELECT) buzz(40);
  if (ev) {
    if (!screenOn) { screen.setPowerSave(0); screenOn = true; }
    ring.render(screen.getBufferPtr());
    screen.sendBuffer();
  }
}

static void deepSleep() {
  digitalWrite(PIN_MOTOR, LOW);
  store.end();
  // ألغِ مؤقّت النوم الخفيف أولًا، وإلا أيقظ الخاتم من نومه العميق
  esp_sleep_disable_wakeup_source(ESP_SLEEP_WAKEUP_ALL);
  esp_sleep_enable_gpio_wakeup_on_hp_periph_powerdown((1ULL << PIN_COUNT) | (1ULL << PIN_MODE), ESP_GPIO_WAKEUP_GPIO_LOW);
  esp_deep_sleep_start();
}

void setup() {
  bool wokeByCount = (esp_sleep_get_wakeup_causes() & (1UL << ESP_SLEEP_WAKEUP_GPIO)) &&
                     (esp_sleep_get_gpio_wakeup_status() & (1ULL << PIN_COUNT));
  pinMode(PIN_COUNT, INPUT_PULLUP);
  pinMode(PIN_MODE, INPUT_PULLUP);
  pinMode(PIN_MOTOR, OUTPUT);
  digitalWrite(PIN_MOTOR, LOW);
  setCpuFrequencyMhz(80);
  delayMicroseconds(50);  // حتى تستقر مقاومات الرفع قبل القراءة

  store.begin("dhikr", false);
  uint32_t cur = store.getUInt("cur", ADHKAR[0].id);
  for (int i = 0; i < DHIKR_N; i++) {
    ring.count[i] = store.getUInt(key('c', i), 0);
    ring.total[i] = store.getUInt(key('t', i), 0);
    if (ADHKAR[i].id == cur) ring.current = i;
  }
  uint8_t ev = ring.begin(millis(), pressed(PIN_COUNT), pressed(PIN_MODE), wokeByCount);

  screen.setBusClock(400000);
  screen.begin();
  screen.setFlipMode(FLIP_SCREEN);
  screen.setContrast(90);
  handle(ev);

  gpio_wakeup_enable((gpio_num_t)PIN_COUNT, GPIO_INTR_LOW_LEVEL);
  gpio_wakeup_enable((gpio_num_t)PIN_MODE, GPIO_INTR_LOW_LEVEL);
  esp_sleep_enable_gpio_wakeup();
}

void loop() {
  handle(ring.update(millis(), pressed(PIN_COUNT), pressed(PIN_MODE)));

  uint32_t now = millis();
  if (motorOn && (int32_t)(now - motorOffAt) >= 0) { digitalWrite(PIN_MOTOR, LOW); motorOn = false; }

  uint32_t idle = ring.idleFor(now);
  if (idle >= IDLE_MS && screenOn) { screen.setPowerSave(1); screenOn = false; }

  // لا نوم أثناء ضغط زر أو اهتزاز، ولا أثناء توصيل USB حتى يبقى الرفع ممكنًا
  if (ring.anyDown() || motorOn || usb_serial_jtag_is_connected()) { delay(5); return; }
  if (idle >= IDLE_MS) deepSleep();
  // نوم خفيف بين الضغطات: الشاشة تبقى مضاءة ويستيقظ المعالج فور الضغط
  esp_sleep_enable_timer_wakeup((uint64_t)(IDLE_MS - idle) * 1000);
  esp_light_sleep_start();
}

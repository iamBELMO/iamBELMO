// BELMO ESP | ESP32-C5 DevKit V2.0 | oled
#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 screen(128,64,&Wire,-1);
void setup(){Wire.begin(2,3);if(!screen.begin(SSD1306_SWITCHCAPVCC,0x3C,true,false))while(true)delay(100);}
void loop(){screen.clearDisplay();screen.setTextColor(SSD1306_WHITE);screen.setTextSize(2);screen.setCursor(0,0);screen.println("BELMO");screen.print(millis()/1000);screen.println(" s");screen.display();delay(250);}

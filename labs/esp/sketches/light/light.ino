// BELMO ESP | ESP32-C5 DevKit V2.0 | light
#include <Arduino.h>
void setup(){pinMode(6,OUTPUT);pinMode(10,INPUT_PULLUP);}
void loop(){digitalWrite(6,digitalRead(10)==LOW);delay(20);}

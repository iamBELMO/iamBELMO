// BELMO ESP | ESP32-C5 DevKit V2.0 | range
#include <Arduino.h>
const int TRIG=0, ECHO=1, threshold=25;
int readCm(){
  digitalWrite(TRIG,LOW); delayMicroseconds(3);
  digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  unsigned long us=pulseIn(ECHO,HIGH,25000);
  return us>=116 && us<=23200 ? us/58 : -1;
}
void sonar(){pinMode(TRIG,OUTPUT); digitalWrite(TRIG,LOW); pinMode(ECHO,INPUT);}
void setup(){Serial.begin(115200); sonar();}
void loop(){Serial.println(readCm()); delay(150);}

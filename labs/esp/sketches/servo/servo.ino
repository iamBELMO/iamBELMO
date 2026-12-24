// BELMO ESP | ESP32-C5 DevKit V2.0 | servo
#include <Arduino.h>
constexpr int servoPin=8;
void angle(int degrees){ledcWrite(servoPin,map(constrain(degrees,0,180),0,180,819,1638));}
void setup(){
 Serial.begin(115200); 
 if(!ledcAttach(servoPin,50,14)){Serial.println("PWM unavailable");while(true)delay(100);}
 angle(90);
}
void loop(){
 if(Serial.available()){int c=Serial.read(); if(c==49)angle(45); if(c==50)angle(90); if(c==51)angle(135);} delay(10);
}

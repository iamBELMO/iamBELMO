// BELMO ESP | ESP32-C5 DevKit V2.0 | gate
#include <Arduino.h>
const int TRIG=0, ECHO=1, threshold=25;
int readCm(){
  digitalWrite(TRIG,LOW); delayMicroseconds(3);
  digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  unsigned long us=pulseIn(ECHO,HIGH,25000);
  return us>=116 && us<=23200 ? us/58 : -1;
}
void sonar(){pinMode(TRIG,OUTPUT); digitalWrite(TRIG,LOW); pinMode(ECHO,INPUT);}
constexpr int servoPin=8;
void angle(int degrees){ledcWrite(servoPin,map(constrain(degrees,0,180),0,180,819,1638));}
void setup(){
 Serial.begin(115200); sonar();
 if(!ledcAttach(servoPin,50,14)){Serial.println("PWM unavailable");while(true)delay(100);}
 angle(90);
}
void loop(){
 int cm=readCm(); Serial.println(cm); if(cm>0)angle(cm<threshold?135:45); delay(150);
}

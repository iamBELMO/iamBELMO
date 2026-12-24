# ROS2 Practical Labs — Weeks 3 and 4
Jadara University — Artificial Intelligence and Robotics

المشروع للتدريب العملي على ROS2 Lyrical أو Jazzy على Ubuntu/WSL2 أو Linux.
لا يحتاج روبوت حقيقي. المسافات والحركة افتراضية، ولا يوجد تحكم بمحرك حقيقي.
الدليل الأصلي للأسبوعين 3 و4 يطلب Publisher/Subscriber ثم Service/Parameter/Action واختبارات النجاح والفشل والإلغاء. أسماء العقد والحدود العددية هنا اختيارات تنفيذية.

## أول مرة — Build
فك الضغط في Home تبع Ubuntu، ثم افتح Terminal:
```bash
cd ~/BELMO_ROS2_LAB
bash 01_build.sh
```
هذا يبني حزمتي belmo_lab_interfaces وbelmo_robot_lab داخل نفس المجلد. لا يعدل مشاريعك السابقة.
لا تستخدم sudo لتشغيل ROS. لا تشغل الأسبوعين بنفس الوقت.

## التجربة 3
Terminal 1:
```bash
cd ~/BELMO_ROS2_LAB
bash 02_week3.sh
```
اتركه مفتوحًا. تتغير المسافة كل ثانية. إذا المسافة أقل من أو تساوي 0.50 متر، الحالة DANGER؛ غير ذلك SAFE.
Terminal 2:
```bash
cd ~/BELMO_ROS2_LAB
bash 06_test_week3.sh
```
الأمر يفحص العقد والمواضيع ويسجل القراءات الفعلية في evidence/week3_test.log.
يمكن كذلك تشغيل:
```bash
source env.sh
ros2 topic echo /distance
```
أوقف echo بـ Ctrl+C قبل كتابة الأمر التالي:
```bash
ros2 topic echo /safety_status
```
Terminal 3 (الرسم):
```bash
cd ~/BELMO_ROS2_LAB
bash 05_graph.sh
```
اختر Nodes/Topics (all) من القائمة، واضغط Refresh عند الحاجة، وألغِ Hide dead sinks لو لم يظهر /safety_status.
خذ صورًا للتيرمينال الأول، والفحص والـGraph. لا تسلم أمثلة متوقعة على أنها نتائج منفذة.

المخطط:
distance_sensor -> /distance (std_msgs/msg/Float32) -> obstacle_detector -> /safety_status (std_msgs/msg/String)
الرسائل عبر callback، والـsensor يستخدم timer للنشر.
تعديل للأسبوع 3: في تيرمينال جديد افعل البيئة ثم جرب:
```bash
source env.sh
ros2 param set /obstacle_detector safety_distance 0.9
```
لاحظ تحول قراءة 0.85 m من SAFE إلى DANGER. إعادة الحد: 0.5.

## التجربة 4
سكر تشغيل الأسبوع 3 بـCtrl+C في Terminal 1، وسكر Graph إذا لزم.
Terminal 1:
```bash
cd ~/BELMO_ROS2_LAB
bash 03_week4.sh
```
Terminal 2:
```bash
cd ~/BELMO_ROS2_LAB
bash 04_test_week4.sh
```
اختبار آلي على السيرفر الحقيقي بعد تشغيله: reset، parameter، نجاح، فشل، إلغاء. النتائج تُحفظ في evidence/week4_test.log.
المسافة في الأسبوع 4 ثابتة لتسهيل إعادة الاختبارات، ويمكن تغييرها بمعامل fixed_distance.

## أوامر التجربة 4 يدويًا (بديل عن الاختبار الآلي)
في Terminal 2:
```bash
source env.sh
ros2 service list -t
ros2 service call /reset std_srvs/srv/Trigger '{}'
ros2 param set /obstacle_detector safety_distance 0.7
ros2 param get /obstacle_detector safety_distance
ros2 action list -t
ros2 action info /move_robot
ros2 interface show belmo_lab_interfaces/action/MoveRobot
```
نجاح المهمة (انتظر 3 ثوان بعد تغيير المسافة):
```bash
ros2 param set /distance_sensor fixed_distance 1.2
sleep 3
ros2 action send_goal /move_robot belmo_lab_interfaces/action/MoveRobot "{steps: 10}" --feedback
```
فشل بسبب عائق:
```bash
ros2 param set /distance_sensor fixed_distance 0.2
sleep 3
ros2 action send_goal /move_robot belmo_lab_interfaces/action/MoveRobot "{steps: 10}" --feedback
```
إلغاء أثناء مهمة جارية:
```bash
ros2 param set /distance_sensor fixed_distance 1.2
sleep 3
ros2 run belmo_robot_lab motion_client --steps 20 --cancel-after 2
```
المتوقع: SUCCEEDED وABORTED وCANCELED على الترتيب. الخادم يرفض المهام المتزامنة أو عدد الخطوات خارج 1–100.
الخدمة /reset تصفر عدادات القراءات والتحذيرات، ولا تلغي حماية الروبوت. مسافة الأمان Parameter بوحدة متر. الحركة الافتراضية تتوقف عند DANGER أو غياب بيانات أمان حديثة.

Graph: شغل bash 05_graph.sh من Terminal ثالث. الـGraph يعرض Topics؛ استخدم action info وservice list لإثبات الـAction والـService.

## التسليم
Week 3: ملفات Python، سجل Topic echo، مخطط الاتصالات، صور التنفيذ.
Week 4: ملفات Service/Parameter/Action، سجل حالات النجاح والفشل والإلغاء، وصور التنفيذ.
راجع مطلوب الدكتور قبل التسليم وأضف أي مخرجات إضافية يطلبها.
اختبارات المنطق المحلية لا تثبت تشغيل ROS2. التنفيذ على جهاز الطالب مطلوب لتوثيق النتائج الحقيقية.

# BELMO SKYFORGE — دليل التشغيل والعرض

إعداد: Mohammad Belal Zaqaibeh — إشراف: Dr. Saleem

هذه نسخة وادي الفيضان التعليمية لمحاكاة الإغاثة والبحث غير المسلّح. تحتوي عالم Godot ثلاثي الأبعاد، 30 مجسّم درون متحرك، كاميرا متابعة وكاميرا RGB محاكية، مختبر خوارزميات، وتكامل ROS2 اختياري. المشروع مستقل عن BELMO CITY ولا يستبدل ملفاته.

## 1. فك الملف أولًا

بعد تنزيل `SKYFORGE_FLOOD_2.0.zip` إلى Downloads:

```bash
cd ~/Downloads
unzip -n SKYFORGE_FLOOD_2.0.zip
cd SKYFORGE_FLOOD
bash TEST.sh
bash RUN.sh
```

لا تشغّل أوامر المشروع من مجلد المنزل. يجب أن تكون داخل المجلد الذي يحتوي RUN.sh.

المتطلبات: Python 3.12 وGodot 4. لا يحتاج التشغيل المستقل pip أو تثبيت ROS من جديد. اختُبرت هذه الحزمة مع Godot 4.7.2. يفحص السكربت godot4 ثم godot ثم نسخة Flatpak الموجودة. لإعادة استخدام محرك من مشروع سابق:

```bash
GODOT_BIN=/absolute/path/to/Godot bash RUN.sh
```

إذا لم يوجد المحرك، ينهي السكربت التشغيل ويعطي رابط التنزيل الرسمي: https://godotengine.org/download/linux/ . لا ينزّل أو يستبدل برامج تلقائيًا.

## 2. توزيع بلاغات الفيضان

الوادي يمتد 4 × 4 كم. من OPS اضغط START FLOOD RESPONSE. القائد D01 يوزّع 29 بلاغًا على الوحدات المتاحة حسب الدور. اختر رقم بلاغ لتظهر الوحدة المسؤولة والمرحلة، ثم FOLLOW ASSIGNED UNIT لمتابعتها أو VIEW INCIDENT SITE لزيارة الموقع. البلاغ ينتقل من QUEUED إلى ASSIGNED ثم ON SITE ثم COMPLETE. اضغط H للعودة إلى المشهد الواسع.

لتشرح دور القائد عمليًا، اضغط RESET واختر D01 من FLEET، ثم عطّله في OPS قبل بدء السيناريو. تبدأ البلاغات بالانتظار. أعد تفعيل D01 وراقب توزيعها وسجل التكليف. خوارزمية التوزيع موجودة في godot/RescueLeader.gd وتعمل داخل المحاكي.

### بقية أدوات العرض

| الزر أو المفتاح | الوظيفة |
|---|---|
| START FLOOD RESPONSE | تشغيل حركة استعراضية للدرونات إلى ستة مواقع إغاثة وفحص |
| PAUSE / Space | تجميد زمن المحاكاة والحركة الاستعراضية |
| RESET | إعادة الوحدات إلى المهابط؛ الاحتفاظ بسجل الأحداث السابق |
| 1x / 2x / 4x | تسريع زمن العرض |
| FLEET ثم رقم الدرون | اختيار إحدى الوحدات الثلاثين |
| F / TRACK | متابعة الدرون المختار |
| ONBOARD | الانتقال إلى كاميرا على الدرون |
| H / OVERVIEW | العودة للنظرة العامة |
| G / FREE CAMERA | كاميرا حرة؛ WASD للحركة وQ/E للارتفاع |
| ضغط يمين الماوس والسحب | دوران الكاميرا؛ تغيير الاتجاه في الوضع الحر |
| ضغط وسط الماوس والسحب | تحريك مركز النظر |
| عجلة الماوس | تقريب وإبعاد في وضعي النظرة العامة والمتابعة |
| F11 | ملء الشاشة |
| DAY / NIGHT | تغيير إضاءة البيئة |
| MARK SELECTED UNAVAILABLE | تجميد وحدة استعراضية أو استعادتها؛ لا توجد إعادة تخطيط طيران |
| SAVE CAMERA FRAME | حفظ صورة فعلية من كاميرا المحاكي |
| LAB / RUN ANALYTICS | تنفيذ مختبر البيانات الاصطناعية بالإعدادات المختارة |
| EXPORT | تصدير JSON وCSV وتقرير Markdown داخل reports |

صور الكاميرا تُحفظ افتراضيًا في:

`~/.local/share/godot/app_userdata/BELMO SKYFORGE | Kestrel Valley Flood Rescue/camera_frames/`

ويظهر المسار الفعلي في سجل الواجهة. صور المختبر المرفقة في `evidence/` ملتقطة من التطبيق نفسه، وليست صورًا مولّدة.

## 3. ماذا تنفّذ الخوارزميات؟

| المنهج | التنفيذ الفعلي وحدوده |
|---|---|
| FIFO | طابور خدمة في مستودع إغاثة افتراضي؛ الأقدم أولًا |
| Priority Scheduling | نفس الطلبات ونفس عدد منافذ الخدمة، مع أولوية للطلبات العاجلة؛ لا يقطع خدمة بدأت بالفعل |
| Monte Carlo | تكرار المقارنة ببذور مختلفة وعرض المتوسط وفاصل ثقة تقريبي 95% |
| DBSCAN | تجميع نقاط بلاغات اصطناعية وعزل النقاط الضوضائية |
| MAD | كشف قراءات حساسات اصطناعية شاذة باستخدام الوسيط؛ ليس Isolation Forest |
| Bayesian Inference | تحديث احتمال من ملاحظات اصطناعية وفق نموذج حساسية ونوعية مفترض؛ يفترض الاستقلال الشرطي |
| OLS Regression | ملاءمة خط لعينات اصطناعية واستخراج الميل والانحياز وRMSE |
| Pareto Analysis | تحديد البدائل غير المهيمن عليها لمعيارين مصغّرين |
| Sensitivity Analysis | مقارنة أثر تغيير عدد منافذ خدمة المستودع |
| Brightness Threshold | حساب نسبة البكسلات المضيئة من صورة كاميرا المحاكي الفعلية |
| Frame Difference | حساب تغير الإضاءة بين صورتين لنفس الكاميرا؛ يُعاد خط الأساس عند تغيير الدرون |

التحليل البصري بسيط وليس نموذج تعلم عميق لكشف الضرر. قياسات الكاميرا تختلف عن عينات المختبر الاصطناعية المستقلة. نتيجة الطابور لا تقيس كفاءة الطيران أو توزيع الدرونات.

قد تقلل الأولوية انتظار الحالات العاجلة وتزيد انتظار الحالات غير العاجلة؛ لا ندّعي أنها أفضل في جميع المعايير. المقارنة تستخدم طلبات متطابقة لكل زوج FIFO/Priority.

## 4. التشغيل مع ROS2 Jazzy

التبعيات التالية عادةً موجودة ضمن ROS2 Jazzy. إذا أبلغ البناء عن نقص، ثبّت المطلوب فقط:

```bash
sudo apt install python3-colcon-common-extensions ros-jazzy-rosidl-default-generators ros-jazzy-diagnostic-msgs ros-jazzy-std-srvs
```

من مجلد المشروع:

```bash
bash BUILD_ROS.sh
bash RUN_ROS.sh
```

المشروع يبني workspace مستقلًا داخل `ros_ws/`، ولا يغيّر workspace السابق ولا bashrc. ينقل BUILD_ROS.sh نسخة من خوارزميات المختبر إلى الحزمة لتثبيتها عبر colcon؛ المصدر الأساسي هو skyforge/analytics.py.

التيرمينال الثاني:

```bash
cd ~/Downloads/SKYFORGE_FLOOD
source /opt/ros/jazzy/setup.bash
source ros_ws/install/setup.bash
bash INSPECT_ROS.sh
ros2 topic echo /skyforge/d01/state --once
ros2 node info /skyforge_telemetry
ros2 topic info /skyforge/fleet --verbose
ros2 param get /skyforge_telemetry api_url
```

إذا استعملت مكانًا آخر لفك الملف، عدّل أمر cd فقط. يجب تحميل setup.bash في كل تيرمينال جديد؛ وإلا قد تظهر `ros2: command not found`.

## 5. النودز والاتصالات

عند تشغيل ROS mode ينشئ البرنامج 34 نود حقيقية:

- skyforge_telemetry: ينقل حالات المحاكاة من المسجّل إلى `/skyforge/fleet`، وينشر تشخيص الاتصال.
- ثلاثون status_mirror تحت namespaces من `/skyforge/d01` إلى `/skyforge/d30`: تشترك في fleet وتنشر حالة الوحدة الخاصة بها. هذه مرايا تليمترية وليست متحكمات طيران.
- skyforge_inspection_lab: يشترك في fleet وينشر نتائج المختبر.
- skyforge_experiments: خادم Action لتجارب طابور الخدمة الاصطناعي.
- skyforge_graph_monitor: يقرأ ROS graph الفعلي ويرسله إلى الواجهة.

تبويب ROS يرسم الاتصالات المرصودة بالفعل، مع تجميع المرايا الثلاثين بصريًا. بقية قائمة النودز والحواف موجودة تحته. وضع التشغيل المستقل يعرض `ROS 2 NOT RUNNING` ولا يختلق نودز متصلة.

## 6. Topics وServices وAction

```bash
ros2 topic echo /skyforge/diagnostics --once
ros2 topic echo /skyforge/lab_results --once
ros2 service call /skyforge/pause_demo std_srvs/srv/SetBool '{data: true}'
ros2 service call /skyforge/pause_demo std_srvs/srv/SetBool '{data: false}'
ros2 service call /skyforge/export_report std_srvs/srv/Trigger '{}'
ros2 action info /skyforge/run_experiment
ros2 interface show skyforge_interfaces/action/RunExperiment
ros2 action send_goal /skyforge/run_experiment skyforge_interfaces/action/RunExperiment '{seed: 42, trials: 50}' --feedback
```

الأكشن ينفذ تجربة بيانات طويلة ويعيد النتائج والتقدم؛ لا يوجه الدرونات. يقبل 1..200 تكرار، ويدعم الإلغاء عبر Action client. السكربت التالي يتحقق فعليًا من نجاح الأكشن وتغذيته الراجعة وإلغائه ورفض المدخل غير الصالح، إضافة إلى التوبكس والسيرفس:

```bash
python3 tests/ros_acceptance.py
```

شغّله في التيرمينال الثاني بينما RUN_ROS.sh يعمل. يُخرج `ROS_ACCEPTANCE PASSED` فقط بعد نجاح الفحوص. لا يكفي الضغط Ctrl+C على CLI لإثبات إلغاء الهدف على الخادم؛ الفحص يستعمل cancel_goal_async صراحة.

## 7. أين الكود؟

```bash
bash OPEN_CODE.sh
```

- `godot/Main.gd`: العالم والمجسمات والكاميرا والواجهة والحركة الاستعراضية وتحليل RGB البسيط.
- `godot/RosGraph.gd`: رسم الاتصالات الفعلية المجمعة.
- `skyforge/analytics.py`: الخوارزميات والإحصاء.
- `skyforge/server.py`: المسجّل والتقارير وHTTP المحلي.
- `ros_ws/src/skyforge_ros/skyforge_ros/nodes.py`: نودز ROS والسيرفس والأكشن.
- `ros_ws/src/skyforge_interfaces/action/RunExperiment.action`: تعريف الأكشن.

## 8. ما المنفذ وما الذي لم ينفذ؟

المنفذ: عالم ثلاثي الأبعاد إجرائي، 30 وحدة مرئية، مسارات عرض محددة، كاميرا ومتابعة وصور، مختبر خوارزميات، تقارير، وحزم ROS جاهزة للبناء والفحص على Jazzy.

غير المنفذ في هذه النسخة: ديناميكا طيران عالية الدقة، تخطيط طيران ذاتي، SLAM، تجنب اصطدام مضمون، إعادة تخصيص مهام الطيران، محاكاة انتشار لاسلكي، تدريب شبكات عصبية، أو وصل بطائرات حقيقية. لا توجد قدرات تسليح أو تخفٍّ أو مقاومة تشويش.

البيئة الاختبارية لم تحتو ROS2؛ لذلك فحوص ROS الحية لم تُشغّل فيها. راجع VERIFICATION.md للأدلة وحدود الاختبار. مستوى الرسوم إجرائي، ولا يطابق الصورة التخيلية الفوتوغرافية السابقة. الأداء على جهازك يُقاس بعد التشغيل؛ لا يوجد وعد بعدد إطارات محدد.

## 9. عرض عملي في ثلاث دقائق

1. START، ثم FLEET واختيار D13، ثم TRACK وONBOARD.
2. H للنظرة العامة، ثم DAY/NIGHT وPAUSE.
3. LAB: قارن FIFO وPriority بنفس seed، ثم غيّر seed وأعد التجربة.
4. شاهد DBSCAN وقراءات MAD، ثم EXPORT وافتح ملفات الأدلة.
5. عند تشغيل ROS افتح تبويب ROS والتيرمينال الثاني، واعرض التوبك ثم السيرفس ثم الأكشن.

الجملة الدقيقة للشرح: «هذا مختبر محاكاة ثلاثي الأبعاد؛ حركة الطيران فيه استعراضية، بينما خوارزميات التحليل وتجارب المستودع تنفّذ فعليًا، وROS ينقل الحالات ويعرض الخدمات والأكشن عند تشغيله».

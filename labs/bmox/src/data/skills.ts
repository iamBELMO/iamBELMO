export type SkillOption = { slug: string; name: string; nameAr: string; category: string };

export const SKILL_OPTIONS: SkillOption[] = [
  {
    "slug": "communication",
    "name": "Communication",
    "nameAr": "التواصل",
    "category": "Professional"
  },
  {
    "slug": "teamwork",
    "name": "Teamwork",
    "nameAr": "العمل الجماعي",
    "category": "Professional"
  },
  {
    "slug": "professional-writing",
    "name": "Professional Writing",
    "nameAr": "الكتابة المهنية",
    "category": "Professional"
  },
  {
    "slug": "presentation",
    "name": "Presentation",
    "nameAr": "العرض والتقديم",
    "category": "Professional"
  },
  {
    "slug": "critical-thinking",
    "name": "Critical Thinking",
    "nameAr": "التفكير النقدي",
    "category": "Professional"
  },
  {
    "slug": "time-management",
    "name": "Time Management",
    "nameAr": "إدارة الوقت",
    "category": "Professional"
  },
  {
    "slug": "patient-assessment",
    "name": "Patient Assessment",
    "nameAr": "تقييم المريض",
    "category": "Healthcare"
  },
  {
    "slug": "clinical-documentation",
    "name": "Clinical Documentation",
    "nameAr": "التوثيق السريري",
    "category": "Healthcare"
  },
  {
    "slug": "infection-prevention",
    "name": "Infection Prevention",
    "nameAr": "الوقاية من العدوى",
    "category": "Healthcare"
  },
  {
    "slug": "patient-education",
    "name": "Patient Education",
    "nameAr": "تثقيف المرضى",
    "category": "Healthcare"
  },
  {
    "slug": "laboratory-techniques",
    "name": "Laboratory Techniques",
    "nameAr": "تقنيات المختبر",
    "category": "Science"
  },
  {
    "slug": "sample-analysis",
    "name": "Sample Analysis",
    "nameAr": "تحليل العينات",
    "category": "Science"
  },
  {
    "slug": "rehabilitation",
    "name": "Rehabilitation",
    "nameAr": "التأهيل",
    "category": "Healthcare"
  },
  {
    "slug": "nutrition-assessment",
    "name": "Nutrition Assessment",
    "nameAr": "التقييم التغذوي",
    "category": "Healthcare"
  },
  {
    "slug": "medication-review",
    "name": "Medication Review",
    "nameAr": "مراجعة الأدوية",
    "category": "Healthcare"
  },
  {
    "slug": "dental-assistance",
    "name": "Dental Assistance",
    "nameAr": "المساعدة في طب الأسنان",
    "category": "Healthcare"
  },
  {
    "slug": "lesson-planning",
    "name": "Lesson Planning",
    "nameAr": "تخطيط الدروس",
    "category": "Education"
  },
  {
    "slug": "classroom-management",
    "name": "Classroom Management",
    "nameAr": "إدارة الصف",
    "category": "Education"
  },
  {
    "slug": "student-assessment",
    "name": "Student Assessment",
    "nameAr": "تقييم الطلبة",
    "category": "Education"
  },
  {
    "slug": "inclusive-education",
    "name": "Inclusive Education",
    "nameAr": "التعليم الدامج",
    "category": "Education"
  },
  {
    "slug": "early-childhood-learning",
    "name": "Early Childhood Learning",
    "nameAr": "تعليم الطفولة المبكرة",
    "category": "Education"
  },
  {
    "slug": "legal-research",
    "name": "Legal Research",
    "nameAr": "البحث القانوني",
    "category": "Legal"
  },
  {
    "slug": "contract-drafting",
    "name": "Contract Drafting",
    "nameAr": "صياغة العقود",
    "category": "Legal"
  },
  {
    "slug": "legal-writing",
    "name": "Legal Writing",
    "nameAr": "الكتابة القانونية",
    "category": "Legal"
  },
  {
    "slug": "regulatory-compliance",
    "name": "Regulatory Compliance",
    "nameAr": "الامتثال التنظيمي",
    "category": "Legal"
  },
  {
    "slug": "islamic-studies-research",
    "name": "Islamic Studies Research",
    "nameAr": "البحث في العلوم الشرعية",
    "category": "Legal"
  },
  {
    "slug": "bookkeeping",
    "name": "Bookkeeping",
    "nameAr": "مسك الدفاتر",
    "category": "Finance"
  },
  {
    "slug": "budgeting",
    "name": "Budgeting",
    "nameAr": "إعداد الموازنات",
    "category": "Finance"
  },
  {
    "slug": "financial-reporting",
    "name": "Financial Reporting",
    "nameAr": "إعداد التقارير المالية",
    "category": "Finance"
  },
  {
    "slug": "auditing",
    "name": "Auditing",
    "nameAr": "التدقيق",
    "category": "Finance"
  },
  {
    "slug": "economic-analysis",
    "name": "Economic Analysis",
    "nameAr": "التحليل الاقتصادي",
    "category": "Finance"
  },
  {
    "slug": "proofreading",
    "name": "Proofreading",
    "nameAr": "التدقيق اللغوي",
    "category": "Humanities"
  },
  {
    "slug": "interpretation",
    "name": "Interpretation",
    "nameAr": "الترجمة الفورية",
    "category": "Humanities"
  },
  {
    "slug": "archival-research",
    "name": "Archival Research",
    "nameAr": "البحث الأرشيفي",
    "category": "Humanities"
  },
  {
    "slug": "heritage-documentation",
    "name": "Heritage Documentation",
    "nameAr": "توثيق التراث",
    "category": "Humanities"
  },
  {
    "slug": "cataloguing",
    "name": "Cataloguing",
    "nameAr": "الفهرسة",
    "category": "Humanities"
  },
  {
    "slug": "survey-design",
    "name": "Survey Design",
    "nameAr": "تصميم الاستبيانات",
    "category": "Social Sciences"
  },
  {
    "slug": "qualitative-research",
    "name": "Qualitative Research",
    "nameAr": "البحث النوعي",
    "category": "Social Sciences"
  },
  {
    "slug": "community-outreach",
    "name": "Community Outreach",
    "nameAr": "التواصل المجتمعي",
    "category": "Social Sciences"
  },
  {
    "slug": "case-management",
    "name": "Case Management",
    "nameAr": "إدارة الحالة",
    "category": "Social Sciences"
  },
  {
    "slug": "policy-analysis",
    "name": "Policy Analysis",
    "nameAr": "تحليل السياسات",
    "category": "Social Sciences"
  },
  {
    "slug": "experimental-design",
    "name": "Experimental Design",
    "nameAr": "تصميم التجارب",
    "category": "Science"
  },
  {
    "slug": "statistical-analysis",
    "name": "Statistical Analysis",
    "nameAr": "التحليل الإحصائي",
    "category": "Science"
  },
  {
    "slug": "laboratory-safety",
    "name": "Laboratory Safety",
    "nameAr": "السلامة المخبرية",
    "category": "Science"
  },
  {
    "slug": "field-sampling",
    "name": "Field Sampling",
    "nameAr": "أخذ العينات الميدانية",
    "category": "Science"
  },
  {
    "slug": "crop-management",
    "name": "Crop Management",
    "nameAr": "إدارة المحاصيل",
    "category": "Agriculture"
  },
  {
    "slug": "soil-water-analysis",
    "name": "Soil & Water Analysis",
    "nameAr": "تحليل التربة والمياه",
    "category": "Agriculture"
  },
  {
    "slug": "food-quality-control",
    "name": "Food Quality Control",
    "nameAr": "ضبط جودة الغذاء",
    "category": "Agriculture"
  },
  {
    "slug": "animal-care",
    "name": "Animal Care",
    "nameAr": "رعاية الحيوانات",
    "category": "Agriculture"
  },
  {
    "slug": "irrigation-management",
    "name": "Irrigation Management",
    "nameAr": "إدارة الري",
    "category": "Agriculture"
  },
  {
    "slug": "guest-relations",
    "name": "Guest Relations",
    "nameAr": "علاقات الضيوف",
    "category": "Tourism & Hospitality"
  },
  {
    "slug": "tour-planning",
    "name": "Tour Planning",
    "nameAr": "تخطيط الرحلات",
    "category": "Tourism & Hospitality"
  },
  {
    "slug": "event-planning",
    "name": "Event Planning",
    "nameAr": "تنظيم الفعاليات",
    "category": "Tourism & Hospitality"
  },
  {
    "slug": "food-hygiene",
    "name": "Food Hygiene",
    "nameAr": "نظافة وسلامة الأغذية",
    "category": "Tourism & Hospitality"
  },
  {
    "slug": "technical-drawing",
    "name": "Technical Drawing",
    "nameAr": "الرسم الهندسي",
    "category": "Engineering"
  },
  {
    "slug": "site-supervision",
    "name": "Site Supervision",
    "nameAr": "الإشراف الميداني",
    "category": "Engineering"
  },
  {
    "slug": "quantity-surveying",
    "name": "Quantity Surveying",
    "nameAr": "حساب الكميات",
    "category": "Engineering"
  },
  {
    "slug": "safety-inspection",
    "name": "Safety Inspection",
    "nameAr": "فحص السلامة",
    "category": "Engineering"
  },
  {
    "slug": "visual-storytelling",
    "name": "Visual Storytelling",
    "nameAr": "السرد البصري",
    "category": "Design"
  },
  {
    "slug": "illustration",
    "name": "Illustration",
    "nameAr": "الرسم التوضيحي",
    "category": "Design"
  },
  {
    "slug": "photography",
    "name": "Photography",
    "nameAr": "التصوير الفوتوغرافي",
    "category": "Design"
  },
  {
    "slug": "interviewing",
    "name": "Interviewing",
    "nameAr": "إجراء المقابلات",
    "category": "Marketing"
  },
  {
    "slug": "media-production",
    "name": "Media Production",
    "nameAr": "الإنتاج الإعلامي",
    "category": "Marketing"
  },
  {
    "slug": "campaign-planning",
    "name": "Campaign Planning",
    "nameAr": "تخطيط الحملات",
    "category": "Marketing"
  },
  {
    "slug": "python",
    "name": "Python",
    "nameAr": "بايثون",
    "category": "Programming"
  },
  {
    "slug": "pytorch",
    "name": "PyTorch",
    "nameAr": "PyTorch",
    "category": "AI"
  },
  {
    "slug": "tensorflow",
    "name": "TensorFlow",
    "nameAr": "TensorFlow",
    "category": "AI"
  },
  {
    "slug": "scikit-learn",
    "name": "scikit-learn",
    "nameAr": "scikit-learn",
    "category": "AI"
  },
  {
    "slug": "computer-vision",
    "name": "Computer Vision",
    "nameAr": "الرؤية الحاسوبية",
    "category": "AI"
  },
  {
    "slug": "nlp",
    "name": "NLP",
    "nameAr": "معالجة اللغة الطبيعية",
    "category": "AI"
  },
  {
    "slug": "llms",
    "name": "Large Language Models",
    "nameAr": "النماذج اللغوية الكبيرة",
    "category": "AI"
  },
  {
    "slug": "data-analysis",
    "name": "Data Analysis",
    "nameAr": "تحليل البيانات",
    "category": "Data"
  },
  {
    "slug": "sql",
    "name": "SQL",
    "nameAr": "SQL",
    "category": "Data"
  },
  {
    "slug": "ros2",
    "name": "ROS 2",
    "nameAr": "ROS 2",
    "category": "Robotics"
  },
  {
    "slug": "robotics",
    "name": "Robotics",
    "nameAr": "الروبوتات",
    "category": "Robotics"
  },
  {
    "slug": "embedded-systems",
    "name": "Embedded Systems",
    "nameAr": "الأنظمة المدمجة",
    "category": "Engineering"
  },
  {
    "slug": "cpp",
    "name": "C++",
    "nameAr": "C++",
    "category": "Programming"
  },
  {
    "slug": "java",
    "name": "Java",
    "nameAr": "جافا",
    "category": "Programming"
  },
  {
    "slug": "csharp",
    "name": "C#",
    "nameAr": "C#",
    "category": "Programming"
  },
  {
    "slug": "javascript",
    "name": "JavaScript",
    "nameAr": "جافاسكريبت",
    "category": "Programming"
  },
  {
    "slug": "typescript",
    "name": "TypeScript",
    "nameAr": "TypeScript",
    "category": "Programming"
  },
  {
    "slug": "react",
    "name": "React",
    "nameAr": "React",
    "category": "Frontend"
  },
  {
    "slug": "react-native",
    "name": "React Native",
    "nameAr": "React Native",
    "category": "Mobile"
  },
  {
    "slug": "nodejs",
    "name": "Node.js",
    "nameAr": "Node.js",
    "category": "Backend"
  },
  {
    "slug": "fastapi",
    "name": "FastAPI",
    "nameAr": "FastAPI",
    "category": "Backend"
  },
  {
    "slug": "linux",
    "name": "Linux",
    "nameAr": "لينكس",
    "category": "Engineering"
  },
  {
    "slug": "git",
    "name": "Git",
    "nameAr": "Git",
    "category": "Engineering"
  },
  {
    "slug": "docker",
    "name": "Docker",
    "nameAr": "Docker",
    "category": "Cloud & DevOps"
  },
  {
    "slug": "aws",
    "name": "AWS",
    "nameAr": "AWS",
    "category": "Cloud & DevOps"
  },
  {
    "slug": "microsoft-excel",
    "name": "Microsoft Excel",
    "nameAr": "مايكروسوفت إكسل",
    "category": "Business"
  },
  {
    "slug": "power-bi",
    "name": "Power BI",
    "nameAr": "Power BI",
    "category": "Data"
  },
  {
    "slug": "accounting",
    "name": "Accounting",
    "nameAr": "المحاسبة",
    "category": "Business"
  },
  {
    "slug": "financial-analysis",
    "name": "Financial Analysis",
    "nameAr": "التحليل المالي",
    "category": "Business"
  },
  {
    "slug": "project-management",
    "name": "Project Management",
    "nameAr": "إدارة المشاريع",
    "category": "Business"
  },
  {
    "slug": "operations-management",
    "name": "Operations Management",
    "nameAr": "إدارة العمليات",
    "category": "Business"
  },
  {
    "slug": "sales",
    "name": "Sales",
    "nameAr": "المبيعات",
    "category": "Business"
  },
  {
    "slug": "digital-marketing",
    "name": "Digital Marketing",
    "nameAr": "التسويق الرقمي",
    "category": "Marketing"
  },
  {
    "slug": "human-resources",
    "name": "Human Resources",
    "nameAr": "الموارد البشرية",
    "category": "Business"
  },
  {
    "slug": "customer-service",
    "name": "Customer Service",
    "nameAr": "خدمة العملاء",
    "category": "Business"
  },
  {
    "slug": "autocad",
    "name": "AutoCAD",
    "nameAr": "AutoCAD",
    "category": "Engineering"
  },
  {
    "slug": "solidworks",
    "name": "SolidWorks",
    "nameAr": "SolidWorks",
    "category": "Engineering"
  },
  {
    "slug": "matlab",
    "name": "MATLAB",
    "nameAr": "MATLAB",
    "category": "Engineering"
  },
  {
    "slug": "arduino",
    "name": "Arduino",
    "nameAr": "Arduino",
    "category": "Engineering"
  },
  {
    "slug": "plc",
    "name": "PLC Programming",
    "nameAr": "برمجة PLC",
    "category": "Engineering"
  },
  {
    "slug": "circuit-design",
    "name": "Circuit Design",
    "nameAr": "تصميم الدوائر",
    "category": "Engineering"
  },
  {
    "slug": "mechanical-design",
    "name": "Mechanical Design",
    "nameAr": "التصميم الميكانيكي",
    "category": "Engineering"
  },
  {
    "slug": "civil-engineering",
    "name": "Civil Engineering",
    "nameAr": "الهندسة المدنية",
    "category": "Engineering"
  },
  {
    "slug": "quality-assurance",
    "name": "Quality Assurance",
    "nameAr": "ضمان الجودة",
    "category": "Operations"
  },
  {
    "slug": "figma",
    "name": "Figma",
    "nameAr": "Figma",
    "category": "Design"
  },
  {
    "slug": "ui-ux-design",
    "name": "UI/UX Design",
    "nameAr": "تصميم تجربة وواجهة المستخدم",
    "category": "Design"
  },
  {
    "slug": "graphic-design",
    "name": "Graphic Design",
    "nameAr": "التصميم الجرافيكي",
    "category": "Design"
  },
  {
    "slug": "content-writing",
    "name": "Content Writing",
    "nameAr": "كتابة المحتوى",
    "category": "Communication"
  },
  {
    "slug": "video-editing",
    "name": "Video Editing",
    "nameAr": "تحرير الفيديو",
    "category": "Creative"
  },
  {
    "slug": "translation",
    "name": "Translation",
    "nameAr": "الترجمة",
    "category": "Communication"
  },
  {
    "slug": "research",
    "name": "Research",
    "nameAr": "البحث",
    "category": "Professional"
  },
  {
    "slug": "teaching",
    "name": "Teaching",
    "nameAr": "التدريس",
    "category": "Education"
  },
  {
    "slug": "curriculum-design",
    "name": "Curriculum Design",
    "nameAr": "تصميم المناهج",
    "category": "Education"
  },
  {
    "slug": "nursing-care",
    "name": "Nursing Care",
    "nameAr": "الرعاية التمريضية",
    "category": "Healthcare"
  },
  {
    "slug": "pharmacy-practice",
    "name": "Pharmacy Practice",
    "nameAr": "الممارسة الصيدلانية",
    "category": "Healthcare"
  }
];

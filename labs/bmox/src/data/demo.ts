import { Candidate, Job, Project } from '@/types';

export const jobs: Job[] = [
  {
    id: 'junior-ai-engineer',
    source: 'preview',
    locationSlug: 'amman',
    specializationSlug: 'artificial-intelligence',
    company: 'Nexora Labs',
    companyInitials: 'NL',
    companyColor: '#315EF5',
    title: 'Junior AI Engineer',
    location: 'Amman, Jordan',
    workMode: 'Hybrid',
    type: 'Full-time',
    salary: 'JOD 750–950',
    match: 92,
    posted: '2h ago',
    skills: ['Python', 'PyTorch', 'Computer Vision'],
    description:
      'Join a small applied AI team building practical vision systems for logistics and smart infrastructure across Jordan.',
    titleAr: 'مهندس ذكاء اصطناعي مبتدئ',
    descriptionAr:
      'انضم إلى فريق ذكاء اصطناعي تطبيقي يبني أنظمة رؤية عملية للخدمات اللوجستية والبنية التحتية الذكية في الأردن.',
    responsibilities: [
      'Prototype and evaluate computer vision models',
      'Prepare datasets and reproducible experiments',
      'Collaborate with mobile and backend engineers',
    ],
    requirements: [
      'Strong Python fundamentals',
      'One deployed machine learning project',
      'Clear technical communication in English',
    ],
    responsibilitiesAr: [
      'بناء وتقييم نماذج الرؤية الحاسوبية',
      'إعداد مجموعات البيانات وتجارب قابلة لإعادة التنفيذ',
      'التعاون مع مهندسي تطبيقات الهاتف والخوادم',
    ],
    requirementsAr: [
      'أساس قوي في لغة Python',
      'مشروع واحد على الأقل لتعلم الآلة تم نشره',
      'قدرة واضحة على التواصل التقني باللغة الإنجليزية',
    ],
    insight:
      'Your computer vision projects and Python evidence strongly match this role. Add one Docker proof item to improve your score.',
    verified: true,
  },
  {
    id: 'robotics-software-engineer',
    source: 'preview',
    locationSlug: 'irbid',
    specializationSlug: 'robotics-automation',
    company: 'Atlas Robotics',
    companyInitials: 'AR',
    companyColor: '#0E8B78',
    title: 'Robotics Software Engineer',
    location: 'Irbid, Jordan',
    workMode: 'On-site',
    type: 'Full-time',
    salary: 'JOD 800–1,100',
    match: 88,
    posted: 'Today',
    skills: ['ROS 2', 'C++', 'Linux'],
    description:
      'Build reliable software for indoor mobile robots, from sensor integration to navigation and field testing.',
    titleAr: 'مهندس برمجيات روبوتات',
    descriptionAr:
      'طوّر برمجيات موثوقة للروبوتات المتنقلة الداخلية، من دمج المستشعرات إلى الملاحة والاختبار الميداني.',
    responsibilities: [
      'Integrate sensors and ROS 2 packages',
      'Test navigation behavior on real hardware',
      'Document system decisions and field results',
    ],
    requirements: [
      'Experience with Linux and Git',
      'Understanding of robotics fundamentals',
      'Working knowledge of C++ or Python',
    ],
    responsibilitiesAr: [
      'دمج المستشعرات وحزم ROS 2',
      'اختبار سلوك الملاحة على أجهزة حقيقية',
      'توثيق قرارات النظام ونتائج الاختبارات',
    ],
    requirementsAr: [
      'خبرة في Linux وGit',
      'فهم أساسيات علم الروبوتات',
      'معرفة عملية بلغة C++ أو Python',
    ],
    insight:
      'Your robotics degree and hardware projects are highly relevant. ROS 2 verification would move this match above 90%.',
    verified: true,
  },
  {
    id: 'computer-vision-intern',
    source: 'preview',
    locationSlug: 'amman',
    specializationSlug: 'machine-learning',
    company: 'VectorGrid',
    companyInitials: 'VG',
    companyColor: '#DF7B32',
    title: 'Computer Vision Intern',
    location: 'Remote · Jordan',
    workMode: 'Remote',
    type: 'Internship',
    salary: 'JOD 300–400',
    match: 84,
    posted: '1d ago',
    skills: ['OpenCV', 'Python', 'Data Labeling'],
    description:
      'Support a remote research team working on lightweight visual inspection models for edge devices.',
    titleAr: 'متدرب رؤية حاسوبية',
    descriptionAr:
      'ساند فريق بحث عن بُعد يعمل على نماذج فحص بصري خفيفة للأجهزة الطرفية.',
    responsibilities: [
      'Clean and label image datasets',
      'Run baseline experiments',
      'Summarize findings for weekly reviews',
    ],
    requirements: [
      'Basic OpenCV experience',
      'Comfort with Python notebooks',
      'Availability for a three-month internship',
    ],
    responsibilitiesAr: [
      'تنظيف مجموعات بيانات الصور وتصنيفها',
      'تشغيل التجارب الأساسية',
      'تلخيص النتائج للمراجعات الأسبوعية',
    ],
    requirementsAr: [
      'خبرة أساسية في OpenCV',
      'الراحة في استخدام دفاتر Python',
      'التفرغ لتدريب مدته ثلاثة أشهر',
    ],
    insight:
      'Your portfolio shows the right foundations. A short dataset-quality case study would strengthen your evidence.',
    verified: true,
  },
  {
    id: 'ml-operations-associate',
    source: 'preview',
    locationSlug: 'amman',
    specializationSlug: 'cloud-devops',
    company: 'Finora Systems',
    companyInitials: 'FS',
    companyColor: '#2E6FD3',
    title: 'ML Operations Associate',
    location: 'Amman, Jordan',
    workMode: 'Hybrid',
    type: 'Full-time',
    salary: 'JOD 700–900',
    match: 79,
    posted: '2d ago',
    skills: ['Docker', 'APIs', 'Monitoring'],
    description:
      'Help move machine learning services from experiments into secure, observable production workflows.',
    titleAr: 'مساعد عمليات تعلم الآلة',
    descriptionAr:
      'ساهم في نقل خدمات تعلم الآلة من مرحلة التجارب إلى بيئات إنتاج آمنة وقابلة للمراقبة.',
    responsibilities: [
      'Package model services and APIs',
      'Monitor inference quality and reliability',
      'Improve deployment documentation',
    ],
    requirements: [
      'Python API experience',
      'Basic Docker knowledge',
      'Interest in production ML systems',
    ],
    responsibilitiesAr: [
      'تجهيز خدمات النماذج وواجهات API',
      'مراقبة جودة الاستدلال وموثوقيته',
      'تحسين وثائق النشر والتشغيل',
    ],
    requirementsAr: [
      'خبرة في بناء واجهات API باستخدام Python',
      'معرفة أساسية بـDocker',
      'اهتمام بأنظمة تعلم الآلة في بيئات الإنتاج',
    ],
    insight:
      'Your API background matches, while production deployment evidence is currently the largest skills gap.',
    verified: true,
  },
];

export const projects: Project[] = [
  {
    id: 'autonomous-rover',
    title: 'Autonomous Campus Rover',
    category: 'Robotics & Computer Vision',
    year: '2026',
    description:
      'A ROS-based rover that maps indoor spaces, avoids obstacles, and follows mission waypoints.',
    skills: ['ROS 2', 'Python', 'OpenCV'],
    proofCount: 5,
    verified: true,
    accent: '#315EF5',
  },
  {
    id: 'edge-inspection',
    title: 'Edge Defect Detection',
    category: 'Applied AI',
    year: '2026',
    description:
      'A lightweight vision pipeline for detecting surface defects on resource-constrained hardware.',
    skills: ['PyTorch', 'ONNX', 'FastAPI'],
    proofCount: 4,
    verified: true,
    accent: '#0E8B78',
  },
];

export const candidates: Candidate[] = [
  {
    id: 'mohammad',
    name: 'Mohammad B.',
    initials: 'MB',
    title: 'AI & Robotics Engineer',
    location: 'Irbid',
    match: 94,
    proofScore: 86,
    skills: ['Python', 'ROS 2', 'Computer Vision'],
  },
  {
    id: 'sara',
    name: 'Sara A.',
    initials: 'SA',
    title: 'Machine Learning Engineer',
    location: 'Amman',
    match: 91,
    proofScore: 89,
    skills: ['Python', 'NLP', 'FastAPI'],
  },
  {
    id: 'yazan',
    name: 'Yazan K.',
    initials: 'YK',
    title: 'Data & AI Developer',
    location: 'Zarqa',
    match: 87,
    proofScore: 82,
    skills: ['SQL', 'Python', 'Power BI'],
  },
];

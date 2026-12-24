import type { Job } from "@/types";
export type Pair = [string, string];
export const say = (value: Pair, ar: boolean) => value[ar ? 1 : 0];
export type Mission = {
  id: string;
  field: string;
  title: Pair;
  brief: Pair;
  deliverables: Pair[];
  rubric: Pair[];
  minutes: number;
};
export const MISSIONS: Mission[] = [
  {
    id: "brief",
    field: "all",
    title: [
      "Turn a vague request into a clear brief",
      "حوّل طلبًا مبهمًا إلى خطة واضحة",
    ],
    minutes: 25,
    brief: [
      "A fictional team asks you to improve a service in your field in two weeks with 150 JOD. Choose a non-sensitive example. There are no supplied user interviews: label assumptions rather than inventing research.",
      "فريق افتراضي يطلب تحسين خدمة في مجالك خلال أسبوعين بميزانية 150 دينارًا. اختر مثالًا غير حساس. لا توجد مقابلات مستخدمين جاهزة: وضّح افتراضاتك بدل اختراع بحث.",
    ],
    deliverables: [
      [
        "Define the problem and who experiences it.",
        "عرّف المشكلة ومن يتأثر بها.",
      ],
      [
        "List three questions, a scope and what is excluded.",
        "اكتب ثلاثة أسئلة ونطاق العمل وما يستثنيه.",
      ],
      [
        "Allocate the budget, assign milestones and define one measurable success criterion.",
        "وزّع الميزانية وحدد المراحل ومعيار نجاح قابلًا للقياس.",
      ],
    ],
    rubric: [
      ["Is the problem specific?", "هل المشكلة محددة؟"],
      ["Are assumptions explicitly labelled?", "هل الافتراضات واضحة؟"],
      [
        "Does the budget total at most 150 JOD?",
        "هل مجموع الميزانية لا يتجاوز 150 دينارًا؟",
      ],
      [
        "Can someone verify your success criterion?",
        "هل يمكن التحقق من معيار النجاح؟",
      ],
    ],
  },
  {
    id: "ledger",
    field: "business",
    title: [
      "Reconcile a small business ledger",
      "راجع سجلًا ماليًا لمشروع صغير",
    ],
    minutes: 35,
    brief: [
      "Fictional opening cash: 600 JOD. Cash sales: 420. Rent: 180. Materials: 95. The 95-JOD receipt was entered twice. A 60-JOD customer invoice remains unpaid. Counted cash: 745. Prepare an internal cash reconciliation, not tax advice.",
      "رصيد نقدي افتراضي أول المدة: 600 دينار. مبيعات نقدية: 420. إيجار: 180. مواد: 95. سُجل إيصال المواد مرتين. فاتورة عميل بقيمة 60 لم تُدفع. النقد المعدود: 745. جهّز تسوية نقدية داخلية، وليس استشارة ضريبية.",
    ],
    deliverables: [
      ["Show the corrected cash calculation.", "اعرض حساب النقد بعد التصحيح."],
      [
        "Separate the receivable from cash and explain the discrepancy.",
        "افصل الذمم عن النقد وفسّر الفرق.",
      ],
      [
        "Propose two controls that prevent duplicate entries.",
        "اقترح إجراءين يمنعان تكرار القيد.",
      ],
    ],
    rubric: [
      [
        "Correct expected cash is 745 JOD.",
        "النقد المتوقع الصحيح 745 دينارًا.",
      ],
      [
        "The unpaid invoice is not cash received.",
        "الفاتورة غير المدفوعة ليست نقدًا مستلمًا.",
      ],
      [
        "Explain the duplicate 95-JOD entry.",
        "فسّر القيد المكرر بقيمة 95 دينارًا.",
      ],
      [
        "Controls are specific and practical.",
        "الإجراءات محددة وقابلة للتطبيق.",
      ],
    ],
  },
  {
    id: "campaign",
    field: "marketing",
    title: ["Plan a local launch campaign", "خطط لحملة إطلاق محلية"],
    minutes: 40,
    brief: [
      "A fictional stationery shop in Irbid has 120 JOD for a seven-day student campaign. It has no reliable conversion history. Build a test plan without invented results or guaranteed sales.",
      "مكتبة افتراضية في إربد لديها 120 دينارًا لحملة طلابية مدتها سبعة أيام. لا يوجد سجل موثوق للتحويلات. صمّم تجربة بدون نتائج مختلقة أو مبيعات مضمونة.",
    ],
    deliverables: [
      [
        "Choose an audience and write two Arabic messages.",
        "حدد الجمهور واكتب رسالتين بالعربية.",
      ],
      [
        "Allocate 120 JOD across tests and explain your choices.",
        "وزّع 120 دينارًا على التجارب وفسّر الاختيارات.",
      ],
      [
        "Define a measurement method and a stop/continue rule.",
        "حدد طريقة القياس وقاعدة للإيقاف أو الاستمرار.",
      ],
    ],
    rubric: [
      ["One clearly defined audience.", "جمهور محدد بوضوح."],
      ["The budget adds up.", "مجموع الميزانية صحيح."],
      [
        "A measurable outcome, not just impressions.",
        "نتيجة قابلة للقياس تتجاوز المشاهدات.",
      ],
      [
        "Assumptions are separate from observations.",
        "فصل الافتراضات عن الملاحظات.",
      ],
    ],
  },
  {
    id: "lesson",
    field: "education",
    title: [
      "Design an inclusive mini lesson",
      "صمّم درسًا قصيرًا يراعي الفروق",
    ],
    minutes: 30,
    brief: [
      "Design a 20-minute lesson explaining fractions to a fictional class of 25 students with mixed prior knowledge. There is a whiteboard but no internet. Do not include identifiable student information.",
      "صمّم درسًا مدته 20 دقيقة لشرح الكسور لصف افتراضي من 25 طالبًا بمعارف متفاوتة. توجد سبورة ولا يوجد إنترنت. لا تستخدم بيانات طلاب حقيقيين.",
    ],
    deliverables: [
      [
        "State a learning objective and a quick starting check.",
        "حدد هدف تعلم وفحصًا سريعًا للمعرفة السابقة.",
      ],
      [
        "Allocate 20 minutes and include a hands-on activity.",
        "وزّع الدقائق العشرين وأضف نشاطًا عمليًا.",
      ],
      [
        "Write an exit question and a support/extension option.",
        "اكتب سؤال ختام وخيار دعم وخيار توسّع.",
      ],
    ],
    rubric: [
      ["The objective can be observed.", "الهدف قابل للملاحظة."],
      ["Timing totals 20 minutes.", "التوقيت مجموعه 20 دقيقة."],
      [
        "Support does not exclude struggling learners.",
        "الدعم يشمل من يحتاج مساعدة.",
      ],
      [
        "The exit question tests the stated objective.",
        "سؤال الختام يقيس الهدف المحدد.",
      ],
    ],
  },
];
export type PlanStep = { id: string; title: Pair; detail: Pair };
const normal = (s: string) => s.normalize("NFKC").toLocaleLowerCase().trim();
export function preparationPlan(job: Job | null, skills: string[]): PlanStep[] {
  const known = new Set(skills.map(normal));
  const missing = [
    ...new Map(
      (job?.skills ?? [])
        .filter((s) => normal(s) && !known.has(normal(s)))
        .map((s) => [normal(s), s.trim()]),
    ).values(),
  ].slice(0, 8);
  return [
    {
      id: "read",
      title: ["Understand the role", "افهم الفرصة"],
      detail: job
        ? [
            `Read the published requirements for ${job.title}. Mark essential requirements and questions to ask ${job.company}.`,
            `اقرأ متطلبات ${job.titleAr || job.title} وحدد الشروط الأساسية والأسئلة التي ستسألها لشركة ${job.company}.`,
          ]
        : [
            "Choose a target role and record the requirements you want to practise.",
            "اختر دورًا مستهدفًا وسجّل المتطلبات التي تريد التدرب عليها.",
          ],
    },
    ...missing.map((skill) => ({
      id: `skill:${normal(skill)}`,
      title: [`Prepare evidence: ${skill}`, `جهّز دليلًا: ${skill}`] as Pair,
      detail: [
        "This listed skill is not in your profile. Check whether you already have it, practise an example and record evidence. This is not a qualification judgement.",
        "هذه المهارة المدرجة غير موجودة بملفك. تحقق إن كنت تمتلكها، وتدرب على مثال وسجّل دليلًا. هذا ليس حكمًا على أهليتك.",
      ] as Pair,
    })),
    {
      id: "practice",
      title: ["Complete a practical task", "أنجز مهمة عملية"],
      detail: [
        "Choose a lab mission, write your solution and review it against the published checklist.",
        "اختر مهمة من المختبر واكتب حلّك وراجعه وفق المعايير المعلنة.",
      ],
    },
    {
      id: "interview",
      title: ["Rehearse your examples", "تدرّب على أمثلتك"],
      detail: [
        "Practise explaining your own contribution, results and limitations.",
        "تدرّب على شرح مساهمتك الشخصية والنتائج وحدود تجربتك.",
      ],
    },
    {
      id: "apply",
      title: ["Review before applying", "راجع قبل التقديم"],
      detail: [
        "Check facts, documents and availability. Training is optional and does not restrict applications.",
        "راجع المعلومات والمرفقات والتفرغ. التدريب اختياري ولا يمنع التقديم.",
      ],
    },
  ];
}
export function interviewQuestions(
  job: Job | null,
): { id: string; text: Pair; hint: Pair }[] {
  return [
    {
      id: "intro",
      text: job
        ? [
            `Why this ${job.title} opportunity at ${job.company}?`,
            `لماذا فرصة ${job.titleAr || job.title} في ${job.company}؟`,
          ]
        : [
            "What role are you preparing for, and why?",
            "ما الدور الذي تستعد له، ولماذا؟",
          ],
      hint: [
        "Connect one published requirement to a genuine example from your experience.",
        "اربط متطلبًا معلنًا بمثال حقيقي من تجربتك.",
      ],
    },
    {
      id: "evidence",
      text: [
        `Describe a time you used ${job?.skills[0] || "a relevant skill"}.`,
        `صف موقفًا استخدمت فيه ${job?.skills[0] || "مهارة مرتبطة بالدور"}.`,
      ],
      hint: [
        "Situation → task → your actions → result. A study project is valid; label it honestly.",
        "الموقف ← المهمة ← إجراءاتك ← النتيجة. مشروع الدراسة مثال مناسب؛ وضّح طبيعته بصدق.",
      ],
    },
    {
      id: "challenge",
      text: [
        "Tell me about a mistake or a difficult decision.",
        "احكِ عن خطأ أو قرار صعب واجهته.",
      ],
      hint: [
        "What was your responsibility, what changed and what would you do differently?",
        "ما مسؤوليتك؟ ماذا تغيّر؟ وماذا ستفعل بشكل مختلف؟",
      ],
    },
    {
      id: "gap",
      text: [
        "How would you approach a requirement you have not mastered?",
        "كيف تتعامل مع متطلب لم تتقنه بعد؟",
      ],
      hint: [
        "Be explicit about limits and give a concrete learning/checking plan.",
        "وضّح حدودك وقدّم خطة تعلم وتحقق محددة.",
      ],
    },
    {
      id: "ask",
      text: ["What would you ask the hiring team?", "ماذا ستسأل فريق التوظيف؟"],
      hint: [
        "Ask about expectations, supervision and how success is measured.",
        "اسأل عن التوقعات والإشراف وطريقة قياس النجاح.",
      ],
    },
  ];
}
export type StudioDocument = {
  checks: string[];
  mission: string;
  solution: string;
  review: string[];
  answers: Record<string, string>;
  reflection: string;
  savedMissions: Record<string, { solution: string; review: string[] }>;
};
export const emptyDocument = (): StudioDocument => ({
  checks: [],
  mission: "brief",
  solution: "",
  review: [],
  answers: {},
  reflection: "",
  savedMissions: {},
});
export function parseDocument(value: unknown): StudioDocument {
  const o =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const strings = (v: unknown, max: number) =>
    Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string").slice(0, max)
      : [];
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 8000) : "");
  return {
    checks: strings(o.checks, 30),
    mission: MISSIONS.some((m) => m.id === o.mission)
      ? String(o.mission)
      : "brief",
    solution: text(o.solution),
    review: strings(o.review, 10),
    answers: Object.fromEntries(
      Object.entries(
        o.answers && typeof o.answers === "object" ? o.answers : {},
      )
        .filter(
          ([k, v]) =>
            ["intro", "evidence", "challenge", "gap", "ask"].includes(k) &&
            typeof v === "string",
        )
        .map(([k, v]) => [k, text(v)]),
    ),
    reflection: text(o.reflection),
    savedMissions: Object.fromEntries(
      MISSIONS.flatMap((m) => {
        const raw = (o.savedMissions as Record<string, unknown> | undefined)?.[
          m.id
        ];
        if (!raw || typeof raw !== "object") return [];
        const entry = raw as Record<string, unknown>;
        return [
          [
            m.id,
            {
              solution: text(entry.solution),
              review: strings(entry.review, 10),
            },
          ],
        ];
      }),
    ),
  };
}

export function switchMission(doc: StudioDocument, id: string): StudioDocument {
  if (!MISSIONS.some((m) => m.id === id) || id === doc.mission) return doc;
  const savedMissions = {
    ...doc.savedMissions,
    [doc.mission]: { solution: doc.solution, review: doc.review },
  };
  const target = savedMissions[id] ?? { solution: "", review: [] };
  return {
    ...doc,
    mission: id,
    solution: target.solution,
    review: target.review,
    savedMissions,
  };
}

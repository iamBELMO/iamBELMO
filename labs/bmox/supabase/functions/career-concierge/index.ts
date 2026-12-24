import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type JobRow = {
  id: string;
  title: string;
  description: string;
  city: string | null;
  work_mode: string;
  employment_type: string;
  companies: { name: string } | null;
  locations: { slug: string; city: string } | null;
  specializations: { slug: string; name: string } | null;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function extractOutputText(payload: Record<string, unknown>) {
  const output = Array.isArray(payload.output) ? payload.output : [];
  return output
    .flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const content = Array.isArray((item as { content?: unknown[] }).content)
        ? (item as { content: unknown[] }).content
        : [];
      return content
        .filter(
          (entry): entry is { type: string; text: string } =>
            Boolean(
              entry &&
                typeof entry === 'object' &&
                (entry as { type?: unknown }).type === 'output_text' &&
                typeof (entry as { text?: unknown }).text === 'string',
            ),
        )
        .map((entry) => entry.text);
    })
    .join('\n')
    .trim();
}

async function callOpenAI(instructions: string, input: string, maxOutputTokens = 500) {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return null;

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('OPENAI_MODEL') || 'gpt-5.6-luna',
      instructions,
      input,
      max_output_tokens: maxOutputTokens,
      store: false,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    console.error('OpenAI request failed:', response.status, details.slice(0, 400));
    throw new Error('The AI service is temporarily unavailable.');
  }

  const payload = (await response.json()) as Record<string, unknown>;
  const output = extractOutputText(payload);
  if (!output) throw new Error('The AI service returned an empty response.');
  return output;
}

function rankJobs(message: string, jobs: JobRow[]) {
  const query = message.toLowerCase();
  const normalizedWords = query.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);

  return jobs
    .map((job) => {
      const searchable = [
        job.title,
        job.description,
        job.city,
        job.work_mode,
        job.employment_type,
        job.companies?.name,
        job.specializations?.name,
        job.specializations?.slug,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      let score = normalizedWords.reduce(
        (value, word) => value + (searchable.includes(word) ? 4 : 0),
        0,
      );
      if ((query.includes('remote') || query.includes('عن بعد')) && job.work_mode === 'remote') {
        score += 10;
      }
      if (
        (query.includes('intern') || query.includes('تدريب')) &&
        job.employment_type === 'internship'
      ) {
        score += 10;
      }
      if (job.city && query.includes(job.city.toLowerCase())) score += 12;
      return { job, score };
    })
    .filter((item) => item.score > 0 || normalizedWords.length === 0)
    .sort((first, second) => second.score - first.score)
    .slice(0, 5)
    .map((item) => item.job);
}

function fallbackAnswer(language: string, matches: JobRow[]) {
  if (!matches.length) {
    return language === 'ar'
      ? 'لم أجد وظيفة مطابقة تمامًا الآن. جرّب توسيع المدينة أو اختيار Remote، وفعّل تنبيهات الوظائف.'
      : 'I could not find an exact role yet. Try a wider location, include remote work, and enable job alerts.';
  }
  return language === 'ar'
    ? `وجدت ${matches.length} فرص مناسبة. رتبتها حسب كلمات طلبك، التخصص، ونمط العمل. افتح أي فرصة لمراجعة التفاصيل والتقديم.`
    : `I found ${matches.length} relevant opportunities, ranked by your request, specialization, and work mode. Open a role to review the evidence and apply.`;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);

  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization) return jsonResponse({ error: 'Authentication is required.' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Server configuration is incomplete.' }, 500);
    }

    const client = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    });
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();
    if (userError || !user) return jsonResponse({ error: 'Your session is invalid.' }, 401);

    const payload = (await request.json()) as {
      mode?: string;
      message?: string;
      language?: 'en' | 'ar';
      job?: {
        title?: string;
        description?: string;
        responsibilities?: string[];
        requirements?: string[];
      };
    };
    const language = payload.language === 'ar' ? 'ar' : 'en';

    if (payload.mode === 'translate') {
      const job = payload.job;
      if (!job?.title || !job.description) {
        return jsonResponse({ error: 'Job content is required.' }, 400);
      }
      const target = language === 'ar' ? 'Arabic' : 'English';
      const translated = await callOpenAI(
        `You are the BMOX professional translation engine. Translate job content into ${target}. Preserve meaning, seniority, technical terms, and inclusive professional tone. Return strict JSON only with keys title, description, responsibilities, requirements. The last two values must be arrays of strings. Do not add commentary.`,
        JSON.stringify(job),
        900,
      );
      if (!translated) {
        return jsonResponse({ error: 'AI translation is not configured yet.' }, 503);
      }
      const cleaned = translated.replace(/^\`\`\`(?:json)?\s*/i, '').replace(/\s*\`\`\`$/i, '');
      try {
        return jsonResponse(JSON.parse(cleaned));
      } catch {
        return jsonResponse({ error: 'Translation could not be formatted safely.' }, 502);
      }
    }

    const message = payload.message?.trim() ?? '';
    if (message.length < 2 || message.length > 600) {
      return jsonResponse({ error: 'Enter a request between 2 and 600 characters.' }, 400);
    }

    const { data, error } = await client
      .from('jobs')
      .select(
        'id, title, description, city, work_mode, employment_type, companies(name), locations(slug, city), specializations(slug, name)',
      )
      .eq('status', 'active')
      .limit(100);
    if (error) throw error;

    const matches = rankJobs(message, (data ?? []) as unknown as JobRow[]);
    const compactJobs = matches.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.companies?.name ?? 'BMOX Company',
      city: job.city,
      work_mode: job.work_mode,
      employment_type: job.employment_type,
    }));

    const aiAnswer = await callOpenAI(
      language === 'ar'
        ? 'أنت BMOX Career Concierge. أجب بالعربية المهنية المختصرة. استخدم فقط الوظائف المرسلة، ولا تخترع وظائف أو رواتب. اشرح سبب الملاءمة بخطوتين عمليتين كحد أقصى. لا تستخدم الجنس أو العمر أو الدين أو الحالة العائلية في الترتيب.'
        : 'You are the BMOX Career Concierge. Reply in concise professional English. Use only the supplied jobs and never invent roles or salaries. Explain fit and give at most two practical next steps. Never rank by gender, age, religion, or family status.',
      JSON.stringify({ request: message, matched_jobs: compactJobs }),
      420,
    );

    return jsonResponse({
      answer: aiAnswer || fallbackAnswer(language, matches),
      jobs: compactJobs,
    });
  } catch (error) {
    console.error(error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Unexpected server error.' },
      500,
    );
  }
});

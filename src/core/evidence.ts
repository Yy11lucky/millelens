import type { Organ } from '../scene/poses.ts'

export type Lang = 'zh' | 'en'
export type Local = Record<Lang, string>
export const both = (zh: string, en: string): Local => ({ zh, en })
export interface Arm {
  events: number
  total: number
}
export interface Endpoint {
  name: Local
  definition: Local
  control: Arm
  intervention: Arm
  hazard?: readonly [estimate: number, lower: number, upper: number]
  locator: Local
  context: Local
}
export interface Study {
  id: 'SELECT' | 'POINT' | 'DAPA-CKD'
  organ: Organ
  topic: Local
  title: string
  control: Local
  intervention: Local
  question: Local
  period: Local
  cohort: Local
  population: Local
  nuance: Local
  journal: string
  year: number
  n: number
  doi: string
  pmid: string
  nct: string
  endpoints: readonly [primary: Endpoint, safety: Endpoint]
}
const arm = (events: number, total: number): Arm => ({ events, total })
const abstract = both('主论文摘要 · 结果', 'Main abstract · Results')
export const studies: readonly Study[] = [
  {
    id: 'SELECT',
    organ: 'heart',
    topic: both('心血管', 'Cardiovascular'),
    title: 'Semaglutide and Cardiovascular Outcomes in Obesity without Diabetes',
    control: both('安慰剂', 'Placebo'),
    intervention: both('司美格鲁肽', 'Semaglutide'),
    question: both(
      '已有心血管疾病，研究中有多少人再次发生心血管事件？',
      'How often did a major cardiovascular event occur in people with established disease?',
    ),
    period: both('平均随访 39.8 个月', 'Mean follow-up of 39.8 months'),
    cohort: both(
      '≥45 岁，BMI ≥27，有心血管病史，无糖尿病史',
      'Age ≥45, BMI ≥27, previous cardiovascular disease, no diabetes history',
    ),
    population: both(
      '年龄 ≥45 岁，BMI ≥27 kg/m²，有心血管病史，无糖尿病史。',
      'Aged ≥45 with BMI ≥27 kg/m², prior cardiovascular disease and no history of diabetes.',
    ),
    nuance: both(
      '不能把这项研究直接套用到年轻人、没有心血管病史的人或一般减重人群。',
      'This study does not establish the same effect for younger people, those without prior cardiovascular disease or everyone seeking weight loss.',
    ),
    journal: 'NEJM',
    year: 2023,
    n: 17604,
    doi: '10.1056/NEJMoa2307563',
    pmid: '37952131',
    nct: 'NCT03574597',
    endpoints: [
      {
        name: both('主要心血管事件', 'Major cardiovascular events'),
        definition: both(
          '心血管死亡、非致死性心肌梗死或非致死性卒中，记录首次发生。',
          'First cardiovascular death, nonfatal heart attack or nonfatal stroke.',
        ),
        control: arm(701, 8801),
        intervention: arm(569, 8803),
        hazard: [0.8, 0.72, 0.9],
        locator: abstract,
        context: both(
          '这是复合终点。不能说每千人少了同样数量的死亡，也不能把三个组成事件直接相加。',
          'This composite cannot be read as deaths alone. Adding up its components can count a person more than once.',
        ),
      },
      {
        name: both('因不良事件永久停药', 'Discontinuation due to adverse events'),
        definition: both(
          '发生不良事件后永久停用试验药物的人数，不包括仅暂时停药的情况。',
          'Participants who stopped the study product permanently due to an adverse event. Temporary interruptions do not count.',
        ),
        control: arm(718, 8801),
        intervention: arm(1461, 8803),
        locator: abstract,
        context: both(
          '平均随访 39.8 个月，平均用药暴露期为 34.2 个月。永久停药和严重不良事件是两个不同指标。',
          'Mean follow-up lasted 39.8 months and mean treatment exposure was 34.2 months. Permanent discontinuation and serious adverse events are distinct outcomes.',
        ),
      },
    ],
  },
  {
    id: 'DAPA-CKD',
    organ: 'kidney',
    topic: both('慢性肾病', 'Kidney disease'),
    title: 'Dapagliflozin in Patients with Chronic Kidney Disease',
    control: both('安慰剂', 'Placebo'),
    intervention: both('达格列净', 'Dapagliflozin'),
    question: both(
      '慢性肾病研究中，怎样一起理解肾脏结局和容量不足？',
      'What do kidney outcomes and volume depletion look like side by side?',
    ),
    period: both('中位随访 2.4 年', 'Median follow-up of 2.4 years'),
    cohort: both(
      '伴白蛋白尿的慢性肾病成人，入组有肾功能范围限制',
      'Adults with chronic kidney disease and albuminuria, within trial eGFR limits',
    ),
    population: both(
      '慢性肾病成人，eGFR 25–75 mL/min/1.73 m²，尿白蛋白肌酐比 200–5,000 mg/g。',
      'Adults with CKD, eGFR 25–75 mL/min/1.73 m² and urine albumin-to-creatinine ratio 200–5,000 mg/g.',
    ),
    nuance: both(
      '研究因疗效提前终止。研究人群有明确的肾功能与白蛋白尿范围，不能代表所有慢性肾病患者。',
      'Stopped early for efficacy. The kidney function and albuminuria criteria limit generalization to all patients with CKD.',
    ),
    journal: 'NEJM',
    year: 2020,
    n: 4304,
    doi: '10.1056/NEJMoa2024816',
    pmid: '32970396',
    nct: 'NCT03036150',
    endpoints: [
      {
        name: both('肾脏与心血管复合结局', 'Kidney and cardiovascular outcomes'),
        definition: both(
          '估算肾小球滤过率持续下降至少 50%、终末期肾病、肾脏或心血管原因死亡，计首次事件。',
          'First sustained eGFR decline of at least 50%, end-stage kidney disease, or renal or cardiovascular death.',
        ),
        control: arm(312, 2152),
        intervention: arm(197, 2152),
        hazard: [0.61, 0.51, 0.72],
        locator: abstract,
        context: both(
          '复合结局包含不同严重程度的事件。整体差异不能用来推算有多少人避免了透析。',
          'This composite includes events of different severity. It does not tell us how many people avoided dialysis.',
        ),
      },
      {
        name: both('容量不足事件', 'Volume depletion'),
        definition: both(
          '研究记录的体液容量不足事件。安全性分析仅包括实际接受过至少一次研究用药的参与者。',
          'Reported volume depletion among participants who received at least one dose of study product.',
        ),
        control: arm(90, 2149),
        intervention: arm(127, 2149),
        locator: both('主论文表 2 · Volume depletion', 'Main paper · Table 2 · Volume depletion'),
        context: both(
          '安全性分析每组 2,149 人，主要结局每组 2,152 人。请保留各自分母。',
          'The safety analysis includes 2,149 per arm, while the primary analysis includes 2,152. Keep the denominators separate.',
        ),
      },
    ],
  },
  {
    id: 'POINT',
    organ: 'brain',
    topic: both('脑血管', 'Cerebrovascular'),
    title: 'Clopidogrel and Aspirin in Acute Ischemic Stroke and High-Risk TIA',
    control: both('阿司匹林＋安慰剂', 'Aspirin + placebo'),
    intervention: both('阿司匹林＋氯吡格雷', 'Aspirin + clopidogrel'),
    question: both(
      '轻型卒中或高危短暂性脑缺血发作后，如何理解缺血与出血两种结局？',
      'How do ischemic events and major bleeding compare after minor stroke or high-risk TIA?',
    ),
    period: both('随访 90 天', '90 days of follow-up'),
    cohort: both(
      '轻型缺血性卒中或高危 TIA 后 12 小时内入组',
      'Enrolled within 12 hours of minor ischemic stroke or high-risk TIA',
    ),
    population: both(
      '轻型缺血性卒中或高危短暂性脑缺血发作（TIA）后 12 小时内入组的成人。',
      'Adults enrolled within 12 hours of minor ischemic stroke or high-risk transient ischemic attack (TIA).',
    ),
    nuance: both(
      '研究提前终止。这里展示 90 天观察结果，不能据此为个人确定用药组合或疗程。',
      'Stopped early. These 90-day trial observations cannot determine which regimen or duration an individual needs.',
    ),
    journal: 'NEJM',
    year: 2018,
    n: 4881,
    doi: '10.1056/NEJMoa1800410',
    pmid: '29766750',
    nct: 'NCT00991029',
    endpoints: [
      {
        name: both('主要缺血事件', 'Major ischemic events'),
        definition: both(
          '90 天内发生缺血性卒中、心肌梗死或缺血性血管事件导致的死亡，计首次事件。',
          'First ischemic stroke, heart attack or death from an ischemic vascular event within 90 days.',
        ),
        control: arm(160, 2449),
        intervention: arm(121, 2432),
        hazard: [0.75, 0.59, 0.95],
        locator: abstract,
        context: both(
          '研究报告的是三类事件的复合结果。不能直接把整体差异表述为少了多少次卒中。',
          'This composite includes three different events. Its difference cannot be reported as strokes alone.',
        ),
      },
      {
        name: both('大出血', 'Major hemorrhage'),
        definition: both(
          '90 天内发生符合试验定义的大出血。采用主论文按随机分组报告的人数。',
          'Major bleeding as defined by the trial within 90 days, reported by original assignment in the main publication.',
        ),
        control: arm(10, 2449),
        intervention: arm(23, 2432),
        hazard: [2.32, 1.1, 4.87],
        locator: abstract,
        context: both(
          '大出血事件数较少，估计存在不确定性。按实际用药分析的后续论文使用不同的分子与分母。',
          'Few major bleeds were recorded, so the estimate is uncertain. Later as-treated analyses use different counts.',
        ),
      },
    ],
  },
]
export const sources = (s: Study) => ({
  doi: 'https://doi.org/' + s.doi,
  pubmed: 'https://pubmed.ncbi.nlm.nih.gov/' + s.pmid + '/',
  registry: 'https://clinicaltrials.gov/study/' + s.nct,
})
export const byId = (id: string | null) => studies.find((s) => s.id === id) ?? studies[0]

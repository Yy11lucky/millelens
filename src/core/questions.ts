import { both } from './evidence.ts'
export const questions = [
  both(
    '我和研究里的人有哪些相似和不同？',
    'How am I similar to or different from the people studied?',
  ),
  both(
    '我最担心的不良事件，研究中是怎样记录的？',
    'How did the study track the downside I worry about?',
  ),
  both(
    '还有哪些选择？它们的利弊分别是什么？',
    'What other options are there, and what are their trade-offs?',
  ),
  both('这项研究还有哪些问题没回答？', 'What questions does this study leave unanswered?'),
]

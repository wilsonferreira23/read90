import type { Day } from '../authoring.ts'
import { forms } from '../forms.ts'
import { variations } from '../moldes/index.ts'
import { days as d01 } from './d01.ts'
import { days as d08 } from './d08.ts'
import { days as d16 } from './d16.ts'
import { days as d18 } from './d18.ts'
import { days as d24 } from './d24.ts'
import { days as d31 } from './d31.ts'
import { days as d39 } from './d39.ts'
import { days as d46 } from './d46.ts'
import { days as d53 } from './d53.ts'
import { days as d61 } from './d61.ts'
import { days as d68 } from './d68.ts'
import { days as d73 } from './d73.ts'
import { days as d76 } from './d76.ts'
import { days as d80 } from './d80.ts'
import { days as d86 } from './d86.ts'

const written = [...d01, ...d08, ...d16, ...d18, ...d24, ...d31, ...d39, ...d46, ...d53, ...d61, ...d68, ...d73, ...d76, ...d80, ...d86]

export const days: Day[] = written.map((d) => ({ ...d, u: forms[d.d]!, ...variations.get(d.d)! }))

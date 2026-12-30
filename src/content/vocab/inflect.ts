const IRREGULAR: Record<string, string> = Object.fromEntries(`say said;go went gone;know knew known;get got gotten;think thought;make made;see saw seen;take took taken;come came;
give gave given;find found;mean meant;tell told;show showed shown;feel felt;write wrote written;leave left;meet met;put;become became;let;keep kept;hear heard;set;begin began begun;run ran;
bring brought;read;pay paid;build built;hold held;lead led;buy bought;understand understood;cost;spend spent;speak spoke spoken;lose lost;stand stood;fall fell fallen;deal dealt;send sent;
grow grew grown;sit sat;break broke broken;win won;drive drove driven;sell sold;choose chose chosen;bear bore;cut;rise rose risen;eat ate eaten;draw drew drawn;wear wore worn;teach taught;
fight fought;forget forgot forgotten;drink drank drunk;catch caught;hit;seek sought;sleep slept;throw threw thrown;fly flew flown;sing sang sung;dream dreamed dreamt;ring rang rung;stick stuck;shoot shot;
beat beaten;ride rode ridden;hang hung;lay laid;lie lay lain;feed fed;spread;strike struck;shut;hide hid hidden;child children;man men;woman women;foot feet;half halves;wife wives;
analysis analyses;basis bases;good better best;bad worse worst;far farther farthest;little less least`.split(/;\s*/).map(l => { const [lemma, ...forms] = l.trim().split(' '); return [lemma!, forms.join(' ')] }))
const GRADED = new Set(`big small large old young high low long short hard easy early late new great few near close clear strong poor rich white black red blue green cold hot warm cool dark deep wide fast quick slow cheap nice
happy pretty heavy simple safe fair dry clean flat full light fine quiet huge kind soon straight sure true`.split(/\s+/))
/** Mais de uma sílaba com a última tônica: dobram a consoante. */
const STRESSED = new Set('begin prefer refer admit occur control forget'.split(' '))

export function inflections(lemma: string): string[] {
  const y = /[^aeiou]y$/.test(lemma), e = lemma.endsWith('e')
  const base = STRESSED.has(lemma) || /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(lemma) ? lemma + lemma.at(-1) : lemma
  const suffix = (s: string) => y ? lemma.slice(0, -1) + 'i' + s : e ? lemma + s.slice(1) : base + s
  const irregular = IRREGULAR[lemma]
  const out = [
    y ? `${lemma.slice(0, -1)}ies` : lemma + (/(s|x|z|ch|sh|o)$/.test(lemma) ? 'es' : 's'),
    lemma.endsWith('ie') ? `${lemma.slice(0, -2)}ying` : e && !/[eoy]e$/.test(lemma) ? `${lemma.slice(0, -1)}ing` : `${base}ing`,
    ...(irregular === undefined ? [suffix('ed')] : irregular.split(' ').filter(Boolean)),
  ]
  if (GRADED.has(lemma)) out.push(suffix('er'), suffix('est'))
  return out
}

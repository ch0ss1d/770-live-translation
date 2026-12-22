import {writeFile} from 'node:fs/promises'
import {glossary,glossaryVersion,sourceUrl,sources} from '../dist/glossary.mjs'

const groups=Map.groupBy(glossary,e=>e.en[0].toUpperCase())
const lab=glossary.filter(e=>e.sources.lab).length
const pilot=glossary.filter(e=>e.sources.pilot).length
const protect=glossary.filter(e=>e.protect).length
const links=Object.entries(sources).map(([id,s])=>
 '| ['+s.name+']('+s.url+') | '+s.credit+' | '+glossary.filter(e=>e.sources[id]).length+' |'
)
const lines=[
 '# 770 Translation glossary',
 '',
 '[Search in the lab](https://770translation.com/#glossary) · [Open the JSON](./dist/glossary.json) · [Review the roadmap](./ROADMAP.md)',
 '',
 '**'+glossary.length+' entries · '+glossaryVersion+' · Draft for fluent review**',
 '',
 'This collection covers words and phrases a listener may hear at a farbrengen. It includes '+(glossary.length-lab-pilot)+' entries based on three Chabad.org glossaries, '+lab+' phrases retained from the original lab and '+pilot+' draft entries based on the pilot notes and constructed examples. Each definition explains a sense in context. The wording, Hebrew and Yiddish glosses, spelling variants and translation choices are the project’s own. The publishers have not reviewed them.',
 '',
 '## Using the glossary',
 '',
 'Search by a spoken form, Hebrew letters or a word in an explanation. Select a matching term under **Translation** to see its spellings and sources. Choose **Download JSON** in the glossary to reuse the full dictionary. The file contains terminology only.',
 '',
 '- **Protected** entries use short caption forms when protection is on. '+protect+' entries have at least one protected form. The explanations stay separate from the words attributed to the speaker.',
 '- **Check context** leaves the expression in the sentence for translation. For example, עבודה can refer to serving Hashem or to an ordinary job. Even a protected term can have a form that needs review.',
 '- **Search only** covers ambiguous spellings such as the English word “or” for אור. They never trigger a standalone match in the transcript.',
 '',
 'A glossary cannot recover a name the transcriber missed. Replay uncertain phrases and confirm the speaker’s meaning. Have a fluent reviewer check quotations, names, numbers and idioms before using captions publicly.',
 '',
 '## References',
 '',
 'Each row links to the relevant glossary or index letter. Open **Spellings and sources** in the lab for the exact headword. A term can cite more than one reference, so the counts overlap.',
 '',
 '| Reference | Credit | Entries |',
 '| --- | --- | ---: |',
 ...links,
 '',
 '## Glossary by letter',
 '',
 [...groups.keys()].map(k=>'['+k+'](#'+k.toLowerCase()+')').join(' · '),
 ''
]
for(const [letter,entries] of groups){
 lines.push('### '+letter,'','| Term | English meaning | עברית | ייִדיש | Reference |','| --- | --- | --- | --- | --- |')
 for(const e of entries){
  const refs=Object.keys(e.sources).map(id=>'['+({dubov:'Dubov',knowledge:'JKB',hayom:'Hayom Yom',lab:'Lab',pilot:'Pilot'})[id]+']('+sourceUrl(e,id)+')')
  lines.push('| **'+e.en+'** | '+e.sense.en+' | **'+e.he+'** · '+e.sense.he+' | **'+e.yi+'** · '+e.sense.yi+' | '+refs.join(' · ')+' |')
 }
 lines.push('', '[Back to letters](#glossary-by-letter)','')
}
await writeFile(new URL('../GLOSSARY.md',import.meta.url),lines.join('\n'))

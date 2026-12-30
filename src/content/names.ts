// O que dizer de um clique em nome ou número: não é tradução, e por isso não conta como ajuda.
const PEOPLE = new Set(`Abel Abreu Ada Adauto Adelina Adriel Adão Aguiar Alba Alberto Albinho Aldo Alessandra Aline Alma Alves Amaral Amaro Amparo Amundsen Amélia Ana Andre Anita Anjos Anselmo Aragao Arantes
Aroeira Arruda Artur Augusto Aurelio Aurélio Ayrton Aída Baltasar Baltazar Barros Barry Bastos Beatriz Ben Benedita Benedito Bento Benício Bernadete Bernardo Bete Beto Bia Bibi Braga Bragança Brandão
Breno Bruna Bruno Caetano Caio Camila Carl Carla Carlos Caua Caíque Cecília Celeste Celina Celso Chico Cida Ciro Clara Cléo Coelho Couto Cris Cruz Cássio Célia Célio Dalila
Dalva Damião Dan Dana Dani Davi Denise Dias Diego Dimas Dirce Dirceu Domingos Dora Duarte Duda Dudu Dênis Edgar Edna Edson Edu Efraim Elias Elisha Enrico Esdras Ester
Eunice Evandro Fabi Fabiana Falcao Falcão Faria Fermi Fernanda Ferraz Filomena Flora Florisvaldo Flávia Fonseca Fontes Francisco Fred Freitas Fábio Félix Gabi Genival Geraldo Gil Gilda Gilson Gláucia
Glória Gustavo Gérson Haddad Hassan Heitor Helena Heloise Henrique Hilário Hiroko Homer Hortência Hugo Hélio Iago Iara Igor Ilka Ingrid Iolanda Iracema Irene Irina Iris Irma Isadora Isaura
Isidro Ivan Ivana Ivo Ivone Jair Jess Jo Joan Joana Joe Joel Jonas Jordan Ju Juca Judite Jun Jô Júlio Júnior Karina Kat Kauê Kelly Kenji Kenzo Kevin
Kiko Kléber Kátia Lalo Lara Laura Leal Leandra Leandro Lee Lemos Lena Leo Leopoldo Lia Lima Lina Lins Livia Lobo Lopes Lorena Lorenzo Lourdes Lu Luan Luana Lucas
Lucia Lucio Lurdes Luzia Lélia Lígia Lívia Lúcia Lúcio Marco Marcos Marcy Marina Marisa Marisol Marlon Marshall Marta Mateus Meg Mei Mel Melo Miguel Milton Mina Mira Mirela
Mirtes Moacir Moema Mona Morais Moura Murilo Márcia Nadia Nair Nakamura Nando Neide Nelson Nestor Neusa Neves Nico Nilo Nilza Nina Noel Noemi Norma Nowak Nunes Nuno Nádia
Oda Odete Okada Okafor Olga Olívia Omar Ono Osmar Osvaldo Otis Otto Otávia Otávio Otília Pacheco Palmira Paul Paula Paulo Paz Pedro Pepe Perpétua Philip Phillip Pilar Pinheiro
Pinho Pinto Pires Prado Prates Pri Priya Quadros Quitéria Rafa Rafael Raimunda Raimundo Ramiro Raul Ravi Ray Rebeca Rebelo Regina Reis Remo Renan Ricardo Rita Roald Rob Robert
Robin Rocha Rogério Rosa Ruan Rui Rute Ruth Régis Sakai Sam Sampaio Samuel Sandra Sandro Sara Sato Saul Scott Selma Silva Simard Siqueira Sofia Soraia Sueli Suzana Suzanne
Sá Sérgio Sílvia Sílvio Sônia Tadeu Tainá Tales Tanaka Tarsila Tavares Teles Teo Teresa Tereza Theo Tiago Tim Tina Tito Tobias Tomasz Tomás Tony Tânia Téo Uchoa Valdir
Valente Valéria Vasco Vera Vic Vilhena Vânia Wagner Walter Wanda Warren Weber Wellington Yamada Yara Yasmin Yuki Yumi Zeca Zuleica Zuleide Zuza Zélia Ícaro`.toLowerCase().split(/\s+/))
const THINGS: Record<string, string> = {
  'cidade ou lugar': 'Porto Claro Lindo Santos Recife Belém Frostby Linden Monte Serra Alta Vale Verde Pedra Funda Washington York Chicago Amazon Canary Rua Sete Salvador Goiânia Curitiba Campinas Paraty Santiago Bahia Lapa Bonito Lençóis Montreal Manaus Denver Natal Quito Joinville Seattle Itaporã Niterói',
  'nome próprio (robô, animal, planta ou objeto da história)': 'Pixel Atlas Jurema Rex Fax Senhora Capitão Gary Romeo',
  'nome de empresa, aplicativo ou marca': 'GoldFarm NapMap IceGrip Sleepwell TourPal Nova Luz Sol Palm',
  'nome do time': 'Estrela Morro',
  'nome do prêmio': 'Nobel',
  'forma brasileira de tratamento, como em Dona Rosa': 'Dona',
  'forma brasileira de tratamento, como em Seu Nestor': 'Seu',
  'tratamento, como "seu" em Seu Nestor': 'Don',
  'parte de uma sigla ou uma letra': 'C H K N R S U V X',
  'casa do tabuleiro de xadrez': 'E5',
}
const things = new Map(Object.entries(THINGS).flatMap(([sense, names]) => names.split(' ').map(n => [n.toLowerCase(), sense] as const)))
/** Apelidos das conversas de internet, escritos em minúscula: carl_the_plumber, plantmom_jo. */
const USERS = new Set('carl oldpete brainy bea plantmom jo labcoat lu deepthoughts dee toastedbagel miamoon greg mapless max quietkat pixelpaul tuesdaysoup sam halfasleep22 tony wanderlou dobbs drumsolo lil bento ray mimi'.split(' '))

/** Nota para uma palavra que o glossário não tem; null quando é palavra comum. */
export function named(word: string): string | null {
  const w = word.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/['’]s$/i, ''), key = w.toLowerCase()
  const decade = /^(\d{2,4})s$/.exec(w), order = /^(\d+)(?:st|nd|rd|th)$/.exec(w)
  if (decade) return `anos ${decade[1]}`
  if (order) return `${order[1]}º`
  if (/^\p{N}/u.test(w)) return 'número'
  if (/^\p{Lu}/u.test(w)) return things.get(key) ?? (PEOPLE.has(key) ? 'nome de pessoa' : 'parece nome próprio, de pessoa, lugar ou marca')
  if (/^d[aeo]s?$/.test(w)) return 'parte de um nome em português'
  return USERS.has(key) ? 'apelido de quem escreveu' : null
}

// Palavras que o treino pede cedo (docs/VOCABULARIO.md). A frequência geral as deixaria tarde demais, ou fora.
// Posições da NGSL 1.2 (Browne, Culligan, Phillips), CC BY-SA 4.0; estes dados levam a mesma licença. 9999 = fora da NGSL, escolha editorial.

/** Vão à frente da fila do dia, até três por treino. O dia vale só para estas: as outras seguem pela posição no arquivo. */
export const DAY_OF: Record<string, number> = {
  'v-teacher': 1, 'v-sister': 1, 'v-brother': 1, 'v-neighbor': 2, 'v-tired': 2, 'v-bus': 2, 'v-phone': 3, 'v-chair': 3, 'v-table': 3, 'v-door': 4, 'v-blue': 4, 'v-quiet': 4,
  'v-bank': 5, 'v-wet': 5, 'v-cat': 5, 'v-breakfast': 6, 'v-box': 6, 'v-street': 6, 'v-room': 7, 'v-driver': 7, 'v-office': 7, 'v-coffee': 8, 'v-weekend': 8, 'f-lunch': 8,
  'v-car': 9, 'v-hungry': 9, 'v-bread': 9, 'v-milk': 10, 'v-egg': 10, 'v-tea': 10, 'v-movie': 11, 'v-angry': 11, 'v-sorry': 11, 'v-store': 12, 'v-arrive': 12, 'v-train': 12,
  'v-flight': 13, 'v-bathroom': 13, 'v-kitchen': 13, 'v-yesterday': 14, 'v-window': 14, 'v-finish': 14, 'v-message': 15, 'v-key': 15, 'v-doctor': 15, 'v-receipt': 16, 'v-mistake': 16, 'v-green': 16,
  'v-tomorrow': 17, 'v-address': 17, 'v-plant': 17, 'v-passport': 18, 'v-file': 18, 'v-please': 18, 'v-cold': 19, 'v-cheap': 19, 'v-expensive': 19, 'v-button': 20, 'v-fix': 28, 'v-copy': 34,
}

/** Lemas que não tinham cartão. Mesmo formato dos arquivos d*.ts. */
export const added = `1222|neighbor|vizinho, vizinha|amigo;colega;parente|My [neighbor] has three dogs.|Meu vizinho tem três cachorros.|Our new [neighbor] plays the drums at night.|Nossa vizinha nova toca bateria à noite.
9999|tired|cansado|doente;atrasado;entediado|I'm [tired] after work.|Estou cansado depois do trabalho.|She was so [tired] that she slept on the sofa.|Ela estava tão cansada que dormiu no sofá.
1313|quiet|silencioso, quieto|vazio;escuro;lento|This street is [quiet] at night.|Esta rua é silenciosa à noite.|Please be [quiet]. The baby is sleeping.|Fique quieto, por favor. O bebê está dormindo.
2084|wet|molhado|frio;sujo;limpo|My shoes are [wet].|Meus sapatos estão molhados.|Careful, the floor is still [wet].|Cuidado, o chão ainda está molhado.
1678|cat|gato|cachorro;rato;pássaro|The [cat] is on the bed.|O gato está na cama.|My [cat] sleeps all day.|Minha gata dorme o dia todo.
1819|breakfast|café da manhã|almoço;jantar;lanche|I have [breakfast] at seven.|Tomo café da manhã às sete.|What do you want for [breakfast]?|O que você quer no café da manhã?
1200|driver|motorista|passageiro;mecânico;ciclista|The [driver] is outside.|O motorista está lá fora.|Ask the [driver] to wait five minutes.|Peça ao motorista para esperar cinco minutos.
1395|coffee|café|chá;leite;suco|I want a [coffee], please.|Quero um café, por favor.|We have tea, but there's no [coffee].|Temos chá, mas não tem café.
9999|hungry|com fome|com sede;com sono;com frio|I'm [hungry]. Can we eat now?|Estou com fome. Podemos comer agora?|The kids are [hungry]. Is dinner ready?|As crianças estão com fome. O jantar está pronto?
2262|bread|pão|queijo;arroz;bolo|I buy [bread] every morning.|Compro pão toda manhã.|We're out of [bread]. Can you get some?|O pão acabou. Você pode comprar?
1789|milk|leite|suco;água;manteiga|This [milk] is cold.|Este leite está gelado.|Can you buy some [milk] on your way home?|Pode comprar leite no caminho para casa?
1381|egg|ovo|queijo;frango;batata|I eat one [egg] a day.|Como um ovo por dia.|This recipe needs three [eggs].|Esta receita precisa de três ovos.
1599|tea|chá|café;suco;sopa|She drinks [tea] at night.|Ela toma chá à noite.|Would you like some [tea]?|Quer um pouco de chá?
1813|angry|com raiva, bravo|com medo;com pressa;com vergonha|He's [angry] with me.|Ele está com raiva de mim.|Don't be [angry]. It was an accident.|Não fique bravo. Foi um acidente.
1219|flight|voo|viagem;trem;aeroporto|My [flight] is at noon.|Meu voo é ao meio-dia.|We missed our [flight] because of the traffic.|Perdemos nosso voo por causa do trânsito.
9999|bathroom|banheiro|cozinha;quarto;garagem|The [bathroom] is upstairs.|O banheiro fica lá em cima.|The [bathroom] is at the end of the hall.|O banheiro fica no fim do corredor.
1307|kitchen|cozinha|banheiro;sala;quintal|My mother is in the [kitchen].|Minha mãe está na cozinha.|We painted the [kitchen] yellow.|Pintamos a cozinha de amarelo.
9999|receipt|recibo|receita;ingresso;conta|Keep your [receipt].|Guarde o seu recibo.|I can't find the [receipt] for this jacket.|Não acho o recibo desta jaqueta.
1152|mistake|erro|acerto;dúvida;mentira|It was my [mistake].|Foi erro meu.|There's a [mistake] in the second line.|Há um erro na segunda linha.
9999|passport|passaporte|passagem;carteira;visto|Don't forget your [passport].|Não esqueça o seu passaporte.|My [passport] expires in June.|Meu passaporte vence em junho.
2285|button|botão|tela;tecla;menu|Press the green [button].|Aperte o botão verde.|Which [button] saves the file?|Qual botão salva o arquivo?`

/** Terceira frase: depois do primeiro acerto na escrita, a palavra volta em outra situação. */
export const again = `neighbor|I asked a [neighbor] to water the plants.|Pedi a um vizinho para regar as plantas.
tired|We can stop now if you're [tired].|Podemos parar agora se você estiver cansado.
quiet|I need a [quiet] place to study.|Preciso de um lugar silencioso para estudar.
wet|It rained, and now all my clothes are [wet].|Choveu, e agora todas as minhas roupas estão molhadas.
cat|There's a [cat] on the roof again.|Tem um gato no telhado de novo.
breakfast|The hotel serves [breakfast] until ten.|O hotel serve café da manhã até as dez.
driver|Our [driver] took the wrong street.|Nosso motorista pegou a rua errada.
coffee|Do you drink [coffee] with sugar?|Você toma café com açúcar?
hungry|If you get [hungry], there's pizza in the fridge.|Se você ficar com fome, tem pizza na geladeira.
bread|This [bread] is still warm.|Este pão ainda está quente.
milk|I don't put [milk] in my coffee.|Não ponho leite no café.
egg|She had an [egg] and toast for breakfast.|Ela comeu um ovo com torrada no café da manhã.
tea|My [tea] is too hot to drink.|Meu chá está quente demais para beber.
angry|Some customers got [angry] about the delay.|Alguns clientes ficaram bravos com o atraso.
flight|Is there an earlier [flight] to Recife?|Há um voo mais cedo para Recife?
bathroom|Someone left the light on in the [bathroom].|Alguém deixou a luz do banheiro acesa.
kitchen|The [kitchen] smells like coffee.|A cozinha está com cheiro de café.
receipt|You need the [receipt] to get your money back.|Você precisa do recibo para receber seu dinheiro de volta.
mistake|I made the same [mistake] twice.|Cometi o mesmo erro duas vezes.
passport|They asked for my [passport] at the door.|Pediram meu passaporte na entrada.
button|The [button] doesn't work on my phone.|O botão não funciona no meu celular.
sorry|[Sorry], I can't go tonight.|Desculpe, não posso ir hoje à noite.
bus|I missed the [bus] this morning.|Perdi o ônibus hoje de manhã.
sister|Is your [sister] coming to the party?|Sua irmã vem à festa?`

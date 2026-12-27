export default {
  lead: "Encontre os cartões quebrados de um perfil do GitHub e receba o mesmo README com outros que funcionam.",
  user: "Usuário do GitHub",
  go: "Verificar o perfil",
  language: "Idioma",
  intro:
    "Os novos cartões são imagens no seu próprio repositório, desenhadas uma vez por dia por uma GitHub Action. Sem login, sem token pessoal e sem outro servidor que possa desaparecer.",
  checking: "Lendo o README…",
  loading: (done, all) => `Verificando as imagens: ${done} de ${all}`,
  invalid: "Digite um usuário do GitHub válido.",
  missing: "Esse usuário não tem README de perfil. Ele fica em um repositório público com o mesmo nome do usuário.",
  offline: "Não foi possível acessar o GitHub. Verifique sua conexão.",
  limit: (time) =>
    `O limite de solicitações do GitHub foi atingido. Tente de novo ${time ? `às ${time}` : "mais tarde"}.`,
  failed: "O GitHub retornou um erro. Tente de novo mais tarde.",
  encoding: "O README não está salvo em UTF-8, por isso não pode ser alterado com segurança.",
  none: (user) => `${user} não tem cartões que esta página conheça, então não há nada para consertar.`,
  fine: (user, n) =>
    `Tudo certo: ${n === 1 ? "o único cartão conhecido" : `os ${n} cartões conhecidos`} do perfil de ${user} ${n === 1 ? "aparece" : "aparecem"}.`,
  found: (user, broken, all) =>
    `${broken} de ${all} ${all === 1 ? "cartão conhecido" : "cartões conhecidos"} do perfil de ${user} ${broken === 1 ? "está quebrado" : "estão quebrados"}.`,
  states: { broken: "Quebrado", works: "Funciona", unsure: "Sem resposta" },
  kept: {
    works: "Fica como está.",
    unsure: "Demorou demais para responder, por isso fica como está. Tente de novo mais tarde.",
  },
  before: "Antes",
  after: "Depois",
  nothing: "Quem visita o perfil não vê nenhuma imagem aqui.",
  showsError: "Quem visita o perfil vê aqui um erro, não o cartão.",
  sample: "Números de exemplo. A ação desenha os verdadeiros.",
  alt: (name) => `${name}, com números de exemplo`,
  ignored: (names) => `O novo cartão não usa: ${names}.`,
  other: (user) => `Este cartão é de ${user}.`,
  useOwn: (user) => `Mostrar os números de ${user}`,
  gone: (user, owner) =>
    `Não há mais nenhum usuário chamado ${user} no GitHub, então este cartão mostra os números de ${owner}.`,
  jump: (n) => `${n === 1 ? "Consertar" : "Consertar todos"} em 3 passos`,
  layout: (name) => `O layout "${name}" não está disponível, por isso o cartão é desenhado como uma lista.`,
  others: (n) =>
    n === 1
      ? "Outra imagem também está quebrada, mas aqui não há cartão para ela."
      : `Outras ${n} imagens também estão quebradas, mas aqui não há cartão para elas.`,
  othersText:
    "Elas ficam como estão, a menos que você escolha alterá-las. Algumas podem estar fora do ar só por um tempo.",
  correct: "Usar o endereço onde ela está agora",
  remove: "Remover do README",
  steps: "Como consertar",
  yours: (user) => `Só ${user} pode fazer isso, no próprio repositório.`,
  repaired: (user) => `Tudo certo: os cartões do perfil de ${user} vêm do próprio repositório.`,
  unfinished: (user) => `O README de ${user} já foi alterado, mas faltam imagens.`,
  own: (n) =>
    n === 1
      ? "Este README já tem 1 cartão criado aqui, e a imagem está no lugar."
      : `Este README já tem ${n} cartões criados aqui, e as imagens estão no lugar.`,
  ownMissing: (names) =>
    `O README mostra estas imagens, mas o workflow não as salvou: ${names}. A execução diz o que deu errado.`,
  addText:
    'Você já tem este workflow. O botão copia o novo e abre o seu: selecione tudo, cole e clique em "Commit changes". Só isto muda:',
  nothingNew: "O workflow do seu repositório já tem estes cartões, então não há nada para fazer aqui.",
  byHand:
    "Já existe um arquivo com este nome, e ele não está do jeito que esta página escreve. Adicione estas linhas à lista de cartões dele:",
  lines: "Linhas novas",
  wholeWorkflow: "Ver o workflow inteiro",
  one: "1. Adicione o workflow",
  oneText:
    'O botão abre o GitHub com este arquivo já escrito: clique em "Commit changes". Ele desenha os cartões na hora e depois uma vez por dia.',
  create: "Criar no GitHub",
  two: "2. Espere as imagens",
  twoText: "Leva um ou dois minutos. Não altere o README antes: ele não teria imagens para mostrar.",
  runs: "Ver as execuções",
  look: "Já estão prontas?",
  looking: "Procurando as imagens…",
  ready: "As imagens estão prontas. Vá para o passo 3.",
  notYet: "Ainda não. Tente de novo em um minuto. Se não chegarem, a execução diz o que deu errado.",
  missingSome: (names) => `Ainda faltam algumas: ${names}. Se não chegarem, a execução diz o que deu errado.`,
  change: "Altere o README",
  threeOthers:
    'Mudam os endereços dos cartões quebrados e as imagens que você escolheu.O botão copia o novo README e abre o seu: selecione tudo, cole e clique em "Commit changes".',
  onlyOthers:
    'Só mudam as imagens que você escolheu.O botão copia o novo README e abre o seu: selecione tudo, cole e clique em "Commit changes".',
  threeText:
    'Só mudam os endereços dos cartões quebrados. O botão copia o novo README e abre o seu: selecione tudo, cole e clique em "Commit changes".',
  copyEdit: "Copiar e abrir o GitHub",
  quick: "Mais rápido, com o design original: mudar só o endereço",
  quickText:
    'Estes cartões também funcionam em outros servidores, com as mesmas opções. Você altera o README e pronto: sem workflow. Mas continuam sendo servidores de outras pessoas e, se eles pararem, seus cartões vão quebrar de novo. O botão copia o novo README e abre o seu: selecione tudo, cole e clique em "Commit changes".',
  quickReadme: "Novo README, só com outros endereços",
  quickLeft: (n) =>
    n === 1
      ? "1 cartão quebrado não tem outro servidor, então desta forma continua quebrado."
      : `${n} cartões quebrados não têm outro servidor, então desta forma continuam quebrados.`,
  copy: "Copiar",
  copied: "Copiado",
  blocked: "O navegador não deixou copiar. Abra o texto inteiro acima, selecione e copie.",
  download: "Baixar",
  whole: "Ver o README inteiro",
  changes: "O que muda",
  workflow: "Arquivo do workflow",
  newReadme: "Novo README",
  removed: "Antes: ",
  added: "Depois: ",
  foot: "A página só lê dados públicos do GitHub. Não há rastreamento. Sem relação com o GitHub nem com os projetos cujos cartões substitui.",
};

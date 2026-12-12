export type TutorialStep = { title: string; text: string };

export const TUTORIALS = {
  workout: [
    { title: 'Treino: seu plano', text: 'Aqui você vê o treino de hoje e quantos dias já fez nesta semana. Primeiro crie um plano com os seus dias de treino ou cole a sua planilha.' },
    { title: 'O que preencher', text: 'Toque em Iniciar treino. Em cada série, ajuste a carga e as repetições e toque no ✓. O descanso conta sozinho e o app mostra o que você fez da última vez.' },
    { title: 'O que é opcional', text: 'Treino livre, sem plano, e trocar o dia sugerido são opcionais. Calendário, histórico e exercícios ficam em Mais opções.' },
  ],
  food: [
    { title: 'Alimentação: só comida', text: 'Aqui você lança as calorias do dia e vê se está dentro da meta. A meta vem do Balanço de calorias.' },
    { title: 'O que preencher', text: 'Só as calorias (kcal) são obrigatórias. A proteína é recomendada. Carboidrato, gordura e água são opcionais.' },
    { title: 'Saldo e atrasos', text: 'Saldo é quanto você passou (+) ou faltou (−) da meta. Dia sem lançamento fica pendente. Lançar depois marca atrasado, mas conta. Toque num dia da lista para lançar.' },
  ],
  body: [
    { title: 'Corpo: peso, medidas e fotos', text: 'Aqui ficam o seu peso, as suas medidas e as fotos de progresso, tudo num lugar só.' },
    { title: 'Check-in de domingo', text: 'Uma vez por semana, de preferência no domingo, registre o peso. O peso é obrigatório. Pescoço e cintura são recomendados para estimar a gordura. Foto e as outras medidas são opcionais.' },
    { title: 'Sem pressão', text: 'Esqueceu? Faça quando puder: ele só fica marcado como atrasado e nada trava. As fotos formam uma linha do tempo (Dia 1, Dia 8...) só para você ver a evolução.' },
  ],
  evolution: [
    { title: 'Evolução semana a semana', text: 'Cada linha da planilha é uma semana, de segunda a domingo. Traço (—) quer dizer que não houve registro, não que o valor é zero.' },
    { title: 'O que olhar', text: 'Os cartões comparam a última semana com a anterior. Verde é bom para o seu objetivo e vermelho é pior. Toque numa semana para ver o detalhe.' },
    { title: 'Exportar e analisar', text: 'Exporte a planilha em CSV para abrir no Excel. A Análise com IA e o Resumo semanal ficam no fim da tela.' },
  ],
  steps: [
    { title: 'Passos e sono', text: 'Anote os passos do dia e as horas de sono. O anel mostra quanto falta para a sua meta de passos, que você pode mudar.' },
    { title: 'Como preencher', text: 'Digite os passos que o relógio ou o celular mostra, ou use os botões +1.000. No sono, use − e + de meia em meia hora. Salva sozinho.' },
    { title: 'Para que serve', text: 'Os passos do dia entram no Balanço de calorias. Os gráficos de 14 dias mostram a sua constância. O perfil e os ajustes ficam na bolinha no canto da tela.' },
  ],
  run: [
    { title: 'Corrida: seu programa', text: 'Aqui você vê a corrida de hoje, em palavras simples, e quantas já fez nesta semana. Toque em Iniciar para a sessão guiada, que avisa cada troca de trote e caminhada.' },
    { title: 'O que preencher', text: 'Depois de correr, registre distância, tempo e esforço de 1 a 10. A dor na canela entra na decisão de avançar de semana. FC, kcal do relógio e tênis são opcionais.' },
    { title: 'Quando parar', text: 'Dor forte, dor no peito, tontura ou falta de ar fora do normal: pare e procure um profissional. O app não faz diagnóstico.' },
  ],
  checkin: [
    { title: 'Check-in da semana', text: 'Todo domingo registre o seu peso. As medidas são opcionais, mas ajudam muito nos gráficos e na análise.' },
    { title: 'Só o peso é obrigatório', text: 'Nas medidas, preencha o que quiser. Campo vazio não apaga nada.' },
    { title: 'Sem pressão', text: 'Esqueceu? Faça na segunda ou depois: fica marcado como atrasado e o app nunca trava.' },
  ],
} satisfies Record<string, TutorialStep[]>;

export type TutorialId = keyof typeof TUTORIALS;

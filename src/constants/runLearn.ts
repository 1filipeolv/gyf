import { Ionicons } from '@expo/vector-icons';

export type LearnBlock = { h?: string; t: string };

export type LearnTopic = { id: string; icon: keyof typeof Ionicons.glyphMap; title: string; blocks: LearnBlock[]; source: string; warn?: boolean };

export const RUN_LEARN: LearnTopic[] = [
  {
    id: 'pisada',
    icon: 'footsteps-outline',
    title: 'Pisada',
    blocks: [
      { t: 'Você não precisa mudar a sua pisada. Uma revisão de 53 estudos não achou prova de que um tipo de pisada cause mais lesão.' },
      { h: 'Calcanhar ou antepé?', t: 'Trocar de calcanhar para antepé não melhora o gasto de energia e passa a carga para o tornozelo e a panturrilha. A maioria dos corredores pisa de calcanhar quando começa.' },
      { h: 'O que fazer', t: 'Corra do jeito natural, com passos curtos e leves. Se sentir dor nova depois de mexer na pisada, volte ao que era.' },
    ],
    source: 'Anderson et al., Sports Medicine, 2020; Bovalino e Kingsley, Sports Medicine Open, 2021.',
  },
  {
    id: 'postura',
    icon: 'body-outline',
    title: 'Postura e braços',
    blocks: [
      { t: 'Olhe para frente, deixe os ombros soltos e os braços dobrados e relaxados.' },
      { h: 'Sem pressão', t: 'Não há estudo sólido sobre postura e braços em iniciantes. Use o que for confortável e não force uma posição.' },
    ],
    source: 'Sem estudo verificado. É uma orientação geral do programa.',
  },
  {
    id: 'cadencia',
    icon: 'timer-outline',
    title: 'Cadência (passos por minuto)',
    blocks: [
      { t: 'Cadência é quantos passos você dá por minuto. O relógio mostra.' },
      { h: 'O que a pesquisa viu', t: 'Em laboratório, dar de 5% a 10% mais passos por minuto reduziu a carga no joelho de corredores que já corriam bastante.' },
      { h: 'Limites', t: 'Não foi testado em iniciantes e não mediu lesão. Nas primeiras semanas só observe. Se for mexer, faça descansado e sem dor, e pare se sentir algo estranho.' },
    ],
    source: 'Heiderscheit et al., Medicine and Science in Sports and Exercise, 2011; Lenhart et al., Medicine and Science in Sports and Exercise, 2014.',
  },
  {
    id: 'canela',
    icon: 'alert-circle-outline',
    title: 'Canela: prevenção, sinais e quando parar',
    blocks: [
      { t: 'Dor na frente e na parte de dentro da canela é comum em quem começa a correr. Entre 5% e 35% dos corredores passam por isso.' },
      { h: 'O que aumenta o risco', t: 'Ser mulher, já ter tido canela, correr há pouco tempo e ter peso corporal maior. As pesquisas ainda não mostraram um tratamento melhor do que descansar o tempo necessário.' },
      { h: 'O que ajuda', t: 'Aumentar a corrida devagar, usar um tênis confortável e manter a musculação, que reduz lesões por sobrecarga em corredores. Alongar não preveniu lesão nos estudos.' },
      { h: 'Quando parar (regras do programa)', t: 'Dor de 0 a 2 que some até o dia seguinte: pode continuar. Dor de 3 a 4, ou que ainda existe de manhã: troque por caminhada e repita a semana. Dor de 5 ou mais, que faz mancar, aparece em repouso ou à noite, ou ponto doloroso fixo no osso: pare e procure fisioterapeuta ou médico.' },
    ],
    source: 'Newman et al., Open Access Journal of Sports Medicine, 2013; Hamstra-Wright et al., British Journal of Sports Medicine, 2015; Lauersen et al., British Journal of Sports Medicine, 2014. Os limites de dor são regras do programa, não de estudo.',
    warn: true,
  },
  {
    id: 'tenis',
    icon: 'shirt-outline',
    title: 'Tênis, meia e shorts',
    blocks: [
      { t: 'Escolha um tênis confortável. Em 927 novatos com tênis neutro, a pronação não aumentou o risco de lesão.' },
      { h: 'Compressão', t: 'Revisões de estudos não acharam benefício claro em desempenho ou lesão, e também não acharam dano. Pode usar se for confortável, sem esperar efeito.' },
      { h: 'Quando trocar o tênis', t: 'Não achei estudo com um número de km. Use o limite que você definiu para o seu tênis (a sugestão de 600 km é só um ponto de partida) e troque antes se ele estiver muito gasto ou machucar.' },
      { h: 'Meia antiderrapante', t: 'Sem estudo verificado. Escolha a que não faz bolha.' },
    ],
    source: 'Nielsen et al., British Journal of Sports Medicine, 2014; Nigg et al., British Journal of Sports Medicine, 2015; revisões sobre compressão em Sports Medicine, 2017, 2018 e 2022.',
  },
  {
    id: 'aquecimento',
    icon: 'flame-outline',
    title: 'Aquecimento e alongamento',
    blocks: [
      { t: 'Caminhe 5 minutos antes de começar o trote e 5 minutos no fim, como no plano do NHS.' },
      { h: 'Alongar', t: 'Alongar antes de correr não preveniu lesão nos estudos. Não é obrigatório.' },
      { h: 'Atenção', t: 'Não achei estudo que prove o aquecimento de 5 minutos. Ele é o padrão do plano do NHS.' },
    ],
    source: 'NHS, plano Couch to 5K; Lauersen et al., British Journal of Sports Medicine, 2014.',
  },
  {
    id: 'calor',
    icon: 'water-outline',
    title: 'Calor e hidratação',
    blocks: [
      { t: 'Beba conforme a sede. Nas suas sessões de 30 a 45 minutos não precisa de plano especial de hidratação.' },
      { h: 'Dia quente ou úmido', t: 'Diminua o trote e aumente a caminhada. Se sentir tontura, náusea ou arrepio, pare, procure sombra e beba água.' },
      { h: 'Atenção', t: 'Não pesquisei o clima de São Paulo. Use o seu corpo como guia.' },
    ],
    source: 'ACSM, Sawka et al., 2007; ACSM, Armstrong et al., 2007; Hew-Butler et al., Clinical Journal of Sport Medicine, 2003.',
  },
  {
    id: 'recuperacao',
    icon: 'moon-outline',
    title: 'Recuperação e descanso',
    blocks: [
      { t: 'O plano do NHS tem um dia de descanso entre as corridas. Sua semana tem musculação nos outros dias, então a quarta é leve e o sábado é curto.' },
      { h: 'Pernas pesadas', t: 'Se as pernas estiverem muito pesadas, troque uma corrida por caminhada. Repetir a semana faz parte do programa.' },
      { h: 'Atenção', t: 'Não achei estudo sobre semana sem descanso completo. É uma regra de cuidado do programa.' },
    ],
    source: 'NHS, plano Couch to 5K; regras do programa.',
  },
  {
    id: 'forca',
    icon: 'barbell-outline',
    title: 'Força para quem corre',
    blocks: [
      { t: 'Treino de força reduz o risco de lesão em quem pratica esporte. Em 25 estudos com mais de 26 mil pessoas, a força reduziu as lesões esportivas a menos de um terço.' },
      { h: 'Junto com a corrida', t: 'Fazer aeróbio junto com musculação não atrapalhou o ganho de massa e de força máxima. A força explosiva pode ficar um pouco menor, principalmente se for no mesmo horário.' },
      { h: 'O que fazer', t: 'Mantenha a musculação nos seus dias. Ela ajuda a corrida.' },
    ],
    source: 'Lauersen et al., British Journal of Sports Medicine, 2014 e 2018; Schumann et al., Sports Medicine, 2022.',
  },
  {
    id: 'medico',
    icon: 'medkit-outline',
    title: 'Quando procurar um médico',
    blocks: [
      { t: 'Procure um médico antes de começar, ou pare de correr, se tiver:' },
      { h: 'Sinais de alerta', t: 'Dor no peito, em repouso ou ao se exercitar. Tontura forte ou desmaio. Falta de ar fora do normal. Palpitação. Médico que já disse que você só pode fazer atividade supervisionada.' },
      { h: 'Canela', t: 'Dor de 5 ou mais, que faz mancar, aparece em repouso ou à noite, ou que persiste: procure fisioterapeuta ou médico.' },
      { h: 'Importante', t: 'Este app não faz diagnóstico nem indica tratamento.' },
    ],
    source: 'PAR-Q+ 2023, Warburton et al. Falta de ar e palpitação são orientações do programa, sem fonte própria.',
    warn: true,
  },
];

export const getLearn = (id: string): LearnTopic | undefined => RUN_LEARN.find((t) => t.id === id);

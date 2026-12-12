export type RunStepKind = 'walk' | 'run';

export type RunStep = { kind: RunStepKind; sec: number };

export type RunSessionRole = 'leve' | 'curta' | 'chave';

export type RunSession = { index: number; role: RunSessionRole; steps: RunStep[] };

export type RunWeek = { week: number; tipTitle: string; tip: string; sessions: RunSession[] };

export const RUN_PROGRAM_WEEKS = 12;
export const RUN_SESSIONS_PER_WEEK = 3;
export const RUN_DEFAULT_DAYS = [3, 6, 0];
export const RUN_WARMUP_SEC = 300;
export const RUN_COOLDOWN_SEC = 300;
export const ROLE_LABELS: Record<RunSessionRole, string> = { leve: 'Leve', curta: 'Curta', chave: 'Principal' };

const run = (sec: number): RunStep => ({ kind: 'run', sec });
const walk = (sec: number): RunStep => ({ kind: 'walk', sec });

const rep = (n: number, r: number, w: number): RunStep[] =>
  Array.from({ length: n }, () => (w > 0 ? [run(r), walk(w)] : [run(r)])).flat();

const wrap = (steps: RunStep[]): RunStep[] => [walk(RUN_WARMUP_SEC), ...steps, walk(RUN_COOLDOWN_SEC)];

const S = (index: number, role: RunSessionRole, steps: RunStep[]): RunSession => ({ index, role, steps: wrap(steps) });

const W = (week: number, tipTitle: string, tip: string, qua: RunStep[], sab: RunStep[], dom: RunStep[]): RunWeek => ({
  week,
  tipTitle,
  tip,
  sessions: [S(1, 'leve', qua), S(2, 'curta', sab), S(3, 'chave', dom)],
});

export const RUN_PROGRAM: RunWeek[] = [
  W(1, 'Ritmo', 'Trote bem devagar, quase um andar rápido com passo mais longo. Se parece fácil, está certo.', rep(7, 60, 90), rep(7, 60, 90), rep(8, 60, 90)),
  W(2, 'Respiração', 'Respire do jeito que vier, pela boca e pelo nariz. Se não dá para falar, diminua.', rep(8, 60, 90), rep(5, 90, 90), rep(6, 90, 90)),
  W(3, 'Pisada', 'Não tente mudar sua pisada. A pesquisa não mostra vantagem em trocar calcanhar por antepé, e a troca pode sobrecarregar a panturrilha.', rep(6, 90, 90), rep(4, 120, 90), rep(5, 120, 90)),
  W(4, 'Canela', 'Dor leve que passa até amanhã é aceitável. Se continuar de manhã, troque a próxima corrida por caminhada e repita a semana.', rep(5, 120, 90), rep(3, 180, 120), rep(4, 180, 120)),
  W(5, 'Corridas mais longas', 'Os blocos ficam maiores. Vá mais devagar do que acha que precisa. Você não está sendo medido por velocidade.', rep(4, 180, 120), rep(2, 300, 150), rep(3, 300, 150)),
  W(6, 'Força', 'Sua musculação ajuda. Treino de força reduz o risco de lesão por sobrecarga em corredores. Não pule por causa da corrida.', rep(3, 300, 150), rep(1, 480, 0), rep(2, 480, 180)),
  W(7, 'Recuperação', 'Dormir bem e beber água conforme a sede ajudam seu corpo a se adaptar. Se as pernas estão muito pesadas na quinta, avise no registro.', rep(2, 480, 180), rep(1, 600, 0), rep(2, 600, 180)),
  W(8, 'Cadência', 'Olhe os passos por minuto no relógio, só para conhecer. Passos um pouco mais curtos e rápidos podem aliviar o joelho em estudos de laboratório, mas não mexa nisso se estiver cansado ou com dor.', rep(2, 600, 180), rep(1, 720, 0), rep(2, 720, 180)),
  W(9, 'Postura', 'Olhe para frente, ombros soltos, braços dobrados e relaxados. Não tenho estudo sólido sobre postura; use o que for confortável.', rep(2, 720, 180), rep(1, 900, 0), [run(900), walk(180), run(720)]),
  W(10, 'Aguentar mais', 'Você já corre 15 a 20 minutos seguidos. Se travar, ande 1 minuto e continue. Não é derrota.', [run(900), walk(180), run(720)], rep(1, 1200, 0), [run(1200), walk(180), run(480)]),
  W(11, 'Calor', 'Em dia quente ou úmido, diminua o trote e beba conforme a sede. Se sentir tontura, náusea ou arrepio, pare e procure sombra.', [run(1200), walk(180), run(480)], rep(1, 1500, 0), [run(1500), walk(180), run(300)]),
  W(12, '30 minutos seguidos', 'Se chegou aqui, parabéns. Se não chegou, repita a semana: o NHS diz que pode levar mais tempo no seu ritmo.', [run(1500), walk(180), run(300)], rep(1, 1500, 0), rep(1, 1800, 0)),
];

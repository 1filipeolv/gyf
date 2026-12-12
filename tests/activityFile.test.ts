import { ImportError, formFill, haversineM, parseActivityFile } from '../src/utils/activityFile';

let fails = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) fails++;
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
const fails_ = (fn: () => unknown, part: string) => {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ImportError && e.message.includes(part);
  }
};

const TCX = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
 <Activities>
  <Activity Sport="Running">
   <Id>2026-12-20T12:00:00Z</Id>
   <Lap StartTime="2026-12-20T12:00:00Z">
    <TotalTimeSeconds>600.0</TotalTimeSeconds>
    <DistanceMeters>1500.0</DistanceMeters>
    <AverageHeartRateBpm><Value>140</Value></AverageHeartRateBpm>
    <MaximumHeartRateBpm><Value>160</Value></MaximumHeartRateBpm>
    <Track><Trackpoint><Time>2026-12-20T12:00:00Z</Time><DistanceMeters>0</DistanceMeters></Trackpoint><Trackpoint><Time>2026-12-20T12:10:00Z</Time><DistanceMeters>1500</DistanceMeters></Trackpoint></Track>
   </Lap>
   <Lap StartTime="2026-12-20T12:10:00Z">
    <TotalTimeSeconds>600.0</TotalTimeSeconds>
    <DistanceMeters>1600.0</DistanceMeters>
    <AverageHeartRateBpm><Value>150</Value></AverageHeartRateBpm>
    <MaximumHeartRateBpm><Value>170</Value></MaximumHeartRateBpm>
   </Lap>
  </Activity>
 </Activities>
</TrainingCenterDatabase>`;

const t = parseActivityFile(TCX, 'atividade.tcx');
check('tcx: duas voltas somam tempo e distancia', t.format === 'tcx' && t.durationSec === 1200 && t.distanceKm === 3.1);
check('tcx: FC media ponderada e maxima', t.avgHr === 145 && t.maxHr === 170);
check('tcx: data e esporte', t.date === '2026-12-20' && t.sport === 'Running' && !t.notRun && t.durationNote === null);
check('tcx: preenche o formulario', JSON.stringify(formFill(t)) === JSON.stringify({ date: '2026-12-20', distance: '3,1', duration: '20:00', avgHr: '145', maxHr: '170' }));

const TCX_POINTS = `<TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2026-12-19T12:00:00Z</Id><Lap StartTime="2026-12-19T12:00:00Z"><Track>
<Trackpoint><Time>2026-12-19T12:00:00Z</Time><DistanceMeters>0</DistanceMeters><HeartRateBpm><Value>120</Value></HeartRateBpm></Trackpoint>
<Trackpoint><Time>2026-12-19T12:05:00Z</Time><DistanceMeters>700</DistanceMeters><HeartRateBpm><Value>140</Value></HeartRateBpm></Trackpoint>
<Trackpoint><Time>2026-12-19T12:10:00Z</Time><DistanceMeters>1400</DistanceMeters><HeartRateBpm><Value>160</Value></HeartRateBpm></Trackpoint>
</Track></Lap></Activity></Activities></TrainingCenterDatabase>`;
const tp = parseActivityFile(TCX_POINTS);
check('tcx sem totais: usa os pontos', tp.durationSec === 600 && tp.distanceKm === 1.4 && tp.avgHr === 140 && tp.maxHr === 160 && tp.date === '2026-12-19');

check('tcx de bicicleta marca aviso', parseActivityFile(TCX.replace('Sport="Running"', 'Sport="Biking"')).notRun === true);
check('tcx com FC absurda descarta a FC', (() => { const x = parseActivityFile(TCX.replace(/<Value>140<\/Value>/, '<Value>999</Value>').replace(/<Value>150<\/Value>/, '<Value>0</Value>')); return x.avgHr === undefined && x.maxHr === 170; })());
check('arquivo com BOM e quebras de linha do Windows', parseActivityFile('\uFEFF' + TCX.replace(/\n/g, '\r\n')).distanceKm === 3.1);

const pt = (i: number, hr: number) => `<trkpt lat="${(-24.7 - i * 0.001).toFixed(4)}" lon="-35.2"><ele>10</ele><time>2026-12-20T12:0${i}:00Z</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${hr}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`;
const GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx creator="Strava" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">
<metadata><time>2026-12-20T12:00:00Z</time></metadata>
<trk><name>Corrida</name><type>running</type><trkseg>${pt(0, 140)}${pt(1, 150)}${pt(2, 160)}${pt(3, 150)}</trkseg></trk></gpx>`;
const g = parseActivityFile(GPX, 'corrida.gpx');
check('gpx: duracao do primeiro ao ultimo ponto, com aviso', g.format === 'gpx' && g.durationSec === 180 && !!g.durationNote?.includes('pausas'));
check('gpx: distancia por haversine', near(g.distanceKm, 0.33, 0.01) && near(haversineM({ lat: 0, lon: 0 }, { lat: 0.001, lon: 0 }), 111.19, 0.5));
check('gpx: FC com prefixo de namespace', g.avgHr === 150 && g.maxHr === 160);
check('gpx: data e esporte', g.date === '2026-12-20' && g.sport === 'running' && !g.notRun);
check('gpx: tipo numerico vira desconhecido', parseActivityFile(GPX.replace('<type>running</type>', '<type>9</type>')).sport === null);
check('gpx sem FC', (() => { const x = parseActivityFile(GPX.replace(/<extensions>[\s\S]*?<\/extensions>/g, '')); return x.avgHr === undefined && x.maxHr === undefined && x.distanceKm > 0; })());
check('gpx: formulario com minutos e virgula', formFill(g).duration === '3:00' && formFill(g).distance === '0,33');

check('erro: arquivo vazio', fails_(() => parseActivityFile('   '), 'vazio'));
check('erro: texto qualquer', fails_(() => parseActivityFile('ola mundo'), 'Não parece'));
check('erro: json', fails_(() => parseActivityFile('{"a":1}', 'x.json'), 'Não parece'));
check('erro: .fit pelo nome', fails_(() => parseActivityFile('qualquer', 'a.fit'), '.fit'));
check('erro: .fit pelo cabecalho', fails_(() => parseActivityFile('\u000e\u0010\u0000\u0000\u0000\u0000\u0000\u0000.FIT....'), '.fit'));
check('erro: xml sem dados', fails_(() => parseActivityFile('<gpx><trk><trkseg></trkseg></trk></gpx>'), 'tempo e distância'));
check('erro: muito curta', fails_(() => parseActivityFile(TCX.replace(/600\.0/g, '20.0')), 'muito curta'));
check('erro: distancia absurda', fails_(() => parseActivityFile(TCX.replace('1500.0', '900000.0')), '100 km'));
check('erro: sem data', fails_(() => parseActivityFile(TCX.replace(/<Id>.*<\/Id>/, '').replace(/StartTime="[^"]*"/g, '').replace(/<Time>.*?<\/Time>/g, '')), 'data'));
check('erro: arquivo truncado nao quebra', fails_(() => parseActivityFile('<TrainingCenterDatabase><Activities><Activity Sport="Running"><Lap StartTim'), 'tempo e distância'));

if (fails) throw new Error(`${fails} falhas`);
console.log('todos ok');

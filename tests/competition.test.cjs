const test = require("node:test");
const assert = require("node:assert/strict");
const { harness } = require("./helpers/harness.cjs");

function startSeason(h) {
  h.run("crearTemporada({anio:2027,inicio:'2027-01-01',fin:'2027-06-01'}); activarTemporada('2027')");
}

test("the supplied candidate roster has fifty unique artists in the intended groups", () => {
  const h = harness();
  h.load("artistas-candidatos.js");
  const roster = h.json("BLOOMRANK_ARTISTAS_CANDIDATOS");
  assert.equal(new Set(roster.map(artist => artist.key)).size, 50);
  assert.deepEqual(roster.filter(artist => artist.categoria === "boy_group").length, 18);
  assert.equal(roster.filter(artist => artist.categoria === "girl_group").length, 18);
  assert.equal(roster.filter(artist => artist.categoria === "solista_m").length, 7);
  assert.equal(roster.filter(artist => artist.categoria === "solista_f").length, 7);
});

test("the new season starts empty; nominations and new releases leave 2026 intact", () => {
  const h = harness();
  h.run("guardarRegistros([{id:'old',semanaId:'S01',cancionId:1,puntaje:12}])");
  const before = h.json("calcularRanking('2026')");
  const artistsBefore = h.json("calcularRankingArtistasGeneral('2026')");
  startSeason(h);
  assert.equal(h.run("coleccionCatalogoActiva('artistas').length"), 0);
  assert.equal(h.run("coleccionCatalogoActiva('canciones').length"), 0);
  h.run("globalThis.nueva=guardarItemCatalogo('canciones',{nombre:'Nueva',artista:'Prueba'});nominarArtista({nombre:'Nuevo artista',categoria:'girl_group'});nominarArtista({nombre:'B.I',categoria:'solista_m'})");
  assert.deepEqual(h.json("coleccionCatalogoActiva('canciones').map(x=>x.nombre)"), ["Nueva"]);
  assert.deepEqual(h.json("coleccionCatalogoActiva('artistas').map(x=>x.nombre)"), ["B.I", "Nuevo artista"]);
  assert.deepEqual(h.json("calcularRanking('2026')"), before);
  assert.deepEqual(h.json("calcularRankingArtistasGeneral('2026')"), artistsBefore);
});

test("manual eliminations determine the finalist count, preserve records and freeze at close", () => {
  const h = harness();
  startSeason(h);
  h.run(`
    globalThis.items = [1,2,3,4,5].map(n => guardarItemCatalogo("canciones", {nombre:"Pista "+n,artista:"QA "+n}));
    guardarRegistros(items.map((x,i)=>({id:"row"+i,seasonId:"2027",semanaId:"S01",cancionId:x.id,puntaje:10*(i+1)})));
    cambiarBajaTemporada("canciones", items[4].id, true);
  `);
  assert.deepEqual(h.json("calcularFinalistasTemporada('2027').canciones.map(x=>x.puntos)"), [40,30,20,10]);
  assert.equal(h.run("filtrarHistorialCatalogo('canciones', cargarRegistros()).length"), 5);
  h.run(`
    cambiarBajaTemporada("canciones", items[0].id, true);
    cambiarBajaTemporada("canciones", items[1].id, true);
    cambiarBajaTemporada("canciones", items[3].id, true);
    cambiarBajaTemporada("canciones", items[4].id, false);
    cerrarTemporada("2027");
  `);
  assert.deepEqual(h.json("obtenerHallOfFameTemporada('2027').finalistas.canciones.map(x=>x.puntos)"), [50,30]);
  assert.throws(() => h.run("cambiarBajaTemporada('canciones',items[0].id,false)"), /no admite/);
  h.run("crearTemporada({anio:2028,inicio:'2028-01-01',fin:'2028-06-01'}); activarTemporada('2028')");
  assert.equal(h.run("coleccionCatalogoActiva('canciones').length"), 0);
  assert.equal(h.run("cargarRegistros().length"), 5);
  assert.equal(h.run("obtenerHallOfFameTemporada('2027').finalistas.canciones.length"), 2);
  h.run("globalThis.backup=crearSnapshotDatos();restaurarSnapshotDatos(backup)");
  assert.equal(h.run("obtenerHallOfFameTemporada('2027').finalistas.canciones.length"), 2);
});

test("a failed nomination rolls the catalog back", () => {
  const h = harness();
  startSeason(h);
  const before = h.storage.getItem("kpop_gala_catalog_v1");
  h.storage.fail = key => key === "kpop_gala_seasons_v2";
  assert.throws(() => h.run("nominarArtista({nombre:'No se guarda',categoria:'girl_group'})"));
  assert.equal(h.storage.getItem("kpop_gala_catalog_v1"), before);
  assert.equal(h.run("coleccionCatalogoActiva('artistas').length"), 0);
});

test("prepared legacy editions can opt in without changing a season that already has records", () => {
  const h = harness();
  h.run(`
    const fechas = { inicio:"2027-01-01", fin:"2027-06-01", estado:"activa" };
    guardarTemporadas([{...fechas,id:"2027",anio:2027},{...fechas,id:"2028",anio:2028}]);
    guardarRegistros([{id:"old-2027",seasonId:"2027",semanaId:"S01",cancionId:1,puntaje:3}]);
  `);
  assert.throws(() => h.run("habilitarCompetenciaTemporada('2027')"), /sin registros/);
  h.run("habilitarCompetenciaTemporada('2028');activarTemporada('2028')");
  assert.equal(h.run("coleccionCatalogoActiva('canciones').length"), 0);
  h.run("nominarArtista({nombre:'B.I',categoria:'solista_m'})");
  assert.throws(() => h.run("eliminarTemporada('2028')"), /participantes/);
  assert.equal(h.run("calcularRanking('2027')[0].puntajeTotal"), 3);
});

test("the un-nominated candidate list renders photos with initials as fallback", () => {
  const h = harness();
  startSeason(h);
  h.load("artistas-candidatos.js");
  h.load("catalogo.js");
  h.run('kgTipoActual="artistas";renderCandidatos(obtenerTemporadaActiva(),"","activos")');
  const html = h.document.getElementById("catalog-candidate-list").innerHTML;
  assert.equal((html.match(/<img /g) || []).length, 50);
  assert.match(html, /src="assets\/artistas\/aespa\.jpg"/);
  assert.match(html, /src="https:\/\/i\.scdn\.co\/image\//);
  assert.equal((html.match(/class="ph" hidden/g) || []).length, 50);
  assert.equal(h.run('coleccionCatalogoActiva("artistas").length'), 0);
});

test("an archived artist can be nominated without reactivating the historical catalog", () => {
  const h = harness();
  h.run("cambiarArchivoItemCatalogo('artistas','gg5',true)");
  const catalog = h.storage.getItem("kpop_gala_catalog_v1");
  startSeason(h);
  h.load("artistas-candidatos.js");
  h.load("catalogo.js");

  assert.equal(h.run("nominarArtista(BLOOMRANK_ARTISTAS_CANDIDATOS.find(a=>a.nombre==='aespa')).id"), "gg5");
  assert.equal(h.storage.getItem("kpop_gala_catalog_v1"), catalog);
  assert.equal(h.run("coleccionCatalogoActiva('artistas','2026').some(x=>x.id==='gg5')"), false);
  assert.equal(h.run("coleccionCatalogoActiva('artistas','2027').some(x=>x.id==='gg5')"), true);

  h.run("poblarSelectArtistas()");
  assert.match(h.document.getElementById("catalog-artist").innerHTML, /value="gg5">AESPA/);
  h.run("cambiarBajaTemporada('artistas','gg5',true)");
  assert.equal(h.run("coleccionCatalogoActiva('artistas','2027').some(x=>x.id==='gg5')"), false);
  h.run("cambiarBajaTemporada('artistas','gg5',false)");
  assert.equal(h.run("calcularFinalistasTemporada('2027').girl_group[0].id"), "gg5");
});

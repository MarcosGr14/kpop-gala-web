const test = require("node:test");
const assert = require("node:assert/strict");
const { harness } = require("./helpers/harness.cjs");

test("weekly positions name the available source and explain missing and historical positions", () => {
  const h = harness();
  h.load("semanas.js");
  const instafest = h.run("formatoPosiciones({posSpotify:0,posInstafest:5})");
  assert.match(instafest, /Instafest.*#5/);
  assert.doesNotMatch(instafest, /Spotify|S—/);
  assert.match(h.run("formatoPosiciones({posSpotify:0,posInstafest:0})"), /Sin posición/);
  assert.match(h.run("formatoPosiciones({posicion:3})"), /Histórica.*#3/);
});

test("profile photos survive export, restore and edits to the display name", () => {
  const h = harness();
  h.run('guardarConfiguracion({p1:{nombre:"P1",foto:"data:image/webp;base64,AAAA"},p2:{nombre:"P2"}})');
  const exported = h.json("crearSnapshotDatos()");
  assert.equal(exported.settings.p1.foto, "data:image/webp;base64,AAAA");
  h.run('guardarConfiguracion({p1:{nombre:"Nuevo nombre"}})');
  assert.equal(h.run("cargarConfiguracion().p1.foto"), exported.settings.p1.foto);
  h.run('guardarConfiguracion({p1:{foto:null},p2:{foto:"data:image/svg+xml;base64,AAAA"}})');
  assert.equal(h.run("cargarConfiguracion().p1.foto"), undefined);
  assert.equal(h.run("cargarConfiguracion().p2.foto"), undefined);
  h.run(`restaurarSnapshotDatos(${JSON.stringify(exported)})`);
  assert.equal(h.run("cargarConfiguracion().p1.foto"), exported.settings.p1.foto);
});

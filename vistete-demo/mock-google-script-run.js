/* Simula google.script.run para la demo estática (sin servidor ni datos reales). */
(function () {
  var dias = [
    { fecha: '2026-12-09', etiqueta: 'Miércoles 9 de diciembre' },
    { fecha: '2026-12-10', etiqueta: 'Jueves 10 de diciembre' }
  ];
  var franjas = ['09:00 - 09:40','10:00 - 10:40','11:00 - 11:40','13:00 - 13:40','14:00 - 14:40','15:00 - 15:40'];
  var CUPO = 170, ocupacion = {};
  dias.forEach(function (d, i) { franjas.forEach(function (f, j) {
    ocupacion[d.fecha + '|' + f] = [120, 168, 95, 150, 60, 140][j] - i * 30; }); });
  ocupacion['2026-12-09|10:00 - 10:40'] = 169;

  var censo = {
    '1000000001': { nombreCompleto: 'Laura Restrepo Ortiz', telefono: '3000000001', direccion: 'Calle 00 # 00-01', municipioVereda: 'Cali - Comuna 0', personasHogar: 4 },
    '1000000002': { nombreCompleto: 'Andrés Mejía Cano', telefono: '3000000002', direccion: 'Carrera 00 # 00-02', municipioVereda: 'Cali - Comuna 0', personasHogar: 3,
      hogarBloqueado: true, puedeReagendar: true, bloqueoInfo: { diaAsignadoEtiqueta: 'Miércoles 23 de septiembre', franjaHoraria: '14:00 - 14:40', nombreRecibio: 'Andrés Mejía Cano', fecha: '20/09/2026' } },
    '1000000003': { nombreCompleto: 'Sofía Varela Díaz', telefono: '3000000003', direccion: 'Avenida 00 # 00-03', municipioVereda: 'Cali - Comuna 0', personasHogar: 2,
      hogarBloqueado: true, yaAsistio: true, bloqueoInfo: { diaAsignadoEtiqueta: 'Jueves 24 de septiembre', franjaHoraria: '10:00 - 10:40', nombreRecibio: 'Sofía Varela Díaz', fecha: '21/09/2026' } }
  };
  var registrados = {};

  var api = {
    obtenerConfiguracion: function () {
      return { videoUrl: 'https://www.youtube.com/embed/M_OhZb6YJ5Y',
        instructivo: ['Ve al punto de entrega solo el día y en la franja que elegiste.',
          'Solo se atienden familias que estén en el censo oficial de damnificados.',
          'Puede ir una sola persona representando a todo el hogar.',
          'Cada integrante de la familia puede elegir hasta 5 prendas.',
          'La ropa es para uso personal: no se puede vender.'],
        dias: dias, franjas: franjas, diaActual: null, franjaActual: null,
        mensajeFueraDeHorario: 'Demo · fuera del horario de atención',
        tiposDocumento: ['Cédula de ciudadanía', 'Tarjeta de identidad', 'Cédula de extranjería', 'PPT'],
        cupoPorFranjaPorDia: { '2026-12-09': CUPO, '2026-12-10': CUPO },
        inscripcionesCerradas: false, avisoElegibilidad: '',
        ocupacion: Object.assign({}, ocupacion), franjasPasadasHoy: [] };
    },
    obtenerOcupacion: function () { return Object.assign({}, ocupacion); },
    buscarCedula: function (cedula, tipo) {
      var p = censo[String(cedula).trim()];
      if (!p) return { encontrado: false, error: 'Ese documento no está en el censo de la demo. Prueba con 1000000001, 1000000002 o 1000000003.' };
      if (registrados[cedula]) p = Object.assign({}, p, { hogarBloqueado: true, puedeReagendar: false, bloqueoInfo: registrados[cedula] });
      return Object.assign({ encontrado: true, numeroDocumento: cedula, tipoDocumento: tipo, idEmergencia: 'DEMO', numeroFormulario: 'F-' + cedula.slice(-3), hogarKey: 'H-' + cedula.slice(-3), puedeReagendar: false, yaAsistio: false }, p);
    },
    registrarEntrega: function (d) { return guardar(d); },
    reagendarEntrega: function (d) { return guardar(d); }
  };
  function guardar(d) {
    var p = censo[d.numeroDocumento], clave = d.diaAsignado + '|' + d.franjaHoraria;
    if ((ocupacion[clave] || 0) + p.personasHogar > CUPO) return { exito: false, error: 'Esa franja se llenó mientras llenabas el formulario. Elige otra.' };
    ocupacion[clave] = (ocupacion[clave] || 0) + p.personasHogar;
    var dia = dias.filter(function (x) { return x.fecha === d.diaAsignado; })[0];
    registrados[d.numeroDocumento] = { diaAsignadoEtiqueta: dia.etiqueta, franjaHoraria: d.franjaHoraria, nombreRecibio: d.nombreCompleto, fecha: new Date().toLocaleDateString('es-CO') };
    try { sessionStorage.setItem('vdeDemo', JSON.stringify({ registrados: registrados, ocupacion: ocupacion })); } catch (e) {}
    return { exito: true };
  }
  try { var st = JSON.parse(sessionStorage.getItem('vdeDemo') || 'null'); if (st) { registrados = st.registrados; ocupacion = st.ocupacion; } } catch (e) {}

  function runner(ok, fail) {
    var r = { withSuccessHandler: function (f) { return runner(f, fail); }, withFailureHandler: function (f) { return runner(ok, f); } };
    Object.keys(api).forEach(function (k) {
      r[k] = function () { var a = arguments; setTimeout(function () {
        try { var res = api[k].apply(null, a); ok && ok(res); } catch (e) { fail && fail(e); } }, 500 + Math.random() * 600); };
    });
    return r;
  }
  window.google = { script: { run: runner(null, null) } };
})();

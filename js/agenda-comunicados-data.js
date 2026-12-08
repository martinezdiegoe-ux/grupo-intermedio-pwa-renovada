// Para la búsqueda por distancia agregar coordenadas verificadas: lat, lon. Para Maps, dirección o mapUrl.
const proximos=[];
const actividadesArchivadas=[
 {fecha:'2026-02-21',hora:'19:00',titulo:'Culto Juvenil Arroyo Leyes',comentario:'Culto de jóvenes y momento de camaradería cristiana.',filial:'Arroyo Leyes'},
 {fecha:'2026-02-27',hora:'20:00',titulo:'Noche de jóvenes',comentario:'Encuentro en el terreno de la iglesia, con juegos y palabra.',filial:''},
 {fecha:'2026-02-28',hora:'18:30',titulo:'Ensayo de alabanza',comentario:'Ensayo general del Grupo Intermedio.',filial:''}
];

// Agregar comunicados con fecha ISO, filial y, si corresponde, fecha de vencimiento `hasta`.
const comunicados=[];
const comunicadosArchivados=[
 {fecha:'2026-02-21',filial:'',texto:'Este sábado nos reunimos a las 18:30 hs. ¡No faltes!'},
 {fecha:'2026-02-21',filial:'',texto:'Recordamos traer Biblia e Himnario para la próxima reunión.'},
 {fecha:'2026-02-22',filial:'',texto:'El grupo intermedio participará del culto especial el domingo; confirmar asistencia con Gabriel Salazar.'},
 {fecha:'2026-02-27',filial:'',texto:'El viernes 27/02 se realizará una juntada; confirmar asistencia con Matías Rosales.'}
];
